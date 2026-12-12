import { Suspense, useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { WhatsAppFloat } from "./WhatsAppFloat";
import { CartDrawer } from "./CartDrawer";
import { JsonLd } from "./JsonLd";
import { usePageSEO } from "../hooks/usePageSEO";

export function Layout() {
  const { pathname } = useLocation();
  usePageSEO();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <JsonLd />
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <Header />
      {/* Solo animación de entrada: sin salida no hay pantallas en blanco. */}
      <main id="contenido" key={pathname} className="main page-enter">
        <Suspense fallback={<p className="container cargando">Cargando…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppFloat />
      <CartDrawer />
    </MotionConfig>
  );
}
