-- =====================================================================
-- Casa Castro Carrero — sistema de apartado y reservas
-- Se ejecuta una sola vez sobre un proyecto de Supabase nuevo.
--
-- Seguridad: RLS en todas las tablas. El público (rol anon) NO puede leer
-- ni escribir reservas directamente; solo a través de las funciones de
-- abajo, que validan los datos y calculan el precio en el servidor.
-- =====================================================================

-- ---------- Administradores ------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  creado_en  timestamptz not null default now()
);

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- ---------- Ajustes (precios y reglas, editables desde el panel) ------
create table public.ajustes (
  id                    smallint primary key default 1 check (id = 1),
  precio_noche          integer not null default 800000 check (precio_noche >= 0),
  huespedes_base        integer not null default 12     check (huespedes_base >= 1),
  precio_persona_extra  integer not null default 40000  check (precio_persona_extra >= 0),
  max_huespedes         integer not null default 17     check (max_huespedes >= 1),
  aseo_normal           integer not null default 70000  check (aseo_normal >= 0),
  aseo_grupo_grande     integer not null default 90000  check (aseo_grupo_grande >= 0),
  umbral_grupo_grande   integer not null default 13     check (umbral_grupo_grande >= 1),
  deposito              integer not null default 200000 check (deposito >= 0),
  porcentaje_anticipo   integer not null default 50     check (porcentaje_anticipo between 1 and 100),
  horas_apartado        integer not null default 24     check (horas_apartado between 1 and 168),
  telefono_whatsapp     text    not null default '15512408511'
);
insert into public.ajustes (id) values (1);

-- Datos de pago: privados. Solo los ve quien ya tiene una reserva.
create table public.datos_pago (
  id             smallint primary key default 1 check (id = 1),
  instrucciones  text not null default ''
);
insert into public.datos_pago (id) values (1);

-- ---------- Extras ----------------------------------------------------
create table public.extras (
  id           text primary key default gen_random_uuid()::text,
  nombre       text not null,
  descripcion  text not null default '',
  precio       integer not null check (precio >= 0),
  unidad       text not null default 'por estadía',
  categoria    text not null default 'experiencias'
               check (categoria in ('experiencias', 'gastronomia', 'confort')),
  imagen       text not null default '',
  popular      boolean not null default false,
  activo       boolean not null default true,
  orden        integer not null default 0
);

insert into public.extras (id, nombre, descripcion, precio, unidad, categoria, imagen, popular, orden) values
  ('kit-bbq', 'Kit BBQ premium', 'Carbón, encendedor, utensilios y especias para una parrillada sin preocupaciones.', 85000, 'por estadía', 'gastronomia', '/images/shop/kit-bbq.jpg', true, 1),
  ('decoracion', 'Decoración celebración', 'Globos, banner personalizado y mesa lista para cumpleaños o aniversario.', 120000, 'por evento', 'experiencias', '/images/shop/decoracion.jpg', false, 2),
  ('checkout-tardio', 'Check-out tardío', 'Disfruta la piscina hasta las 6:00 p.m. el día de salida.', 50000, 'por servicio', 'experiencias', '/images/shop/checkout-tardio.jpg', false, 3),
  ('limpieza-extra', 'Limpieza intermedia', 'Servicio de aseo a mitad de estadía en estadías de 4+ noches.', 90000, 'por servicio', 'confort', '/images/shop/limpieza-extra.jpg', false, 4);

-- ---------- Fotos de la galería --------------------------------------
create table public.fotos (
  id            uuid primary key default gen_random_uuid(),
  url           text not null,
  storage_path  text,
  descripcion   text not null default '',
  categoria     text not null default 'Exterior',
  orden         integer not null default 0,
  visible       boolean not null default true,
  creado_en     timestamptz not null default now()
);

