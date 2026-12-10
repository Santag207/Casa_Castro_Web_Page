// Reglas para crear, cambiar y eliminar cuentas del equipo.
// No depende de Deno ni de Supabase, para poder probarla por separado.
//
//  · El dueño no se puede eliminar ni cambiar desde aquí. Nunca.
//  · Solo el dueño maneja administradores.
//  · Un administrador puede manejar trabajadores.

export type Cuenta = { es_dueno: boolean; es_admin: boolean; es_trabajador: boolean };

export type Rol = "administrador" | "trabajador";

export type Puertas = {
  /** Quién pide, con la sesión vigente. `null` si no puede manejar el equipo. */
  quienPide(): Promise<"dueno" | "administrador" | null>;
  cuentaPorCorreo(correo: string): Promise<(Cuenta & { id: string }) | null>;
  cuentaPorId(id: string): Promise<Cuenta>;
  crearUsuario(correo: string, clave: string): Promise<string>;
  cambiarClave(id: string, clave: string): Promise<void>;
  cerrarSesiones(id: string): Promise<void>;
  borrarUsuario(id: string): Promise<void>;
  guardarPersona(id: string, rol: Rol, nombre: string, telefono: string): Promise<void>;
};

export type Respuesta = { status: number; cuerpo: { ok: boolean; error?: string } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CORREO = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

const bien: Respuesta = { status: 200, cuerpo: { ok: true } };
const mal = (error: string, status = 400): Respuesta => ({ status, cuerpo: { ok: false, error } });

function revisarClave(clave: string, correo = ""): string {
  if (clave.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
  if (clave.length > 72) return "La contraseña es demasiado larga.";
  if (!/[a-z]/i.test(clave) || !/\d/.test(clave)) return "La contraseña debe tener letras y números.";
  if (correo && clave.toLowerCase() === correo) return "La contraseña no puede ser el correo.";
  return "";
}

const texto = (v: unknown) => (typeof v === "string" ? v : "");

export async function atender(pedido: unknown, p: Puertas): Promise<Respuesta> {
  // Antes que nada: quién pide. A los demás no se les revela nada.
  const quien = await p.quienPide();
  if (!quien) return mal("No tienes permiso para hacer esto. Vuelve a entrar.", 403);

  if (typeof pedido !== "object" || pedido === null) return mal("Datos no válidos.");
  const d = pedido as Record<string, unknown>;

  if (d.accion === "crear") {
    const rol = d.rol ?? "trabajador";
    const correo = texto(d.correo).trim().toLowerCase();
    const clave = texto(d.clave);
    const nombre = texto(d.nombre).trim();
    const telefono = texto(d.telefono);

    if (rol !== "trabajador" && rol !== "administrador") return mal("Datos no válidos.");
    if (rol === "administrador" && quien !== "dueno") {
      return mal("Solo el dueño puede crear administradores.", 403);
    }
    if (correo.length > 120 || !CORREO.test(correo)) return mal("Revisa el correo.");
    if (!nombre || nombre.length > 60) return mal("Escribe el nombre (máximo 60 letras).");
    if (!/^([0-9]{10,15})?$/.test(telefono)) return mal("Revisa el número de WhatsApp.");
    const problema = revisarClave(clave, correo);
    if (problema) return mal(problema);

    const existente = await p.cuentaPorCorreo(correo);
    if (existente?.es_dueno) return mal("Ese es el correo del dueño.");
    if (existente?.es_admin) return mal("Esa persona ya es administradora.");
    if (existente?.es_trabajador) return mal("Esa persona ya está en el equipo. Elimínala para crearla de nuevo.");

    let id: string;
    if (existente) {
      // La cuenta existía sin permisos: se le pone la clave nueva y se cierra
      // lo que estuviera abierto, para que nadie más conserve acceso.
      await p.cambiarClave(existente.id, clave);
      await p.cerrarSesiones(existente.id);
      id = existente.id;
    } else {
      id = await p.crearUsuario(correo, clave);
    }

    try {
      await p.guardarPersona(id, rol, nombre, telefono);
    } catch (e) {
      if (!existente) await p.borrarUsuario(id);
      throw e;
    }
    return bien;
  }

  if (d.accion === "clave" || d.accion === "eliminar") {
    const id = texto(d.user_id);
    if (!UUID.test(id)) return mal("Datos no válidos.");
    const cuenta = await p.cuentaPorId(id);
    if (cuenta.es_dueno) return mal("La cuenta del dueño no se puede eliminar ni cambiar desde aquí.", 403);
    if (cuenta.es_admin && quien !== "dueno") return mal("Solo el dueño puede cambiar a un administrador.", 403);
    if (!cuenta.es_admin && !cuenta.es_trabajador) return mal("Esa persona no está en el equipo.", 404);

    if (d.accion === "eliminar") {
      await p.borrarUsuario(id);
      return bien;
    }
    const clave = texto(d.clave);
    const problema = revisarClave(clave);
    if (problema) return mal(problema);
    await p.cambiarClave(id, clave);
    await p.cerrarSesiones(id);
    return bien;
  }

  return mal("Datos no válidos.");
}
