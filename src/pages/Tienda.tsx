import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Plus } from "lucide-react";
import { IMAGES } from "../data/images";
import { useCatalogo } from "../context/CatalogContext";
import { useCart } from "../context/CartContext";
import { PageHero } from "../components/PageHero";
import { Tabs } from "../components/Tabs";
import { NotaAseo } from "../components/NotaAseo";
import { formatCOP } from "../lib/pricing";
import type { CategoriaExtra } from "../lib/types";

const CATEGORIAS: { id: CategoriaExtra | "all"; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "experiencias", label: "Experiencias" },
  { id: "gastronomia", label: "Gastronomía" },
  { id: "confort", label: "Confort" },
];

export function Tienda() {
  const { extras } = useCatalogo();
  const { quantityOf, setQuantity, itemCount, subtotal } = useCart();
  const [categoria, setCategoria] = useState<CategoriaExtra | "all">("all");

  const lista = categoria === "all" ? extras : extras.filter((e) => e.categoria === categoria);

  return (
    <>
      <PageHero
        title="Extras para tu estadía"
        subtitle="Agrégalos ahora y se suman al precio de tu reserva."
        image={IMAGES.pageHero.tienda}
      />

      <section className="section section--flush-top">
        <div className="container">
          <NotaAseo />
          <Tabs id="extras" label="Filtrar extras" options={CATEGORIAS} value={categoria} onChange={setCategoria} />

          <ul key={categoria} className="cards cards--shop stagger">
            {lista.map((e) => {
              const cantidad = quantityOf(e.id);
              return (
                <li key={e.id} className={`card${cantidad ? " card--selected" : ""}`}>
                  {e.popular && <span className="card__badge">El más pedido</span>}
                  {e.imagen && <img src={e.imagen} alt="" className="card__img" loading="lazy" />}
                  <div className="card__body">
                    <h2>{e.nombre}</h2>
                    <p>{e.descripcion}</p>
                    <p className="card__price">
                      {formatCOP(e.precio)} <small>{e.unidad}</small>
                    </p>
                    <button
                      type="button"
                      className={`btn btn--full ${cantidad ? "btn--primary" : "btn--line"}`}
                      aria-pressed={cantidad > 0}
                      onClick={() => setQuantity(e.id, cantidad ? 0 : 1)}
                    >
                      {cantidad ? (
                        <><Check size={17} /> Agregado · quitar</>
                      ) : (
                        <><Plus size={17} /> Agregar</>
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {itemCount > 0 && (
            <div className="shop-bar">
              <span>
                {itemCount} extra{itemCount > 1 ? "s" : ""} · <strong>{formatCOP(subtotal)}</strong>
              </span>
              <Link to="/reservar" className="btn btn--sun btn--sm">
                Continuar a reservar <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
