-- Churris: mensajes para el otro (se muestran en Home) y el medidor
-- "How loved do you feel today by your churri?" (1 a 5 corazones, uno por persona por día).

create table public.love_notes (
  id         uuid primary key default gen_random_uuid(),
  author     text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  message    text not null check (char_length(btrim(message)) between 1 and 280),
  created_at timestamptz not null default now()
);
create index love_notes_author_created_idx on public.love_notes (author, created_at desc);
alter table public.love_notes enable row level security;

create policy "love_notes: ver" on public.love_notes
  for select to authenticated using ((select public.is_member()));
create policy "love_notes: crear las mías" on public.love_notes
  for insert to authenticated
  with check ((select public.is_member()) and author = (select auth.jwt() ->> 'email'));
create policy "love_notes: borrar las mías" on public.love_notes
  for delete to authenticated using (author = (select auth.jwt() ->> 'email'));

create table public.love_meter (
  member     text not null default (auth.jwt() ->> 'email') references public.members (email) on update cascade on delete cascade,
  day        date not null,
  level      smallint not null check (level between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (member, day)
);
alter table public.love_meter enable row level security;

create policy "love_meter: ver" on public.love_meter
  for select to authenticated using ((select public.is_member()));
create policy "love_meter: crear el mío" on public.love_meter
  for insert to authenticated
  with check ((select public.is_member()) and member = (select auth.jwt() ->> 'email'));
create policy "love_meter: editar el mío" on public.love_meter
  for update to authenticated
  using (member = (select auth.jwt() ->> 'email'))
  with check (member = (select auth.jwt() ->> 'email'));
