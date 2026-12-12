/* Calendarios compartidos con Airbnb, Booking y otras plataformas. */
import { supabase } from "./supabase";

export type CalendarioExterno = {
  id: string;
  nombre: string;
  url: string;
  llave: string;
  ok_en: string | null;
  intento_en: string | null;
  error: string;
  cruces: { codigo: string; entrada: string; salida: string }[];
};

function db() {
  if (!supabase) throw new Error("La base de datos aún no está conectada.");
  return supabase;
}

function fallo(error: { message: string }): Error {
  console.error(error);
  return new Error("No se pudo completar. Revisa tu conexión e intenta de nuevo.");
}

/** El enlace que se pega en la otra plataforma. */
export const enlacePropio = (llave: string) =>
  `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/calendario/${llave}.ics`;

export async function listarCalendarios(): Promise<CalendarioExterno[]> {
  const { data, error } = await db().from("calendarios").select("*").order("creado_en");
  if (error) throw fallo(error);
  return data as CalendarioExterno[];
}

export async function agregarCalendario(nombre: string) {
  const { error } = await db().from("calendarios").insert({ nombre });
  if (error) throw fallo(error);
}

export async function guardarEnlace(id: string, url: string) {
  const { error } = await db().from("calendarios").update({ url }).eq("id", id);
  if (error) throw fallo(error);
}

export async function quitarCalendario(id: string) {
  const { error } = await db().from("calendarios").delete().eq("id", id);
  if (error) throw fallo(error);
}

export async function sincronizarCalendarios() {
  const { data, error } = await db().functions.invoke("calendario", { body: { accion: "sincronizar" } });
  if (error || !data?.ok) throw new Error("No se pudo actualizar. Intenta de nuevo.");
}
