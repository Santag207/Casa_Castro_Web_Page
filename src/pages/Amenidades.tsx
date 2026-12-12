import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AMENITIES_FULL, AMENITY_CATEGORIES, type AmenityCategory } from "../data/site";
import { IMAGES } from "../data/images";
import { PageHero } from "../components/PageHero";
import { Reveal } from "../components/Reveal";
import { Tabs } from "../components/Tabs";
import { AmenityIcon } from "../components/AmenityIcon";
import { FotoEspacio } from "../components/FotoEspacio";
import { TarjetaEspacio } from "../components/TarjetaEspacio";

const destacadas = AMENITIES_FULL.filter((a) => a.featured);

export function Amenidades() {
  const [categoria, setCategoria] = useState<AmenityCategory | "all">("all");
  const lista = AMENITIES_FULL.filter(
    (a) => !a.featured && (categoria === "all" || a.category === categoria)
  );

  return (
    <>
      <PageHero
        title="Amenidades"
        subtitle="Lo que encuentras al llegar, sin pagar nada adicional. Toca cualquiera para verla completa."
        image={IMAGES.pageHero.amenidades}
      />

      <section className="section section--flush-top">
        <div className="container featured">
          {destacadas.map((a, i) => (
            <Reveal key={a.id} variant="photo" delay={i * 80} className="featured__item">
              <Link to={`/amenidades/${a.id}`} className="featured__link" aria-label={`Ver todo sobre ${a.title}`}>
                <figure>
                  <FotoEspacio src={a.image} alt={a.title} icon={a.icon} />
                  <figcaption>
                    <AmenityIcon name={a.icon} size={26} />
                    <h2>{a.title}</h2>
                    <p>{a.desc}</p>
                    <span className="mas">
                      Ver todo <ArrowRight size={16} aria-hidden />
                    </span>
                  </figcaption>
                </figure>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <div className="section-head">
            <h2>Y además</h2>
            <Tabs
              id="amenidades"
              label="Filtrar amenidades"
              options={[{ id: "all" as const, label: "Todas" }, ...AMENITY_CATEGORIES]}
              value={categoria}
              onChange={setCategoria}
            />
          </div>

          <ul key={categoria} className="cards stagger">
            {lista.map((a) => (
              <TarjetaEspacio key={a.id} a={a} />
            ))}
          </ul>

          <Reveal className="banner">
            <div>
              <h3>¿Quieres verlo antes de venir?</h3>
              <p>Recorre la casa desde tu celular.</p>
            </div>
            <Link to="/recorrido" className="btn btn--primary">
              Abrir recorrido <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
