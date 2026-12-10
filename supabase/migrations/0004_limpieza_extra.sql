-- El aseo normal ya se cobra en cada reserva. Este extra pasa a ser una
-- limpieza adicional y opcional, para no confundirlo con ese aseo.
update public.extras
   set nombre      = 'Limpieza extra',
       descripcion = 'Opcional: para el asador, cosas demasiado sucias o lo que no cubre el aseo normal.'
 where id = 'limpieza-extra';
