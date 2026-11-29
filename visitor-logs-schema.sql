create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  event_type text not null,
  device_id text,
  session_id text,
  page text,
  path text,
  query text,
  product_id text,
  product_name text,
  country text,
  country_code text,
  region text,
  city text,
  ip_timezone text,
  device_type text,
  browser text,
  os text,
  language text,
  timezone text,
  viewport text,
  referrer text,
  user_agent text
);

create index if not exists analytics_events_occurred_at_idx on public.analytics_events (occurred_at desc);
create index if not exists analytics_events_event_type_idx on public.analytics_events (event_type, occurred_at desc);
create index if not exists analytics_events_product_id_idx on public.analytics_events (product_id, occurred_at desc);

alter table public.analytics_events enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.analytics_events to anon, authenticated;

drop policy if exists "analytics_events_insert" on public.analytics_events;
create policy "analytics_events_insert" on public.analytics_events
for insert to anon, authenticated with check (true);

drop policy if exists "analytics_events_select" on public.analytics_events;
create policy "analytics_events_select" on public.analytics_events
for select to anon, authenticated using (true);
