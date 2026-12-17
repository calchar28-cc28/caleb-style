-- Style notes: a short, kind note on a friend's top pick ("This is so you!"), with an optional message.
-- Run after supabase-follows.sql. Paste into Supabase > SQL Editor and tap Run. Safe to run more than once.
-- Only approved followers can send a note, only the person it's for (and the sender) can read it, and there are no public counts.

create table if not exists public.notes (
  id bigint generated always as identity primary key,
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  pick_name text not null default '' check (length(pick_name) <= 120),
  preset text not null check (preset in (
    'This is so you!', 'That color on you though', 'You''d look so good in this!', 'That''s clean',
    'This one hits', 'Looks sharp on you!', 'Fit''s hard', 'That''s a W!')),
  message text not null default '' check (length(message) <= 140),
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  check (sender <> recipient)
);
create index if not exists notes_recipient_idx on public.notes (recipient, created_at desc);
alter table public.notes enable row level security;
revoke all on public.notes from anon, authenticated;
grant select, insert, delete on public.notes to authenticated;
grant update (seen) on public.notes to authenticated;
grant usage on sequence public.notes_id_seq to authenticated;

-- send: only to someone who has approved you as a follower
drop policy if exists "followers send notes" on public.notes;
create policy "followers send notes" on public.notes for insert to authenticated
  with check (
    (select auth.uid()) = sender and seen = false
    and exists (select 1 from public.follows f where f.status = 'accepted' and f.follower = notes.sender and f.followee = notes.recipient)
  );

-- read: the person it's for, and the person who sent it
drop policy if exists "see my notes" on public.notes;
create policy "see my notes" on public.notes for select to authenticated
  using ((select auth.uid()) in (sender, recipient));

-- mark as seen: only the person it's for
drop policy if exists "mark my notes seen" on public.notes;
create policy "mark my notes seen" on public.notes for update to authenticated
  using ((select auth.uid()) = recipient)
  with check ((select auth.uid()) = recipient);

-- remove: either person
drop policy if exists "remove my notes" on public.notes;
create policy "remove my notes" on public.notes for delete to authenticated
  using ((select auth.uid()) in (sender, recipient));

-- a gentle limit, so nobody can flood someone: 20 notes an hour per sender
create or replace function public.notes_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.notes where sender = new.sender and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'That''s a lot of notes for one hour. Try again a little later.';
  end if;
  return new;
end $$;
drop trigger if exists notes_limit on public.notes;
create trigger notes_limit before insert on public.notes for each row execute function public.notes_limit();

-- your notes, with the sender's name and username (you may not follow them back, so their card isn't otherwise readable)
create or replace function public.my_notes()
returns table (id bigint, sender uuid, name text, username text, pick_name text, preset text, message text, seen boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select n.id, n.sender, coalesce(c.name, ''), c.username, n.pick_name, n.preset, n.message, n.seen, n.created_at
  from public.notes n
  left join public.friend_cards c on c.user_id = n.sender
  where n.recipient = auth.uid()
  order by n.created_at desc
  limit 100
$$;
revoke all on function public.my_notes() from public, anon;
grant execute on function public.my_notes() to authenticated;
