import { readdirSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import hosting from "./vercel.json";

// `npm run preview` usa las mismas cabeceras de seguridad que el sitio publicado.
const headers = Object.fromEntries(hosting.headers[0].headers.map((h) => [h.key, h.value]));

// La dirección que se le dice a Google. Vercel la entrega sola: si algún día
// compras un dominio y lo conectas ahí, cambia en la siguiente publicación.
const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL || "casa-castro-web-page.vercel.app";
const sitio = (process.env.VITE_SITE_URL || `https://${dominio}`).replace(/\/+$/, "");

const fotosEspacios = readdirSync("public/images/espacios").filter((f) => f.endsWith(".jpg"));

export default defineConfig({
  plugins: [react()],
  preview: { headers },
  define: {
    __SITIO__: JSON.stringify(sitio),
    __FOTOS_ESPACIOS__: JSON.stringify(fotosEspacios),
  },
});
