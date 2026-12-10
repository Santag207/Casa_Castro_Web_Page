-- =====================================================================
-- 0007 · Entrega de la casa: trabajadores, check-in y check-out
--
-- Un trabajador NO ve el panel del propietario: solo puede consultar
-- reservas y registrar entradas y salidas, y solo mediante las funciones
-- de este archivo.
-- =====================================================================

-- ---------- Trabajadores ---------------------------------------------
create table public.personal (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  creado_en  timestamptz not null default now()
);

create or replace function public.es_personal()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins   where user_id = (select auth.uid()))
      or exists (select 1 from public.personal where user_id = (select auth.uid()));
$$;

-- ---------- Lista de cosas a revisar (editable por el propietario) ----
create table public.revision_items (
  id      uuid primary key default gen_random_uuid(),
  area    text not null check (char_length(area) between 1 and 40),
  nombre  text not null check (char_length(nombre) between 1 and 80),
  orden   integer not null default 0,
  activo  boolean not null default true
);

insert into public.revision_items (area, nombre, orden) values
  ('Piscina',      'Agua limpia y sin daños',                1),
  ('Piscina',      'Sillas, mesas y sombrillas',             2),
  ('Asador',       'Asador y parrilla limpios',              3),
  ('Cocina',       'Nevera y estufa funcionando',            4),
  ('Cocina',       'Loza y ollas limpias y completas',       5),
  ('Sala',         'Televisor y control remoto',             6),
  ('Sala',         'Muebles sin daños',                      7),
  ('Habitaciones', 'Aires acondicionados y sus controles',   8),
  ('Habitaciones', 'Camas, colchones y ropa de cama',        9),
  ('Habitaciones', 'Toallas completas',                     10),
  ('General',      'Baños en buen estado',                  11),
  ('General',      'Puertas, ventanas y paredes sin daños', 12),
  ('General',      'Basura recogida',                       13),
  ('General',      'Llaves del portón',                     14);

-- ---------- Registro de entradas y salidas ----------------------------
alter table public.reservas add column salida_en timestamptz;

create table public.entregas (
  id                 uuid primary key default gen_random_uuid(),
  reserva_id         uuid not null references public.reservas (id) on delete cascade,
  tipo               text not null check (tipo in ('checkin', 'checkout')),
  hecho_por          uuid references auth.users (id) on delete set null,
  hecho_por_correo   text not null default '',
  hecho_en           timestamptz not null default now(),
  personas           integer not null default 0 check (personas between 0 and 60),
  lista              jsonb not null default '[]'::jsonb,
  fotos              text[] not null default '{}',
  notas              text not null default '',
  saldo_recibido     integer not null default 0 check (saldo_recibido >= 0),
  deposito_recibido  integer not null default 0 check (deposito_recibido >= 0),
  descuento          integer not null default 0 check (descuento >= 0),
  unique (reserva_id, tipo)
);

-- ---------- Funciones del personal ------------------------------------
create or replace function public.entrega_ficha(r public.reservas)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id, 'qr', r.qr, 'codigo', r.codigo, 'estado', r.estado,
    'nombre', r.nombre, 'telefono', r.telefono,
    'entrada', r.entrada, 'salida', r.salida, 'noches', r.salida - r.entrada,
    'adultos', r.adultos, 'ninos', r.ninos, 'ninos_menores', r.ninos_menores,
    'seccion', r.seccion, 'mensaje', r.mensaje,
    'extras', coalesce(r.desglose->'extras', '[]'::jsonb),
    'total', r.total, 'pagado', r.pagado, 'deposito', r.deposito,
    'llegada_en', r.llegada_en, 'salida_en', r.salida_en,
    'hoy', (now() at time zone 'America/Bogota')::date,
    'checkin',  (select to_jsonb(e) - 'hecho_por' from public.entregas e
                  where e.reserva_id = r.id and e.tipo = 'checkin'),
    'checkout', (select to_jsonb(e) - 'hecho_por' from public.entregas e
                  where e.reserva_id = r.id and e.tipo = 'checkout')
  );
$$;

