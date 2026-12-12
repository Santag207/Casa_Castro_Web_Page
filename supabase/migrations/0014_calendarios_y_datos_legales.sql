-- =====================================================================
-- 0014 · Calendarios de Airbnb y Booking, y datos que piden las plataformas
--
--  · Cada calendario externo tiene dos enlaces: el de ellos (lo pega el
--    propietario, la página lo lee) y el nuestro (se pega allá).
--  · Lo ocupado allá entra como fechas bloqueadas; lo ocupado aquí sale
--    en nuestro enlace. Nunca viajan nombres ni datos de huéspedes.
-- =====================================================================

alter table public.ajustes
  add column rnt          text not null default '' check (rnt ~ '^[0-9]{0,12}$'),
  add column hora_entrada text not null default '' check (hora_entrada ~ '^(([01][0-9]|2[0-3]):[0-5][0-9])?$'),
  add column hora_salida  text not null default '' check (hora_salida ~ '^(([01][0-9]|2[0-3]):[0-5][0-9])?$');

create table public.calendarios (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null check (char_length(nombre) between 1 and 40),
  url        text not null default '' check (url = '' or (url ~ '^https://' and char_length(url) <= 600)),
  -- La parte secreta de nuestro enlace.
  llave      text not null unique
             default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  creado_en  timestamptz not null default now(),
  intento_en timestamptz,
  ok_en      timestamptz,
  error      text not null default '',
  cruces     jsonb not null default '[]'::jsonb
);

alter table public.reservas
  add column calendario_id uuid references public.calendarios (id) on delete cascade;

-- Pone en el calendario lo que dice la otra plataforma. Solo servidor.
create function public.sincronizar_calendario(p_id uuid, p_eventos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoy     date := (now() at time zone 'America/Bogota')::date;
  v_nombre  text;
  e         record;
  libre     daterange;
  ocupadas  datemultirange;
  v_cruces  jsonb := '[]'::jsonb;
  v_bloques integer := 0;
begin
  -- Una sincronización a la vez por calendario.
  select c.nombre into v_nombre from public.calendarios c where c.id = p_id for update;
  if v_nombre is null then
    raise exception 'Ese calendario no existe.';
  end if;
  if p_eventos is null or jsonb_typeof(p_eventos) <> 'array' or jsonb_array_length(p_eventos) > 1000 then
    raise exception 'El calendario no se pudo leer.';
  end if;

  perform public.expirar_apartados();

  -- Se rehace lo que viene: así salen solas las cancelaciones y los cambios.
  delete from public.reservas r
   where r.calendario_id = p_id and r.estado = 'bloqueo' and r.salida > v_hoy;

  for e in
    select (x->>'entrada')::date as entrada,
           (x->>'salida')::date as salida,
           coalesce((x->>'reserva')::boolean, false) as reserva
      from jsonb_array_elements(p_eventos) x
     order by 1, 2
  loop
    continue when e.entrada is null or e.salida is null or e.salida <= e.entrada
               or e.salida <= v_hoy or e.entrada > v_hoy + 740 or e.salida - e.entrada > 740;

    -- Una reserva de allá encima de una de aquí es una doble reserva: se avisa.
    if e.reserva then
      select v_cruces || coalesce(jsonb_agg(jsonb_build_object(
               'codigo', r.codigo,
               'entrada', greatest(r.entrada, e.entrada),
               'salida', least(r.salida, e.salida))), '[]'::jsonb)
        into v_cruces
        from public.reservas r
       where r.estado in ('pendiente', 'en_revision', 'confirmada')
         and daterange(r.entrada, r.salida) && daterange(e.entrada, e.salida);
    end if;

    select coalesce(range_agg(daterange(r.entrada, r.salida)), '{}'::datemultirange)
      into ocupadas
      from public.reservas r
     where r.estado in ('pendiente', 'en_revision', 'confirmada', 'completada', 'bloqueo')
       and daterange(r.entrada, r.salida) && daterange(e.entrada, e.salida);

    -- Solo se bloquean los días que todavía estaban libres.
    for libre in select unnest(datemultirange(daterange(e.entrada, e.salida)) - ocupadas) loop
      insert into public.reservas (estado, entrada, salida, notas_admin, calendario_id)
      values ('bloqueo', lower(libre), upper(libre), 'Ocupado en ' || v_nombre, p_id);
      v_bloques := v_bloques + 1;
    end loop;
  end loop;

  update public.calendarios
     set intento_en = now(), ok_en = now(), error = '', cruces = v_cruces
   where id = p_id;

  return jsonb_build_object('bloques', v_bloques, 'cruces', jsonb_array_length(v_cruces));
end;
$$;

-- Lo que va en nuestro enlace: fechas ocupadas, sin lo que vino de ese mismo
-- calendario. `null` si la llave no existe. Solo servidor.
create function public.calendario_para(p_llave text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id  uuid;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
begin
  select c.id into v_id from public.calendarios c where c.llave = p_llave;
  if v_id is null then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', r.id, 'entrada', r.entrada, 'salida', r.salida)
                     order by r.entrada)
      from public.reservas r
     where r.estado in ('pendiente', 'en_revision', 'confirmada', 'completada', 'bloqueo')
       and not (r.estado = 'pendiente' and r.vence_en is not null and r.vence_en < now())
       and r.salida >= v_hoy - 1
       and r.calendario_id is distinct from v_id
  ), '[]'::jsonb);
end;
$$;

-- ---------- Permisos --------------------------------------------------
alter table public.calendarios enable row level security;
create policy calendarios_admin on public.calendarios
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

revoke all on public.calendarios from anon, authenticated;
grant select, delete on public.calendarios to authenticated;
grant insert (nombre, url), update (nombre, url) on public.calendarios to authenticated;
grant select, update on public.calendarios to service_role;

revoke execute on function public.sincronizar_calendario(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.calendario_para(text)               from public, anon, authenticated;
grant  execute on function public.sincronizar_calendario(uuid, jsonb) to service_role;
grant  execute on function public.calendario_para(text)               to service_role;
