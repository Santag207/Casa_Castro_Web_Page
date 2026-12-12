# Casa Castro Carrero

Página de la casa vacacional en Melgar: apartado de fechas, correo con comprobante en PDF
y código QR, verificación de reservas, entrega de la casa y panel del propietario.

```
npm install
npm run dev
```

## Activar los correos (una sola vez)

El correo sale desde una cuenta de Gmail de la casa.

1. En esa cuenta de Google activa la **verificación en dos pasos**.
2. Crea una **contraseña de aplicación** en https://myaccount.google.com/apppasswords
3. En Supabase → **Edge Functions → Secrets** agrega:

   | Nombre | Valor |
   |---|---|
   | `GMAIL_USER` | el correo de Gmail |
   | `GMAIL_APP_PASSWORD` | las 16 letras de la contraseña de aplicación |

Nunca escribas esas claves en el código.

Al apartar, el huésped recibe el comprobante en PDF y a ti te llega un aviso con el mismo PDF,
al correo con el que entras al panel (puedes poner otro en **Precios y pagos**).

## Entregar y recibir la casa (`/entrega`)

1. Escanea el QR del huésped, o escribe su código.
2. La pantalla dice si **puede ingresar**, cuánto falta por cobrar y cuántas personas son.
3. **Check-in:** personas, saldo, depósito, lista de revisión y fotos (opcionales).
4. **Check-out:** lista de revisión, fotos obligatorias, descuento por daños y depósito.

La cámara solo funciona en la página publicada (`https`) o en `localhost`.

## El equipo (`/admin` → Entrega y equipo)

Se crean ahí mismo, con correo y contraseña, y pueden entrar de una.

| Rol | Entra a | Puede | Quién lo crea o elimina |
|---|---|---|---|
| **Dueño** | todo | todo | es uno solo y **no se puede eliminar** |
| **Administrador** | `/admin` y `/entrega` | todo el panel y manejar trabajadores | solo el dueño |
| **Trabajador** | `/entrega` | ver reservas, check-in y check-out | dueño o administrador |

Ahí mismo se edita la lista de revisión.

## La app en el celular (dueño y trabajadores)

No se descarga de ninguna tienda. Abre `tu-pagina.com/app`, entra con tu cuenta y baja hasta
**Instala la app**:

- **Android:** toca **Instalar app**.
- **iPhone:** en Safari, **Compartir → Agregar a inicio**.

Los huéspedes no ven esta opción. Por seguridad, la app pide la contraseña de nuevo cuando la sesión vence.

## Recordatorios

Cada mañana a las 7 se avisa de llegadas y salidas al dueño, administradores y trabajadores
(a dueño y administradores, además, de los pagos por revisar). Solo se envía si hay algo.

- **Correo:** funciona al activar Gmail (arriba).
- **WhatsApp a mano:** en el panel, "Enviarle las fechas" abre WhatsApp con el mensaje listo.
- **WhatsApp automático:** requiere una cuenta de WhatsApp Business en Meta (Cloud API) con una
  plantilla aprobada de una variable. En **Edge Functions → Secrets** agrega `WHATSAPP_TOKEN`,
  `WHATSAPP_PHONE_ID` y, si la plantilla no se llama `recordatorio_casa`, `WHATSAPP_PLANTILLA`.

## Publicar la página

Vercel publica sola cada cambio de `main`. En el proyecto deben estar `VITE_SUPABASE_URL` y
`VITE_SUPABASE_ANON_KEY`. Las rutas y las cabeceras de seguridad están en `vercel.json`.

En `/admin` → **Precios y pagos** escribe la dirección publicada en **Dirección de tu página en
internet**. Sin eso, el QR del correo no abre desde un celular.

## Google, Maps y Airbnb

Todo lo que hay que hacer, con la ficha de Airbnb lista para copiar, está en
[docs/guia-google-maps-airbnb.md](docs/guia-google-maps-airbnb.md).

## Calendarios de Airbnb y Booking

`/admin` → **Calendario** → **Airbnb y Booking**. La función `calendario` publica un `.ics` con las
fechas ocupadas y lee los de ellos cada 30 minutos (migraciones 0014 y 0015).

## Google

Al publicar, `scripts/prerender.mjs` escribe el HTML de cada página con su contenido, título y
descripción (`src/data/seo.ts`), más `sitemap.xml` y `robots.txt`. El panel, la entrega y las
reservas llevan `noindex`. Los espacios sin foto entran al sitemap cuando tengan la suya.

1. En https://search.google.com/search-console agrega la página y verifícala.
2. En **Sitemaps** envía `sitemap.xml`.
3. No crees un Perfil de Negocio: Google no admite casas vacacionales (ver la guía).

**Dominio propio:** conéctalo en Vercel (Settings → Domains) y vuelve a publicar: la dirección que
ve Google cambia sola. Si agregas una página nueva, anótala en `src/data/seo.ts` y en `vercel.json`.

## Cómo funciona una reserva

1. La persona elige fechas y deja sus datos. Las fechas quedan apartadas (24 horas por defecto).
2. Recibe un **código** y un **QR**, en pantalla y por correo.
3. Paga el anticipo y sube el comprobante.
4. En `/admin` apruebas el pago. Le llega el correo de confirmación.
5. Al llegar, escaneas su QR (con tu sesión abierta) y tocas **Registrar llegada**.

## Verificar una reserva

En `/verificar` con el código y el celular, o escaneando el QR. La reserva pasa cuatro filtros:
código auténtico, identidad, pago y fechas.

## Seguridad

- El público no puede leer ni modificar reservas; todo pasa por funciones que validan los datos.
- El precio lo calcula el servidor.
- 5 intentos fallidos de verificación bloquean al visitante 15 minutos.
- Las sesiones vencen a las 12 horas (lo exige el servidor) y se cierran por inactividad:
  30 minutos en el panel, 4 horas en la entrega.
- Límites contra apartados falsos: 3 pendientes por visitante, 10 por hora, 15 noches por reserva.
- Recomendado en Supabase → **Authentication → Sign In / Providers**: desactivar *Allow new users to sign up*.

## Base de datos

Las migraciones de `supabase/migrations` se aplican en orden. Las funciones del servidor están en
`supabase/functions`: `correo-reserva`, `equipo` y `recordatorios` (las tres se publican sin
"Verify JWT", porque cada una comprueba por su cuenta quién llama).

Solo en una instalación nueva: crea tu cuenta en Authentication → Users y hazla dueña con:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'correo@ejemplo.com';
```

## Dónde está cada cosa

- `src/pages` — pantallas (`admin/` es el panel)
- `src/styles` — diseño y animaciones
- `src/data` — textos de la casa y valores de respaldo
- `public/images` — fotos · `public/logo.svg` — logo
