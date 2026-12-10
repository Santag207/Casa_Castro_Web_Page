-- =====================================================================
-- 0009 · El equipo se maneja desde el panel, y avisos a todos
--
-- El propietario crea y elimina cuentas de trabajadores desde su panel.
-- Crear y borrar cuentas lo hace la función del servidor `equipo`; las
-- funciones marcadas "solo servidor" no se pueden llamar desde la página.
-- =====================================================================

alter table public.personal
  add column nombre   text    not null default '' check (char_length(nombre) <= 60),
  add column telefono text    not null default '' check (telefono ~ '^([0-9]{10,15})?$'),
  add column avisos   boolean not null default true;

-- WhatsApp privado del propietario (el de la página es público).
alter table public.datos_pago
  add column telefono_avisos text not null default ''
    check (telefono_avisos ~ '^([0-9]{10,15})?$');

-- ---------- El propietario ve y edita su equipo -----------------------
drop function public.equipo();

create function public.equipo()
returns table (user_id uuid, correo text, nombre text, telefono text, avisos boolean)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo el propietario puede ver el equipo.';
  end if;
  return query
    select p.user_id, u.email::text, p.nombre, p.telefono, p.avisos
      from public.personal p join auth.users u on u.id = p.user_id
     order by p.nombre, u.email;
end;
$$;

create function public.editar_trabajador(p_user uuid, p_nombre text, p_telefono text, p_avisos boolean)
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
  update public.personal
     set nombre = trim(coalesce(p_nombre, '')),
         telefono = coalesce(p_telefono, ''),
         avisos = coalesce(p_avisos, true)
   where user_id = p_user;
end;
$$;

-- ---------- Solo servidor ---------------------------------------------
create function public.cuenta_por_correo(p_correo text)
returns table (id uuid, es_dueno boolean, es_trabajador boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id,
         exists (select 1 from public.admins a where a.user_id = u.id),
         exists (select 1 from public.personal p where p.user_id = u.id)
    from auth.users u
   where lower(u.email) = lower(trim(p_correo));
$$;

-- Al cambiar una contraseña, lo que estuviera abierto se cierra.
create function public.cerrar_sesiones(p_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = p_user;
$$;

-- Lo que hay que recordar: llegadas, salidas y pendientes.
create function public.resumen_avisos()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoy date := (now() at time zone 'America/Bogota')::date;
begin
  perform public.expirar_apartados();
  return jsonb_build_object(
    'hoy', v_hoy,
    'reservas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'codigo', r.codigo, 'nombre', r.nombre, 'telefono', r.telefono,
               'estado', r.estado, 'entrada', r.entrada, 'salida', r.salida,
               'personas', r.adultos + r.ninos + r.ninos_menores,
               'saldo', greatest(r.total - r.pagado, 0),
               'llegada_en', r.llegada_en, 'salida_en', r.salida_en)
             order by r.entrada)
        from public.reservas r
       where (r.estado = 'confirmada'
              and (r.entrada between v_hoy and v_hoy + 7 or r.salida between v_hoy and v_hoy + 1))
          or (r.estado in ('pendiente', 'en_revision') and r.salida >= v_hoy)
    ), '[]'::jsonb)
  );
end;
$$;

-- Para no mandar dos veces el mismo recordatorio en un día.
create table public.avisos_enviados (
  fecha      date not null,
  canal      text not null check (canal in ('correo', 'whatsapp')),
  destino    text not null,
  enviado_en timestamptz not null default now(),
  primary key (fecha, canal, destino)
);

-- Contraseña que usa la tarea diaria para llamar a la función de avisos.
create table public.llave_interna (
  id    integer primary key default 1 check (id = 1),
  valor text not null
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
insert into public.llave_interna (id) values (1);

-- ---------- Permisos --------------------------------------------------
alter table public.avisos_enviados enable row level security;
alter table public.llave_interna   enable row level security;
revoke all on public.avisos_enviados, public.llave_interna from anon, authenticated;
grant select, insert, delete on public.avisos_enviados to service_role;
grant select on public.llave_interna to service_role;
grant select, insert, update, delete on public.personal to service_role;
grant select on public.admins to service_role;

revoke execute on function public.equipo()                                   from public, anon;
revoke execute on function public.editar_trabajador(uuid, text, text, boolean) from public, anon;
grant  execute on function public.equipo()                                   to authenticated;
grant  execute on function public.editar_trabajador(uuid, text, text, boolean) to authenticated;

revoke execute on function public.cuenta_por_correo(text) from public, anon, authenticated;
revoke execute on function public.cerrar_sesiones(uuid)   from public, anon, authenticated;
revoke execute on function public.resumen_avisos()        from public, anon, authenticated;
grant  execute on function public.cuenta_por_correo(text) to service_role;
grant  execute on function public.cerrar_sesiones(uuid)   to service_role;
grant  execute on function public.resumen_avisos()        to service_role;
