-- Style friends: friend codes, friend requests, and the profile card each person shares with friends.
-- Paste into Supabase > SQL Editor and tap Run. Safe to run more than once.
-- Each card only holds what its owner has switched on (colors, top picks, recently got), and only accepted friends can read it.

create or replace function public.new_friend_code() returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  letters text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   -- no 0/O, 1/I/L, so codes are easy to read out
  c text;
begin
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(letters, 1 + floor(random() * length(letters))::int, 1);
    end loop;
    exit when not exists (select 1 from public.friend_cards where code = c);
  end loop;
  return c;
end $$;

create table if not exists public.friend_cards (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique,
  name text not null default '',
  shares jsonb not null default '{}'::jsonb,
  card jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.friend_cards alter column code set default public.new_friend_code();

create table if not exists public.friendships (
  requester uuid not null references auth.users(id) on delete cascade,
  addressee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);

alter table public.friend_cards enable row level security;
alter table public.friendships enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.friend_cards to authenticated;
grant select, update, delete on public.friendships to authenticated;
revoke all on public.friend_cards from anon;
revoke all on public.friendships from anon;

-- your own card: read and change it
drop policy if exists "own card" on public.friend_cards;
create policy "own card" on public.friend_cards for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- a friend's card: readable only once you're friends
drop policy if exists "friends read cards" on public.friend_cards;
create policy "friends read cards" on public.friend_cards for select to authenticated
  using (exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = (select auth.uid()) and f.addressee = friend_cards.user_id)
        or (f.addressee = (select auth.uid()) and f.requester = friend_cards.user_id))
  ));

-- friend requests: see your own, accept ones sent to you, remove either kind
drop policy if exists "see my friendships" on public.friendships;
create policy "see my friendships" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));

drop policy if exists "accept requests to me" on public.friendships;
create policy "accept requests to me" on public.friendships for update to authenticated
  using ((select auth.uid()) = addressee)
  with check ((select auth.uid()) = addressee and status = 'accepted');

drop policy if exists "remove my friendships" on public.friendships;
create policy "remove my friendships" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester, addressee));

-- add a friend by their code (requests are only made through this, so nobody can guess at user ids)
create or replace function public.add_friend(friend_code text) returns json
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  them uuid;
  them_name text;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select user_id, name into them, them_name from public.friend_cards
    where code = upper(regexp_replace(coalesce(friend_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if them is null then raise exception 'No one has that code. Check it and try again.'; end if;
  if them = me then raise exception 'That''s your own code.'; end if;
  if exists (select 1 from public.friendships where status = 'accepted'
             and ((requester = me and addressee = them) or (requester = them and addressee = me))) then
    return json_build_object('name', them_name, 'status', 'friends');
  end if;
  -- they already asked you: adding them back makes you friends
  update public.friendships set status = 'accepted' where requester = them and addressee = me;
  if found then return json_build_object('name', them_name, 'status', 'friends'); end if;
  insert into public.friendships (requester, addressee) values (me, them) on conflict do nothing;
  return json_build_object('name', them_name, 'status', 'sent');
end $$;

-- everyone you're connected to, with names, including requests still waiting either way
create or replace function public.my_friends() returns table (user_id uuid, name text, status text, incoming boolean, since timestamptz)
language sql stable security definer set search_path = public as $$
  select case when f.requester = auth.uid() then f.addressee else f.requester end,
         coalesce(c.name, ''), f.status, f.addressee = auth.uid(), f.created_at
  from public.friendships f
  left join public.friend_cards c on c.user_id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee)
  order by f.created_at desc
$$;

revoke all on function public.add_friend(text) from public, anon;
revoke all on function public.my_friends() from public, anon;
revoke all on function public.new_friend_code() from public, anon;
grant execute on function public.add_friend(text) to authenticated;
grant execute on function public.my_friends() to authenticated;
grant execute on function public.new_friend_code() to authenticated;
