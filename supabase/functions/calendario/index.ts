// Calendarios compartidos con Airbnb, Booking y otras.
//
//  GET  /calendario/<llave>.ics  → nuestras fechas ocupadas (para pegar allá).
//  POST {accion:"sincronizar"}   → lee los calendarios de allá.
//
// Seguridad:
//  - El enlace lleva una llave imposible de adivinar y solo muestra fechas.
//  - Sincronizar: solo la tarea programada (llave interna) o un administrador.
//  - Solo se leen direcciones de plataformas conocidas, también al redirigir.

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { armarICS, leerICS, urlPermitida } from "./ics.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
};

const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

function iguales(a: string, b: string) {
  if (a.length !== b.length) return false;
  let distinto = 0;
  for (let i = 0; i < a.length; i++) distinto |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return distinto === 0;
}

async function descargar(direccion: string): Promise<string> {
  let url = direccion;
  for (let salto = 0; salto < 4; salto++) {
    if (!urlPermitida(url)) throw new Error("Ese enlace no es de Airbnb, Booking u otra plataforma conocida.");
    const r = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
      headers: { "User-Agent": "Casa-Castro-Calendario/1.0", Accept: "text/calendar" },
    });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      url = new URL(r.headers.get("location")!, url).toString();
      continue;
    }
    if (!r.ok || !r.body) throw new Error(`La plataforma respondió ${r.status}. Copia de nuevo el enlace.`);
    // Máximo 1 MB: un calendario de una casa pesa mucho menos.
    const partes: Uint8Array[] = [];
    let total = 0;
    for await (const parte of r.body) {
      total += parte.length;
      if (total > 1_000_000) throw new Error("El calendario es demasiado grande.");
      partes.push(parte);
    }
    return await new Blob(partes).text();
  }
  throw new Error("El enlace redirige demasiadas veces.");
}

async function sincronizar(db: SupabaseClient) {
  const { data, error } = await db.from("calendarios").select("id, url").neq("url", "").limit(10);
  if (error) throw new Error(error.message);
  let bien = 0;
  let mal = 0;
  for (const c of data ?? []) {
    try {
      const eventos = leerICS(await descargar(c.url));
      const r = await db.rpc("sincronizar_calendario", { p_id: c.id, p_eventos: eventos });
      if (r.error) throw new Error(r.error.message);
      bien++;
    } catch (e) {
      mal++;
      const detalle = e instanceof Error ? e.message : String(e);
      console.error("calendario:", detalle);
      await db.from("calendarios")
        .update({ intento_en: new Date().toISOString(), error: detalle.slice(0, 200) })
        .eq("id", c.id);
    }
  }
  return { bien, mal };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const url = Deno.env.get("SUPABASE_URL")!;
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  if (req.method === "GET" || req.method === "HEAD") {
    const llave = /\/([0-9a-f]{64})\.ics$/.exec(new URL(req.url).pathname)?.[1];
    if (!llave) return new Response("No encontrado", { status: 404 });
    const { data, error } = await db.rpc("calendario_para", { p_llave: llave });
    if (error) return new Response("Error", { status: 500 });
    if (data === null) return new Response("No encontrado", { status: 404 });
    return new Response(armarICS(data), {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Disposition": 'inline; filename="casa-castro.ics"',
        "X-Robots-Tag": "noindex",
      },
    });
  }
  if (req.method !== "POST") return responder({ ok: false }, 405);

  // ¿Quién pide sincronizar?
  const llave = req.headers.get("x-llave") ?? "";
  const { data: interna } = await db.from("llave_interna").select("valor").eq("id", 1).single();
  if (!llave || !interna?.valor || !iguales(llave, interna.valor)) {
    const comoQuienPide = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false },
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: esAdmin } = await comoQuienPide.rpc("es_admin");
    if (esAdmin !== true) return responder({ ok: false }, 403);
  }

  try {
    return responder({ ok: true, ...(await sincronizar(db)) });
  } catch (e) {
    console.error("calendario:", e instanceof Error ? e.message : e);
    return responder({ ok: false }, 500);
  }
});