insert into public.fotos (url, descripcion, categoria, orden) values
  ('/images/gallery/2-piscina.jpg', 'Piscina privada con zona BBQ al fondo', 'Piscina', 1),
  ('/images/home/hero.jpg', 'La casa vista desde la piscina', 'Exterior', 2),
  ('/images/amenities/bbq.jpg', 'Comedor al aire libre junto a la piscina', 'BBQ', 3),
  ('/images/amenities/piscina.jpg', 'Piscina y corredor de las habitaciones', 'Piscina', 4),
  ('/images/gallery/3-sala.jpg', 'Sala de estar con aire acondicionado', 'Interior', 5),
  ('/images/gallery/4-cocina.jpg', 'Cocina equipada', 'Interior', 6),
  ('/images/gallery/5-habitacion.jpg', 'Habitación de la casa principal', 'Habitaciones', 7),
  ('/images/rooms/seccion-2.jpg', 'Habitación del anexo con salida a la piscina', 'Habitaciones', 8),
  ('/images/tour/habitacion.jpg', 'Camarotes con aire acondicionado', 'Habitaciones', 9),
  ('/images/gallery/6-bbq.jpg', 'Paso hacia la piscina y el asador', 'BBQ', 10),
  ('/images/gallery/7-jardin.jpg', 'Jardín y zonas verdes', 'Exterior', 11),
  ('/images/gallery/1-fachada.jpg', 'Fachada y sendero de entrada', 'Exterior', 12),
  ('/images/amenities/casa-cerrada.jpg', 'Portón privado de la propiedad', 'Exterior', 13);

-- ---------- Reservas --------------------------------------------------
create or replace function public.nuevo_codigo()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'CC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 7));
$$;

create table public.reservas (
  id                 uuid primary key default gen_random_uuid(),
  codigo             text not null unique default public.nuevo_codigo(),
  token              uuid not null unique default gen_random_uuid(),
  estado             text not null default 'pendiente' check (estado in
                     ('pendiente', 'en_revision', 'confirmada', 'completada',
                      'rechazada', 'cancelada', 'expirada', 'bloqueo')),
  entrada            date not null,
  salida             date not null,
  nombre             text not null default '',
  telefono           text not null default '',
  email              text not null default '',
  adultos            integer not null default 0 check (adultos >= 0),
  ninos              integer not null default 0 check (ninos >= 0),
  ninos_menores      integer not null default 0 check (ninos_menores >= 0),
  seccion            text not null default 'casa-completa'
                     check (seccion in ('casa-completa', 'seccion-1', 'seccion-2')),
  mensaje            text not null default '',
  desglose           jsonb not null default '{}'::jsonb,
  total              integer not null default 0 check (total >= 0),
  anticipo           integer not null default 0 check (anticipo >= 0),
  deposito           integer not null default 0 check (deposito >= 0),
  pagado             integer not null default 0 check (pagado >= 0),
  deposito_devuelto  boolean not null default false,
  comprobante_path   text,
  notas_admin        text not null default '',
  vence_en           timestamptz,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),
  constraint fechas_validas check (salida > entrada),
  -- La base de datos impide que dos reservas activas se crucen.
  constraint sin_cruces exclude using gist (daterange(entrada, salida, '[)') with &&)
    where (estado in ('pendiente', 'en_revision', 'confirmada', 'completada', 'bloqueo'))
);

create index reservas_estado_idx on public.reservas (estado, entrada);

create or replace function public.tocar_actualizado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger reservas_actualizado
  before update on public.reservas
  for each row execute function public.tocar_actualizado();

-- Libera las fechas de apartados que nunca se pagaron.
create or replace function public.expirar_apartados()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.reservas
     set estado = 'expirada'
   where estado = 'pendiente' and vence_en is not null and vence_en < now();
$$;

-- ---------- Funciones públicas ---------------------------------------

-- Rangos ocupados (sin ningún dato personal).
create or replace function public.disponibilidad()
returns table (entrada date, salida date)
language sql
stable
security definer
set search_path = ''
as $$
  select r.entrada, r.salida
    from public.reservas r
   where r.estado in ('pendiente', 'en_revision', 'confirmada', 'completada', 'bloqueo')
     and not (r.estado = 'pendiente' and r.vence_en is not null and r.vence_en < now())
     and r.salida >= (now() at time zone 'America/Bogota')::date
   order by r.entrada;
$$;

