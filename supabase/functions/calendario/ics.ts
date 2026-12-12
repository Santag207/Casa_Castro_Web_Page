// Leer y escribir calendarios iCal (.ics). Sin dependencias, para probarlo aparte.

export type Evento = { entrada: string; salida: string; reserva: boolean };
export type Rango = { id: string; entrada: string; salida: string };

/** Solo se leen calendarios de estas plataformas. */
const PERMITIDOS = [
  "airbnb.com", "airbnb.com.co", "airbnb.co", "airbnb.es", "airbnb.mx",
  "booking.com", "vrbo.com", "homeaway.com", "expedia.com", "calendar.google.com",
];

export function urlPermitida(texto: string): boolean {
  let u: URL;
  try {
    u = new URL(texto);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return false;
  return PERMITIDOS.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`));
}

const fecha = (valor: string) => {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(valor.trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
};

const masUnDia = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

export function leerICS(texto: string): Evento[] {
  if (!texto.includes("BEGIN:VCALENDAR")) throw new Error("Ese enlace no es un calendario.");
  // Las líneas largas vienen partidas y siguen con un espacio al inicio.
  const lineas = texto.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const eventos: Evento[] = [];
  let actual: Record<string, string> | null = null;

  for (const linea of lineas) {
    if (linea === "BEGIN:VEVENT") actual = {};
    else if (linea === "END:VEVENT" && actual) {
      const entrada = fecha(actual.DTSTART ?? "");
      const salida = fecha(actual.DTEND ?? "") || (entrada && masUnDia(entrada));
      const resumen = actual.SUMMARY ?? "";
      if (entrada && salida > entrada && actual.STATUS !== "CANCELLED" && actual.TRANSP !== "TRANSPARENT") {
        eventos.push({
          entrada,
          salida,
          reserva: /reserv/i.test(resumen) && !/not available|no disponible|closed|blocked/i.test(resumen),
        });
      }
      actual = null;
    } else if (actual) {
      const dos = linea.indexOf(":");
      if (dos > 0) actual[linea.slice(0, dos).split(";")[0].toUpperCase()] = linea.slice(dos + 1).trim();
    }
    if (eventos.length > 1000) throw new Error("El calendario tiene demasiados eventos.");
  }
  return eventos;
}

const compacta = (iso: string) => iso.replace(/-/g, "");

/** Nuestro calendario: solo "Ocupado" y fechas, ningún dato de huéspedes. */
export function armarICS(rangos: Rango[], ahora = new Date()): string {
  const sello = ahora.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Casa Castro Carrero//Reservas//ES",
    "CALSCALE:GREGORIAN",
    ...rangos.flatMap((r) => [
      "BEGIN:VEVENT",
      `UID:${r.id}@casacastro`,
      `DTSTAMP:${sello}`,
      `DTSTART;VALUE=DATE:${compacta(r.entrada)}`,
      `DTEND;VALUE=DATE:${compacta(r.salida)}`,
      "SUMMARY:Ocupado",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
