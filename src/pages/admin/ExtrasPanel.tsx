import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { useCatalogo } from "../../context/CatalogContext";
import { eliminarExtra, guardarExtra } from "../../lib/api";
import type { Extra } from "../../lib/types";

export function ExtrasPanel() {
  const { todosLosExtras, recargar } = useCatalogo();
  const [nuevo, setNuevo] = useState<Extra | null>(null);

  const crear = () =>
    setNuevo({
      id: crypto.randomUUID(),
      nombre: "",
      descripcion: "",
      precio: 0,
      unidad: "por estadía",
      categoria: "experiencias",
      imagen: "",
      popular: false,
      activo: true,
      orden: todosLosExtras.length + 1,
    });

  return (
    <>
      <div className="toolbar">
        <h2>Extras que ofreces</h2>
        <button type="button" className="btn btn--primary btn--sm" onClick={crear} disabled={Boolean(nuevo)}>
          <Plus size={16} /> Nuevo extra
        </button>
      </div>
      <div className="editor-grid">
        {nuevo && (
          <Editor key={nuevo.id} extra={nuevo} esNuevo alTerminar={() => setNuevo(null)} recargar={recargar} />
        )}
        {todosLosExtras.map((e) => (
          <Editor key={e.id} extra={e} recargar={recargar} />
        ))}
      </div>
    </>
  );
}

type EditorProps = {
  extra: Extra;
  esNuevo?: boolean;
  alTerminar?: () => void;
  recargar: () => Promise<void>;
};

function Editor({ extra, esNuevo, alTerminar, recargar }: EditorProps) {
  const [e, setE] = useState(extra);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado">("");
  const [error, setError] = useState("");
  const [borrando, setBorrando] = useState(false);

  const poner = <K extends keyof Extra>(k: K, v: Extra[K]) => {
    setE((prev) => ({ ...prev, [k]: v }));
    setEstado("");
  };

  const guardar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!e.nombre.trim()) return setError("Ponle un nombre.");
    setEstado("guardando");
    setError("");
    try {
      await guardarExtra(e);
      await recargar();
      setEstado("guardado");
      alTerminar?.();
    } catch (err) {
      setEstado("");
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    }
  };

  const borrar = async () => {
    try {
      await eliminarExtra(e.id);
      await recargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo borrar.");
    }
  };

  const id = (campo: string) => `${campo}-${e.id}`;

  return (
    <form className="panel editor" onSubmit={guardar}>
      <div className="field">
        <label htmlFor={id("nombre")}>Nombre</label>
        <input id={id("nombre")} value={e.nombre} onChange={(x) => poner("nombre", x.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={id("desc")}>Descripción</label>
        <textarea id={id("desc")} rows={2} value={e.descripcion} onChange={(x) => poner("descripcion", x.target.value)} />
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor={id("precio")}>Precio (COP)</label>
          <input id={id("precio")} type="number" min={0} step={1000} value={e.precio} onChange={(x) => poner("precio", Math.max(0, Math.round(Number(x.target.value))))} />
        </div>
        <div className="field">
          <label htmlFor={id("unidad")}>Se cobra</label>
          <input id={id("unidad")} value={e.unidad} onChange={(x) => poner("unidad", x.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor={id("cat")}>Categoría</label>
        <select id={id("cat")} value={e.categoria} onChange={(x) => poner("categoria", x.target.value as Extra["categoria"])}>
          <option value="experiencias">Experiencias</option>
          <option value="gastronomia">Gastronomía</option>
          <option value="confort">Confort</option>
        </select>
      </div>
      <label className="check">
        <input type="checkbox" checked={e.activo} onChange={(x) => poner("activo", x.target.checked)} />
        Visible en la página
      </label>
      <label className="check">
        <input type="checkbox" checked={e.popular} onChange={(x) => poner("popular", x.target.checked)} />
        Marcar como “el más pedido”
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="actions">
        {esNuevo ? (
          <button type="button" className="btn btn--line btn--sm" onClick={alTerminar}>Descartar</button>
        ) : borrando ? (
          <button type="button" className="btn btn--danger btn--sm" onClick={() => void borrar()}>Confirmar borrado</button>
        ) : (
          <button type="button" className="btn btn--line btn--sm" onClick={() => setBorrando(true)}>Borrar</button>
        )}
        <button type="submit" className="btn btn--primary btn--sm" disabled={estado === "guardando"}>
          {estado === "guardando" ? "Guardando…" : estado === "guardado" ? "Guardado ✓" : "Guardar"}
        </button>
      </div>
    </form>
  );
}
