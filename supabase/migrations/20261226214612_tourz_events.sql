-- Independent event catalogue; no modifications to listings or booking tables.
create table public.tourz_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 180),
  description text,
  event_type text not null check (event_type in ('music', 'festival', 'food', 'sports', 'culture', 'networking', 'family', 'other')),
  town text not null check (length(trim(town)) between 1 and 100),
  venue text not null check (length(trim(venue)) between 1 and 180),
  starts_at timestamptz not null,
  ends_at timestamptz check (ends_at is null or ends_at >= starts_at),
  image_url text check (image_url is null or image_url ~ '^https://'),
  organizer text,
  ticket_url text check (ticket_url is null or ticket_url ~ '^https://'),
  price_from numeric(12,2) check (price_from is null or price_from >= 0),
  currency text not null default 'JMD' check (currency in ('JMD', 'USD')),
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  created_at timestamptz not null default now()
);
create index tourz_events_published_date_idx on public.tourz_events (starts_at, id) where status = 'published';
create index tourz_events_published_town_date_idx on public.tourz_events (town, starts_at, id) where status = 'published';
create index tourz_events_published_type_date_idx on public.tourz_events (event_type, starts_at, id) where status = 'published';
create index tourz_events_published_town_type_date_idx on public.tourz_events (town, event_type, starts_at, id) where status = 'published';

alter table public.tourz_events enable row level security;
-- Revoke inherited/default Data API grants, then give public clients only SELECT.
revoke all on table public.tourz_events from public, anon, authenticated;
grant select on table public.tourz_events to anon, authenticated;
grant select, insert, update, delete on table public.tourz_events to service_role;
create policy "Published events are publicly readable"
  on public.tourz_events for select to anon, authenticated
  using (status = 'published');
notify pgrst, 'reload schema';
