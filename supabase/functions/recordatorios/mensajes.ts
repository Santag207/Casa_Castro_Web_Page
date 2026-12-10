// Arma el texto del recordatorio diario. Sin dependencias, para probarlo aparte.

export type Reserva = {
  codigo: string;
  nombre: string;
  telefono: string;
  estado: string;
  entrada: string;
  salida: string;
  personas: number;
  saldo: number;
  llegada_en: string | null;
  salida_en: string | null;
};

export type Resumen = { hoy: string; reservas: Reserva[] };

export type Aviso = {
  /** ¿Hay algo que justifique escribirle hoy a esta persona? */
  urgente: boolean;
  asunto: string;
  texto: string;
  /** Todo en un renglón: las plantillas de WhatsApp no admiten saltos. */
  unaLinea: string;
};

const masDias = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${iso}T00:00:00Z`));

const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;

/** Los nombres los escribe el público: van en un solo renglón y recortados. */
const limpio = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 80);

const personas = (n: number) => (n === 1 ? "1 persona" : `${n} personas`);

export function armarAviso(r: Resumen, paraDueno: boolean): Aviso {
  const manana = masDias(r.hoy, 1);
  const confirmadas = r.reservas.filter((x) => x.estado === "confirmada");

  const ficha = (x: Reserva) =>
    `${limpio(x.nombre)}, ${personas(x.personas)}, tel. ${limpio(x.telefono)}` +
    (paraDueno && x.saldo > 0 ? `, debe ${pesos(x.saldo)}` : "");

  const secciones: [string, string[]][] = [
    ["Hoy llegan", confirmadas.filter((x) => x.entrada === r.hoy && !x.llegada_en).map(ficha)],
    ["Hoy salen", confirmadas.filter((x) => x.salida === r.hoy && !x.salida_en).map(ficha)],
    ["Mañana llegan", confirmadas.filter((x) => x.entrada === manana).map(ficha)],
    ["Mañana salen", confirmadas.filter((x) => x.salida === manana).map(ficha)],
    [
      "Próximos días",
      confirmadas
        .filter((x) => x.entrada > manana && x.entrada <= masDias(r.hoy, 7))
        .map((x) => `${fecha(x.entrada)}: ${limpio(x.nombre)}, ${personas(x.personas)}`),
    ],
  ];

  const porRevisar = r.reservas.filter((x) => x.estado === "en_revision");
  if (paraDueno) {
    secciones.push(
      ["Pagos por revisar", porRevisar.map((x) => `${x.codigo} ${limpio(x.nombre)}, llega ${fecha(x.entrada)}`)],
      [
        "Apartados sin pagar",
        r.reservas
          .filter((x) => x.estado === "pendiente")
          .map((x) => `${x.codigo} ${limpio(x.nombre)}, llega ${fecha(x.entrada)}`),
      ]
    );
  }

  const llenas = secciones.filter(([, filas]) => filas.length);
  const enTresDias = confirmadas.some((x) => x.entrada === masDias(r.hoy, 3));
  const urgente =
    llenas.some(([titulo]) => titulo.startsWith("Hoy") || titulo.startsWith("Mañana")) ||
    enTresDias ||
    (paraDueno && porRevisar.length > 0);

  const asunto = `Casa Castro: recordatorio del ${fecha(r.hoy)}`;
  if (!llenas.length) {
    const nada = "No hay llegadas ni salidas en los próximos 7 días.";
    return { urgente: false, asunto, texto: nada, unaLinea: nada };
  }
  return {
    urgente,
    asunto,
    texto: llenas.map(([t, filas]) => `${t}:\n${filas.map((f) => `• ${f}`).join("\n")}`).join("\n\n"),
    unaLinea: llenas.map(([t, filas]) => `${t}: ${filas.join("; ")}`).join(" | ").slice(0, 900),
  };
}
