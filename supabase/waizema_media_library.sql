-- WAIZEMA spiritual media archive
-- Apply only after reviewing this script in the Supabase SQL Editor.
-- Public users can read active entries; only the WAIZEMA owner can manage entries.
create table if not exists public.waizema_media_library (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  description text,
  category text not null default 'other' check (category in ('begena','mahle','lesson','other')),
  media_type text not null check (media_type in ('audio','video')),
  media_url text not null check (media_url ~ '^https://'),
  thumbnail_url text check (thumbnail_url is null or thumbnail_url ~ '^https://'),
  sort_order integer not null default 10,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists waizema_media_library_public_order_idx
  on public.waizema_media_library (active, sort_order, created_at);
alter table public.waizema_media_library enable row level security;
revoke all on table public.waizema_media_library from public;
grant select on table public.waizema_media_library to anon, authenticated;
grant insert, update, delete on table public.waizema_media_library to authenticated;
drop policy if exists "Public can view active WAIZEMA media" on public.waizema_media_library;
create policy "Public can view active WAIZEMA media"
  on public.waizema_media_library for select
  to anon, authenticated
  using (active = true);
drop policy if exists "WAIZEMA owner manages media library" on public.waizema_media_library;
create policy "WAIZEMA owner manages media library"
  on public.waizema_media_library for all
  to authenticated
  using (auth.uid() = '17b01463-a04d-4526-b913-2a6866108bd4'::uuid)
  with check (auth.uid() = '17b01463-a04d-4526-b913-2a6866108bd4'::uuid);