-- Vista segura de una reserva para su dueño (el huésped).
create or replace function public.reserva_publica(r public.reservas)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'codigo', r.codigo,
    'token', r.token,
    'estado', r.estado,
    'entrada', r.entrada,
    'salida', r.salida,
    'nombre', r.nombre,
    'adultos', r.adultos,
    'ninos', r.ninos,
    'ninos_menores', r.ninos_menores,
    'seccion', r.seccion,
    'desglose', r.desglose,
    'total', r.total,
    'anticipo', r.anticipo,
    'deposito', r.deposito,
    'pagado', r.pagado,
    'tiene_comprobante', r.comprobante_path is not null,
    'vence_en', r.vence_en,
    'instrucciones_pago',
      case when r.estado in ('pendiente', 'en_revision', 'confirmada')
           then (select d.instrucciones from public.datos_pago d where d.id = 1)
           else '' end
  );
$$;

create or replace function public.crear_reserva(datos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  cfg            public.ajustes;
  nueva          public.reservas;
  v_hoy          date := (now() at time zone 'America/Bogota')::date;
  v_entrada      date;
  v_salida       date;
  v_noches       integer;
  v_nombre       text := trim(coalesce(datos->>'nombre', ''));
  v_telefono     text := trim(coalesce(datos->>'telefono', ''));
  v_digitos      text;
  v_email        text := lower(trim(coalesce(datos->>'email', '')));
  v_mensaje      text := left(trim(coalesce(datos->>'mensaje', '')), 500);
  v_seccion      text := coalesce(datos->>'seccion', 'casa-completa');
  v_adultos      integer;
  v_ninos        integer;
  v_menores      integer;
  v_total_pax    integer;
  v_estadia      integer;
  v_personas     integer;
  v_cant_extra   integer;
  v_aseo         integer;
  v_extras_total integer := 0;
  v_extras       jsonb := '[]'::jsonb;
  v_item         jsonb;
  v_extra        public.extras;
  v_cant         integer;
  v_total        integer;
  v_anticipo     integer;
begin
  perform public.expirar_apartados();
  select * into cfg from public.ajustes where id = 1;

  begin
    v_entrada := (datos->>'entrada')::date;
    v_salida  := (datos->>'salida')::date;
    v_adultos := coalesce((datos->>'adultos')::integer, 0);
    v_ninos   := coalesce((datos->>'ninos')::integer, 0);
    v_menores := coalesce((datos->>'ninos_menores')::integer, 0);
  exception when others then
    raise exception 'Revisa las fechas y el número de huéspedes.';
  end;

  v_digitos := regexp_replace(v_telefono, '\D', '', 'g');

  if char_length(v_nombre) < 3 or char_length(v_nombre) > 100 then
    raise exception 'Ingresa tu nombre completo.';
  end if;
  if char_length(v_digitos) < 7 or char_length(v_digitos) > 15 then
    raise exception 'Ingresa un teléfono válido.';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 150 then
    raise exception 'Ingresa un correo válido.';
  end if;
  if v_entrada is null or v_salida is null or v_salida <= v_entrada then
    raise exception 'La salida debe ser posterior a la llegada.';
  end if;
  if v_entrada < v_hoy then
    raise exception 'La fecha de llegada ya pasó.';
  end if;
  if v_entrada > v_hoy + 540 then
    raise exception 'Solo recibimos reservas con hasta 18 meses de anticipación.';
  end if;

  v_noches := v_salida - v_entrada;
  if v_noches > 30 then
    raise exception 'Para estadías de más de 30 noches escríbenos por WhatsApp.';
  end if;

  v_total_pax := v_adultos + v_ninos + v_menores;
  if v_adultos < 1 or v_ninos < 0 or v_menores < 0 then
    raise exception 'Debe viajar al menos un adulto.';
  end if;
  if v_total_pax > cfg.max_huespedes then
    raise exception 'La capacidad máxima de la casa es de % personas.', cfg.max_huespedes;
  end if;

  -- Frenos contra el abuso (apartados falsos que bloquean el calendario).
  if (select count(*) from public.reservas r
       where r.estado in ('pendiente', 'en_revision')
         and regexp_replace(r.telefono, '\D', '', 'g') = v_digitos) >= 2 then
    raise exception 'Ya tienes apartados pendientes con este teléfono. Escríbenos por WhatsApp.';
  end if;
  if (select count(*) from public.reservas r
       where r.estado = 'pendiente' and r.creado_en > now() - interval '1 hour') >= 10 then
    raise exception 'Estamos recibiendo muchas solicitudes. Intenta en un rato o escríbenos por WhatsApp.';
  end if;

  -- Extras: el precio siempre sale de la base de datos, nunca del navegador.
  if jsonb_typeof(datos->'extras') = 'array' then
    if jsonb_array_length(datos->'extras') > 20 then
      raise exception 'Demasiados extras.';
    end if;
    for v_item in select * from jsonb_array_elements(datos->'extras') loop
      select * into v_extra from public.extras e
       where e.id = v_item->>'id' and e.activo;
      if found then
        v_cant := least(greatest(coalesce((v_item->>'cantidad')::integer, 1), 1), 20);
        v_extras_total := v_extras_total + v_extra.precio * v_cant;
        v_extras := v_extras || jsonb_build_object(
          'id', v_extra.id, 'nombre', v_extra.nombre,
          'precio', v_extra.precio, 'cantidad', v_cant);
      end if;
    end loop;
  end if;

  v_estadia    := v_noches * cfg.precio_noche;
  v_cant_extra := greatest(v_adultos + v_ninos - cfg.huespedes_base, 0);
  v_personas   := v_cant_extra * cfg.precio_persona_extra * v_noches;
  v_aseo       := case when v_total_pax > cfg.umbral_grupo_grande
                       then cfg.aseo_grupo_grande else cfg.aseo_normal end;
  v_total      := v_estadia + v_personas + v_aseo + v_extras_total;
  v_anticipo   := least(v_total, (ceil(v_total * cfg.porcentaje_anticipo / 100.0 / 1000) * 1000)::integer);

  begin
    insert into public.reservas (
      entrada, salida, nombre, telefono, email, adultos, ninos, ninos_menores,
      seccion, mensaje, desglose, total, anticipo, deposito, vence_en
    ) values (
      v_entrada, v_salida, v_nombre, v_telefono, v_email, v_adultos, v_ninos, v_menores,
      v_seccion, v_mensaje,
      jsonb_build_object(
        'noches', v_noches, 'precio_noche', cfg.precio_noche, 'estadia', v_estadia,
        'cantidad_personas_extra', v_cant_extra, 'personas_extra', v_personas,
        'aseo', v_aseo, 'extras', v_extras, 'total_extras', v_extras_total),
      v_total, v_anticipo, cfg.deposito,
      now() + make_interval(hours => cfg.horas_apartado)
    )
    returning * into nueva;
  exception
    when exclusion_violation then
      raise exception 'Esas fechas acaban de ser apartadas. Elige otras.';
    when check_violation then
      raise exception 'Revisa los datos de la reserva.';
  end;

  return public.reserva_publica(nueva);
end;
$$;

-- El huésped consulta su reserva con el código y su teléfono.
create or replace function public.consultar_reserva(p_codigo text, p_telefono text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r         public.reservas;
  v_digitos text := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
begin
  perform public.expirar_apartados();

  if char_length(v_digitos) < 7 then
    return null;
  end if;

  select * into r from public.reservas x
   where x.codigo = upper(trim(p_codigo))
     and x.estado <> 'bloqueo'
     and right(regexp_replace(x.telefono, '\D', '', 'g'), 7) = right(v_digitos, 7);

  if not found then
    return null;
  end if;
  return public.reserva_publica(r);
end;
$$;

-- ¿Se puede subir un comprobante a esta carpeta? (carpeta = token secreto)
create or replace function public.puede_subir_comprobante(p_carpeta text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
           select 1 from public.reservas r
            where r.token::text = p_carpeta
              and (r.estado = 'en_revision'
                   or (r.estado = 'pendiente' and (r.vence_en is null or r.vence_en > now())))
         )
     and (select count(*) from storage.objects o
           where o.bucket_id = 'comprobantes' and o.name like p_carpeta || '/%') < 5;
$$;

create or replace function public.adjuntar_comprobante(p_token uuid, p_ruta text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.reservas;
begin
  perform public.expirar_apartados();

  if p_ruta not like p_token::text || '/%'
     or not exists (select 1 from storage.objects o
                     where o.bucket_id = 'comprobantes' and o.name = p_ruta) then
    raise exception 'No encontramos el archivo. Intenta subirlo otra vez.';
  end if;

  update public.reservas
     set comprobante_path = p_ruta, estado = 'en_revision'
   where token = p_token and estado in ('pendiente', 'en_revision')
  returning * into r;

  if not found then
    raise exception 'Este apartado ya no está activo. Escríbenos por WhatsApp.';
  end if;
  return public.reserva_publica(r);
end;
$$;

-- ---------- Row Level Security ---------------------------------------
alter table public.admins     enable row level security;
alter table public.ajustes    enable row level security;
alter table public.datos_pago enable row level security;
alter table public.extras     enable row level security;
alter table public.fotos      enable row level security;
alter table public.reservas   enable row level security;

create policy admins_ver_propio on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create policy ajustes_leer on public.ajustes
  for select to anon, authenticated using (true);
create policy ajustes_editar on public.ajustes
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

create policy datos_pago_admin on public.datos_pago
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy extras_leer on public.extras
  for select to anon, authenticated using (activo or public.es_admin());
create policy extras_admin on public.extras
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy fotos_leer on public.fotos
  for select to anon, authenticated using (visible or public.es_admin());
create policy fotos_admin on public.fotos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy reservas_admin on public.reservas
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- ---------- Permisos --------------------------------------------------
revoke all on public.admins, public.ajustes, public.datos_pago,
              public.extras, public.fotos, public.reservas
  from anon, authenticated;

grant select on public.ajustes, public.extras, public.fotos to anon, authenticated;
grant select on public.admins to authenticated;
grant update on public.ajustes to authenticated;
grant select, insert, update on public.datos_pago to authenticated;
grant insert, update, delete on public.extras, public.fotos to authenticated;
grant select, insert, update, delete on public.reservas to authenticated;

revoke execute on function public.es_admin()                          from public;
revoke execute on function public.nuevo_codigo()                      from public;
revoke execute on function public.expirar_apartados()                 from public, anon, authenticated;
revoke execute on function public.reserva_publica(public.reservas)    from public, anon, authenticated;
revoke execute on function public.disponibilidad()                    from public;
revoke execute on function public.crear_reserva(jsonb)                from public;
revoke execute on function public.consultar_reserva(text, text)       from public;
revoke execute on function public.puede_subir_comprobante(text)       from public;
revoke execute on function public.adjuntar_comprobante(uuid, text)    from public;

grant execute on function public.es_admin()                          to anon, authenticated;
grant execute on function public.nuevo_codigo()                      to authenticated;
grant execute on function public.expirar_apartados()                 to authenticated;
grant execute on function public.disponibilidad()                    to anon, authenticated;
grant execute on function public.crear_reserva(jsonb)                to anon, authenticated;
grant execute on function public.consultar_reserva(text, text)       to anon, authenticated;
grant execute on function public.puede_subir_comprobante(text)       to anon, authenticated;
grant execute on function public.adjuntar_comprobante(uuid, text)    to anon, authenticated;

-- ---------- Archivos --------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('comprobantes', 'comprobantes', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('fotos', 'fotos', true, 8388608,
   array['image/jpeg', 'image/png', 'image/webp']);

create policy comprobantes_subir on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'comprobantes'
              and public.puede_subir_comprobante((storage.foldername(name))[1]));

create policy comprobantes_admin on storage.objects
  for all to authenticated
  using (bucket_id = 'comprobantes' and public.es_admin())
  with check (bucket_id = 'comprobantes' and public.es_admin());

create policy fotos_archivos_admin on storage.objects
  for all to authenticated
  using (bucket_id = 'fotos' and public.es_admin())
  with check (bucket_id = 'fotos' and public.es_admin());
