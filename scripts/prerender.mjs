// Último paso de `npm run build`. Escribe en dist/:
//  - un HTML por cada página pública, con su contenido, título y descripción;
//  - app-shell.html (panel, entrega, verificación) y 404.html, sin indexar;
//  - sitemap.xml y robots.txt con la dirección correcta.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const SSR = "node_modules/.prerender";
const { RUTAS_PUBLICAS, SITE_URL, dibujar } = await import(`../${SSR}/prerender.js`);

const plantilla = readFileSync("dist/index.html", "utf8");
const SEO = /<!--seo-->[\s\S]*<!--\/seo-->/;
const RAIZ = '<div id="root"></div>';
if (!SEO.test(plantilla) || !plantilla.includes(RAIZ)) throw new Error("index.html perdió las marcas del prerender.");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const etiquetas = (p) =>
  [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}" />`,
    `<meta name="robots" content="${p.indexar ? "index, follow, max-image-preview:large" : "noindex, follow"}" />`,
    p.indexar && `<link rel="canonical" href="${SITE_URL}${p.path}" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.description)}" />`,
    `<meta property="og:url" content="${SITE_URL}${p.path}" />`,
    `<meta property="og:image" content="${SITE_URL}${p.imagen}" />`,
  ]
    .filter(Boolean)
    .join("\n    ");

// El calendario depende del día de hoy: esa página se dibuja en el navegador.
const SIN_CONTENIDO = new Set(["/reservar"]);

// React avisa que useLayoutEffect no corre en el servidor: aquí es lo esperado.
const avisar = console.error;
console.error = (...a) => String(a[0]).includes("useLayoutEffect") || avisar(...a);

for (const p of RUTAS_PUBLICAS) {
  const contenido = SIN_CONTENIDO.has(p.path) ? "" : dibujar(p.path);
  const raiz = contenido ? `<div id="root" data-ruta="${p.path}">${contenido}</div>` : RAIZ;
  const archivo = p.path === "/" ? "dist/index.html" : `dist${p.path}.html`;
  mkdirSync(dirname(archivo), { recursive: true });
  writeFileSync(archivo, plantilla.replace(SEO, () => etiquetas(p)).replace(RAIZ, () => raiz));
}

const privada = plantilla.replace(
  SEO,
  '<title>Casa Castro Carrero</title>\n    <meta name="robots" content="noindex, nofollow" />'
);
writeFileSync("dist/app-shell.html", privada);
writeFileSync("dist/404.html", privada);

const indexables = RUTAS_PUBLICAS.filter((p) => p.indexar);
writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexables.map((p) => `  <url><loc>${SITE_URL}${p.path}</loc></url>`).join("\n")}
</urlset>
`
);
// El panel no se nombra aquí: ya lleva "noindex" y no hace falta anunciarlo.
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

rmSync(SSR, { recursive: true, force: true });
console.log(`✓ ${RUTAS_PUBLICAS.length} páginas listas (${indexables.length} para Google) en ${SITE_URL}`);
process.exit(0);
