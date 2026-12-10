import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Plus, ScanLine, Trash2 } from "lucide-react";
import {
  agregarTrabajador,
  eliminarItem,
  equipo,
  guardarItem,
  itemsRevision,
  quitarTrabajador,
  type ItemRevision,
  type Trabajador,
} from "../../lib/entregas";

export function EquipoPanel() {
  const [personas, setPersonas] = useState<Trabajador[]>([]);
  const [items, setItems] = useState<ItemRevision[]>([]);
  const [correo, setCorreo] = useState("");
  const [area, setArea] = useState("General");
  const [nombre, setNombre] = useState("");
  const [porBorrar, setPorBorrar] = useState("");
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const [e, i] = await Promise.all([equipo(), itemsRevision(true)]);
    setPersonas(e);
    setItems(i);
  }, []);

  useEffect(() => {
    cargar().catch((e: Error) => setError(e.message));
  }, [cargar]);

  const intentar = async (accion: () => Promise<void>) => {
    setError("");
    try {
      await accion();
      await cargar();
      setPorBorrar("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    }
  };

  const agregar = (e: FormEvent) => {
    e.preventDefault();
    if (!correo.trim()) return;
    void intentar(async () => {
      await agregarTrabajador(correo.trim());
      setCorreo("");
    });
  };

  const agregarPunto = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !area.trim()) return;
    void intentar(async () => {
      await guardarItem({ area: area.trim(), nombre: nombre.trim(), orden: Math.max(0, ...items.map((i) => i.orden)) + 1 });
      setNombre("");
    });
  };

  return (
    <div className="split">
      <section className="panel">
        <h2>Quién entrega la casa</h2>
        <p className="hint">
          Solo pueden ver reservas y hacer check-in y check-out. No ven precios, pagos ni este panel.
        </p>
        <Link to="/entrega" className="btn btn--primary btn--full">
          <ScanLine size={18} /> Abrir la entrega de la casa
        </Link>
        <form onSubmit={agregar} className="block">
          <div className="field">
            <label htmlFor="t-correo">Correo del trabajador</label>
            <input id="t-correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} />
            <span className="hint">La cuenta debe existir: créala en Supabase, en Authentication → Add user.</span>
          </div>
          <button type="submit" className="btn btn--line btn--sm">
            <Plus size={16} /> Agregar al equipo
          </button>
        </form>
        {error && <p className="form-error" role="alert">{error}</p>}
        <ul className="agenda block">
          {personas.map((p) => (
            <li key={p.user_id} className="agenda__item">
              <div>{p.correo}</div>
              {porBorrar === p.user_id ? (
                <button type="button" className="btn btn--danger btn--sm" onClick={() => void intentar(() => quitarTrabajador(p.user_id))}>
                  Quitar
                </button>
              ) : (
                <button type="button" className="icon-btn icon-btn--sm" aria-label={`Quitar a ${p.correo}`} onClick={() => setPorBorrar(p.user_id)}>
                  <Trash2 size={15} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Lista de revisión</h2>
        <p className="hint">Lo que se revisa al entregar y al recibir la casa.</p>
        <form onSubmit={agregarPunto} className="panel">
          <div className="form-row">
            <div className="field">
              <label htmlFor="i-area">Lugar</label>
              <input id="i-area" maxLength={40} value={area} onChange={(e) => setArea(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="i-nombre">Qué revisar</label>
              <input id="i-nombre" maxLength={80} placeholder="Ej: Ventilador del corredor" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn btn--line btn--sm">
            <Plus size={16} /> Agregar a la lista
          </button>
        </form>
        <ul className="agenda block">
          {items.map((i) => (
            <li key={i.id} className="agenda__item">
              <div>
                <strong>{i.nombre}</strong>
                <span>{i.area}</span>
              </div>
              {porBorrar === i.id ? (
                <button type="button" className="btn btn--danger btn--sm" onClick={() => void intentar(() => eliminarItem(i.id))}>
                  Borrar
                </button>
              ) : (
                <button type="button" className="icon-btn icon-btn--sm" aria-label={`Borrar ${i.nombre}`} onClick={() => setPorBorrar(i.id)}>
                  <Trash2 size={15} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
