-- Agree / Off answers on scores. Paste into Supabase: SQL Editor, New query, Run.
-- Each person can only add or change their own answers. You see everyone's in Table Editor > feedback.

create table if not exists public.feedback (
  id uuid primary key,
  user_id uuid not null default auth.uid()
    references auth.users on delete cascade,
  verdict text not null
    check (verdict in ('agree', 'high', 'low')),
  score real,
  face real,
  favs real,
  kind text,
  piece text,
  thumb text,
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

grant select, insert, update, delete
  on public.feedback to authenticated;

drop policy if exists "own feedback" on public.feedback;
create policy "own feedback" on public.feedback
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
