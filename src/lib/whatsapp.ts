import { SITE } from "../data/site";
import { fechaLarga } from "./dates";
import { formatCOP, type Cotizacion } from "./pricing";
import type { NuevaReserva, ReservaPublica } from "./types";
import type { CartLineWithProduct } from "../context/CartContext";

const SECCIONES: Record<string, string> = {
  "casa-completa": "Casa completa",
  "seccion-1": "Sección 1 — Casa principal",
  "seccion-2": "Sección 2 — Anexo privado",
};

/** Deja solo números. A un celular colombiano sin indicativo le pone el 57. */
export function normalizarTelefono(texto: string): string {
  const digitos = texto.replace(/\D/g, "");
  return digitos.length === 10 && digitos.startsWith("3") ? `57${digitos}` : digitos;
}

/** 573001234567 → "+57 300 123 4567". */
export function telefonoVisible(digitos: string): string {
  const m = /^(\d{1,3})(\d{3})(\d{3})(\d{4})$/.exec(digitos);
  return m ? `+${m.slice(1).join(" ")}` : `+${digitos}`;
}

export function enlaceWhatsApp(telefono: string, mensaje: string): string {
  return `https://wa.me/${telefono.replace(/\D/g, "")}?text=${encodeURIComponent(mensaje)}`;
}

export function openWhatsApp(telefono: string, mensaje: string): void {
  window.open(enlaceWhatsApp(telefono, mensaje), "_blank", "noopener,noreferrer");
}

export const SALUDO = `Hola ${SITE.name}, me interesa reservar la casa en Melgar. ¿Tienen disponibilidad?`;

export function mensajeExtras(lines: CartLineWithProduct[]): string {
  const total = lines.reduce((s, l) => s + l.product.precio * l.quantity, 0);
  return [
    `🛒 *Pedido de extras — ${SITE.name}*`,
    "",
    ...lines.map(
      (l) =>
        `• ${l.product.nombre} × ${l.quantity} — ${formatCOP(l.product.precio * l.quantity)}`
    ),
    "",
    `💰 *Total extras:* ${formatCOP(total)}`,
  ].join("\n");
}

/** Respaldo cuando la base de datos no está conectada. */
export function mensajeSolicitud(r: NuevaReserva, c: Cotizacion): string {
  const d = c.desglose;
  return [
    `🏡 *Solicitud de reserva — ${SITE.name}*`,
    "",
    `👤 ${r.nombre}`,
    `📞 ${r.telefono}`,
    `✉️ ${r.email}`,
    "",
    `📅 Llegada: ${fechaLarga(r.entrada)}`,
    `📅 Salida: ${fechaLarga(r.salida)} (${d.noches} noches)`,
    `👥 ${r.adultos} adultos · ${r.ninos} niños (8+) · ${r.ninos_menores} menores de 8`,
    `🛏️ ${SECCIONES[r.seccion]}`,
    "",
    `Estadía: ${formatCOP(d.estadia)}`,
    d.personas_extra > 0 ? `Personas adicionales: ${formatCOP(d.personas_extra)}` : null,
    `Aseo general (incluido): ${formatCOP(d.aseo)}`,
    ...d.extras.map((e) => `${e.nombre} × ${e.cantidad}: ${formatCOP(e.precio * e.cantidad)}`),
    `*Total: ${formatCOP(c.total)}*`,
    `Anticipo para apartar: ${formatCOP(c.anticipo)}`,
    `Depósito reembolsable: ${formatCOP(c.deposito)}`,
    r.mensaje ? `\n💬 ${r.mensaje}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export function mensajeComprobante(r: ReservaPublica): string {
  return [
    `Hola, soy ${r.nombre}. Aparté la casa con el código *${r.codigo}*.`,
    `Del ${fechaLarga(r.entrada)} al ${fechaLarga(r.salida)}.`,
    `Te envío el comprobante del anticipo de ${formatCOP(r.anticipo)}.`,
  ].join("\n");
}
