-- Ponderaciones propias en My Grades: grupos de actividades con su peso dentro de cada parte del corte.
-- Los grupos se guardan en subjects.grading; cada nota recuerda a cuál pertenece. No cambia nada de lo guardado.
-- Se puede ejecutar más de una vez.
alter table public.grade_items add column if not exists group_id text check (length(group_id) <= 20);

alter table public.subjects drop constraint if exists subjects_grading_check;
alter table public.subjects add constraint subjects_grading_check
  check (jsonb_typeof(grading) = 'object' and length(grading::text) <= 8000);

notify pgrst, 'reload schema';
