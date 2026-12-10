import { supabase } from "./supabase";
import { marcarActividad, olvidarActividad } from "./actividad";
import type {
  Ajustes,
  Extra,
  Foto,
  NuevaReserva,
  Pase,
  Rango,
  Reserva,
  ReservaPublica,
} from "./types";

function db() {
  if (!supabase) throw new Error("La base de datos aún no está conectada.");
  return supabase;
}

function mensajeError(error: { message: string; code?: string }): Error {
  // P0001 = mensajes que escribimos nosotros en la base de datos.
  if (error.code === "P0001") return new Error(error.message);
  if (error.code === "23P01")
    return new Error("Esas fechas se cruzan con otra reserva activa.");
  console.error(error);
  return new Error("No pudimos completar la acción. Revisa tu conexión e intenta de nuevo.");
}

// ---------- Público ----------------------------------------------------

export async function cargarCatalogo() {
  const [ajustes, extras, fotos] = await Promise.all([
    db().from("ajustes").select("*").eq("id", 1).single(),
    db().from("extras").select("*").order("orden"),
    db().from("fotos").select("*").order("orden"),
  ]);
  if (ajustes.error) throw mensajeError(ajustes.error);
  if (extras.error) throw mensajeError(extras.error);
  if (fotos.error) throw mensajeError(fotos.error);
  return {
    ajustes: ajustes.data as Ajustes,
    extras: extras.data as Extra[],
    fotos: fotos.data as Foto[],
  };
}

export async function disponibilidad(): Promise<Rango[]> {
  const { data, error } = await db().rpc("disponibilidad");
  if (error) throw mensajeError(error);
  return (data ?? []) as Rango[];
}

export async function crearReserva(datos: NuevaReserva): Promise<ReservaPublica> {
  const { data, error } = await db().rpc("crear_reserva", { datos });
  if (error) throw mensajeError(error);
  return data as ReservaPublica;
}

export async function consultarReserva(
  codigo: string,
  telefono: string
): Promise<ReservaPublica | null> {
  const { data, error } = await db().rpc("consultar_reserva", {
    p_codigo: codigo,
    p_telefono: telefono,
  });
  if (error) throw mensajeError(error);
  return (data as ReservaPublica | null) ?? null;
}

export async function verificarQR(qr: string): Promise<Pase | null> {
  const { data, error } = await db().rpc("verificar_qr", { p_qr: qr });
  if (error) throw mensajeError(error);
  return (data as Pase | null) ?? null;
}

export async function verificarCodigo(codigo: string, telefono: string): Promise<Pase | null> {
  const { data, error } = await db().rpc("verificar_codigo", {
    p_codigo: codigo,
    p_telefono: telefono,
  });
  if (error) throw mensajeError(error);
  return (data as Pase | null) ?? null;
}

export type ResultadoCorreo = "enviado" | "ya_enviado" | "sin_configurar" | "error";

/** Pide al servidor el correo de la reserva. Nunca interrumpe el flujo. */
export async function enviarCorreo(token: string, reenviar = false): Promise<ResultadoCorreo> {
  try {
    const { data, error } = await db().functions.invoke("correo-reserva", {
      body: { token, reenviar },
    });
    return error ? "error" : ((data?.resultado as ResultadoCorreo) ?? "error");
  } catch {
    return "error";
  }
}

const TIPOS_COMPROBANTE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function subirComprobante(
  token: string,
  archivo: File
): Promise<ReservaPublica> {
  const ext = TIPOS_COMPROBANTE[archivo.type];
  if (!ext) throw new Error("Sube una foto (JPG, PNG, WebP) o un PDF.");
  if (archivo.size > 5 * 1024 * 1024)
    throw new Error("El archivo pesa más de 5 MB.");

  const ruta = `${token}/${Date.now()}.${ext}`;
  const subida = await db()
    .storage.from("comprobantes")
    .upload(ruta, archivo, { contentType: archivo.type });
  if (subida.error) throw mensajeError(subida.error);

  const { data, error } = await db().rpc("adjuntar_comprobante", {
    p_token: token,
    p_ruta: ruta,
  });
  if (error) throw mensajeError(error);
  return data as ReservaPublica;
}

// ---------- Propietario ------------------------------------------------

export async function iniciarSesion(email: string, password: string) {
  marcarActividad();
  const { error } = await db().auth.signInWithPassword({ email, password });
  if (error) throw new Error("Correo o contraseña incorrectos.");
}

