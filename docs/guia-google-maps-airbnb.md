# Google, Maps y Airbnb: qué está listo y qué te toca

Revisado el 12 de diciembre de 2026. Las reglas cambian: confirma las fechas y cobros antes de actuar.

## 1. Antes de anunciar en cualquier parte (lo más importante)

| Requisito | Qué es | Dónde |
|---|---|---|
| **RNT** (Registro Nacional de Turismo) | Obligatorio para alojar turistas en Colombia. La inscripción no tiene costo y se renueva cada año, entre enero y marzo. | Cámara de Comercio / [rnt.confecamaras.co](https://rnt.confecamaras.co) |
| **Permiso del condominio** | El reglamento de propiedad horizontal de Colinas de Maranta debe **autorizar expresamente** la vivienda turística. Pídele al administrador el reglamento o una certificación. | Administración del condominio |
| **Huéspedes extranjeros** | Migración Colombia pide reportar su llegada y salida (SIRE). | [migracioncolombia.gov.co](https://www.migracioncolombia.gov.co) |

El Ministerio de Comercio tiene un proyecto de decreto para exigir el número RNT visible en cada anuncio y
retirar los que no lo tengan ([proyecto](https://www.mincit.gov.co/normatividad/proyectos-de-normatividad/proyectos-de-decreto-2026/01-07-2026-mj-pd-rnt.aspx)).
No encontré que ya esté aprobado. Cuando tengas el RNT, escríbelo en **Panel → Precios y pagos → Datos de la casa** y sale solo en la página.

## 2. Google (búsqueda)

Ya está listo en la página: texto y título propios por página, mapa del sitio con fotos, ficha de datos para
alojamiento vacacional y dirección oficial. Lo tuyo:

1. Entra a [Search Console](https://search.google.com/search-console) → **Agregar propiedad** →
   **Prefijo de la URL** → `https://casa-castro-web-page.vercel.app`
2. Elige verificar con **Etiqueta HTML**. Google te da algo así:
   `<meta name="google-site-verification" content="CODIGO" />`
3. En Vercel → **Settings → Environment Variables** crea `GOOGLE_SITE_VERIFICATION` con solo el `CODIGO`
   y vuelve a publicar (**Deployments → ⋯ → Redeploy**). O mándame el código.
4. En Search Console toca **Verificar**, y en **Sitemaps** envía `sitemap.xml`.
5. En **Inspección de URLs** pega la portada y toca **Solicitar indexación**.

**Si compras un dominio** (ayuda a posicionar): conéctalo en Vercel → Settings → Domains, vuelve a publicar,
cambia la dirección en el panel (Precios y pagos) y repite los pasos con la dirección nueva. La página se
adapta sola.

Google tarda de días a semanas en mostrar una página nueva y ningún puesto está garantizado.

## 3. Google Maps

**No crees un Perfil de Negocio para la casa.** Las reglas de Google excluyen las
[propiedades en alquiler o venta, como las casas vacacionales](https://support.google.com/business/answer/13763036?hl=es):
pueden suspenderlo. (Antes te recomendé crearlo: estaba equivocado.)

Las formas correctas de aparecer:
- Google muestra alquileres vacacionales en Maps y en Google Viajes a través de **socios de conectividad**
  (programas que administran reservas y son pagos). Google no acepta dueños particulares directamente.
- El mapa de la página muestra el condominio. Para que el huésped llegue a la casa exacta, comparte por
  WhatsApp tu ubicación desde la puerta, o mándame el enlace y lo pongo en el botón **Abrir en Google Maps**.

## 4. Airbnb

No puedo crear la cuenta ni publicar por ti: Airbnb pide tu identidad, aceptar sus condiciones y tus datos
de cobro. Todo lo demás está aquí.

### Pasos
1. [airbnb.com.co/host/homes](https://www.airbnb.com.co/host/homes) → **Pon tu casa en Airbnb**.
2. Tipo: **Casa** · **Alojamiento entero**.
3. Copia la ficha de abajo, sube las fotos y pon el precio.
4. Conecta el calendario (sección 5) **antes** de activar el anuncio.

### Ficha para copiar

**Título** (48 de 50 letras):
> Casa en Melgar con piscina privada, 17 huéspedes

**Descripción corta:**
> Casa completa y cerrada en Melgar, solo para tu grupo. Piscina privada, zona BBQ con mesas bajo techo,
> cocina equipada, sala y 4 habitaciones con aire acondicionado. Casa principal y anexo independiente:
> ideal para familias y grupos grandes. Está en el Condominio Colinas de Maranta, vía Melgar a Carmen de Apicalá.

**El espacio:**
> • Casa principal: 3 habitaciones (1 cama doble y 5 camarotes). La habitación principal tiene baño propio
> y hay un baño comunal.
> • Anexo: 1 habitación independiente (1 cama doble, 1 camarote y 1 cama sencilla), con baño y acceso
> directo a la piscina.
> • Exterior: piscina privada, baño de piscina, asador de ladrillo, kiosko, sillas asoleadoras, jardín y
> parqueadero privado.
> • En total: 15 camas y 4 baños.

**Acceso de huéspedes:**
> Toda la propiedad es de uso exclusivo del grupo: casa principal, anexo, piscina, BBQ, jardín y parqueadero.

**Otras cosas:**
> El aseo general no incluye lavar loza ni ollas. La limpieza del asador es un cobro aparte y opcional.
> Se piden los datos de todos los huéspedes antes de llegar.

**Capacidad:** 17 huéspedes (si Airbnb no deja elegir 17, pon la opción más alta y acláralo) ·
4 habitaciones · 15 camas · 4 baños.

**Comodidades:** piscina privada, aire acondicionado, wifi, cocina, refrigerador, estufa, utensilios,
parrilla, comedor exterior, lavadora, televisor, estacionamiento gratuito, patio o balcón, ropa de cama,
toallas.

**Reglas que debes decidir tú:** fiestas o eventos, mascotas, fumar, horario de silencio, hora de llegada y
de salida. Escribe las horas también en el panel.

No pongas en Airbnb tu teléfono, tu página ni otros enlaces: sus reglas lo prohíben.

### Precio
Desde 2026 Airbnb descuenta al anfitrión cerca del 15,5 % ([explicación no oficial](https://www.hostfully.com/blog/airbnb-host-fees/);
confírmalo en tu cuenta). Para recibir lo mismo que en tu página:

| Concepto | En tu página | Sugerido en Airbnb |
|---|---|---|
| Noche, hasta 12 personas | $800.000 | $947.000 |
| Persona adicional, por noche | $40.000 | $47.500 |
| Aseo | $80.000 | $95.000 |

Airbnb limita cobrar depósitos por fuera de su plataforma: revisa su política antes de pedirlo.

### Fotos (están en `public/images/`)
1. `home/hero.jpg` (portada) · 2. `gallery/2-piscina.jpg` · 3. `amenities/bbq.jpg` · 4. `gallery/3-sala.jpg` ·
5. `gallery/4-cocina.jpg` · 6. `gallery/5-habitacion.jpg` · 7. `rooms/seccion-2.jpg` · 8. `tour/habitacion.jpg` ·
9. `gallery/7-jardin.jpg` · 10. `gallery/1-fachada.jpg` · 11. `amenities/casa-cerrada.jpg`

**Faltan y hacen diferencia:** los 4 baños, las 3 habitaciones de la casa principal, parqueadero, kiosko y
sillas asoleadoras. Tómalas de día, en horizontal y con las luces prendidas. Para la página, guárdalas como
dice `public/images/espacios/README.md`.

## 5. Conectar el calendario con Airbnb y Booking

En **Panel → Calendario → Airbnb y Booking**:

1. Toca **Conectar Airbnb**.
2. **Copia** el enlace de la casa y pégalo en Airbnb: **Calendario → Disponibilidad → Conectar con otro sitio web**
   (o "Sincronizar calendarios") → importar.
3. En el mismo lugar de Airbnb copia **su** enlace para exportar, pégalo en el panel y toca **Conectar**.

Haz lo mismo con Booking si publicas allí.

- La página lee sus calendarios cada 30 minutos. Ellos leen el tuyo cada varias horas, así que dos personas
  podrían reservar el mismo día en ese rato. Si pasa, el panel te muestra **Reserva doble**.
- Nuestro enlace solo dice "Ocupado" y las fechas; nunca nombres ni teléfonos. Aun así, no lo publiques.
- Si cancelan en una plataforma y las fechas siguen bloqueadas, revisa el calendario de la otra.
