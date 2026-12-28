-- Personalización: tema, frase y bloques de Home, y portada de cada materia.
-- No toca los datos guardados y se puede ejecutar más de una vez.
alter table public.profiles add column if not exists prefs jsonb not null default '{}'::jsonb
  check (jsonb_typeof(prefs) = 'object' and length(prefs::text) <= 4000);

alter table public.subjects add column if not exists cover text not null default 'lisa'
  check (cover in ('lisa', 'lazo', 'flores', 'encaje'));

-- Avisa a la API de que hay columnas nuevas.
notify pgrst, 'reload schema';
