-- Tiempo fijo o rango de tiempo (en minutos) opcional para cada reto.

alter table public.private_dares
  add column if not exists min_minutes integer check (min_minutes is null or (min_minutes between 1 and 240)),
  add column if not exists max_minutes integer check (max_minutes is null or (max_minutes between 1 and 240)),
  add constraint private_dares_minutes_range check (min_minutes is null or max_minutes is null or max_minutes >= min_minutes);
