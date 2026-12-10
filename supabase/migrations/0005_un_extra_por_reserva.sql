-- Cada extra se puede pedir una sola vez por reserva. La página ya lo limita;
-- esto lo garantiza también en el servidor, aunque alguien envíe otra cantidad.
do $migracion$
declare
  def   text := pg_get_functiondef('public.crear_reserva(jsonb)'::regprocedure);
  viejo text := $v$v_cant := least(greatest(coalesce((v_item->>'cantidad')::integer, 1), 1), 20);$v$;
begin
  if position(viejo in def) = 0 then
    raise exception 'crear_reserva cambió: revisa esta migración';
  end if;
  execute replace(def, viejo, 'v_cant := 1;');
end;
$migracion$;
