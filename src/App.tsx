import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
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

export default function App() {
  return (
    <BrowserRouter>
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
