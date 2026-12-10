/* Dibuja el pase de estadía como una tarjeta de billetera y lo guarda en
   PDF, para mostrarlo al llegar incluso sin internet. */
import { ESTADOS } from "../data/estados";
import { fechaCorta } from "./dates";
import type { Estado } from "./types";

export type DatosPase = {
  codigo: string;
  nombre: string;
  entrada: string;
  salida: string;
  personas: number;
  estado: Estado;
  /** Dirección que abre el QR. */
  enlace: string;
};

const ANCHO = 720;
const ALTO = 1200;
const FUENTE = '"Jost", "Figtree", system-ui, sans-serif';

export async function crearImagenPase(p: DatosPase): Promise<Blob> {
  const { default: QRCode } = await import("qrcode");
  await document.fonts.ready;

  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const c = lienzo.getContext("2d")!;

  c.fillStyle = "#073f58";
  c.beginPath();
  c.roundRect(0, 0, ANCHO, ALTO, 48);
  c.fill();

  // Logo
  c.save();
  c.translate(56 - 132 * 0.75, 66 - 90 * 0.75);
  c.scale(0.75, 0.75);
  c.strokeStyle = "#ffffff";
  c.lineWidth = 9;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke(new Path2D("M132 168q11-11 22 0t22 0V112l24-22 24 22v56q11 11 22 0t22 0"));
  c.restore();

  const escribir = (
    texto: string,
    x: number,
    y: number,
    tam: number,
    color = "#ffffff",
    peso = 500,
    maximo = ANCHO - 112
  ) => {
    c.fillStyle = color;
    c.font = `${peso} ${tam}px ${FUENTE}`;
    let corto = texto;
    while (c.measureText(corto).width > maximo && corto.length > 4) {
      corto = `${corto.slice(0, -2).trimEnd()}…`;
    }
    c.fillText(corto, x, y);
  };

  escribir("CASA CASTRO", 188, 102, 38);
  escribir("Carrero · Melgar", 188, 138, 24, "#7ed6e0", 400);

  escribir("TITULAR", 56, 220, 20, "#7ed6e0");
  escribir(p.nombre, 56, 268, 42);

  escribir("LLEGADA", 56, 340, 20, "#7ed6e0");
  escribir(fechaCorta(p.entrada), 56, 382, 34);
  escribir("SALIDA", 390, 340, 20, "#7ed6e0");
  escribir(fechaCorta(p.salida), 390, 382, 34, "#ffffff", 500, 280);

  escribir("PERSONAS", 56, 452, 20, "#7ed6e0");
  escribir(String(p.personas), 56, 494, 34);
  escribir("ESTADO", 390, 452, 20, "#7ed6e0");
  escribir(ESTADOS[p.estado].nombre, 390, 494, 34, "#ffb23e", 500, 280);

  // Recuadro blanco con el QR
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.roundRect(110, 550, 500, 560, 32);
  c.fill();

  const qr = await QRCode.toDataURL(p.enlace, {
    width: 420,
    margin: 1,
    color: { dark: "#073f58", light: "#ffffff" },
  });
  const imagen = new Image();
  imagen.src = qr;
  await imagen.decode();
  c.drawImage(imagen, 150, 580, 420, 420);

  c.textAlign = "center";
  escribir(p.codigo, ANCHO / 2, 1068, 48, "#073f58", 700);
  escribir("Muéstralo al llegar", ANCHO / 2, 1160, 24, "#7ed6e0", 400);

  return new Promise((resolve, reject) =>
    lienzo.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo crear el pase."))), "image/png")
  );
}

export async function crearPasePDF(p: DatosPase): Promise<Blob> {
  const [{ PDFDocument }, imagen] = await Promise.all([import("pdf-lib"), crearImagenPase(p)]);
  const doc = await PDFDocument.create();
  doc.setTitle(`Pase ${p.codigo} - Casa Castro Carrero`);
  const pagina = doc.addPage([ANCHO / 2, ALTO / 2]);
  const dibujo = await doc.embedPng(await imagen.arrayBuffer());
  pagina.drawImage(dibujo, { x: 0, y: 0, width: ANCHO / 2, height: ALTO / 2 });
  const bytes = await doc.save();
  return new Blob([bytes.slice().buffer], { type: "application/pdf" });
}

/** En el celular abre "Compartir" (Guardar en Archivos); en computador lo descarga. */
export async function guardarPase(p: DatosPase) {
  const archivo = new File([await crearPasePDF(p)], `Pase-${p.codigo}.pdf`, { type: "application/pdf" });

  if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: `Pase ${p.codigo}` });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }

  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = archivo.name;
  enlace.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
