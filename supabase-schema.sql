create table if not exists public.store_state (
  id integer primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.store_state (id, data)
values (1, '{}'::jsonb)
on conflict (id) do nothing;

alter table public.store_state enable row level security;

drop policy if exists "store_state_select" on public.store_state;
create policy "store_state_select" on public.store_state
for select using (true);

drop policy if exists "store_state_insert" on public.store_state;
create policy "store_state_insert" on public.store_state
for insert with check (true);

drop policy if exists "store_state_update" on public.store_state;
create policy "store_state_update" on public.store_state
for update using (true) with check (true);
