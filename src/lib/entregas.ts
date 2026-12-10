/* Todo lo que usa el apartado de entrega de la casa. */
import { comprimirImagen } from "./api";
import { supabase } from "./supabase";
import type { Estado, ExtraElegido, Seccion } from "./types";

export type TipoEntrega = "checkin" | "checkout";

export type ItemRevision = { id: string; area: string; nombre: string; orden: number; activo: boolean };

export type PuntoRevisado = { area: string; nombre: string; ok: boolean; nota: string };

export type Entrega = {
  tipo: TipoEntrega;
  hecho_en: string;
  hecho_por_correo: string;
  personas: number;
  lista: PuntoRevisado[];
  fotos: string[];
  notas: string;
  saldo_recibido: number;
  deposito_recibido: number;
  descuento: number;
};

export type Ficha = {
  id: string;
  qr: string;
  codigo: string;
  estado: Estado;
  nombre: string;
  telefono: string;
  entrada: string;
  salida: string;
  noches: number;
  adultos: number;
  ninos: number;
  ninos_menores: number;
  seccion: Seccion;
  mensaje: string;
  extras: ExtraElegido[];
  total: number;
  pagado: number;
  deposito: number;
  llegada_en: string | null;
  salida_en: string | null;
  hoy: string;
  checkin: Entrega | null;
  checkout: Entrega | null;
};

export type Turno = {
  qr: string;
  codigo: string;
  nombre: string;
  estado: Estado;
  entrada: string;
  salida: string;
  personas: number;
  llegada_en: string | null;
  salida_en: string | null;
};

export type DatosEntrega = {
  personas: number;
  lista: PuntoRevisado[];
  fotos: string[];
  notas: string;
  saldo_recibido: number;
  deposito_recibido: number;
  descuento: number;
  deposito_devuelto: boolean;
};

export type Trabajador = { user_id: string; correo: string };

function db() {
  if (!supabase) throw new Error("La base de datos aún no está conectada.");
  return supabase;
}

function fallo(error: { message: string; code?: string }): Error {
  if (error.code === "P0001") return new Error(error.message);
  console.error(error);
  return new Error("No se pudo completar. Revisa tu conexión e intenta de nuevo.");
}

export async function soyPersonal(): Promise<boolean> {
  if (!supabase || !(await supabase.auth.getSession()).data.session) return false;
  const { data, error } = await db().rpc("es_personal");
  if (error) throw fallo(error);
  return data === true;
}

export async function tablero(): Promise<{ hoy: string; reservas: Turno[] }> {
  const { data, error } = await db().rpc("entrega_tablero");
  if (error) throw fallo(error);
  return data;
}

export async function buscarFicha(por: { qr: string } | { codigo: string }): Promise<Ficha | null> {
  const { data, error } = await db().rpc(
    "entrega_buscar",
    "qr" in por ? { p_qr: por.qr } : { p_codigo: por.codigo }
  );
  if (error) throw fallo(error);
  return (data as Ficha | null) ?? null;
}

export async function itemsRevision(incluirOcultos = false): Promise<ItemRevision[]> {
  let consulta = db().from("revision_items").select("*").order("orden");
  if (!incluirOcultos) consulta = consulta.eq("activo", true);
  const { data, error } = await consulta;
  if (error) throw fallo(error);
  return data as ItemRevision[];
}

export async function subirFotoEntrega(reservaId: string, tipo: TipoEntrega, archivo: File): Promise<string> {
  const imagen = await comprimirImagen(archivo);
  const ruta = `${reservaId}/${tipo}-${crypto.randomUUID()}.jpg`;
  const { error } = await db().storage.from("entregas").upload(ruta, imagen, { contentType: "image/jpeg" });
  if (error) throw fallo(error);
  return ruta;
}

/** Enlaces temporales para ver fotos privadas. */
export async function enlacesFotos(rutas: string[]): Promise<string[]> {
  if (!rutas.length) return [];
  const { data, error } = await db().storage.from("entregas").createSignedUrls(rutas, 600);
  if (error) throw fallo(error);
  return data.flatMap((d) => (d.signedUrl ? [d.signedUrl] : []));
}

export async function registrarEntrega(id: string, tipo: TipoEntrega, datos: DatosEntrega): Promise<Ficha> {
  const { data, error } = await db().rpc("registrar_entrega", { p_reserva: id, p_tipo: tipo, p_datos: datos });
  if (error) throw fallo(error);
  return data as Ficha;
}

// ---------- Solo el propietario ----------------------------------------

export async function equipo(): Promise<Trabajador[]> {
  const { data, error } = await db().rpc("equipo");
  if (error) throw fallo(error);
  return data as Trabajador[];
}

export async function agregarTrabajador(correo: string) {
  const { error } = await db().rpc("agregar_trabajador", { p_correo: correo });
  if (error) throw fallo(error);
}

export async function quitarTrabajador(id: string) {
  const { error } = await db().rpc("quitar_trabajador", { p_user: id });
  if (error) throw fallo(error);
}

export async function guardarItem(item: Partial<ItemRevision> & { area: string; nombre: string }) {
  const { error } = await db().from("revision_items").upsert(item);
  if (error) throw fallo(error);
}

export async function eliminarItem(id: string) {
  const { error } = await db().from("revision_items").delete().eq("id", id);
  if (error) throw fallo(error);
}
