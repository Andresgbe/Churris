-- Churris: esquema inicial
-- Solo los correos en public.members pueden ver o crear cosas, aunque alguien
-- más logre registrarse en el proyecto.

-- 1. Miembros (la pareja)
create table public.members (
  email text primary key,
  name  text not null
);
alter table public.members enable row level security;

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.email = (auth.jwt() ->> 'email')
  );
$$;

revoke execute on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

create policy "members visibles para miembros"
  on public.members for select
  to authenticated
  using ((select public.is_member()));

-- 2. Cosas guardadas
create table public.items (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  owner_email text not null default (auth.jwt() ->> 'email'),
  kind        text not null default 'nota' check (kind in ('nota', 'link', 'foto')),
  title       text not null check (char_length(title) between 1 and 200),
  body        text,
  url         text check (url is null or url ~* '^https?://'),
  image_path  text,
  is_private  boolean not null default false,
  created_at  timestamptz not null default now()
);
create index items_owner_idx   on public.items (owner_id);
create index items_created_idx on public.items (created_at desc);
alter table public.items enable row level security;

-- Ver: lo tuyo siempre; lo del otro solo si no es privado
create policy "ver propias o compartidas"
  on public.items for select
  to authenticated
  using (
    (select public.is_member())
    and (owner_id = (select auth.uid()) or is_private = false)
  );

create policy "crear propias"
  on public.items for insert
  to authenticated
  with check (
    (select public.is_member())
    and owner_id = (select auth.uid())
    and owner_email = (select auth.jwt() ->> 'email')
  );

create policy "editar propias"
  on public.items for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "borrar propias"
  on public.items for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- 3. Fotos (bucket privado; se sirven con URLs firmadas)
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', false)
on conflict (id) do nothing;

-- Subir: solo dentro de tu carpeta  fotos/<tu-uid>/...
create policy "subir fotos propias"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'fotos'
    and (select public.is_member())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Ver: tus fotos, o fotos de cosas que puedes ver (el RLS de items se aplica en la subconsulta)
create policy "ver fotos permitidas"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'fotos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (select 1 from public.items i where i.image_path = storage.objects.name)
    )
  );

create policy "borrar fotos propias"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
