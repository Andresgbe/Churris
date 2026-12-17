-- Banco compartido de retos ("Reto o Reto") dentro de la bóveda privada.

create table public.private_dares (
  id         uuid primary key default gen_random_uuid(),
  owner      text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  in_wheel   boolean not null default true,
  created_at timestamptz not null default now()
);
create index private_dares_owner_idx on public.private_dares (owner, created_at);
alter table public.private_dares enable row level security;

create policy "private_dares: miembros" on public.private_dares
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));
