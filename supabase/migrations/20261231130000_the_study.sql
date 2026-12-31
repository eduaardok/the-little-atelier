-- Segunda cuenta y tablas de The Study. No cambia ni lee nada de lo guardado en The Little Atelier.
-- Se puede ejecutar más de una vez.

-- ───────────── Una cuenta más, solo con invitación ─────────────
-- El registro sigue cerrado. Un correo solo puede crear su cuenta si antes se añade aquí, desde el SQL Editor.
-- La invitación sirve una vez: se borra al crear la cuenta.
create table if not exists public.invitados (
  email text primary key check (email = lower(btrim(email)) and position('@' in email) > 1),
  created_at timestamptz not null default now()
);
-- Sin políticas ni permisos: desde la app nadie puede verla ni cambiarla.
alter table public.invitados enable row level security;
revoke all on public.invitados from anon, authenticated;

create or replace function public.cerrar_registro() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(20261228);
  if exists (select 1 from auth.users) then
    delete from public.invitados where email = lower(btrim(new.email));
    if not found then raise exception 'Este atelier ya tiene dueña'; end if;
  end if;
  return new;
end $$;
revoke all on function public.cerrar_registro() from public, anon, authenticated;

-- ───────────── Tablas ─────────────
create table if not exists public.details (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'gusto' check (kind in ('gusto', 'regalo', 'talla', 'lugar', 'otro')),
  title text not null check (char_length(title) between 1 and 120),
  note text not null default '' check (char_length(note) <= 500),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  note text not null default '' check (char_length(note) <= 500),
  date date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  url text not null check (char_length(url) <= 2000 and url ~* '^https?://'),
  topic text not null default '' check (char_length(topic) <= 40),
  note text not null default '' check (char_length(note) <= 500),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['details', 'plans', 'links'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "solo mis filas" on public.%I', t);
    execute format(
      'create policy "solo mis filas" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create index if not exists %I on public.%I (user_id, created_at)', t || '_user', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