-- Busca por el QR escaneado o por el código escrito.
create or replace function public.entrega_buscar(p_qr uuid default null, p_codigo text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.reservas;
begin
  if not public.es_personal() then
    raise exception 'No tienes permiso para ver esto.';
  end if;
  perform public.expirar_apartados();

  select * into r from public.reservas x
   where x.estado <> 'bloqueo'
     and (x.qr = p_qr or x.codigo = upper(trim(p_codigo)));
  if r.id is null then
    return null;
  end if;
  return public.entrega_ficha(r);
end;
$$;

-- Lo que viene: llegadas, huéspedes en la casa y salidas.
create or replace function public.entrega_tablero()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoy date := (now() at time zone 'America/Bogota')::date;
begin
  if not public.es_personal() then
    raise exception 'No tienes permiso para ver esto.';
  end if;
  perform public.expirar_apartados();

  return jsonb_build_object(
    'hoy', v_hoy,
    'reservas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'qr', r.qr, 'codigo', r.codigo, 'nombre', r.nombre, 'estado', r.estado,
               'entrada', r.entrada, 'salida', r.salida,
               'personas', r.adultos + r.ninos + r.ninos_menores,
               'llegada_en', r.llegada_en, 'salida_en', r.salida_en)
             order by r.entrada)
        from public.reservas r
       where r.estado in ('pendiente', 'en_revision', 'confirmada')
         and (r.salida >= v_hoy - 3 or (r.llegada_en is not null and r.salida_en is null))
         and r.entrada <= v_hoy + 60
    ), '[]'::jsonb)
  );
end;
$$;

