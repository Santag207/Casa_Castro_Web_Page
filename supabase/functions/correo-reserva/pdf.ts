// Comprobante de reserva en PDF (una sola página A4).
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "npm:pdf-lib@1.17.1";
import type { DatosCorreo } from "./plantilla.ts";

export type DatosPDF = DatosCorreo & {
  telefono: string;
  email: string;
  mensaje: string;
  desglose: {
    estadia?: number;
    personas_extra?: number;
    aseo?: number;
    precio_noche?: number;
  };
};

const TINTA = rgb(0.047, 0.141, 0.192);
const GRIS = rgb(0.325, 0.427, 0.482);
const AZUL = rgb(0.027, 0.247, 0.345);
const AGUA = rgb(0.494, 0.839, 0.878);
const LINEA = rgb(0.847, 0.902, 0.918);
const SUAVE = rgb(0.914, 0.957, 0.965);
const BLANCO = rgb(1, 1, 1);

const SECCIONES: Record<string, string> = {
  "casa-completa": "Casa completa",
  "seccion-1": "Sección 1 · Casa principal",
  "seccion-2": "Sección 2 · Anexo",
};

/** Las fuentes básicas de PDF no tienen emojis ni símbolos raros: se quitan. */
function limpiar(texto: string): string {
  return String(texto ?? "")
    .normalize("NFC")
    .replace(/[   \t]/g, " ")
    .replace(/[^\n\x20-\x7e¡-ÿ€‘’“”–—•…]/gu, "")
    .trim();
}

const pesos = (n: number) => `$ ${Math.round(n).toLocaleString("es-CO")}`;

const fecha = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function partir(texto: string, fuente: PDFFont, tam: number, ancho: number): string[] {
  const lineas: string[] = [];
  for (const parrafo of limpiar(texto).split("\n")) {
    let actual = "";
    for (let palabra of parrafo.split(" ")) {
      // Una palabra más ancha que la columna se corta.
      while (fuente.widthOfTextAtSize(palabra, tam) > ancho) {
        let i = palabra.length - 1;
        while (i > 1 && fuente.widthOfTextAtSize(palabra.slice(0, i), tam) > ancho) i--;
        if (actual) lineas.push(actual);
        lineas.push(palabra.slice(0, i));
        actual = "";
        palabra = palabra.slice(i);
      }
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (fuente.widthOfTextAtSize(prueba, tam) > ancho) {
        lineas.push(actual);
        actual = palabra;
      } else actual = prueba;
    }
    lineas.push(actual);
  }
  return lineas;
}

