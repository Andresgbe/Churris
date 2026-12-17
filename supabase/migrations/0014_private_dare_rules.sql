-- Condiciones / reglas activables durante el juego en Reto o Reto.

create table public.private_dare_rules (
  id         uuid primary key default gen_random_uuid(),
  owner      text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  active     boolean not null default false,
  created_at timestamptz not null default now()
);
create index private_dare_rules_owner_idx on public.private_dare_rules (owner, created_at);
alter table public.private_dare_rules enable row level security;

create policy "private_dare_rules: miembros" on public.private_dare_rules
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));
