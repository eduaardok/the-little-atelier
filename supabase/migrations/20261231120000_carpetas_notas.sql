-- Carpetas y subcarpetas en My Notes. No toca las notas guardadas y se puede ejecutar más de una vez.
-- Una carpeta puede estar dentro de otra, sin límite. `subject_id` solo se usa en las de primer nivel:
-- las de adentro pertenecen a la materia de la carpeta que las contiene.
create table if not exists public.note_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color text not null default 'vino',
  -- Al borrar la carpeta de arriba, las de adentro no se pierden: suben al inicio.
  parent_id uuid references public.note_folders (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  created_at timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);
alter table public.note_folders enable row level security;
drop policy if exists "solo mis filas" on public.note_folders;
create policy "solo mis filas" on public.note_folders for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.note_folders from anon;
grant select, insert, update, delete on public.note_folders to authenticated;
create index if not exists note_folders_user on public.note_folders (user_id, created_at);
create index if not exists note_folders_parent on public.note_folders (parent_id);
create index if not exists note_folders_subject on public.note_folders (subject_id);

-- Borrar una carpeta nunca borra sus notas.
alter table public.notes add column if not exists folder_id uuid references public.note_folders (id) on delete set null;
create index if not exists notes_folder on public.notes (folder_id);

-- Avisa a la API de que hay una tabla nueva.
notify pgrst, 'reload schema';
