-- Churris: cada miembro puede cambiar su propio sobrenombre (members.name).
-- El email no se puede cambiar: el with check exige que siga siendo el de la sesión.

alter table public.members
  add constraint members_name_length check (char_length(btrim(name)) between 1 and 40);

create policy "members: editar mi sobrenombre" on public.members
  for update to authenticated
  using (email = (select auth.jwt() ->> 'email'))
  with check (email = (select auth.jwt() ->> 'email'));
