import type { Estado } from "../lib/types";

export const ESTADOS: Record<Estado, { nombre: string; tono: string }> = {
  pendiente: { nombre: "Esperando pago", tono: "warn" },
  en_revision: { nombre: "Pago por revisar", tono: "info" },
  confirmada: { nombre: "Confirmada", tono: "ok" },
  completada: { nombre: "Completada", tono: "done" },
  rechazada: { nombre: "Rechazada", tono: "bad" },
  cancelada: { nombre: "Cancelada", tono: "bad" },
  expirada: { nombre: "Vencida", tono: "off" },
  bloqueo: { nombre: "Fechas bloqueadas", tono: "off" },
};
