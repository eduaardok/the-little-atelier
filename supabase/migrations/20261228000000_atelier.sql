-- The Little Atelier · esquema completo
-- Cada fila pertenece a una persona (user_id) y solo ella puede verla o tocarla (RLS).

-- ───────────── Perfil y ajustes ─────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  currency text not null default '$' check (char_length(currency) between 1 and 4),
  grade_scale numeric(6,2) not null default 10 check (grade_scale > 0),
  pass_mark numeric(6,2) not null default 7 check (pass_mark >= 0),
  semester_name text not null default '',
  semester_start date,
  semester_end date,
  updated_at timestamptz not null default now()
);

-- ───────────── Universidad ─────────────
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  code text not null default '',
  teacher text not null default '',
  room text not null default '',
  color text not null default 'vino',
  credits numeric(5,2),
  target_grade numeric(6,2),
  description text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.class_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = lunes
  start_time time not null,
  end_time time not null,
  room text not null default '',
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  mode text not null default 'individual' check (mode in ('individual', 'grupal')),
  members text not null default '',
  status text not null default 'idea' check (status in ('idea', 'proceso', 'revision', 'entregado')),
  progress smallint not null default 0 check (progress between 0 and 100),
  due_date date,
  presentation_date date,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  notes text not null default '',
  kind text not null default 'tarea' check (kind in ('tarea', 'entrega', 'exposicion', 'examen')),
  area text not null default 'personal' check (area in ('universidad', 'personal')),
  priority text not null default 'media' check (priority in ('alta', 'media', 'baja')),
  due_date date,
  due_time time,
  remind_minutes integer,
  subject_id uuid references public.subjects (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  kind text not null default 'evento' check (kind in ('evento', 'cita', 'actividad', 'clase', 'fecha')),
  area text not null default 'personal' check (area in ('universidad', 'personal')),
  date date not null,
  start_time time,
  end_time time,
  location text not null default '',
  notes text not null default '',
  repeat text not null default 'no' check (repeat in ('no', 'diario', 'semanal', 'mensual', 'anual')),
  repeat_until date,
  remind_minutes integer,
  subject_id uuid references public.subjects (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  name text not null check (char_length(name) between 1 and 240),
  kind text not null default 'documento'
    check (kind in ('maqueta', 'avance', 'plano', 'render', 'documento', 'material', 'referencia')),
  path text,
  thumb_path text,
  url text,
  mime text not null default '',
  size bigint not null default 0,
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  check (path is not null or url is not null)
);

create table public.grade_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  kind text not null default 'trabajo' check (kind in ('trabajo', 'taller', 'proyecto', 'examen', 'otro')),
  weight numeric(6,2) not null default 0 check (weight >= 0 and weight <= 100),
  score numeric(8,2) check (score >= 0),
  max_score numeric(8,2) not null default 10 check (max_score > 0),
  date date,
  created_at timestamptz not null default now()
);

-- ───────────── Hábitos, rutinas y objetivos ─────────────
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  icon text not null default 'flor',
  days smallint[] not null default '{0,1,2,3,4,5,6}',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  date date not null,
  created_at timestamptz not null default now(),
  unique (habit_id, date)
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('ejercicio', 'lectura', 'estudio')),
  title text not null default '',
  date date not null,
  minutes integer not null check (minutes between 1 and 1440),
  subject_id uuid references public.subjects (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  moment text not null default 'manana' check (moment in ('manana', 'tarde', 'noche')),
  steps jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table public.routine_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_id uuid not null references public.routines (id) on delete cascade,
  date date not null,
  done_steps jsonb not null default '[]',
  created_at timestamptz not null default now(),
  unique (routine_id, date)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  period text not null default 'semanal' check (period in ('semanal', 'mensual')),
  period_start date not null,
  target numeric(10,2) not null default 1 check (target > 0),
  progress numeric(10,2) not null default 0 check (progress >= 0),
  unit text not null default '',
  created_at timestamptz not null default now()
);

-- ───────────── Finanzas ─────────────
create table public.savings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  target numeric(12,2) not null check (target > 0),
  deadline date,
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('ingreso', 'gasto', 'ahorro')),
  amount numeric(12,2) not null check (amount <> 0),
  category text not null default 'Otros',
  note text not null default '',
  date date not null,
  savings_id uuid references public.savings (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- solo un ahorro puede ser negativo (retirar dinero de la meta)
  check (kind = 'ahorro' or amount > 0)
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month date not null,
  category text not null, -- 'total' = presupuesto del mes completo
  amount numeric(12,2) not null check (amount >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, month, category)
);

-- ───────────── Notas e inspiración ─────────────
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '',
  body text not null default '',
  kind text not null default 'nota' check (kind in ('nota', 'lista', 'idea', 'recordatorio')),
  items jsonb not null default '[]',
  subject_id uuid references public.subjects (id) on delete set null,
  pinned boolean not null default false,
  remind_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.pins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  board_id uuid references public.boards (id) on delete set null,
  category text not null default 'personal'
    check (category in ('arquitectura', 'interiores', 'decoracion', 'moda', 'belleza', 'personal', 'materiales')),
  title text not null default '',
  description text not null default '',
  source_url text not null default '',
  path text not null,
  thumb_path text,
  width integer,
  height integer,
  created_at timestamptz not null default now()
);

-- ───────────── Seguridad: cada quien ve solo lo suyo ─────────────
alter table public.profiles enable row level security;
create policy "perfil propio" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'subjects','class_slots','projects','tasks','events','files','grade_items',
    'habits','habit_logs','activities','routines','routine_logs','goals',
    'savings','transactions','budgets','notes','boards','pins'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "solo mis filas" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create index on public.%I (user_id, created_at)', t);
  end loop;
end $$;

create index on public.class_slots (subject_id);
create index on public.projects (subject_id);
create index on public.tasks (subject_id);
create index on public.tasks (project_id);
create index on public.files (subject_id);
create index on public.grade_items (subject_id);
create index on public.transactions (savings_id);
create index on public.pins (board_id);

-- ───────────── Un atelier, una dueña ─────────────
-- La primera cuenta que se crea es la dueña. Después, el registro queda cerrado.
create function public.atelier_disponible() returns boolean
language sql stable security definer set search_path = ''
as $$ select not exists (select 1 from auth.users) $$;
revoke all on function public.atelier_disponible() from public;
grant execute on function public.atelier_disponible() to anon, authenticated;

create function public.cerrar_registro() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(20261228);
  if exists (select 1 from auth.users) then
    raise exception 'Este atelier ya tiene dueña';
  end if;
  return new;
end $$;
revoke all on function public.cerrar_registro() from public, anon, authenticated;
create trigger solo_una_duena before insert on auth.users
  for each row execute function public.cerrar_registro();

create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60));
  return new;
end $$;
revoke all on function public.crear_perfil() from public, anon, authenticated;
create trigger perfil_nuevo after insert on auth.users
  for each row execute function public.crear_perfil();

-- ───────────── Archivos privados ─────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('atelier', 'atelier', false, 52428800);

create policy "ver mis archivos" on storage.objects for select to authenticated
  using (bucket_id = 'atelier' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "subir mis archivos" on storage.objects for insert to authenticated
  with check (bucket_id = 'atelier' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "borrar mis archivos" on storage.objects for delete to authenticated
  using (bucket_id = 'atelier' and (storage.foldername(name))[1] = (select auth.uid())::text);
