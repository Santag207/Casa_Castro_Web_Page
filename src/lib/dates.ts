import type { Rango } from "./types";

/* Las fechas se manejan como texto "AAAA-MM-DD" para evitar saltos de día
   por zona horaria. */

export function toISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

/** Hoy según la hora de Colombia. */
/** "15:00" → "3:00 p. m." */
export function horaBonita(hora: string): string {
  const [h, m] = hora.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}

export function hoyISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(
    new Date()
  );
}

export function sumarDias(iso: string, n: number): string {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function noches(entrada: string, salida: string): number {
  if (!entrada || !salida || salida <= entrada) return 0;
  return Math.round(
    (fromISO(salida).getTime() - fromISO(entrada).getTime()) / 86_400_000
  );
}

export function fechaCorta(iso: string): string {
  if (!iso) return "";
  return fromISO(iso).toLocaleDateString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function fechaLarga(iso: string): string {
  if (!iso) return "";
  return fromISO(iso).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function nocheOcupada(iso: string, ocupados: Rango[]): boolean {
  return ocupados.some((r) => iso >= r.entrada && iso < r.salida);
}

export function rangoLibre(
  entrada: string,
  salida: string,
  ocupados: Rango[]
): boolean {
  return !ocupados.some((r) => entrada < r.salida && salida > r.entrada);
}
