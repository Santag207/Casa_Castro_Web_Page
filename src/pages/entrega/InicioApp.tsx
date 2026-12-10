/* Lo que se abre al tocar el ícono de la app: pide entrar y lleva a cada
   quien a lo suyo (el dueño al panel, el trabajador a la entrega). */
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Login, Marco } from "../../components/Acceso";
import { useSesionSegura } from "../../hooks/useSesionSegura";
import { cerrarSesion, soyAdmin } from "../../lib/api";
import { supabase } from "../../lib/supabase";

export function InicioApp() {
  const { acceso, aviso } = useSesionSegura("personal");
  const [destino, setDestino] = useState("");

  useEffect(() => {
    document.title = "Casa Castro";
    document.querySelector('meta[name="robots"]')?.setAttribute("content", "noindex, nofollow");
  }, []);

  useEffect(() => {
    if (acceso !== "dentro") {
      setDestino("");
      return;
    }
    soyAdmin()
      .then((admin) => setDestino(admin ? "/admin" : "/entrega"))
      .catch(() => setDestino("/entrega"));
  }, [acceso]);

  if (!supabase) return <Navigate to="/" replace />;
  if (acceso === "fuera") return <Login titulo="Casa Castro · Equipo" aviso={aviso} />;
  if (acceso === "sin-permiso") {
    return (
      <Marco>
        <h1>Esta cuenta no está en el equipo</h1>
        <p>Pídele al propietario que te agregue desde su panel.</p>
        <button type="button" className="btn btn--primary" onClick={() => void cerrarSesion()}>
          Usar otra cuenta
        </button>
      </Marco>
    );
  }
  if (destino) return <Navigate to={destino} replace />;
  return <Marco><p>Cargando…</p></Marco>;
}