-- Guarda un check-in o un check-out. Todo se valida aquí.
create or replace function public.registrar_entrega(p_reserva uuid, p_tipo text, p_datos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r           public.reservas;
  v_lista     jsonb := '[]'::jsonb;
  v_item      jsonb;
  v_fotos     text[] := '{}';
  v_foto      text;
  v_personas  integer;
  v_saldo     integer;
  v_deposito  integer;
  v_descuento integer;
  v_notas     text;
begin
  if not public.es_personal() then
    raise exception 'No tienes permiso para hacer esto.';
  end if;
  if p_tipo not in ('checkin', 'checkout') or p_datos is null
     or char_length(p_datos::text) > 40000 then
    raise exception 'Datos no válidos.';
  end if;

  select * into r from public.reservas where id = p_reserva for update;
  if r.id is null then
    raise exception 'No encontramos esa reserva.';
  end if;
  if r.estado <> 'confirmada' then
    raise exception 'Solo se puede registrar en una reserva confirmada.';
  end if;
  if exists (select 1 from public.entregas where reserva_id = r.id and tipo = p_tipo) then
    raise exception 'Esto ya estaba registrado.';
  end if;
  if p_tipo = 'checkout' and r.llegada_en is null then
    raise exception 'Primero registra la entrada.';
  end if;

  begin
    v_personas  := coalesce((p_datos->>'personas')::integer, 0);
    v_saldo     := coalesce((p_datos->>'saldo_recibido')::integer, 0);
    v_deposito  := coalesce((p_datos->>'deposito_recibido')::integer, 0);
    v_descuento := coalesce((p_datos->>'descuento')::integer, 0);
  exception when others then
    raise exception 'Revisa los números.';
  end;
  v_notas := left(trim(coalesce(p_datos->>'notas', '')), 1000);

  if v_personas not between 0 and 60
     or v_saldo < 0 or v_saldo > greatest(r.total - r.pagado, 0)
     or v_deposito < 0 or v_deposito > 5000000
     or v_descuento < 0 or v_descuento > 5000000 then
    raise exception 'Revisa los números.';
  end if;

  if jsonb_typeof(p_datos->'lista') = 'array' then
    if jsonb_array_length(p_datos->'lista') > 80 then
      raise exception 'La lista es demasiado larga.';
    end if;
    for v_item in select * from jsonb_array_elements(p_datos->'lista') loop
      v_lista := v_lista || jsonb_build_object(
        'area',   left(coalesce(v_item->>'area', ''), 40),
        'nombre', left(coalesce(v_item->>'nombre', ''), 80),
        'ok',     coalesce(v_item->>'ok', '') = 'true',
        'nota',   left(coalesce(v_item->>'nota', ''), 300));
    end loop;
  end if;
  if jsonb_array_length(v_lista) = 0 then
    raise exception 'Revisa la lista antes de guardar.';
  end if;

  if jsonb_typeof(p_datos->'fotos') = 'array' then
    if jsonb_array_length(p_datos->'fotos') > 30 then
      raise exception 'Máximo 30 fotos.';
    end if;
    for v_foto in select * from jsonb_array_elements_text(p_datos->'fotos') loop
      if v_foto !~ ('^' || r.id::text || '/' || p_tipo || '-[0-9a-f-]{36}\.jpg$')
         or not exists (select 1 from storage.objects o
                         where o.bucket_id = 'entregas' and o.name = v_foto) then
        raise exception 'Una de las fotos no se subió bien. Vuelve a tomarla.';
      end if;
      v_fotos := v_fotos || v_foto;
    end loop;
  end if;
  if p_tipo = 'checkout' and cardinality(v_fotos) = 0 then
    raise exception 'Toma al menos una foto de cómo queda la casa.';
  end if;

  insert into public.entregas (
    reserva_id, tipo, hecho_por, hecho_por_correo, personas, lista, fotos, notas,
    saldo_recibido, deposito_recibido, descuento
  ) values (
    r.id, p_tipo, (select auth.uid()),
    coalesce((select u.email from auth.users u where u.id = (select auth.uid())), ''),
    v_personas, v_lista, v_fotos, v_notas, v_saldo, v_deposito, v_descuento
  );

  if p_tipo = 'checkin' then
    update public.reservas
       set llegada_en = coalesce(llegada_en, now()),
           pagado = pagado + v_saldo
     where id = r.id
    returning * into r;
  else
    update public.reservas
       set salida_en = now(),
           estado = 'completada',
           pagado = pagado + v_saldo,
           deposito_devuelto = coalesce(p_datos->>'deposito_devuelto', '') = 'true'
     where id = r.id
    returning * into r;
  end if;

  return public.entrega_ficha(r);
end;
$$;

-- ---------- El propietario administra su equipo -----------------------
create or replace function public.equipo()
returns table (user_id uuid, correo text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo el propietario puede ver el equipo.';
  end if;
  return query
    select p.user_id, u.email::text
      from public.personal p join auth.users u on u.id = p.user_id
     order by u.email;
end;
$$;

create or replace function public.agregar_trabajador(p_correo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.es_admin() then
    raise exception 'Solo el propietario puede agregar personas.';
  end if;
  select u.id into v_id from auth.users u where lower(u.email) = lower(trim(p_correo));
  if v_id is null then
    raise exception 'Esa cuenta no existe. Créala primero en Supabase (Authentication, Add user).';
  end if;
  insert into public.personal (user_id) values (v_id) on conflict do nothing;
end;
$$;

create or replace function public.quitar_trabajador(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo el propietario puede quitar personas.';
  end if;
  delete from public.personal where user_id = p_user;
end;
$$;

-- ---------- Row Level Security y permisos -----------------------------
alter table public.personal       enable row level security;
alter table public.revision_items enable row level security;
alter table public.entregas       enable row level security;

create policy revision_leer on public.revision_items
  for select to authenticated using (public.es_personal());
create policy revision_admin on public.revision_items
  for all to authenticated using (public.es_admin()) with check (public.es_admin());
-- Las entregas solo se escriben con registrar_entrega().
create policy entregas_leer on public.entregas
  for select to authenticated using (public.es_admin());

revoke all on public.personal, public.revision_items, public.entregas from anon, authenticated;
grant select, insert, update, delete on public.revision_items to authenticated;
grant select on public.entregas to authenticated;

revoke execute on function public.entrega_ficha(public.reservas)           from public, anon, authenticated;
revoke execute on function public.es_personal()                            from public;
grant  execute on function public.es_personal()                            to anon, authenticated;
revoke execute on function public.entrega_buscar(uuid, text)               from public, anon;
revoke execute on function public.entrega_tablero()                        from public, anon;
revoke execute on function public.registrar_entrega(uuid, text, jsonb)     from public, anon;
revoke execute on function public.equipo()                                 from public, anon;
revoke execute on function public.agregar_trabajador(text)                 from public, anon;
revoke execute on function public.quitar_trabajador(uuid)                  from public, anon;
grant  execute on function public.entrega_buscar(uuid, text)               to authenticated;
grant  execute on function public.entrega_tablero()                        to authenticated;
grant  execute on function public.registrar_entrega(uuid, text, jsonb)     to authenticated;
grant  execute on function public.equipo()                                 to authenticated;
grant  execute on function public.agregar_trabajador(text)                 to authenticated;
grant  execute on function public.quitar_trabajador(uuid)                  to authenticated;

-- ---------- Fotos de las entregas (privadas) --------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('entregas', 'entregas', false, 5242880, array['image/jpeg']);

create policy entregas_fotos_subir on storage.objects
  for insert to authenticated
  with check (bucket_id = 'entregas' and public.es_personal());

create policy entregas_fotos_ver on storage.objects
  for select to authenticated
  using (bucket_id = 'entregas' and public.es_personal());

create policy entregas_fotos_borrar on storage.objects
  for delete to authenticated
  using (bucket_id = 'entregas' and public.es_admin());
