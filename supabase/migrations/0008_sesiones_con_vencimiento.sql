-- =====================================================================
-- 0008 · Sesiones con vencimiento, verificadas en el servidor
--
-- Un token (JWT) válido ya no basta. Para actuar como propietario o
-- trabajador, además:
--   1. la sesión debe seguir abierta (al cerrar sesión, un token robado
--      deja de servir de inmediato), y
--   2. no puede tener más de 12 horas.
-- =====================================================================

create or replace function public.sesion_vigente()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions s
     where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
       and s.user_id = (select auth.uid())
       and s.created_at > now() - interval '12 hours'
       and (s.not_after is null or s.not_after > now())
  );
$$;

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
     and public.sesion_vigente();
$$;

create or replace function public.es_personal()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (exists (select 1 from public.admins   where user_id = (select auth.uid()))
       or exists (select 1 from public.personal where user_id = (select auth.uid())))
     and public.sesion_vigente();
$$;

revoke execute on function public.sesion_vigente() from public, anon, authenticated;
