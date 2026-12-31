-- Porovnání Kryštof a Robin mezi telefony (bez přihlášení).
-- Ukládá jen souhrn výsledků (level, body, minuty, rekordy), žádné osobní údaje kromě křestního jména.
create table if not exists public.kluci (
  id text primary key check (id in ('krystof','robin')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.kluci enable row level security;
drop policy if exists "kluci cteni" on public.kluci;
drop policy if exists "kluci zapis" on public.kluci;
drop policy if exists "kluci uprava" on public.kluci;
create policy "kluci cteni" on public.kluci for select to anon, authenticated using (true);
create policy "kluci zapis" on public.kluci for insert to anon, authenticated with check (id in ('krystof','robin'));
create policy "kluci uprava" on public.kluci for update to anon, authenticated using (id in ('krystof','robin')) with check (id in ('krystof','robin'));
grant select, insert, update on public.kluci to anon, authenticated;
