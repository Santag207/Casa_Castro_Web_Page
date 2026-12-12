-- =====================================================================
-- 0012 · Aseo general $80.000 y limpieza del BBQ $20.000
--
--  · El aseo general ya incluido en cada reserva vale lo mismo para todos
--    los grupos.
--  · La limpieza extra (asador y lo que quede muy sucio) se suma: +$20.000.
-- Los precios se pueden cambiar cuando quieras en el panel (Precios y pagos).
-- =====================================================================

update public.ajustes
   set aseo_normal = 80000,
       aseo_grupo_grande = 80000
 where id = 1;

update public.extras
   set precio = 20000,
       descripcion = 'Opcional: limpieza del asador (BBQ) y de lo que quede muy sucio. Se suma al aseo general.'
 where id = 'limpieza-extra';
