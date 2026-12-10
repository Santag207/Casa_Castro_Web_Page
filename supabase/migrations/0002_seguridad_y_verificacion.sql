-- =====================================================================
-- 0002 · Seguridad reforzada, verificación con código/QR y correos
-- =====================================================================

-- ---------- Columnas nuevas ------------------------------------------
alter table public.reservas
  add column qr                     uuid not null default gen_random_uuid() unique,
  add column origen                 text,          -- huella del dispositivo (nunca la IP en claro)
  add column llegada_en             timestamptz,
  add column correo_apartado_en     timestamptz,
  add column correo_confirmacion_en timestamptz;

alter table public.ajustes
  add column url_sitio text not null default ''
  check (url_sitio = '' or url_sitio ~ '^https?://[A-Za-z0-9.-]+(:[0-9]{1,5})?$');

-- ---------- Freno contra adivinar códigos -----------------------------
create table public.intentos (
  id         bigint generated always as identity primary key,
  origen     text not null,
  creado_en  timestamptz not null default now()
);
create index intentos_origen_idx on public.intentos (origen, creado_en);
alter table public.intentos enable row level security;
revoke all on public.intentos from anon, authenticated;

create or replace function public.huella_cliente()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  h  json;
  ip text;
begin
  begin
    h := current_setting('request.headers', true)::json;
  exception when others then
    h := null;
  end;
  ip := coalesce(h->>'cf-connecting-ip', trim(split_part(h->>'x-forwarded-for', ',', 1)));
  return md5('casa-castro:' || coalesce(nullif(ip, ''), 'desconocido'));
end;
$$;

-- Busca por código + celular. Cinco fallos en 15 minutos bloquean al visitante.
create or replace function public.buscar_reserva(p_codigo text, p_telefono text)
returns public.reservas
language plpgsql
security definer
set search_path = ''
as $$
declare
  r         public.reservas;
  v_codigo  text := upper(trim(left(coalesce(p_codigo, ''), 20)));
  v_digitos text := regexp_replace(left(coalesce(p_telefono, ''), 30), '\D', '', 'g');
  v_origen  text := public.huella_cliente();
begin
  delete from public.intentos where creado_en < now() - interval '1 day';

  if (select count(*) from public.intentos i
       where i.origen = v_origen and i.creado_en > now() - interval '15 minutes') >= 5
     or (select count(*) from public.intentos i
          where i.creado_en > now() - interval '15 minutes') >= 200 then
    raise exception 'Demasiados intentos. Espera 15 minutos o escríbenos por WhatsApp.';
  end if;

  perform public.expirar_apartados();

  if v_codigo ~ '^CC-[0-9A-F]{7}$' and char_length(v_digitos) between 7 and 15 then
    select * into r from public.reservas x
     where x.codigo = v_codigo
       and x.estado <> 'bloqueo'
       and right(regexp_replace(x.telefono, '\D', '', 'g'), 7) = right(v_digitos, 7);
  end if;

  -- No se lanza error aquí: así el intento fallido queda registrado.
  if r.id is null then
    insert into public.intentos (origen) values (v_origen);
  end if;
  return r;
end;
$$;

-- ---------- Pase de estadía (lo que muestra la verificación) ----------
create or replace function public.pase_estadia(r public.reservas)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'codigo', r.codigo,
    'qr', r.qr,
    'estado', r.estado,
    'entrada', r.entrada,
    'salida', r.salida,
    'noches', r.salida - r.entrada,
    'nombre', r.nombre,
    -- Datos de contacto ocultos a medias: quien vea el QR no los obtiene completos.
    'telefono', case when r.telefono = '' then ''
                     else '••• ' || right(regexp_replace(r.telefono, '\D', '', 'g'), 4) end,
    'email', case when r.email = '' then ''
                  else left(r.email, 2) || '•••@' || split_part(r.email, '@', 2) end,
    'adultos', r.adultos,
    'ninos', r.ninos,
    'ninos_menores', r.ninos_menores,
    'seccion', r.seccion,
    'extras', coalesce(r.desglose->'extras', '[]'::jsonb),
    'total', r.total,
    'pagado', r.pagado,
    'deposito', r.deposito,
    'llegada_en', r.llegada_en,
    'hoy', (now() at time zone 'America/Bogota')::date
  );
