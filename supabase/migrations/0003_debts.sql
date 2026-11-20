-- Churris: deudas que se pagan por partes (p. ej. "me vendió su computadora").
-- Van aparte de expenses: no afectan el balance de gastos.

create table public.debts (
  id          uuid primary key default gen_random_uuid(),
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  description text not null check (char_length(description) between 1 and 120),
  total       numeric(12, 2) not null check (total > 0),
  -- Quién debe; el acreedor es el otro miembro.
  debtor      text not null references public.members (email) on update cascade,
  notes       text check (notes is null or char_length(notes) <= 1000),
  created_at  timestamptz not null default now()
);
create index debts_created_by_idx on public.debts (created_by);
create index debts_debtor_idx     on public.debts (debtor);
alter table public.debts enable row level security;

create policy "debts: ver" on public.debts
  for select to authenticated using ((select public.is_member()));
create policy "debts: crear" on public.debts
  for insert to authenticated
  with check ((select public.is_member()) and created_by = (select auth.uid()));
create policy "debts: borrar" on public.debts
  for delete to authenticated using ((select public.is_member()));

create table public.debt_payments (
  id         uuid primary key default gen_random_uuid(),
  debt_id    uuid not null references public.debts (id) on delete cascade,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  amount     numeric(12, 2) not null check (amount > 0),
  paid_on    date not null default current_date,
  note       text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index debt_payments_debt_idx       on public.debt_payments (debt_id);
create index debt_payments_created_by_idx on public.debt_payments (created_by);
alter table public.debt_payments enable row level security;

create policy "debt_payments: ver" on public.debt_payments
  for select to authenticated using ((select public.is_member()));
create policy "debt_payments: crear" on public.debt_payments
  for insert to authenticated
  with check ((select public.is_member()) and created_by = (select auth.uid()));
create policy "debt_payments: borrar" on public.debt_payments
  for delete to authenticated using ((select public.is_member()));
