import { useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2, Upload } from "lucide-react";
import { useCatalogo } from "../../context/CatalogContext";
import { actualizarFoto, eliminarFoto, subirFoto } from "../../lib/api";
import type { Foto } from "../../lib/types";

const CATEGORIAS = ["Piscina", "Exterior", "Interior", "Habitaciones", "BBQ"];

export function FotosPanel() {
  const { todasLasFotos: fotos, recargar } = useCatalogo();
  const [categoria, setCategoria] = useState(CATEGORIAS[0]);
  const [progreso, setProgreso] = useState("");
  const [error, setError] = useState("");
  const [porBorrar, setPorBorrar] = useState("");

  const intentar = async (accion: () => Promise<void>) => {
    setError("");
    try {
      await accion();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    }
    await recargar();
  };

  const subir = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!archivos.length) return;
    let orden = Math.max(0, ...fotos.map((f) => f.orden));
    await intentar(async () => {
      for (const [i, archivo] of archivos.entries()) {
        setProgreso(`Subiendo ${i + 1} de ${archivos.length}…`);
        await subirFoto(archivo, categoria, ++orden);
      }
    });
    setProgreso("");
  };

  const mover = (i: number, paso: -1 | 1) => {
    const lista = [...fotos];
    const j = i + paso;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    void intentar(async () => {
      await Promise.all(
        lista.map((f, n) => (f.orden !== n + 1 ? actualizarFoto(f.id, { orden: n + 1 }) : null))
      );
    });
  };

  return (
    <>
      <div className="toolbar">
        <h2>Fotos de la galería</h2>
        <div className="toolbar__group">
          <select aria-label="Categoría de las fotos nuevas" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
          </select>
          <label className="btn btn--primary btn--sm file-btn">
            <Upload size={16} /> {progreso || "Subir fotos"}
            <input type="file" accept="image/*" multiple onChange={subir} disabled={Boolean(progreso)} />
          </label>
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}

      <ul className="photo-grid">
        {fotos.map((f, i) => (
          <li key={f.id} className={`panel photo${f.visible ? "" : " photo--hidden"}`}>
            <img src={f.url} alt={f.descripcion} loading="lazy" />
            <Descripcion foto={f} guardar={(descripcion) => intentar(() => actualizarFoto(f.id, { descripcion }))} />
            <select
              aria-label="Categoría"
              value={f.categoria}
              onChange={(e) => void intentar(() => actualizarFoto(f.id, { categoria: e.target.value }))}
            >
              {[...new Set([...CATEGORIAS, f.categoria])].map((c) => <option key={c}>{c}</option>)}
            </select>
            <div className="actions">
              <button type="button" className="icon-btn icon-btn--sm" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Mover antes">
                <ArrowUp size={15} />
              </button>
              <button type="button" className="icon-btn icon-btn--sm" onClick={() => mover(i, 1)} disabled={i === fotos.length - 1} aria-label="Mover después">
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                onClick={() => void intentar(() => actualizarFoto(f.id, { visible: !f.visible }))}
                aria-label={f.visible ? "Ocultar" : "Mostrar"}
              >
                {f.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              {porBorrar === f.id ? (
                <button type="button" className="btn btn--danger btn--sm" onClick={() => void intentar(() => eliminarFoto(f))}>
                  Borrar
                </button>
              ) : (
                <button type="button" className="icon-btn icon-btn--sm" onClick={() => setPorBorrar(f.id)} aria-label="Borrar foto">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Descripcion({ foto, guardar }: { foto: Foto; guardar: (d: string) => void }) {
  const [texto, setTexto] = useState(foto.descripcion);
  return (
    <input
      aria-label="Descripción de la foto"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={() => texto !== foto.descripcion && guardar(texto)}
    />
  );
}
