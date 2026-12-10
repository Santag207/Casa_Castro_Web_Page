/* Apartado para quien entrega y recibe la casa (propietario o trabajador). */
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { LogOut } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { Login, Marco } from "../../components/Acceso";
import { Logo } from "../../components/Logo";
import { InstalarApp } from "../../components/InstalarApp";
import { cerrarSesion } from "../../lib/api";
import { useSesionSegura } from "../../hooks/useSesionSegura";
import { supabase } from "../../lib/supabase";
import { Tablero } from "./Tablero";
import { Ficha } from "./Ficha";
import "../../styles/entrega.css";

export function Entrega() {
  const { qr } = useParams();
  const { acceso, aviso } = useSesionSegura("personal");

  useEffect(() => {
    document.title = "Entrega de la casa";
    document.querySelector('meta[name="robots"]')?.setAttribute("content", "noindex, nofollow");
  }, []);

  if (!supabase) {
    return (
      <Marco>
        <h1>Falta conectar la base de datos</h1>
        <Link to="/" className="btn btn--primary">Volver a la página</Link>
      </Marco>
    );
  }
  if (acceso === "cargando") return <Marco><p>Cargando…</p></Marco>;
  if (acceso === "fuera") return <Login titulo="Entrega de la casa" aviso={aviso} />;
  if (acceso === "sin-permiso") {
    return (
      <Marco>
        <h1>Esta cuenta no está en el equipo</h1>
        <p>Pídele al propietario que te agregue desde su panel, en “Equipo”.</p>
        <button type="button" className="btn btn--primary" onClick={() => void cerrarSesion()}>
          Usar otra cuenta
        </button>
      </Marco>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="entrega">
        <header className="entrega__bar">
          <Link to="/entrega" className="entrega__brand">
            <Logo size={40} /> Entrega
          </Link>
          <button type="button" className="btn btn--line btn--sm" onClick={() => void cerrarSesion()}>
            <LogOut size={15} /> Salir
          </button>
        </header>
        <main className="entrega__main">
          {qr ? (
            <Ficha key={qr} qr={qr} />
          ) : (
            <>
              <Tablero />
              <InstalarApp />
            </>
          )}
        </main>
      </div>
    </MotionConfig>
  );
}
