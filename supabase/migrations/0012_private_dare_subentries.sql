-- Sub-entradas para retos (ej. "Beso" -> "En el cuello", "En los labios", etc.).

create table public.private_dare_subentries (
  id         uuid primary key default gen_random_uuid(),
  dare_id    uuid not null references public.private_dares (id) on delete cascade,
  owner      text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 160),
  in_wheel   boolean not null default true,
  created_at timestamptz not null default now()
);
create index private_dare_subentries_dare_idx on public.private_dare_subentries (dare_id, created_at);
alter table public.private_dare_subentries enable row level security;

create policy "private_dare_subentries: miembros" on public.private_dare_subentries
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));
