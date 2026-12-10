// Envía los correos de una reserva, con el comprobante en PDF y el código QR:
//  - al huésped, al apartar y al confirmarse;
//  - al propietario, cuando entra una reserva nueva.
//
// Seguridad:
//  - Solo se puede pedir conociendo la llave secreta de la reserva.
//  - Los destinatarios y el contenido salen de la base de datos, nunca de la petición.
//  - Cada correo se envía una sola vez; solo el propietario puede reenviarlo.
//
// Secretos necesarios (Supabase → Edge Functions → Secrets):
//   GMAIL_USER          cuenta de Gmail de la casa
//   GMAIL_APP_PASSWORD  "contraseña de aplicación" de esa cuenta

import { Buffer } from "node:buffer";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@10.6.6";
import QRCode from "npm:qrcode@1.5.4";
import { construirAviso, construirCorreo } from "./plantilla.ts";
import { construirPDF } from "./pdf.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CORREO = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

const responder = (resultado: string, status = 200) =>
  new Response(JSON.stringify({ resultado }), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

/** Marca el correo como enviado antes de mandarlo, para no duplicarlo.
    Si el envío falla, quita la marca para poder reintentar. */
async function unaSolaVez(
  db: SupabaseClient,
  id: string,
  columna: string,
  forzar: boolean,
  enviar: () => Promise<unknown>
): Promise<"enviado" | "ya_enviado" | "error"> {
  let marca = db.from("reservas").update({ [columna]: new Date().toISOString() }).eq("id", id);
  if (!forzar) marca = marca.is(columna, null);
  const { data, error } = await marca.select("id");
  if (error) {
    console.error("No se pudo marcar el correo:", error.message);
    return "error";
  }
  if (!data?.length) return "ya_enviado";
  try {
    await enviar();
    return "enviado";
  } catch (e) {
    console.error("No se pudo enviar el correo:", e instanceof Error ? e.message : e);
    await db.from("reservas").update({ [columna]: null }).eq("id", id);
    return "error";
  }
}

/** El correo que escribió el propietario en el panel; si no, el de su cuenta. */
async function correosDelDueno(db: SupabaseClient, escrito: string): Promise<string[]> {
  if (CORREO.test(escrito)) return [escrito];
  const { data: admins } = await db.from("admins").select("user_id").limit(5);
  const correos: string[] = [];
  for (const a of admins ?? []) {
    const { data } = await db.auth.admin.getUserById(a.user_id);
    if (data.user?.email) correos.push(data.user.email);
  }
  return correos;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder("error", 405);

  let cuerpo: { token?: unknown; reenviar?: unknown };
  try {
    const texto = await req.text();
    if (texto.length > 500) return responder("error", 413);
    cuerpo = JSON.parse(texto);
  } catch {
    return responder("error", 400);
  }
  const token = String(cuerpo?.token ?? "");
  if (!UUID.test(token)) return responder("error", 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const { data: r, error } = await db.from("reservas").select("*").eq("token", token).maybeSingle();
  if (error) {
    console.error("No se pudo leer la reserva:", error.message);
    return responder("error", 500);
  }
  if (!r || !CORREO.test(r.email)) return responder("error", 404);

  const tipo =
    r.estado === "confirmada"
      ? "confirmacion"
      : r.estado === "pendiente" || r.estado === "en_revision"
        ? "apartado"
        : null;
  if (!tipo) return responder("error", 409);

  const usuario = Deno.env.get("GMAIL_USER");
  const clave = Deno.env.get("GMAIL_APP_PASSWORD")?.replace(/\s/g, "");
  if (!usuario || !clave) return responder("sin_configurar");

  // Reenviar solo lo puede pedir el propietario con su sesión.
  let reenviar = false;
  if (cuerpo.reenviar === true) {
    const comoUsuario = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false },
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: esDueno } = await comoUsuario.rpc("es_admin");
    reenviar = esDueno === true;
  }

  try {
    const [{ data: ajustes }, { data: pago }] = await Promise.all([
      db.from("ajustes").select("telefono_whatsapp, url_sitio").eq("id", 1).single(),
      db.from("datos_pago").select("instrucciones, correo_avisos").eq("id", 1).single(),
    ]);
    const sitio: string = ajustes?.url_sitio ?? "";
    const enlace = sitio ? `${sitio}/verificar/${r.qr}` : "";

    const imagenQR: string = await QRCode.toDataURL(enlace || r.codigo, {
      width: 480,
      margin: 2,
      color: { dark: "#073f58", light: "#ffffff" },
    });
    const qrBase64 = imagenQR.split(",")[1];

    const datos = {
      tipo: tipo as "apartado" | "confirmacion",
      codigo: r.codigo,
      nombre: r.nombre,
      entrada: r.entrada,
      salida: r.salida,
      adultos: r.adultos,
      ninos: r.ninos,
      ninos_menores: r.ninos_menores,
      seccion: r.seccion,
      extras: r.desglose?.extras ?? [],
      total: r.total,
      anticipo: r.anticipo,
      pagado: r.pagado,
      deposito: r.deposito,
      vence_en: r.estado === "pendiente" ? r.vence_en : null,
      instrucciones_pago: pago?.instrucciones ?? "",
      whatsapp: ajustes?.telefono_whatsapp ?? "",
      enlace,
      logo: sitio.startsWith("https://") ? `${sitio}/apple-touch-icon.png` : "",
      telefono: r.telefono,
      email: r.email,
      mensaje: r.mensaje,
      desglose: r.desglose ?? {},
    };

    const pdf = {
      filename: `Reserva-${r.codigo}.pdf`,
      content: Buffer.from(await construirPDF(datos, qrBase64)),
      contentType: "application/pdf",
    };

    const transporte = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: usuario, pass: clave },
    });
    const de = { name: "Casa Castro Carrero", address: usuario };

    const columna = tipo === "confirmacion" ? "correo_confirmacion_en" : "correo_apartado_en";
    const alHuesped = await unaSolaVez(db, r.id, columna, reenviar, () => {
      const correo = construirCorreo(datos);
      return transporte.sendMail({
        from: de,
        to: r.email,
        subject: correo.asunto,
        html: correo.html,
        text: correo.text,
        attachments: [
          { filename: `QR-${r.codigo}.png`, content: qrBase64, encoding: "base64", cid: "qr" },
          pdf,
        ],
      });
    });

    // Al propietario se le avisa de cada reserva nueva.
    if (tipo === "apartado") {
      const destinos = await correosDelDueno(db, pago?.correo_avisos ?? "");
      if (destinos.length) {
        await unaSolaVez(db, r.id, "correo_dueno_en", reenviar, () => {
          const aviso = construirAviso(datos, sitio ? `${sitio}/admin` : "");
          return transporte.sendMail({
            from: de,
            to: destinos,
            replyTo: r.email,
            subject: aviso.asunto,
            html: aviso.html,
            text: aviso.text,
            attachments: [pdf],
          });
        });
      }
    }

    return responder(alHuesped, alHuesped === "error" ? 502 : 200);
  } catch (e) {
    console.error("No se pudo preparar el correo:", e instanceof Error ? e.message : e);
    return responder("error", 500);
  }
});
