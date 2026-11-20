-- Churris: sobrenombres que cada uno le pone al otro.
-- En Home, a cada uno lo saluda uno al azar de los que le puso su churri.

create table public.nicknames (
  id         uuid primary key default gen_random_uuid(),
  -- A quién se le dice así.
  for_member text not null references public.members (email) on update cascade on delete cascade,
  -- Quién lo puso.
  created_by text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  nickname   text not null check (char_length(btrim(nickname)) between 1 and 40),
  created_at timestamptz not null default now(),
  check (for_member <> created_by)
);
create index nicknames_for_member_idx on public.nicknames (for_member);
create index nicknames_created_by_idx on public.nicknames (created_by);
alter table public.nicknames enable row level security;

create policy "nicknames: ver" on public.nicknames
  for select to authenticated using ((select public.is_member()));
create policy "nicknames: poner al otro" on public.nicknames
  for insert to authenticated
  with check (
    (select public.is_member())
    and created_by = (select auth.jwt() ->> 'email')
    and for_member <> (select auth.jwt() ->> 'email')
  );
create policy "nicknames: borrar los que puse" on public.nicknames
  for delete to authenticated using (created_by = (select auth.jwt() ->> 'email'));
