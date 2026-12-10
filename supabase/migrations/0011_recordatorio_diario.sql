-- =====================================================================
-- 0011 · Cada mañana a las 7:00 (Colombia) se envían los recordatorios
--
-- La tarea llama a la función `recordatorios` con la llave interna.
-- Si instalas esto en otro proyecto, cambia la dirección de abajo.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'recordatorios-diarios',
  '0 12 * * *', -- 12:00 UTC = 7:00 en Colombia
  $$
  select net.http_post(
    url     := 'https://jcbdulltjywhewwqzirb.supabase.co/functions/v1/recordatorios',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-llave', (select valor from public.llave_interna where id = 1)
    ),
    body    := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
