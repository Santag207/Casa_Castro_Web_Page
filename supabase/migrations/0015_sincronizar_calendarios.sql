-- =====================================================================
-- 0015 · Cada 30 minutos se leen los calendarios de Airbnb y Booking
--
-- Si instalas esto en otro proyecto, cambia la dirección de abajo.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'calendarios-externos',
  '*/30 * * * *',
  $$
  select net.http_post(
    url     := 'https://jcbdulltjywhewwqzirb.supabase.co/functions/v1/calendario',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-llave', (select valor from public.llave_interna where id = 1)
    ),
    body    := '{"accion":"sincronizar"}'::jsonb,
    timeout_milliseconds := 30000
  )
  where exists (select 1 from public.calendarios where url <> '');
  $$
);
