import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { eliminarItem, guardarItem, itemsRevision, type ItemRevision } from "../../lib/entregas";
import { PersonasEquipo } from "./PersonasEquipo";

export function EquipoPanel() {
  const [items, setItems] = useState<ItemRevision[]>([]);
  const [area, setArea] = useState("General");
  const [nombre, setNombre] = useState("");
  const [porBorrar, setPorBorrar] = useState("");
  const [error, setError] = useState("");

  const cargar = useCallback(async () => setItems(await itemsRevision(true)), []);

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
      <PersonasEquipo />

      <section>
        <h2>Lista de revisión</h2>
        <p className="hint">Lo que se revisa al entregar y al recibir la casa.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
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
