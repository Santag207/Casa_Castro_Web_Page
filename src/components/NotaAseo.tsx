import { Check, Plus } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useCatalogo } from "../context/CatalogContext";
import { formatCOP, textoAseo } from "../lib/pricing";

/** Deja claro qué aseo ya se está pagando y cuándo hace falta la limpieza
    extra, para que nadie la agregue sin necesitarla. */
export function NotaAseo({ personas }: { personas?: number }) {
  const { ajustes: a, extras } = useCatalogo();
  const { quantityOf, setQuantity } = useCart();
  const limpieza = extras.find((e) => e.id === "limpieza-extra");
  const agregada = limpieza ? quantityOf(limpieza.id) > 0 : false;

  // El aseo general que le toca a este grupo, si ya se sabe cuál es.
  const aseo =
    personas !== undefined
      ? personas > a.umbral_grupo_grande ? a.aseo_grupo_grande : a.aseo_normal
      : a.aseo_normal === a.aseo_grupo_grande ? a.aseo_normal : null;

  return (
    <div className="aseo">
      <div className="aseo__item aseo__item--incluido">
        <span className="tag">Ya incluido</span>
        <strong>Aseo general{aseo !== null ? ` · ${formatCOP(aseo)}` : ""}</strong>
        <span className="aseo__text">
          La limpieza general de la casa, una sola vez. Ya está en tu total
          {aseo === null ? ` (${textoAseo(a)})` : ""}, no tienes que agregar nada. No incluye lavar
          loza ni ollas.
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
            {limpieza.nombre} · +{formatCOP(limpieza.precio)}
          </strong>
          <span className="aseo__text">
            Para limpiar el asador (BBQ) o lo que quede muy sucio. Se suma al aseo general
            {aseo !== null ? `: con ella, el aseo queda en ${formatCOP(aseo + limpieza.precio)}` : ""}.
            Si dejan todo en estado normal, no la necesitas.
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
