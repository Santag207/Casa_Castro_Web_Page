import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import hosting from "./vercel.json";

// `npm run preview` usa las mismas cabeceras de seguridad que el sitio publicado.
const headers = Object.fromEntries(hosting.headers[0].headers.map((h) => [h.key, h.value]));

export default defineConfig({
  plugins: [react()],
  preview: { headers },
});
