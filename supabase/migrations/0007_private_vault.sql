-- Churris: bóveda privada por miembro (clave + categorías + entradas + ruleta).

create table public.private_vault (
  owner         text primary key default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  passcode_hash text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.private_vault enable row level security;

create policy "private_vault: ver propia" on public.private_vault
  for select to authenticated
  using ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'));
create policy "private_vault: crear propia" on public.private_vault
  for insert to authenticated
  with check ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'));
create policy "private_vault: editar propia" on public.private_vault
  for update to authenticated
  using ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'))
  with check ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'));

create table public.private_categories (
  id         uuid primary key default gen_random_uuid(),
  owner      text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 80),
  in_wheel   boolean not null default true,
  created_at timestamptz not null default now()
);
create index private_categories_owner_idx on public.private_categories (owner, created_at);
alter table public.private_categories enable row level security;

create policy "private_categories: todo propio" on public.private_categories
  for all to authenticated
  using ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'))
  with check ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'));

create table public.private_entries (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.private_categories (id) on delete cascade,
  owner       text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 160),
  notes       text check (notes is null or char_length(notes) <= 1000),
  in_wheel    boolean not null default true,
  created_at  timestamptz not null default now()
);
create index private_entries_category_idx on public.private_entries (category_id, created_at);
create index private_entries_owner_idx on public.private_entries (owner);
alter table public.private_entries enable row level security;

create policy "private_entries: todo propio" on public.private_entries
  for all to authenticated
  using ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'))
  with check ((select public.is_member()) and owner = (select auth.jwt() ->> 'email'));
