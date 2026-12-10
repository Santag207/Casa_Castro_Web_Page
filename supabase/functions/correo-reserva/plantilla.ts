// Diseño del correo. Los clientes de correo solo entienden tablas y estilos en línea.

export type DatosCorreo = {
  tipo: "apartado" | "confirmacion";
  codigo: string;
  nombre: string;
  entrada: string;
  salida: string;
  adultos: number;
  ninos: number;
  ninos_menores: number;
  seccion: string;
  extras: { nombre: string; cantidad: number; precio?: number }[];
  total: number;
  anticipo: number;
  pagado: number;
  deposito: number;
  vence_en: string | null;
  instrucciones_pago: string;
  whatsapp: string;
  /** Vacío mientras la página no esté publicada. */
  enlace: string;
  /** Dirección del logo publicado, o vacío. */
  logo: string;
};

const SECCIONES: Record<string, string> = {
  "casa-completa": "Casa completa",
  "seccion-1": "Sección 1 · Casa principal",
  "seccion-2": "Sección 2 · Anexo",
};

/** Todo lo que escribió una persona pasa por aquí antes de entrar al HTML. */
export function escapar(texto: unknown): string {
  return String(texto ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!
  );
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

const hora = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "long",
    timeStyle: "short",
  });

export function construirCorreo(d: DatosCorreo) {
  const confirmada = d.tipo === "confirmacion";
  const noches = Math.round(
    (Date.parse(`${d.salida}T12:00:00Z`) - Date.parse(`${d.entrada}T12:00:00Z`)) / 86_400_000
  );
  const personas = d.adultos + d.ninos + d.ninos_menores;
  const titulo = confirmada ? "¡Tu estadía está confirmada!" : "Apartamos tus fechas";
  const asunto = confirmada
    ? `Reserva confirmada ${d.codigo} · Casa Castro Carrero`
    : `Tu apartado ${d.codigo} · Casa Castro Carrero`;
  const intro = confirmada
    ? "Recibimos tu pago. Este correo es tu pase de entrada: muéstralo al llegar."
    : d.vence_en
      ? `Paga el anticipo antes del ${hora(d.vence_en)} para no perder tus fechas.`
      : "Tus fechas quedan guardadas mientras revisamos tu pago.";

  const filas: [string, string][] = [
    ["Llegada", fecha(d.entrada)],
    ["Salida", fecha(d.salida)],
    ["Noches", String(noches)],
    ["Personas", `${personas} (adultos: ${d.adultos} · niños: ${d.ninos} · menores de 8: ${d.ninos_menores})`],
    ["Espacio", SECCIONES[d.seccion] ?? d.seccion],
    ...d.extras.map((x): [string, string] => ["Extra", `${x.nombre} × ${x.cantidad}`]),
    ["Total", pesos(d.total)],
    ...(confirmada
      ? ([
          ["Pagado", pesos(d.pagado)],
          ["Saldo pendiente", pesos(Math.max(d.total - d.pagado, 0))],
        ] as [string, string][])
      : ([["Anticipo a pagar", pesos(d.anticipo)]] as [string, string][])),
    ["Depósito reembolsable (aparte)", pesos(d.deposito)],
  ];

  const tabla = filas
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #d8e6ea;color:#536d7b;font-size:14px">${escapar(k)}</td>` +
        `<td align="right" style="padding:10px 0 10px 12px;border-bottom:1px solid #d8e6ea;color:#0c2431;font-size:14px;font-weight:600">${escapar(v)}</td></tr>`
    )
    .join("");

  const pago = confirmada
    ? ""
    : `<tr><td style="padding:0 28px 24px">
        <div style="background:#e9f4f6;border-radius:14px;padding:18px">
          <p style="margin:0 0 8px;font-weight:700;color:#0c2431">Cómo pagar el anticipo</p>
          <p style="margin:0;color:#2b4654;font-size:14px;line-height:1.6">${escapar(
            d.instrucciones_pago.trim() || "Escríbenos por WhatsApp y te enviamos los datos de la cuenta."
          ).replace(/\n/g, "<br>")}</p>
          <p style="margin:10px 0 0;color:#536d7b;font-size:13px">Escribe el código <b>${escapar(d.codigo)}</b> en la descripción del pago.</p>
        </div></td></tr>`;

  const boton = d.enlace
    ? `<a href="${escapar(d.enlace)}" style="display:inline-block;background:#ffb23e;color:#0c2431;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px">Verificar mi estadía</a>`
    : "";

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapar(asunto)}</title></head>
<body style="margin:0;padding:0;background:#eef5f6;font-family:Segoe UI,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef5f6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:22px;overflow:hidden">
  <tr><td align="center" style="background:#073f58;padding:26px 28px">
    ${d.logo ? `<img src="${escapar(d.logo)}" width="64" height="64" alt="" style="display:block;border-radius:16px;margin-bottom:12px">` : ""}
    <p style="margin:0;color:#ffffff;font-size:22px;font-weight:700">Casa Castro Carrero</p>
    <p style="margin:2px 0 0;color:#7ed6e0;font-size:13px">Melgar · Tolima</p>
  </td></tr>
  <tr><td align="center" style="padding:28px 28px 8px">
    <h1 style="margin:0;color:#0c2431;font-size:26px;line-height:1.2">${titulo}</h1>
    <p style="margin:12px 0 0;color:#2b4654;font-size:15px;line-height:1.6">Hola ${escapar(d.nombre)}. ${escapar(intro)}</p>
  </td></tr>
  <tr><td align="center" style="padding:20px 28px">
    <div style="border:2px dashed #0a5c7d;border-radius:18px;padding:20px">
      <p style="margin:0;color:#536d7b;font-size:13px">Tu código de reserva</p>
      <p style="margin:4px 0 14px;color:#073f58;font-size:30px;font-weight:800;letter-spacing:2px">${escapar(d.codigo)}</p>
      <img src="cid:qr" width="200" height="200" alt="Código QR de tu reserva" style="display:block;margin:0 auto">
      <p style="margin:12px 0 0;color:#536d7b;font-size:13px">${
        d.enlace ? "Escanea el código para ver tu estadía." : "Muestra este código al llegar."
      }</p>
    </div>
  </td></tr>
  <tr><td style="padding:4px 28px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tabla}</table></td></tr>
  ${pago}
  ${boton ? `<tr><td align="center" style="padding:0 28px 28px">${boton}</td></tr>` : ""}
  <tr><td style="background:#0c2431;padding:22px 28px;color:#b9cdd6;font-size:13px;line-height:1.7">
    El depósito se devuelve 2 días después de la salida si todo está en orden. El aseo no incluye lavar loza ni ollas.<br>
    ¿Dudas? <a href="https://wa.me/${escapar(d.whatsapp.replace(/\D/g, ""))}" style="color:#ffb23e">Escríbenos por WhatsApp</a>.<br>
    Nunca te pediremos contraseñas por correo.
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    titulo,
    `Hola ${d.nombre}. ${intro}`,
    `Código de reserva: ${d.codigo}`,
    ...filas.map(([k, v]) => `${k}: ${v}`),
    confirmada ? "" : `Cómo pagar: ${d.instrucciones_pago || "escríbenos por WhatsApp."}`,
    d.enlace ? `Verifica tu estadía: ${d.enlace}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { asunto, html, text };
}

/** Aviso corto para el propietario. Los detalles completos van en el PDF. */
export function construirAviso(
  d: DatosCorreo & { telefono: string; email: string; mensaje: string },
  panel: string
) {
  const personas = d.adultos + d.ninos + d.ninos_menores;
  const asunto = `Nueva reserva ${d.codigo} · ${d.nombre} · ${fecha(d.entrada)}`;
  const digitos = d.telefono.replace(/\D/g, "");
  const celular = digitos.length === 10 && digitos.startsWith("3") ? `57${digitos}` : digitos;
  const filas: [string, string][] = [
    ["Código", d.codigo],
    ["Huésped", d.nombre],
    ["Celular", d.telefono],
    ["Correo", d.email],
    ["Llegada", fecha(d.entrada)],
    ["Salida", fecha(d.salida)],
    ["Personas", String(personas)],
    ["Extras", d.extras.map((x) => x.nombre).join(", ") || "Ninguno"],
    ["Total", pesos(d.total)],
    ["Anticipo esperado", pesos(d.anticipo)],
    ...(d.mensaje ? ([["Mensaje", d.mensaje]] as [string, string][]) : []),
  ];
  const tabla = filas
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #d8e6ea;color:#536d7b;font-size:14px;vertical-align:top">${escapar(k)}</td>` +
        `<td align="right" style="padding:8px 0 8px 12px;border-bottom:1px solid #d8e6ea;color:#0c2431;font-size:14px;font-weight:600">${escapar(v)}</td></tr>`
    )
    .join("");
  const boton = (href: string, texto: string, fondo: string) =>
    `<a href="${escapar(href)}" style="display:inline-block;margin:4px;background:${fondo};color:#0c2431;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${texto}</a>`;

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"></head>
<body style="margin:0;padding:24px 12px;background:#eef5f6;font-family:Segoe UI,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden">
  <tr><td style="background:#073f58;padding:20px 28px;color:#fff;font-size:20px;font-weight:700">Tienes una reserva nueva</td></tr>
  <tr><td style="padding:16px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${tabla}</table></td></tr>
  <tr><td align="center" style="padding:4px 28px 24px">
    ${celular ? boton(`https://wa.me/${celular}`, "Escribirle por WhatsApp", "#25d366") : ""}
    ${panel ? boton(panel, "Abrir el panel", "#ffb23e") : ""}
    <p style="color:#536d7b;font-size:13px">Cuando recibas el pago, confírmala en el panel.</p>
  </td></tr>
</table></body></html>`;

  const text = ["Tienes una reserva nueva", ...filas.map(([k, v]) => `${k}: ${v}`), panel].join("\n");
  return { asunto, html, text };
}
