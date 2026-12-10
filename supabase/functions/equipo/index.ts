// Crea, cambia y elimina las cuentas de trabajadores y administradores.
//
// Seguridad:
//  - La llave maestra (service_role) vive solo aquí, nunca en la página.
//  - Cada petición se comprueba contra la base de datos con la sesión de
//    quien pide: debe ser administrador y la sesión debe seguir vigente.
//  - La cuenta del dueño no se puede tocar (y la base de datos tampoco deja).

import { createClient } from "npm:@supabase/supabase-js@2";
import { atender, type Puertas } from "./logica.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

/** Convierte un error de la base en una excepción. */
function exigir<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder({ ok: false }, 405);

  const autorizacion = req.headers.get("Authorization") ?? "";
  let pedido: unknown;
  try {
    const crudo = await req.text();
    if (crudo.length > 1000) return responder({ ok: false }, 413);
    pedido = JSON.parse(crudo);
  } catch {
    return responder({ ok: false, error: "Datos no válidos." }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const comoQuienPide = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: autorizacion } },
  });

  const puertas: Puertas = {
    async quienPide() {
      const [admin, dueno] = await Promise.all([
        comoQuienPide.rpc("es_admin"),
        comoQuienPide.rpc("es_dueno"),
      ]);
      if (admin.error || admin.data !== true) return null;
      return !dueno.error && dueno.data === true ? "dueno" : "administrador";
    },
    async cuentaPorCorreo(correo) {
      const filas = exigir(await db.rpc("cuenta_por_correo", { p_correo: correo }));
      return filas?.[0] ?? null;
    },
    async cuentaPorId(id) {
      const [admin, trabajador] = await Promise.all([
        db.from("admins").select("es_dueno").eq("user_id", id),
        db.from("personal").select("user_id").eq("user_id", id),
      ]);
      const filas = exigir(admin)!;
      return {
        es_dueno: filas.some((f) => f.es_dueno),
        es_admin: filas.length > 0,
        es_trabajador: exigir(trabajador)!.length > 0,
      };
    },
    async crearUsuario(correo, clave) {
      const { data, error } = await db.auth.admin.createUser({
        email: correo,
        password: clave,
        email_confirm: true, // puede entrar de una
      });
      if (error || !data.user) throw new Error(error?.message ?? "No se creó la cuenta.");
      return data.user.id;
    },
    async cambiarClave(id, clave) {
      const { error } = await db.auth.admin.updateUserById(id, {
        password: clave,
        email_confirm: true,
      });
      if (error) throw new Error(error.message);
    },
    async cerrarSesiones(id) {
      exigir(await db.rpc("cerrar_sesiones", { p_user: id }));
    },
    async borrarUsuario(id) {
      const { error } = await db.auth.admin.deleteUser(id);
      if (error) throw new Error(error.message);
    },
    async guardarPersona(id, rol, nombre, telefono) {
      const tabla = rol === "administrador" ? "admins" : "personal";
      exigir(await db.from(tabla).upsert({ user_id: id, nombre, telefono }));
    },
  };

  try {
    const { status, cuerpo } = await atender(pedido, puertas);
    return responder(cuerpo, status);
  } catch (e) {
    const detalle = e instanceof Error ? e.message : String(e);
    console.error("equipo:", detalle);
    // La única falla que la persona puede arreglar es una clave muy débil.
    const debil = /password/i.test(detalle);
    return responder(
      { ok: false, error: debil ? "Esa contraseña es muy débil. Usa una más larga." : "No se pudo completar. Intenta de nuevo." },
      debil ? 400 : 500
    );
  }
});
