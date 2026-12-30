-- Calculadora por cortes, cumpleaños y fechas importantes.
-- No toca los datos guardados y se puede ejecutar más de una vez.

-- Notas por corte: { "mode": "cortes" | "libre", "scores": { "c1": 8.2, "c1a": 9, "ex": 7 } }
alter table public.subjects add column if not exists grading jsonb not null default '{}'::jsonb
  check (jsonb_typeof(grading) = 'object' and length(grading::text) <= 2000);

-- Parte del corte a la que pertenece una actividad. Vacío = tabla libre, como hasta ahora.
-- c1/c2 = corte; a = trabajos autónomos, p = prácticas experimentales, e = evaluaciones.
alter table public.grade_items add column if not exists slot text
  check (slot in ('c1a', 'c1p', 'c1e', 'c2a', 'c2p', 'c2e'));

-- Cumpleaños: el año de nacimiento es opcional y solo sirve para mostrar la edad.
alter table public.events add column if not exists birth_year smallint
  check (birth_year between 1900 and 2200);
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check
  check (kind in ('evento', 'cita', 'actividad', 'clase', 'fecha', 'cumple'));

-- Avisa a la API de que hay columnas nuevas.
notify pgrst, 'reload schema';
