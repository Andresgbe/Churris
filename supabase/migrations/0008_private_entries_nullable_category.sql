-- Permitir entradas privadas sin categoría asignada.

alter table public.private_entries
  alter column category_id drop not null;
