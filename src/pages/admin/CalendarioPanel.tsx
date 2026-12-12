import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Calendar } from "../../components/Calendar";
import { Tabs } from "../../components/Tabs";
import { CalendariosExternos } from "./CalendariosExternos";
import { ESTADOS } from "../../data/estados";
import { crearReservaManual, eliminarReserva } from "../../lib/api";
import { fechaCorta, hoyISO, noches } from "../../lib/dates";
import { formatCOP } from "../../lib/pricing";
import type { Estado, Reserva } from "../../lib/types";

const OCUPAN: Estado[] = ["pendiente", "en_revision", "confirmada", "completada", "bloqueo"];

type Tipo = "bloqueo" | "confirmada";

export function CalendarioPanel({ reservas, recargar }: { reservas: Reserva[]; recargar: () => Promise<void> }) {
  const [entrada, setEntrada] = useState("");
  const [salida, setSalida] = useState("");
  const [tipo, setTipo] = useState<Tipo>("bloqueo");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [total, setTotal] = useState("");
  const [pagado, setPagado] = useState("");
  const [nota, setNota] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [porBorrar, setPorBorrar] = useState("");

  const activas = reservas.filter((r) => OCUPAN.includes(r.estado) && r.salida >= hoyISO());

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!noches(entrada, salida)) return setError("Elige la llegada y la salida en el calendario.");
    if (tipo === "confirmada" && !nombre.trim()) return setError("Escribe el nombre del huésped.");
    setGuardando(true);
    setError("");
    try {
      await crearReservaManual(
        tipo === "bloqueo"
          ? { estado: "bloqueo", entrada, salida, notas_admin: nota }
          : {
              estado: "confirmada",
              entrada,
              salida,
              nombre: nombre.trim(),
              telefono: telefono.trim(),
              total: Math.max(0, Number(total) || 0),
              pagado: Math.max(0, Number(pagado) || 0),
              notas_admin: nota,
            }
      );
      setEntrada("");
      setSalida("");
      setNombre("");
      setTelefono("");
      setTotal("");
      setPagado("");
      setNota("");
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  };

  const borrar = async (id: string) => {
    try {
      await eliminarReserva(id);
      setPorBorrar("");
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo borrar.");
    }
  };

  return (
    <>
    <div className="split">
      <form className="panel" onSubmit={guardar}>
        <h2>Ocupar fechas</h2>
        <p className="hint">Para uso familiar, mantenimiento o reservas que te llegaron por fuera de la página.</p>
        <Tabs
          id="tipo"
          label="Tipo de ocupación"
          options={[{ id: "bloqueo" as const, label: "Bloquear fechas" }, { id: "confirmada" as const, label: "Anotar reserva" }]}
          value={tipo}
          onChange={setTipo}
        />
        <Calendar
          entrada={entrada}
          salida={salida}
          ocupados={activas}
          onChange={(a, b) => {
            setEntrada(a);
            setSalida(b);
          }}
        />
        {tipo === "confirmada" && (
          <>
            <div className="field">
              <label htmlFor="m-nombre">Nombre del huésped</label>
              <input id="m-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="m-tel">Celular</label>
              <input id="m-tel" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="m-total">Valor total</label>
                <input id="m-total" type="number" min={0} step={1000} value={total} onChange={(e) => setTotal(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="m-pagado">Ya pagó</label>
                <input id="m-pagado" type="number" min={0} step={1000} value={pagado} onChange={(e) => setPagado(e.target.value)} />
              </div>
            </div>
          </>
        )}
        <div className="field">
          <label htmlFor="m-nota">Nota (solo tú la ves)</label>
          <input id="m-nota" value={nota} onChange={(e) => setNota(e.target.value)} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--primary btn--full" disabled={guardando}>
          {guardando ? "Guardando…" : tipo === "bloqueo" ? "Bloquear fechas" : "Guardar reserva"}
        </button>
      </form>

      <section>
        <h2>Lo que viene</h2>
        {activas.length === 0 ? (
          <div className="empty"><p>No hay fechas ocupadas. El calendario está libre.</p></div>
        ) : (
          <ul className="agenda">
            {activas.map((r) => (
              <li key={r.id} className={`agenda__item agenda__item--${ESTADOS[r.estado].tono}`}>
                <div>
                  <strong>{fechaCorta(r.entrada)} → {fechaCorta(r.salida)}</strong>
                  <span>
                    {r.estado === "bloqueo" ? r.notas_admin || "Fechas bloqueadas" : `${r.nombre} · ${formatCOP(r.total)}`}
                  </span>
                </div>
                <span className={`badge badge--${ESTADOS[r.estado].tono}`}>{ESTADOS[r.estado].nombre}</span>
                {r.estado === "bloqueo" && !r.calendario_id &&
                  (porBorrar === r.id ? (
                    <button type="button" className="btn btn--danger btn--sm" onClick={() => void borrar(r.id)}>
                      Confirmar
                    </button>
                  ) : (
                    <button type="button" className="icon-btn icon-btn--sm" aria-label="Liberar fechas" onClick={() => setPorBorrar(r.id)}>
                      <Trash2 size={15} />
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
    <CalendariosExternos alCambiar={recargar} />
    </>
  );
}
