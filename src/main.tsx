import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { CatalogProvider } from "./context/CatalogContext";
import { CartProvider } from "./context/CartContext";
import App from "./App";
import "./index.css";

const raiz = document.getElementById("root")!;
const app = (
  <StrictMode>
    <CatalogProvider>
      <CartProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </CartProvider>
    </CatalogProvider>
  </StrictMode>
);

// Si el HTML ya trae esta misma página dibujada, se aprovecha; si no, se dibuja.
if (raiz.dataset.ruta === window.location.pathname) hydrateRoot(raiz, app);
else createRoot(raiz).render(app);
