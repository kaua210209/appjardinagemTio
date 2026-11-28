-- AGENDA JARDINAGEM: estrutura inicial
-- ATENÇÃO: política abaixo permite que qualquer pessoa com a URL e a chave pública
-- do projeto leia/insira/edite/exclua os registros. Use apenas para dados de teste.
-- Para dados reais de clientes, implemente autenticação ou uma camada de servidor
-- com autorização antes de publicar.

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  service text,
  location text,
  price numeric(12,2) not null default 0 check (price >= 0),
  date date not null,
  time time,
  paid boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.appointments enable row level security;

drop policy if exists "public read appointments" on public.appointments;
drop policy if exists "public insert appointments" on public.appointments;
drop policy if exists "public update appointments" on public.appointments;
drop policy if exists "public delete appointments" on public.appointments;

create policy "public read appointments" on public.appointments
for select to anon using (true);

create policy "public insert appointments" on public.appointments
for insert to anon with check (true);

create policy "public update appointments" on public.appointments
for update to anon using (true) with check (true);

create policy "public delete appointments" on public.appointments
for delete to anon using (true);

create index if not exists appointments_date_idx on public.appointments(date);
create index if not exists appointments_name_idx on public.appointments(name);