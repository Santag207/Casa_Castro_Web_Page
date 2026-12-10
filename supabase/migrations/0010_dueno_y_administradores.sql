-- =====================================================================
-- 0010 · Dueño intocable y administradores de respaldo
--
--  · Dueño: uno solo. No se puede eliminar de ninguna forma, ni desde la
--    página ni borrando su cuenta en Supabase.
--  · Administrador: entra a todo el panel, de respaldo. Solo el dueño
--    puede crearlo, cambiarle la clave o eliminarlo.
--  · Trabajador: solo la entrega de la casa.
-- =====================================================================

alter table public.admins
  add column es_dueno boolean not null default false,
  add column nombre   text    not null default '' check (char_length(nombre) <= 60),
  add column telefono text    not null default '' check (telefono ~ '^([0-9]{10,15})?$'),
  add column avisos   boolean not null default true;

-- La cuenta más antigua es la del dueño.
update public.admins set es_dueno = true
 where user_id = (select user_id from public.admins order by creado_en, user_id limit 1);

create unique index admins_un_solo_dueno on public.admins (es_dueno) where es_dueno;

-- En una instalación nueva, el primer administrador queda como dueño.
create function public.primer_admin_es_dueno()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admins where es_dueno) then
    new.es_dueno := true;
  end if;
  return new;
end;
$$;

create trigger admins_primer_dueno
  before insert on public.admins
  for each row execute function public.primer_admin_es_dueno();

create function public.proteger_dueno()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'TRUNCATE' then
    raise exception 'La cuenta del dueño no se puede eliminar.';
  end if;
  if tg_op = 'DELETE' then
    if old.es_dueno then
      raise exception 'La cuenta del dueño no se puede eliminar.';
    end if;
    return old;
  end if;
  if old.es_dueno and (not new.es_dueno or new.user_id <> old.user_id) then
    raise exception 'La cuenta del dueño no se puede cambiar.';
  end if;
  return new;
end;
$$;

create trigger admins_proteger_dueno
  before update or delete on public.admins
  for each row execute function public.proteger_dueno();

create trigger admins_no_vaciar
  before truncate on public.admins
  for each statement execute function public.proteger_dueno();

create function public.es_dueno()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()) and es_dueno)
     and public.sesion_vigente();
$$;

-- ---------- Una sola lista con todas las personas ---------------------
drop function public.equipo();

create function public.equipo()
returns table (user_id uuid, correo text, nombre text, telefono text, avisos boolean, rol text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede ver el equipo.';
  end if;
  return query
    select x.user_id, u.email::text, x.nombre, x.telefono, x.avisos, x.rol
      from (
        select a.user_id, a.nombre, a.telefono, a.avisos,
               case when a.es_dueno then 'dueno' else 'administrador' end as rol
          from public.admins a
        union all
        select p.user_id, p.nombre, p.telefono, p.avisos, 'trabajador'
          from public.personal p
         where not exists (select 1 from public.admins a where a.user_id = p.user_id)
      ) x
      join auth.users u on u.id = x.user_id
     order by array_position(array['dueno', 'administrador', 'trabajador'], x.rol), x.nombre, u.email;
end;
$$;

create or replace function public.editar_trabajador(p_user uuid, p_nombre text, p_telefono text, p_avisos boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo el propietario puede cambiar al equipo.';
  end if;
  if char_length(trim(coalesce(p_nombre, ''))) > 60 then
    raise exception 'El nombre es demasiado largo.';
  end if;
  if coalesce(p_telefono, '') !~ '^([0-9]{10,15})?$' then
    raise exception 'Revisa el número de WhatsApp.';
  end if;

  if exists (select 1 from public.admins a where a.user_id = p_user) then
    -- Los datos de un administrador solo los cambia él mismo o el dueño.
    if p_user <> (select auth.uid()) and not public.es_dueno() then
      raise exception 'Solo el dueño puede cambiar a un administrador.';
    end if;
    update public.admins
       set nombre = trim(coalesce(p_nombre, '')),
           telefono = coalesce(p_telefono, ''),
           avisos = coalesce(p_avisos, true)
     where user_id = p_user;
  else
    update public.personal
       set nombre = trim(coalesce(p_nombre, '')),
           telefono = coalesce(p_telefono, ''),
           avisos = coalesce(p_avisos, true)
     where user_id = p_user;
  end if;
end;
$$;

-- ---------- Solo servidor ---------------------------------------------
drop function public.cuenta_por_correo(text);

create function public.cuenta_por_correo(p_correo text)
returns table (id uuid, es_dueno boolean, es_admin boolean, es_trabajador boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id,
         exists (select 1 from public.admins a where a.user_id = u.id and a.es_dueno),
         exists (select 1 from public.admins a where a.user_id = u.id),
         exists (select 1 from public.personal p where p.user_id = u.id)
    from auth.users u
   where lower(u.email) = lower(trim(p_correo));
$$;

-- ---------- Permisos --------------------------------------------------
revoke truncate on public.admins from service_role;
grant select, insert, update, delete on public.admins to service_role;

revoke execute on function public.es_dueno()              from public, anon;
grant  execute on function public.es_dueno()              to authenticated;
revoke execute on function public.equipo()                from public, anon;
grant  execute on function public.equipo()                to authenticated;
revoke execute on function public.cuenta_por_correo(text) from public, anon, authenticated;
grant  execute on function public.cuenta_por_correo(text) to service_role;
