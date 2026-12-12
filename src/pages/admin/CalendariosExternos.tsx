/* Conectar el calendario con Airbnb, Booking y otras: evita reservas dobles. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Copy, RefreshCw, Trash2 } from "lucide-react";
import {
  agregarCalendario,
  enlacePropio,
  guardarEnlace,
  listarCalendarios,
  quitarCalendario,
  sincronizarCalendarios,
  type CalendarioExterno,
} from "../../lib/calendarios";
import { fechaCorta } from "../../lib/dates";

const cuando = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" });

export function CalendariosExternos({ alCambiar }: { alCambiar: () => Promise<void> }) {
  const [lista, setLista] = useState<CalendarioExterno[]>([]);
  const [enlaces, setEnlaces] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState("");
  const [porQuitar, setPorQuitar] = useState("");

  const cargar = useCallback(async () => {
    const datos = await listarCalendarios();
    setLista(datos);
    setEnlaces(Object.fromEntries(datos.map((c) => [c.id, c.url])));
  }, []);

  useEffect(() => {
    cargar().catch((e: Error) => setError(e.message));
  }, [cargar]);

  const intentar = async (accion: () => Promise<void>) => {
    setError("");
    setOcupado(true);
    try {
      await accion();
      await cargar();
      await alCambiar();
      setPorQuitar("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setOcupado(false);
    }
  };

  const guardar = (e: FormEvent, c: CalendarioExterno) => {
    e.preventDefault();
    void intentar(async () => {
      await guardarEnlace(c.id, (enlaces[c.id] ?? "").trim());
      await sincronizarCalendarios();
    });
  };

  const copiar = async (c: CalendarioExterno) => {
    try {
      await navigator.clipboard.writeText(enlacePropio(c.llave));
      setCopiado(c.id);
      window.setTimeout(() => setCopiado(""), 2000);
    } catch {
      setError("No se pudo copiar. Selecciona el enlace y cópialo a mano.");
    }
  };

  const falta = ["Airbnb", "Booking"].filter((n) => !lista.some((c) => c.nombre === n));

  return (
    <section className="panel sync">
      <h2>Airbnb y Booking</h2>
      <p className="hint">
        Conecta los calendarios para que una fecha reservada en un lado se bloquee en el otro. Se actualizan
        cada 30 minutos.
      </p>

      {error && <p className="form-error" role="alert">{error}</p>}

      {lista.map((c) => (
        <div key={c.id} className="sync__item">
          <h3>{c.nombre}</h3>

          {c.cruces.length > 0 && (
            <p className="form-error" role="alert">
              <strong>Reserva doble:</strong>{" "}
              {c.cruces.map((x) => `${x.codigo} (${fechaCorta(x.entrada)} a ${fechaCorta(x.salida)})`).join(", ")}. Esas
              fechas están reservadas aquí y también en {c.nombre}.
            </p>
          )}

          <div className="field">
            <label htmlFor={`sale-${c.id}`}>1. Copia este enlace y pégalo en {c.nombre}</label>
            <div className="sync__fila">
              <input id={`sale-${c.id}`} readOnly value={enlacePropio(c.llave)} onFocus={(e) => e.target.select()} />
              <button type="button" className="btn btn--line btn--sm" onClick={() => void copiar(c)}>
                <Copy size={15} /> {copiado === c.id ? "Copiado ✓" : "Copiar"}
              </button>
            </div>
          </div>

          <form onSubmit={(e) => guardar(e, c)} className="field">
            <label htmlFor={`entra-${c.id}`}>2. Pega aquí el enlace del calendario de {c.nombre}</label>
            <div className="sync__fila">
              <input
                id={`entra-${c.id}`}
                type="url"
                placeholder="https://…ics"
                value={enlaces[c.id] ?? ""}
                onChange={(e) => setEnlaces({ ...enlaces, [c.id]: e.target.value })}
              />
              <button type="submit" className="btn btn--primary btn--sm" disabled={ocupado}>
                {ocupado ? "Leyendo…" : "Conectar"}
              </button>
            </div>
          </form>

          <p className="hint">
            {c.error
              ? `No se pudo leer: ${c.error}`
              : c.ok_en
                ? `Actualizado el ${cuando(c.ok_en)}`
                : "Todavía no se ha leído su calendario."}
          </p>

          {porQuitar === c.id ? (
            <button type="button" className="btn btn--danger btn--sm" disabled={ocupado} onClick={() => void intentar(() => quitarCalendario(c.id))}>
              Sí, desconectar y liberar sus fechas
            </button>
          ) : (
            <button type="button" className="btn btn--line btn--sm" onClick={() => setPorQuitar(c.id)}>
              <Trash2 size={15} /> Desconectar
            </button>
          )}
        </div>
      ))}

      <div className="sync__botones">
        {falta.map((n) => (
          <button key={n} type="button" className="btn btn--line btn--sm" disabled={ocupado} onClick={() => void intentar(() => agregarCalendario(n))}>
            Conectar {n}
          </button>
        ))}
        {lista.some((c) => c.url) && (
          <button type="button" className="btn btn--line btn--sm" disabled={ocupado} onClick={() => void intentar(sincronizarCalendarios)}>
            <RefreshCw size={15} /> Actualizar ahora
          </button>
        )}
      </div>
    </section>
  );
}
