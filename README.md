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

Para un trabajador: crea su cuenta en Supabase (Authentication → Add user) y agrégalo en el
panel, en **Entrega y equipo**. No ve precios, pagos ni el panel. Ahí mismo editas la lista de revisión.

La cámara solo funciona en la página publicada (`https`) o en `localhost`.

## Publicar la página

1. Súbela a Vercel o Netlify (ya incluye `vercel.json`, `_headers` y `_redirects` con las cabeceras de seguridad).
2. En el hosting agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (los de tu `.env.local`).
3. Entra a `/admin` → **Precios y pagos** y escribe la dirección publicada en
   **Dirección de tu página en internet**. Sin eso, el QR del correo no abre desde un celular.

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

Las migraciones de `supabase/migrations` se aplican en orden. La función de correo está en
`supabase/functions/correo-reserva`.

Para dar permiso de propietario a otra cuenta (créala antes en Authentication → Users):

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'correo@ejemplo.com';
```

## Dónde está cada cosa

- `src/pages` — pantallas (`admin/` es el panel)
- `src/styles` — diseño y animaciones
- `src/data` — textos de la casa y valores de respaldo
- `public/images` — fotos · `public/logo.svg` — logo
