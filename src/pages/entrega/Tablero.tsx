import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, ScanLine, Search, Users } from "lucide-react";
import { buscarFicha, tablero, type Turno } from "../../lib/entregas";
import { fechaCorta } from "../../lib/dates";
import { Escaner } from "./Escaner";

export function Tablero() {
  const navigate = useNavigate();
  const [datos, setDatos] = useState<{ hoy: string; reservas: Turno[] } | null>(null);
  const [escaneando, setEscaneando] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const cargar = () => tablero().then(setDatos).catch((e: Error) => setError(e.message));
    void cargar();
    const alVolver = () => document.visibilityState === "visible" && void cargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, []);

  const abrir = async (por: { qr: string } | { codigo: string }) => {
    setEscaneando(false);
    setError("");
    try {
      const ficha = await buscarFicha(por);
      if (ficha) navigate(`/entrega/${ficha.qr}`);
      else setError("No hay ninguna reserva con ese código. No entregues la casa.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo buscar.");
    }
  };

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const limpio = codigo.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^CC/, "");
    if (limpio.length !== 7) return setError("El código tiene 7 letras o números después de CC-.");
    void abrir({ codigo: `CC-${limpio}` });
  };

  const hoy = datos?.hoy ?? "";
  const todas = datos?.reservas ?? [];
  const adentro = todas.filter((r) => r.llegada_en && !r.salida_en);
  const grupos = [
    { titulo: "Salen hoy", lista: adentro.filter((r) => r.salida <= hoy) },
    { titulo: "Llegan hoy", lista: todas.filter((r) => !r.llegada_en && r.entrada <= hoy && r.salida >= hoy) },
    { titulo: "En la casa", lista: adentro.filter((r) => r.salida > hoy) },
    { titulo: "Próximas", lista: todas.filter((r) => !r.llegada_en && r.entrada > hoy) },
  ];

  return (
    <>
      <button type="button" className="scan-btn" onClick={() => setEscaneando(true)}>
        <ScanLine size={34} />
        <span>
          <strong>Escanear QR</strong>
          <small>Del correo o del celular del huésped</small>
        </span>
      </button>

      <form className="code-search" onSubmit={buscar}>
        <input
          aria-label="Código de reserva"
          placeholder="o escribe el código"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={14}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
        />
        <button type="submit" className="btn btn--primary" aria-label="Buscar">
          <Search size={19} />
        </button>
      </form>

      {error && <p className="form-error" role="alert">{error}</p>}

      {!datos && !error && <p className="hint">Cargando…</p>}
      {datos && todas.length === 0 && (
        <p className="empty">No hay llegadas ni salidas pendientes.</p>
      )}

      {grupos.map(
        (g) =>
          g.lista.length > 0 && (
            <section key={g.titulo} className="turns">
              <h2>
                {g.titulo} <span>{g.lista.length}</span>
              </h2>
              <ul className="stagger">
                {g.lista.map((r) => (
                  <li key={r.qr}>
                    <button type="button" className="turn" onClick={() => navigate(`/entrega/${r.qr}`)}>
                      <span className="turn__who">
                        <strong>{r.nombre || "Sin nombre"}</strong>
                        <small>
                          {fechaCorta(r.entrada)} → {fechaCorta(r.salida)}
                        </small>
                      </span>
                      {r.estado !== "confirmada" && <span className="badge badge--warn">Falta pago</span>}
                      <span className="turn__people">
                        <Users size={16} /> {r.personas}
                      </span>
                      <ChevronRight size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )
      )}

      {escaneando && <Escaner alLeer={(r) => void abrir(r)} cerrar={() => setEscaneando(false)} />}
    </>
  );
}