$$;

-- Al escanear el QR (el identificador es secreto e imposible de adivinar).
create or replace function public.verificar_qr(p_qr uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.reservas;
begin
  perform public.expirar_apartados();
  select * into r from public.reservas x where x.qr = p_qr and x.estado <> 'bloqueo';
  if r.id is null then
    return null;
  end if;
  return public.pase_estadia(r);
end;
$$;

-- Escribiendo el código en la página.
create or replace function public.verificar_codigo(p_codigo text, p_telefono text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.reservas := public.buscar_reserva(p_codigo, p_telefono);
begin
  if r.id is null then
    return null;
  end if;
  return public.pase_estadia(r);
end;
$$;

create or replace function public.consultar_reserva(p_codigo text, p_telefono text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.reservas := public.buscar_reserva(p_codigo, p_telefono);
begin
  if r.id is null then
    return null;
  end if;
  return public.reserva_publica(r);
end;
$$;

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
    'qr', r.qr,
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

-- ---------- Crear reserva, con filtros más estrictos ------------------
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
  v_origen       text := public.huella_cliente();
  v_entrada      date;
  v_salida       date;
  v_noches       integer;
  v_nombre       text;
  v_telefono     text;
  v_digitos      text;
  v_email        text;
  v_mensaje      text;
  v_seccion      text;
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
  v_vistos       text[] := '{}';
  v_extra        public.extras;
  v_cant         integer;
  v_total        integer;
  v_anticipo     integer;
begin
  if datos is null or jsonb_typeof(datos) <> 'object' or char_length(datos::text) > 4000 then
    raise exception 'Revisa los datos de la reserva.';
  end if;

  perform public.expirar_apartados();
  select * into cfg from public.ajustes where id = 1;

  v_nombre   := regexp_replace(trim(coalesce(datos->>'nombre', '')), '\s+', ' ', 'g');
  v_telefono := trim(coalesce(datos->>'telefono', ''));
  v_email    := lower(trim(coalesce(datos->>'email', '')));
  v_mensaje  := left(trim(coalesce(datos->>'mensaje', '')), 500);
  v_seccion  := coalesce(datos->>'seccion', 'casa-completa');

  begin
    v_entrada := (datos->>'entrada')::date;
    v_salida  := (datos->>'salida')::date;
    v_adultos := coalesce((datos->>'adultos')::integer, 0);
    v_ninos   := coalesce((datos->>'ninos')::integer, 0);
    v_menores := coalesce((datos->>'ninos_menores')::integer, 0);
  exception when others then
    raise exception 'Revisa las fechas y el número de huéspedes.';
  end;

  -- El nombre sale en el correo: no se aceptan enlaces, código ni símbolos.
  if char_length(v_nombre) < 3 or char_length(v_nombre) > 80
     or v_nombre ~ '[<>{}\[\]\\/@:;=#$%^*|~`"_+?!&0-9[:cntrl:]]'
     or v_nombre ~* '(www\.|[a-z0-9-]\.(com|net|org|info|co|io|ly|me|xyz|ru|tk)\M)' then
    raise exception 'Escribe tu nombre completo, solo con letras.';
  end if;
  v_digitos := regexp_replace(v_telefono, '\D', '', 'g');
  if v_telefono !~ '^[0-9 ()+-]{7,25}$' or char_length(v_digitos) not between 7 and 15 then
    raise exception 'Ingresa un teléfono válido.';
  end if;
  if char_length(v_email) > 150 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then
    raise exception 'Ingresa un correo válido.';
  end if;
  if v_seccion not in ('casa-completa', 'seccion-1', 'seccion-2') then
    raise exception 'Elige una sección válida.';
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
  if v_noches > 15 then
    raise exception 'Para estadías de más de 15 noches escríbenos por WhatsApp.';
  end if;

  if v_adultos < 1 or v_ninos < 0 or v_menores < 0 then
    raise exception 'Revisa el número de huéspedes. Debe viajar al menos un adulto.';
  end if;
  -- Cada número se revisa antes de sumarlos, para que no se desborden.
  if greatest(v_adultos, v_ninos, v_menores) > cfg.max_huespedes then
    raise exception 'La capacidad máxima de la casa es de % personas.', cfg.max_huespedes;
  end if;
  v_total_pax := v_adultos + v_ninos + v_menores;
  if v_total_pax > cfg.max_huespedes then
    raise exception 'La capacidad máxima de la casa es de % personas.', cfg.max_huespedes;
  end if;

  -- Frenos contra apartados falsos que dejen el calendario bloqueado.
  if (select count(*) from public.reservas r
       where r.estado in ('pendiente', 'en_revision')
         and (regexp_replace(r.telefono, '\D', '', 'g') = v_digitos or r.email = v_email)) >= 2
     or (select count(*) from public.reservas r
          where r.estado in ('pendiente', 'en_revision') and r.origen = v_origen) >= 3 then
    raise exception 'Ya tienes apartados pendientes de pago. Escríbenos por WhatsApp.';
  end if;
  if (select count(*) from public.reservas r
       where r.origen is not null and r.creado_en > now() - interval '1 hour') >= 10
     or (select count(*) from public.reservas r
          where r.origen is not null and r.creado_en > now() - interval '1 day') >= 30
     or (select coalesce(sum(r.salida - r.entrada), 0) from public.reservas r
          where r.estado in ('pendiente', 'en_revision')) + v_noches > 60 then
    raise exception 'Estamos recibiendo muchas solicitudes. Intenta más tarde o escríbenos por WhatsApp.';
  end if;

  -- Extras: el precio siempre sale de la base de datos, nunca del navegador.
  if jsonb_typeof(datos->'extras') = 'array' then
    if jsonb_array_length(datos->'extras') > 20 then
      raise exception 'Demasiados extras.';
    end if;
    for v_item in select * from jsonb_array_elements(datos->'extras') loop
      select * into v_extra from public.extras e
       where e.id = v_item->>'id' and e.activo;
      if found and not (v_extra.id = any (v_vistos)) then
        begin
          v_cant := least(greatest(coalesce((v_item->>'cantidad')::integer, 1), 1), 20);
        exception when others then
          raise exception 'Revisa las cantidades de los extras.';
        end;
        v_vistos := v_vistos || v_extra.id;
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
      seccion, mensaje, desglose, total, anticipo, deposito, vence_en, origen
    ) values (
      v_entrada, v_salida, v_nombre, v_telefono, v_email, v_adultos, v_ninos, v_menores,
      v_seccion, v_mensaje,
      jsonb_build_object(
        'noches', v_noches, 'precio_noche', cfg.precio_noche, 'estadia', v_estadia,
        'cantidad_personas_extra', v_cant_extra, 'personas_extra', v_personas,
        'aseo', v_aseo, 'extras', v_extras, 'total_extras', v_extras_total),
      v_total, v_anticipo, cfg.deposito,
      now() + make_interval(hours => cfg.horas_apartado), v_origen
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

-- ---------- Comprobantes: solo nombres de archivo esperados -----------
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

  if p_ruta !~ ('^' || p_token::text || '/[0-9]{1,20}\.(jpg|png|webp|pdf)$')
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

-- ---------- Permisos --------------------------------------------------
-- Funciones internas: nadie las puede llamar desde fuera.
revoke execute on function public.huella_cliente()                    from public, anon, authenticated;
revoke execute on function public.buscar_reserva(text, text)          from public, anon, authenticated;
revoke execute on function public.pase_estadia(public.reservas)       from public, anon, authenticated;
revoke execute on function public.tocar_actualizado()                 from public, anon, authenticated;

revoke execute on function public.verificar_qr(uuid)                  from public;
revoke execute on function public.verificar_codigo(text, text)        from public;
grant  execute on function public.verificar_qr(uuid)                  to anon, authenticated;
grant  execute on function public.verificar_codigo(text, text)        to anon, authenticated;
