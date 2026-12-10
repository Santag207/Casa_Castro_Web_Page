import { Check, Plus } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useCatalogo } from "../context/CatalogContext";
import { formatCOP } from "../lib/pricing";

/** Deja claro qué aseo ya se está pagando y cuándo hace falta la limpieza
    extra, para que nadie la agregue sin necesitarla. */
export function NotaAseo({ personas }: { personas?: number }) {
  const { ajustes: a, extras } = useCatalogo();
  const { quantityOf, setQuantity } = useCart();
  const limpieza = extras.find((e) => e.id === "limpieza-extra");
  const agregada = limpieza ? quantityOf(limpieza.id) > 0 : false;

  const valorAseo =
    personas === undefined
      ? `${formatCOP(a.aseo_normal)} a ${formatCOP(a.aseo_grupo_grande)} según el grupo`
      : formatCOP(personas > a.umbral_grupo_grande ? a.aseo_grupo_grande : a.aseo_normal);

  return (
    <div className="aseo">
      <div className="aseo__item aseo__item--incluido">
        <span className="tag">Ya incluido</span>
        <strong>Aseo normal</strong>
        <span className="aseo__text">
          La limpieza general de la casa. Ya está en tu total ({valorAseo}), no tienes que agregar
          nada. No incluye lavar loza ni ollas.
        </span>
      </div>
      {limpieza && (
        <button
          type="button"
          className="aseo__item aseo__item--boton"
          aria-pressed={agregada}
          onClick={() => setQuantity(limpieza.id, agregada ? 0 : 1)}
        >
          <span className="tag">Opcional</span>
          <strong>
            {limpieza.nombre} · {formatCOP(limpieza.precio)}
          </strong>
          <span className="aseo__text">
            Solo para el asador, cosas demasiado sucias o lo que el aseo normal no cubre. Si dejan
            todo en estado normal, no la necesitas.
          </span>
          <span className="aseo__accion">
            {agregada ? (
              <>
                <Check size={16} strokeWidth={3} /> Agregada · toca para quitar
              </>
            ) : (
              <>
                <Plus size={16} strokeWidth={3} /> Toca para agregarla
              </>
            )}
          </span>
        </button>
      )}
    </div>
  );
}
