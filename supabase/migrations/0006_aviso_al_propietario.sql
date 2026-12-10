-- Aviso por correo al propietario cuando entra una reserva.

-- Correo donde recibe los avisos. Vacío = el correo con el que entra al panel.
-- Va en datos_pago porque esa tabla es privada.
alter table public.datos_pago
  add column correo_avisos text not null default ''
  check (correo_avisos = '' or correo_avisos ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

alter table public.reservas add column correo_dueno_en timestamptz;

grant select on public.admins to service_role;
grant update (correo_dueno_en) on public.reservas to service_role;
