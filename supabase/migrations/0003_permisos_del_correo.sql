-- La función que envía los correos corre en el servidor (rol service_role).
-- Se le da solo lo que necesita: leer la reserva y marcar el correo enviado.
grant select on public.reservas, public.ajustes, public.datos_pago to service_role;
grant update (correo_apartado_en, correo_confirmacion_en) on public.reservas to service_role;
