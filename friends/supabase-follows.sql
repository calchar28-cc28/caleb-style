-- Style follows: usernames, search, and one-way follows that need approval (like a private Instagram account).
-- Run after supabase-friends.sql. Paste into Supabase > SQL Editor and tap Run. Safe to run more than once.

-- usernames: 3 to 20 lowercase letters, numbers, periods or underscores, one per person
alter table public.friend_cards add column if not exists username text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'friend_cards_username_key') then
    alter table public.friend_cards add constraint friend_cards_username_key unique (username);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'friend_cards_username_format') then
    alter table public.friend_cards add constraint friend_cards_username_format check (username is null or username ~ '^[a-z0-9._]{3,20}$');
  end if;
end $$;

-- follows: you ask to follow, they approve; approving doesn't make them follow you back
create table if not exists public.follows (
  follower uuid not null references auth.users(id) on delete cascade,
  followee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
alter table public.follows enable row level security;
grant select, insert, update, delete on public.follows to authenticated;
revoke all on public.follows from anon;

drop policy if exists "see my follows" on public.follows;
create policy "see my follows" on public.follows for select to authenticated
  using ((select auth.uid()) in (follower, followee));

drop policy if exists "ask to follow" on public.follows;
create policy "ask to follow" on public.follows for insert to authenticated
  with check ((select auth.uid()) = follower and status = 'pending');

drop policy if exists "approve followers" on public.follows;
create policy "approve followers" on public.follows for update to authenticated
  using ((select auth.uid()) = followee)
  with check ((select auth.uid()) = followee and status = 'accepted');

drop policy if exists "unfollow or remove" on public.follows;
create policy "unfollow or remove" on public.follows for delete to authenticated
  using ((select auth.uid()) in (follower, followee));

-- move over anyone already connected with a friend code
do $$ begin
  if to_regclass('public.friendships') is not null then
    insert into public.follows (follower, followee, status, created_at)
      select requester, addressee, status, created_at from public.friendships
      on conflict (follower, followee) do nothing;
    insert into public.follows (follower, followee, status, created_at)
      select addressee, requester, 'accepted', created_at from public.friendships where status = 'accepted'
      on conflict (follower, followee) do nothing;
  end if;
end $$;

-- a card is readable by its owner and by approved followers
drop policy if exists "friends read cards" on public.friend_cards;
drop policy if exists "followers read cards" on public.friend_cards;
create policy "followers read cards" on public.friend_cards for select to authenticated
  using (exists (
    select 1 from public.follows f
    where f.status = 'accepted' and f.follower = (select auth.uid()) and f.followee = friend_cards.user_id
  ));

-- search by username or first name: only names come back, never picks or colors
create or replace function public.search_people(q text)
returns table (user_id uuid, username text, name text, i_follow text, follows_me text)
language sql stable security definer set search_path = public as $$
  select c.user_id, c.username, c.name,
         (select f.status from public.follows f where f.follower = auth.uid() and f.followee = c.user_id),
         (select f.status from public.follows f where f.follower = c.user_id and f.followee = auth.uid())
  from public.friend_cards c
  where auth.uid() is not null
    and c.user_id <> auth.uid()
    and c.username is not null
    and length(trim(coalesce(q, ''))) >= 2
    and (c.username like lower(regexp_replace(trim(q), '^@', '')) || '%'
         or c.name ilike trim(q) || '%')
  order by (c.username = lower(regexp_replace(trim(q), '^@', ''))) desc, c.username
  limit 20
$$;

-- everyone you follow or who follows you, including requests either way
create or replace function public.my_people()
returns table (user_id uuid, username text, name text, direction text, status text, since timestamptz)
language sql stable security definer set search_path = public as $$
  select case when f.follower = auth.uid() then f.followee else f.follower end,
         c.username, coalesce(c.name, ''),
         case when f.follower = auth.uid() then 'out' else 'in' end,
         f.status, f.created_at
  from public.follows f
  left join public.friend_cards c on c.user_id = case when f.follower = auth.uid() then f.followee else f.follower end
  where auth.uid() in (f.follower, f.followee)
  order by f.created_at desc
$$;

-- checked on the sign-up screen, before the account exists
create or replace function public.username_available(u text) returns boolean
language sql stable security definer set search_path = public as $$
  select lower(coalesce(u, '')) ~ '^[a-z0-9._]{3,20}$'
     and not exists (select 1 from public.friend_cards where username = lower(u))
$$;

revoke all on function public.search_people(text) from public, anon;
revoke all on function public.my_people() from public, anon;
revoke all on function public.username_available(text) from public;
grant execute on function public.search_people(text) to authenticated;
grant execute on function public.my_people() to authenticated;
grant execute on function public.username_available(text) to anon, authenticated;

-- friend codes are replaced by usernames
drop function if exists public.add_friend(text);
drop function if exists public.my_friends();
drop table if exists public.friendships;