export async function cerrarSesion() {
  olvidarActividad();
  await db().auth.signOut();
}

export async function soyAdmin(): Promise<boolean> {
  const { data, error } = await db().rpc("es_admin");
  if (error) throw mensajeError(error);
  return data === true;
}

export async function listarReservas(): Promise<Reserva[]> {
  await db().rpc("expirar_apartados");
  const { data, error } = await db()
    .from("reservas")
    .select("*")
    .order("entrada", { ascending: true });
  if (error) throw mensajeError(error);
  return data as Reserva[];
}

/** Solo devuelve datos si quien pregunta es el propietario. */
export async function reservaCompletaPorQR(qr: string): Promise<Reserva | null> {
  if (!(await db().auth.getSession()).data.session) return null;
  const { data } = await db().from("reservas").select("*").eq("qr", qr).maybeSingle();
  return (data as Reserva | null) ?? null;
}

export async function actualizarReserva(id: string, cambios: Partial<Reserva>) {
  const { error } = await db().from("reservas").update(cambios).eq("id", id);
  if (error) throw mensajeError(error);
}

export async function crearReservaManual(fila: Partial<Reserva>) {
  const { error } = await db().from("reservas").insert(fila);
  if (error) throw mensajeError(error);
}

export async function eliminarReserva(id: string) {
  const { error } = await db().from("reservas").delete().eq("id", id);
  if (error) throw mensajeError(error);
}

/** Enlace temporal (5 minutos) para ver un comprobante privado. */
export async function enlaceComprobante(ruta: string): Promise<string> {
  const { data, error } = await db()
    .storage.from("comprobantes")
    .createSignedUrl(ruta, 300);
  if (error) throw mensajeError(error);
  return data.signedUrl;
}

export async function guardarAjustes(ajustes: Ajustes) {
  const { error } = await db().from("ajustes").update(ajustes).eq("id", 1);
  if (error) throw mensajeError(error);
}

export type DatosPago = { instrucciones: string; correo_avisos: string; telefono_avisos: string };

export async function leerDatosPago(): Promise<DatosPago> {
  const { data, error } = await db()
    .from("datos_pago")
    .select("instrucciones, correo_avisos, telefono_avisos")
    .eq("id", 1)
    .single();
  if (error) throw mensajeError(error);
  return data as DatosPago;
}

export async function guardarDatosPago(datos: DatosPago) {
  const { error } = await db().from("datos_pago").update(datos).eq("id", 1);
  if (error) throw mensajeError(error);
}

export async function guardarExtra(extra: Extra) {
  const { error } = await db().from("extras").upsert(extra);
  if (error) throw mensajeError(error);
}

export async function eliminarExtra(id: string) {
  const { error } = await db().from("extras").delete().eq("id", id);
  if (error) throw mensajeError(error);
}

/** Reduce la foto en el navegador antes de subirla (máx. 1600 px). */
export async function comprimirImagen(archivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo);
  const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(bitmap.width * escala);
  lienzo.height = Math.round(bitmap.height * escala);
  lienzo.getContext("2d")!.drawImage(bitmap, 0, 0, lienzo.width, lienzo.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    lienzo.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("No se pudo procesar la foto."))),
      "image/jpeg",
      0.85
    )
  );
}

export async function subirFoto(archivo: File, categoria: string, orden: number) {
  const imagen = await comprimirImagen(archivo);
  const ruta = `${crypto.randomUUID()}.jpg`;
  const subida = await db()
    .storage.from("fotos")
    .upload(ruta, imagen, { contentType: "image/jpeg" });
  if (subida.error) throw mensajeError(subida.error);

  const { data } = db().storage.from("fotos").getPublicUrl(ruta);
  const { error } = await db().from("fotos").insert({
    url: data.publicUrl,
    storage_path: ruta,
    categoria,
    descripcion: archivo.name.replace(/\.[^.]+$/, ""),
    orden,
  });
  if (error) throw mensajeError(error);
}

export async function actualizarFoto(id: string, cambios: Partial<Foto>) {
  const { error } = await db().from("fotos").update(cambios).eq("id", id);
  if (error) throw mensajeError(error);
}

export async function eliminarFoto(foto: Foto) {
  if (foto.storage_path) {
    await db().storage.from("fotos").remove([foto.storage_path]);
  }
  const { error } = await db().from("fotos").delete().eq("id", foto.id);
  if (error) throw mensajeError(error);
}
