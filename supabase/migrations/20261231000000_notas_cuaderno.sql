-- Notas estilo cuaderno: decoración, resaltado e imágenes dentro de la nota.
-- No toca los datos guardados y se puede ejecutar más de una vez.

-- Cómo se ve la hoja: { "tint": "rosa", "paper": "rayado", "edge": "flores", … }. Vacío = hoja sencilla.
alter table public.notes add column if not exists look jsonb not null default '{}'::jsonb
  check (jsonb_typeof(look) = 'object' and length(look::text) <= 1000);

-- Contenido por bloques (texto con resaltado e imágenes). Vacío = una nota de antes: vale `body`.
-- `body` siempre guarda el texto completo, así que buscar y ver el resumen sigue funcionando.
alter table public.notes add column if not exists doc jsonb
  check (jsonb_typeof(doc) = 'array');

-- Más espacio en las preferencias para guardar sus propios diseños de hoja.
alter table public.profiles drop constraint if exists profiles_prefs_check;
alter table public.profiles add constraint profiles_prefs_check
  check (jsonb_typeof(prefs) = 'object' and length(prefs::text) <= 12000);

-- Avisa a la API de que hay columnas nuevas.
notify pgrst, 'reload schema';
