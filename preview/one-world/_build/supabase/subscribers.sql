-- "להישאר בקשר" on Supabase (10.12). Run once in the Supabase SQL editor, after gifts.sql.
-- A visitor can only ADD an address; only the emails in gift_admins can read the list or remove from it.

create table if not exists public.subscribers (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email      text not null check (char_length(email) between 5 and 200 and email like '%_@_%._%'),
  first_name text check (char_length(first_name) <= 60)
);
create unique index if not exists subscribers_email on public.subscribers (lower(email));

alter table public.subscribers enable row level security;

drop policy if exists "join the updates" on public.subscribers;
create policy "join the updates" on public.subscribers for insert to anon, authenticated
  with check (true);

drop policy if exists "admins" on public.subscribers;
create policy "admins" on public.subscribers for all to authenticated
  using (public.is_gift_admin()) with check (public.is_gift_admin());

revoke all on public.subscribers from anon;
grant insert (email, first_name) on public.subscribers to anon;
grant select, insert, update, delete on public.subscribers to authenticated;
