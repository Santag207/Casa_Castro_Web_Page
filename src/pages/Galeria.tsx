import { useState } from "react";
import { useCatalogo } from "../context/CatalogContext";
import { PageHero } from "../components/PageHero";
import { Lightbox } from "../components/Lightbox";
import { Tabs } from "../components/Tabs";

export function Galeria() {
  const { fotos } = useCatalogo();
  const [categoria, setCategoria] = useState("Todas");
  const [abierta, setAbierta] = useState<number | null>(null);

  const categorias = ["Todas", ...new Set(fotos.map((f) => f.categoria))];
  const visibles = categoria === "Todas" ? fotos : fotos.filter((f) => f.categoria === categoria);

  return (
    <>
      <PageHero title="Galería" subtitle="Fotos reales de la casa. Toca una para verla en grande." />

      <section className="section section--flush-top">
        <div className="container">
          <Tabs
            id="galeria"
            label="Filtrar fotos"
            options={categorias.map((c) => ({ id: c, label: c }))}
            value={categoria}
            onChange={setCategoria}
          />
          <ul key={categoria} className="gallery stagger">
            {visibles.map((f, i) => (
              <li key={f.id}>
                <button type="button" onClick={() => setAbierta(i)} aria-label={`Ampliar: ${f.descripcion}`}>
                  <img src={f.url} alt={f.descripcion} loading="lazy" />
                  <span>{f.descripcion}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Lightbox fotos={visibles} index={abierta} onChange={setAbierta} />
    </>
  );
}
