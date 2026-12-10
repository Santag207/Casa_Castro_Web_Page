import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { activarModoApp } from "./lib/instalar";
import { Home } from "./pages/Home";
import { Habitaciones } from "./pages/Habitaciones";
import { Amenidades } from "./pages/Amenidades";
import { Galeria } from "./pages/Galeria";
import { Contacto } from "./pages/Contacto";
import { Reservar } from "./pages/Reservar";
import { MiReserva } from "./pages/MiReserva";
import { RecorridoVirtual } from "./pages/RecorridoVirtual";
import { Tienda } from "./pages/Tienda";
import { Verificar } from "./pages/Verificar";

// El panel solo se descarga cuando el propietario entra.
const Admin = lazy(() => import("./pages/admin/Admin").then((m) => ({ default: m.Admin })));
const Entrega = lazy(() => import("./pages/entrega/Entrega").then((m) => ({ default: m.Entrega })));
const InicioApp = lazy(() => import("./pages/entrega/InicioApp").then((m) => ({ default: m.InicioApp })));

/** La app solo se puede instalar desde las páginas del equipo. */
function ModoApp() {
  const { pathname } = useLocation();
  const delEquipo = /^\/(app|admin|entrega)(\/|$)/.test(pathname);
  useEffect(() => (delEquipo ? activarModoApp() : undefined), [delEquipo]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ModoApp />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="habitaciones" element={<Habitaciones />} />
          <Route path="amenidades" element={<Amenidades />} />
          <Route path="recorrido" element={<RecorridoVirtual />} />
          <Route path="galeria" element={<Galeria />} />
          <Route path="tienda" element={<Tienda />} />
          <Route path="contacto" element={<Contacto />} />
          <Route path="reservar" element={<Reservar />} />
          <Route path="mi-reserva" element={<MiReserva />} />
          <Route path="verificar" element={<Verificar />} />
          <Route path="verificar/:qr" element={<Verificar />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        {["entrega", "entrega/:qr"].map((ruta) => (
          <Route
            key={ruta}
            path={ruta}
            element={
              <Suspense fallback={<p style={{ padding: "2rem" }}>Cargando…</p>}>
                <Entrega />
              </Suspense>
            }
          />
        ))}
        <Route
          path="app"
          element={
            <Suspense fallback={<p style={{ padding: "2rem" }}>Cargando…</p>}>
              <InicioApp />
            </Suspense>
          }
        />
        <Route
          path="admin"
          element={
            <Suspense fallback={<p style={{ padding: "2rem" }}>Cargando…</p>}>
              <Admin />
            </Suspense>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
