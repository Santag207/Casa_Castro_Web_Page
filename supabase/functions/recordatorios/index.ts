// Recordatorios al propietario y a su equipo, por correo y por WhatsApp.
//
// Lo llaman:
//  - una tarea diaria de la base de datos (con la llave interna), o
//  - el propietario desde su panel, con "Enviar ahora".
// Nadie más. Los destinatarios y el contenido salen de la base de datos.
//
// Secretos (Supabase → Edge Functions → Secrets). Lo que no esté, no se envía:
//   GMAIL_USER, GMAIL_APP_PASSWORD          correo
//   WHATSAPP_TOKEN, WHATSAPP_PHONE_ID       WhatsApp Business (Meta Cloud API)
//   WHATSAPP_PLANTILLA                      plantilla aprobada, con una variable
//                                           (por defecto "recordatorio_casa")

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@10.6.6";
import { armarAviso, type Aviso } from "./mensajes.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const CORREO = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const TELEFONO = /^[0-9]{10,15}$/;

const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

type Destino = { dueno: boolean; correo: string; telefono: string };
type Resultado = "enviado" | "nada" | "sin_configurar" | "sin_destino" | "error";

/** Compara sin dar pistas por el tiempo que tarda. */
function iguales(a: string, b: string) {
  if (a.length !== b.length) return false;
  let distinto = 0;
  for (let i = 0; i < a.length; i++) distinto |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return distinto === 0;
}

async function destinos(db: SupabaseClient): Promise<Destino[]> {
  const [{ data: pago }, { data: admins }, { data: equipo }] = await Promise.all([
    db.from("datos_pago").select("correo_avisos, telefono_avisos").eq("id", 1).single(),
    db.from("admins").select("user_id, es_dueno, telefono, avisos").limit(10),
    db.from("personal").select("user_id, telefono").eq("avisos", true).limit(30),
  ]);
  const correoDe = async (id: string) => (await db.auth.admin.getUserById(id)).data.user?.email ?? "";

  const lista: Destino[] = [];
  for (const a of admins ?? []) {
    if (a.es_dueno) {
      // El dueño elige en el panel dónde recibir; si no, a su cuenta.
      const escrito: string = pago?.correo_avisos ?? "";
      lista.push({
        dueno: true,
        correo: CORREO.test(escrito) ? escrito : await correoDe(a.user_id),
        telefono: pago?.telefono_avisos || a.telefono,
      });
    } else if (a.avisos) {
      // Un administrador de respaldo recibe lo mismo que el dueño.
      lista.push({ dueno: true, correo: await correoDe(a.user_id), telefono: a.telefono });
    }
  }

  for (const t of equipo ?? []) {
    lista.push({ dueno: false, correo: await correoDe(t.user_id), telefono: t.telefono });
  }
  return lista;
}

/** Manda por un canal a cada quien, sin repetir el recordatorio del día. */
async function repartir(
  db: SupabaseClient,
  canal: "correo" | "whatsapp",
  hoy: string,
  lista: { destino: string; aviso: Aviso }[],
  manual: boolean,
  enviar: (destino: string, aviso: Aviso) => Promise<unknown>
): Promise<Resultado> {
  if (!lista.length) return "sin_destino";
  let enviados = 0;
  let fallos = 0;
  for (const { destino, aviso } of lista) {
    if (!manual) {
      if (!aviso.urgente) continue;
      const { error } = await db.from("avisos_enviados").insert({ fecha: hoy, canal, destino });
      if (error) continue; // ya se le escribió hoy
    }
    try {
      await enviar(destino, aviso);
      enviados++;
    } catch (e) {
      fallos++;
      console.error(`No salió el ${canal}:`, e instanceof Error ? e.message : e);
      if (!manual) await db.from("avisos_enviados").delete().match({ fecha: hoy, canal, destino });
    }
  }
  return fallos ? "error" : enviados ? "enviado" : "nada";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder({ ok: false }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // ¿Quién llama?
  let manual = false;
  const llave = req.headers.get("x-llave") ?? "";
  const { data: interna } = await db.from("llave_interna").select("valor").eq("id", 1).single();
  if (!llave || !interna?.valor || !iguales(llave, interna.valor)) {
    const comoQuienPide = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false },
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: esDueno } = await comoQuienPide.rpc("es_admin");
    if (esDueno !== true) return responder({ ok: false }, 403);
    manual = true;
  }

  try {
    const { data: resumen, error } = await db.rpc("resumen_avisos");
    if (error) throw new Error(error.message);
    const paraDueno = armarAviso(resumen, true);
    const paraEquipo = armarAviso(resumen, false);
    const todos = await destinos(db);
    const avisoDe = (d: Destino) => (d.dueno ? paraDueno : paraEquipo);

    // ---------- Correo ----------
    let correo: Resultado = "sin_configurar";
    const usuario = Deno.env.get("GMAIL_USER");
    const clave = Deno.env.get("GMAIL_APP_PASSWORD")?.replace(/\s/g, "");
    if (usuario && clave) {
      const transporte = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: usuario, pass: clave },
      });
      correo = await repartir(
        db, "correo", resumen.hoy,
        todos.filter((d) => CORREO.test(d.correo)).map((d) => ({ destino: d.correo, aviso: avisoDe(d) })),
        manual,
        (destino, aviso) =>
          // Solo texto: nada de lo que escriben los huéspedes se interpreta.
          transporte.sendMail({
            from: { name: "Casa Castro Carrero", address: usuario },
            to: destino,
            subject: aviso.asunto,
            text: aviso.texto,
          })
      );
    }

    // ---------- WhatsApp ----------
    let whatsapp: Resultado = "sin_configurar";
    const token = Deno.env.get("WHATSAPP_TOKEN");
    const numero = Deno.env.get("WHATSAPP_PHONE_ID");
    if (token && numero) {
      const plantilla = Deno.env.get("WHATSAPP_PLANTILLA") || "recordatorio_casa";
      whatsapp = await repartir(
        db, "whatsapp", resumen.hoy,
        todos.filter((d) => TELEFONO.test(d.telefono)).map((d) => ({ destino: d.telefono, aviso: avisoDe(d) })),
        manual,
        async (destino, aviso) => {
          const r = await fetch(`https://graph.facebook.com/v23.0/${encodeURIComponent(numero)}/messages`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: destino,
              type: "template",
              template: {
                name: plantilla,
                language: { code: "es" },
                components: [{ type: "body", parameters: [{ type: "text", text: aviso.unaLinea }] }],
              },
            }),
          });
          if (!r.ok) throw new Error(`Meta respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
        }
      );
    }

    return responder({ ok: true, correo, whatsapp });
  } catch (e) {
    console.error("recordatorios:", e instanceof Error ? e.message : e);
    return responder({ ok: false }, 500);
  }
});
