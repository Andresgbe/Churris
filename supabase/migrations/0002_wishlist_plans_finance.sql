-- Churris: wishlist, planes y finanzas.
-- Todo es compartido entre los dos miembros: cualquiera de los dos puede ver, crear, editar y borrar.
-- created_by queda en null si se borra la cuenta, para no perder datos compartidos.

-- 1. Wishlist (solo cosas materiales)
create table public.wishlist_items (
  id           uuid primary key default gen_random_uuid(),
  created_by   uuid default auth.uid() references auth.users (id) on delete set null,
  name         text not null check (char_length(name) between 1 and 120),
  price        numeric(12, 2) check (price is null or price >= 0),
  description  text check (description is null or char_length(description) <= 2000),
  where_to_buy text check (where_to_buy is null or char_length(where_to_buy) <= 200),
  -- [{ "label": "Store page", "url": "https://…" }]
  links        jsonb not null default '[]'::jsonb
               check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 10),
  -- null = lo quieren los dos
  wanted_by    text references public.members (email) on update cascade on delete set null,
  image_path   text,
  bought       boolean not null default false,
  created_at   timestamptz not null default now()
);
create index wishlist_items_created_idx    on public.wishlist_items (created_at desc);
create index wishlist_items_created_by_idx on public.wishlist_items (created_by);
create index wishlist_items_wanted_by_idx  on public.wishlist_items (wanted_by);
create index wishlist_items_image_idx      on public.wishlist_items (image_path) where image_path is not null;
alter table public.wishlist_items enable row level security;

create policy "wishlist: ver" on public.wishlist_items
  for select to authenticated using ((select public.is_member()));
create policy "wishlist: crear" on public.wishlist_items
  for insert to authenticated
  with check ((select public.is_member()) and created_by = (select auth.uid()));
create policy "wishlist: editar" on public.wishlist_items
  for update to authenticated
  using ((select public.is_member())) with check ((select public.is_member()));
create policy "wishlist: borrar" on public.wishlist_items
  for delete to authenticated using ((select public.is_member()));

-- 2. Planes (cosas para hacer juntos)
create table public.plans (
  id           uuid primary key default gen_random_uuid(),
  created_by   uuid default auth.uid() references auth.users (id) on delete set null,
  title        text not null check (char_length(title) between 1 and 120),
  place        text check (place is null or char_length(place) <= 120),
  notes        text check (notes is null or char_length(notes) <= 2000),
  plan_date    date, -- null = idea sin fecha
  suggested_by text references public.members (email) on update cascade on delete set null,
  done         boolean not null default false,
  created_at   timestamptz not null default now()
);
create index plans_created_by_idx   on public.plans (created_by);
create index plans_suggested_by_idx on public.plans (suggested_by);
alter table public.plans enable row level security;

create policy "plans: ver" on public.plans
  for select to authenticated using ((select public.is_member()));
create policy "plans: crear" on public.plans
  for insert to authenticated
  with check ((select public.is_member()) and created_by = (select auth.uid()));
create policy "plans: editar" on public.plans
  for update to authenticated
  using ((select public.is_member())) with check ((select public.is_member()));
create policy "plans: borrar" on public.plans
  for delete to authenticated using ((select public.is_member()));

-- 3. Finanzas: gastos y pagos para quedar a mano
create table public.expenses (
  id          uuid primary key default gen_random_uuid(),
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  -- expense: alguien pagó algo. settle: alguien le devolvió dinero al otro.
  kind        text not null default 'expense' check (kind in ('expense', 'settle')),
  description text not null check (char_length(description) between 1 and 120),
  amount      numeric(12, 2) not null check (amount > 0),
  paid_by     text not null references public.members (email) on update cascade,
  -- half: se divide 50/50. full: el otro debe todo.
  split       text not null default 'half' check (split in ('half', 'full')),
  created_at  timestamptz not null default now()
);
create index expenses_created_idx    on public.expenses (created_at desc);
create index expenses_created_by_idx on public.expenses (created_by);
create index expenses_paid_by_idx    on public.expenses (paid_by);
alter table public.expenses enable row level security;

create policy "expenses: ver" on public.expenses
  for select to authenticated using ((select public.is_member()));
create policy "expenses: crear" on public.expenses
  for insert to authenticated
  with check ((select public.is_member()) and created_by = (select auth.uid()));
create policy "expenses: borrar" on public.expenses
  for delete to authenticated using ((select public.is_member()));

-- 4. Fotos: los dos pueden ver las fotos de la wishlist.
-- Se suma a "ver fotos permitidas" (las políticas permisivas se combinan con OR).
-- El RLS de wishlist_items se aplica en la subconsulta, así que solo aplica a miembros.
create policy "ver fotos de la wishlist"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'fotos'
    and exists (select 1 from public.wishlist_items w where w.image_path = storage.objects.name)
  );
