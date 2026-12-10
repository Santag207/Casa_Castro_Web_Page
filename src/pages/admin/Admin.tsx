import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, LogOut, RefreshCw, ScanLine } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { Logo } from "../../components/Logo";
import { InstalarApp } from "../../components/InstalarApp";
import { Login, Marco } from "../../components/Acceso";
import { Tabs } from "../../components/Tabs";
import { cerrarSesion, listarReservas } from "../../lib/api";
import { useSesionSegura } from "../../hooks/useSesionSegura";
import { supabase } from "../../lib/supabase";
import type { Reserva } from "../../lib/types";
import { ReservasPanel } from "./ReservasPanel";
import { CalendarioPanel } from "./CalendarioPanel";
import { ExtrasPanel } from "./ExtrasPanel";
import { FotosPanel } from "./FotosPanel";
import { AjustesPanel } from "./AjustesPanel";
import { EquipoPanel } from "./EquipoPanel";
import "../../styles/admin.css";

type Vista = "reservas" | "calendario" | "equipo" | "extras" | "fotos" | "ajustes";

const VISTAS = [
  { id: "reservas" as const, label: "Reservas" },
  { id: "calendario" as const, label: "Calendario" },
  { id: "equipo" as const, label: "Entrega y equipo" },
  { id: "extras" as const, label: "Extras" },
  { id: "fotos" as const, label: "Fotos" },
  { id: "ajustes" as const, label: "Precios y pagos" },
];

export function Admin() {
  const { acceso, aviso } = useSesionSegura("admin");

  useEffect(() => {
    document.title = "Panel del propietario";
    let robots = document.querySelector('meta[name="robots"]');
    robots?.setAttribute("content", "noindex, nofollow");
  }, []);

  if (!supabase) {
    return (
      <Marco>
        <h1>Falta conectar la base de datos</h1>
        <p>
          Crea el archivo <code>.env.local</code> con la dirección y la llave pública de tu
          proyecto de Supabase. Los pasos están en el <code>README.md</code>.
        </p>
        <Link to="/" className="btn btn--primary">Volver a la página</Link>
      </Marco>
    );
  }

  if (acceso === "cargando") {
    return <Marco><p>Cargando…</p></Marco>;
  }

  if (acceso === "fuera") return <Login titulo="Panel del propietario" aviso={aviso} />;

  if (acceso === "sin-permiso") {
    return (
      <Marco>
        <h1>Esta cuenta no tiene permiso</h1>
        <p>Iniciaste sesión, pero la cuenta no está registrada como propietaria.</p>
        <button type="button" className="btn btn--primary" onClick={() => void cerrarSesion()}>
          Usar otra cuenta
        </button>
      </Marco>
    );
  }

  return <Panel />;
}

function Panel() {
  const [vista, setVista] = useState<Vista>("reservas");
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const recargar = useCallback(async () => {
    try {
      setReservas(await listarReservas());
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las reservas.");
    } finally {
      setCargando(false);
    }
  }, []);

  // Se actualiza solo cada minuto y al volver a la pestaña.
  useEffect(() => {
    void recargar();
    const t = window.setInterval(() => void recargar(), 60_000);
    const alVolver = () => document.visibilityState === "visible" && void recargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [recargar]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="admin">
        <header className="admin__head">
          <div className="container admin__bar">
            <span className="admin__brand"><Logo size={44} /> Panel</span>
            <button type="button" className="icon-btn" onClick={() => void recargar()} aria-label="Actualizar">
              <RefreshCw size={17} />
            </button>
            <Link to="/entrega" className="icon-btn" aria-label="Entregar o recibir la casa">
              <ScanLine size={17} />
            </Link>
            <Link to="/" className="icon-btn" aria-label="Ver la página">
              <ExternalLink size={17} />
            </Link>
            <button type="button" className="btn btn--line btn--sm" onClick={() => void cerrarSesion()}>
              <LogOut size={15} /> Salir
            </button>
          </div>
          <div className="container admin__tabs">
            <Tabs
              id="admin"
              label="Secciones del panel"
              options={VISTAS}
              value={vista}
              onChange={setVista}
            />
          </div>
        </header>

        <main className="container admin__main">
          {error && <p className="form-error" role="alert">{error}</p>}
          {vista === "reservas" && <ReservasPanel reservas={reservas} cargando={cargando} recargar={recargar} />}
          {vista === "calendario" && <CalendarioPanel reservas={reservas} recargar={recargar} />}
          {vista === "equipo" && <EquipoPanel />}
          {vista === "extras" && <ExtrasPanel />}
          {vista === "fotos" && <FotosPanel />}
          {vista === "ajustes" && <AjustesPanel />}
          <InstalarApp />
        </main>
      </div>
    </MotionConfig>
  );
}
