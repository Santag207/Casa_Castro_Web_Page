import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { activarModoApp } from "./lib/instalar";
import { Home } from "./pages/Home";
import { Habitaciones } from "./pages/Habitaciones";
import { Amenidades } from "./pages/Amenidades";
import { AmenidadDetalle } from "./pages/AmenidadDetalle";
import { Galeria } from "./pages/Galeria";
import { Contacto } from "./pages/Contacto";
import { RecorridoVirtual } from "./pages/RecorridoVirtual";
import { Tienda } from "./pages/Tienda";
import { NoEncontrada } from "./pages/NoEncontrada";

// Se descargan solo cuando alguien las abre.
const Reservar = lazy(() => import("./pages/Reservar").then((m) => ({ default: m.Reservar })));
const MiReserva = lazy(() => import("./pages/MiReserva").then((m) => ({ default: m.MiReserva })));
const Verificar = lazy(() => import("./pages/Verificar").then((m) => ({ default: m.Verificar })));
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
    <>
      <ModoApp />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="habitaciones" element={<Habitaciones />} />
          <Route path="amenidades" element={<Amenidades />} />
          <Route path="amenidades/:id" element={<AmenidadDetalle />} />
          <Route path="recorrido" element={<RecorridoVirtual />} />
          <Route path="galeria" element={<Galeria />} />
          <Route path="tienda" element={<Tienda />} />
          <Route path="contacto" element={<Contacto />} />
          <Route path="reservar" element={<Reservar />} />
          <Route path="mi-reserva" element={<MiReserva />} />
          <Route path="verificar" element={<Verificar />} />
          <Route path="verificar/:qr" element={<Verificar />} />
          <Route path="*" element={<NoEncontrada />} />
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
    </>
  );
}