export async function construirPDF(d: DatosPDF, qrBase64: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Reserva ${d.codigo} - Casa Castro Carrero`);
  const pagina = doc.addPage([595, 842]);
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const negrita = await doc.embedFont(StandardFonts.HelveticaBold);
  const M = 44;
  const ANCHO = 595 - M * 2;

  const texto = (t: string, x: number, y: number, tam = 10, fuente = normal, color = TINTA) =>
    pagina.drawText(limpiar(t), { x, y, size: tam, font: fuente, color });

  // Encabezado con el logo
  pagina.drawRectangle({ x: 0, y: 742, width: 595, height: 100, color: AZUL });
  const escala = 0.42;
  pagina.drawSvgPath("M132 168q11-11 22 0t22 0V112l24-22 24 22v56q11 11 22 0t22 0", {
    x: M - 132 * escala,
    y: 810 + 90 * escala,
    scale: escala,
    borderColor: BLANCO,
    borderWidth: 7,
    borderLineCap: 1,
  });
  texto("C A S A   C A S T R O", M + 72, 793, 15, negrita, BLANCO);
  texto("Carrero · Melgar, Tolima", M + 72, 776, 10, normal, AGUA);

  const confirmada = d.tipo === "confirmacion";
  const estado = confirmada ? "RESERVA CONFIRMADA" : "PENDIENTE DE PAGO";
  const anchoEstado = negrita.widthOfTextAtSize(estado, 9) + 22;
  pagina.drawRectangle({
    x: 595 - M - anchoEstado,
    y: 784,
    width: anchoEstado,
    height: 20,
    color: confirmada ? rgb(0.122, 0.478, 0.29) : rgb(1, 0.698, 0.243),
  });
  texto(estado, 595 - M - anchoEstado + 11, 791, 9, negrita, confirmada ? BLANCO : TINTA);

  // Código y QR
  pagina.drawRectangle({ x: M, y: 604, width: ANCHO, height: 118, color: SUAVE });
  texto("Código de reserva", M + 18, 692, 10, normal, GRIS);
  texto(d.codigo, M + 18, 660, 28, negrita, AZUL);
  texto("Muestra este código o el QR al llegar.", M + 18, 636, 10, normal, GRIS);
  if (d.enlace) texto("El QR abre la verificación de tu estadía.", M + 18, 621, 10, normal, GRIS);
  const qr = await doc.embedPng(`data:image/png;base64,${qrBase64}`);
  pagina.drawImage(qr, { x: 595 - M - 112, y: 607, width: 112, height: 112 });

  let y = 578;
  const titulo = (t: string) => {
    texto(t, M, y, 12, negrita, AZUL);
    y -= 8;
    pagina.drawLine({ start: { x: M, y }, end: { x: 595 - M, y }, thickness: 1, color: LINEA });
    y -= 15;
  };
  const fila = (etiqueta: string, valor: string, fuerte = false) => {
    texto(etiqueta, M, y, fuerte ? 11 : 10, fuerte ? negrita : normal, fuerte ? TINTA : GRIS);
    const fuente = fuerte ? negrita : normal;
    const tam = fuerte ? 11 : 10;
    for (const linea of partir(valor, fuente, tam, ANCHO - 170)) {
      texto(linea, 595 - M - fuente.widthOfTextAtSize(linea, tam), y, tam, fuente);
      y -= 15;
    }
  };

  titulo("Datos del huésped");
  fila("Nombre", d.nombre);
  fila("Celular", d.telefono);
  fila("Correo", d.email);

  const noches = Math.round(
    (Date.parse(`${d.salida}T12:00:00Z`) - Date.parse(`${d.entrada}T12:00:00Z`)) / 86_400_000
  );
  y -= 8;
  titulo("La estadía");
  fila("Llegada", fecha(d.entrada));
  fila("Salida", fecha(d.salida));
  fila("Noches", String(noches));
  fila(
    "Personas",
    `${d.adultos + d.ninos + d.ninos_menores} (adultos: ${d.adultos}, niños: ${d.ninos}, menores de 8: ${d.ninos_menores})`
  );
  fila("Espacio", SECCIONES[d.seccion] ?? d.seccion);

  y -= 8;
  titulo("Valores");
  const g = d.desglose;
  if (g.estadia) fila(`Estadía (${noches} x ${pesos(g.precio_noche ?? 0)})`, pesos(g.estadia));
  if (g.personas_extra) fila("Personas adicionales", pesos(g.personas_extra));
  if (g.aseo) fila("Aseo normal (incluido)", pesos(g.aseo));
  for (const x of d.extras) fila(x.nombre, pesos((x as { precio?: number }).precio ?? 0));
  fila("Total", pesos(d.total), true);
  if (confirmada) {
    fila("Pagado", pesos(d.pagado));
    fila("Saldo pendiente", pesos(Math.max(d.total - d.pagado, 0)));
  } else {
    fila("Anticipo para confirmar", pesos(d.anticipo));
  }
  fila("Depósito reembolsable (aparte)", pesos(d.deposito));

  // Texto libre: se corta si ya no cabe en la página.
  const parrafo = (encabezado: string, contenido: string) => {
    if (!limpiar(contenido) || y < 130) return;
    y -= 8;
    titulo(encabezado);
    for (const linea of partir(contenido, normal, 10, ANCHO)) {
      if (y < 92) break;
      texto(linea, M, y, 10);
      y -= 14;
    }
  };
  if (!confirmada) {
    parrafo("Cómo pagar", d.instrucciones_pago || "Escríbenos por WhatsApp y te enviamos los datos de la cuenta.");
  }
  parrafo("Mensaje del huésped", d.mensaje);

  pagina.drawLine({ start: { x: M, y: 70 }, end: { x: 595 - M, y: 70 }, thickness: 1, color: LINEA });
  texto("El depósito se devuelve 2 días después de la salida si todo está en orden. El aseo no incluye lavar loza ni ollas.", M, 54, 8, normal, GRIS);
  texto(`Vía Melgar - Carmen de Apicalá, Tolima · WhatsApp +${d.whatsapp.replace(/\D/g, "")}`, M, 40, 8, normal, GRIS);

  return await doc.save();
}
