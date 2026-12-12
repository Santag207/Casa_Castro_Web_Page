-- =====================================================================
-- 0013 · Menos puertas abiertas
--
-- Se cierra lo que ya no se usa y lo que solo necesita la propia base.
-- =====================================================================

-- El equipo se maneja con la función del servidor `equipo` desde la 0009.
revoke execute on function public.agregar_trabajador(text) from public, anon, authenticated;
revoke execute on function public.quitar_trabajador(uuid)  from public, anon, authenticated;

-- Solo las llaman los disparadores de la tabla `admins`.
revoke execute on function public.primer_admin_es_dueno() from public, anon, authenticated;
revoke execute on function public.proteger_dueno()        from public, anon, authenticated;

-- Que una tabla nueva no nazca abierta por descuido: se abre a propósito.
alter default privileges in schema public revoke all on tables from anon, authenticated;
