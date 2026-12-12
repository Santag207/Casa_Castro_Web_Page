/* Solo se usa al publicar: convierte cada página pública en HTML, para que
   Google y los enlaces compartidos vean su contenido sin ejecutar nada. */
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { CatalogProvider } from "./context/CatalogContext";
import { CartProvider } from "./context/CartContext";
import App from "./App";

export { RUTAS_PUBLICAS, SITE_URL } from "./data/seo";

export function dibujar(ruta: string): string {
  return renderToString(
    <StrictMode>
      <CatalogProvider>
        <CartProvider>
          <StaticRouter location={ruta}>
            <App />
          </StaticRouter>
        </CartProvider>
      </CatalogProvider>
    </StrictMode>
  );
}
