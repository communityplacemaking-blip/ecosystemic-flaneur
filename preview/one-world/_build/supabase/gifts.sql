-- The gifts gallery on Supabase (09.12). Run once in the Supabase SQL editor.
-- A visitor can only SEND a gift (it waits as "pending"); nothing is public until an admin approves it.
-- Uploaded photos wait in a private bucket; on approval the admin page copies the photo to the public bucket.

create extension if not exists pgcrypto;

create table if not exists public.gifts (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  kind        text not null default 'discovery' check (kind in ('discovery', 'invitation')),
  text        text not null check (char_length(text) between 2 and 2000),
  place       text check (char_length(place) <= 120),
  name        text check (char_length(name) <= 60),
  publish     boolean not null default false,          -- the sender allows the gallery
  social      boolean not null default false,          -- the sender also allows the Wanderer's networks
  upload_path text check (char_length(upload_path) <= 200),  -- photo in the private bucket gift-uploads
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  title       text check (char_length(title) <= 90),   -- set by the team, optional
  show_name   boolean not null default false,          -- set by the team on approval
  show_place  boolean not null default false,
  image_path  text,                                    -- photo in the public bucket gift-images, set on approval
  approved_at timestamptz
);

create table if not exists public.gift_admins (email text primary key);

alter table public.gifts enable row level security;
alter table public.gift_admins enable row level security;

create or replace function public.is_gift_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.gift_admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

-- visitors: send only, and only as a fresh pending gift
drop policy if exists "send a gift" on public.gifts;
create policy "send a gift" on public.gifts for insert to anon, authenticated
  with check (status = 'pending' and approved_at is null and image_path is null and title is null
              and show_name = false and show_place = false);

-- admins: everything
drop policy if exists "admins" on public.gifts;
create policy "admins" on public.gifts for all to authenticated
  using (public.is_gift_admin()) with check (public.is_gift_admin());

-- visitors may insert only these columns, and read nothing from the table itself
revoke all on public.gifts from anon;
grant insert (kind, text, place, name, publish, social, upload_path) on public.gifts to anon;
grant select, insert, update, delete on public.gifts to authenticated;
revoke all on public.gift_admins from anon, authenticated;

-- the gallery: approved gifts only, with the name and place only where the team chose to show them.
-- A view runs as its owner, so the public reads exactly these columns and rows and never the table.
create or replace view public.gallery as
  select id, kind, title, text,
         case when show_place then place end as place,
         case when show_name then name end as name,
         image_path, approved_at
  from public.gifts
  where status = 'approved' and publish;
grant select on public.gallery to anon, authenticated;

-- photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-uploads', 'gift-uploads', false, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-images', 'gift-images', true, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "send a gift photo" on storage.objects;
create policy "send a gift photo" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'gift-uploads');

drop policy if exists "admins manage gift photos" on storage.objects;
create policy "admins manage gift photos" on storage.objects for all to authenticated
  using (bucket_id in ('gift-uploads', 'gift-images') and public.is_gift_admin())
  with check (bucket_id in ('gift-uploads', 'gift-images') and public.is_gift_admin());

-- the team: put the admin's sign-in email here (in the SQL editor only, never in the repository)
-- insert into public.gift_admins (email) values ('ADMIN-EMAIL');
