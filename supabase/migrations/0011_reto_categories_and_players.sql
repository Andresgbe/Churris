-- Categorías propias de Reto o Reto + asignación de jugador (A, T, ambos) por reto.

create table public.private_dare_categories (
  id         uuid primary key default gen_random_uuid(),
  owner      text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 80),
  in_wheel   boolean not null default true,
  created_at timestamptz not null default now()
);
create index private_dare_categories_owner_idx on public.private_dare_categories (owner, created_at);
alter table public.private_dare_categories enable row level security;

create policy "private_dare_categories: miembros" on public.private_dare_categories
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));

alter table public.private_dares
  add column if not exists category_id uuid references public.private_dare_categories (id) on delete set null,
  add column if not exists for_who text not null default 'both' check (for_who in ('A', 'T', 'both'));

create index if not exists private_dares_category_idx on public.private_dares (category_id, created_at);
