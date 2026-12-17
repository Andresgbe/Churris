-- Hacer compartida la bóveda privada (clave, categorías y entradas) entre ambos miembros.

drop policy if exists "private_vault: ver propia" on public.private_vault;
drop policy if exists "private_vault: crear propia" on public.private_vault;
drop policy if exists "private_vault: editar propia" on public.private_vault;
create policy "private_vault: miembros" on public.private_vault
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));

drop policy if exists "private_categories: todo propio" on public.private_categories;
create policy "private_categories: miembros" on public.private_categories
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));

drop policy if exists "private_entries: todo propio" on public.private_entries;
create policy "private_entries: miembros" on public.private_entries
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));
