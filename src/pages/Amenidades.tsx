import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AMENITIES_FULL, AMENITY_CATEGORIES, type AmenityCategory } from "../data/site";
import { IMAGES } from "../data/images";
import { PageHero } from "../components/PageHero";
import { Reveal } from "../components/Reveal";
import { Tabs } from "../components/Tabs";
import { AmenityIcon } from "../components/AmenityIcon";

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
        subtitle="Lo que encuentras al llegar, sin pagar nada adicional."
        image={IMAGES.pageHero.amenidades}
      />

      <section className="section section--flush-top">
        <div className="container featured">
          {destacadas.map((a, i) => (
            <Reveal key={a.title} variant="photo" delay={i * 80} className="featured__item">
              <figure>
                <img src={a.image} alt={a.title} loading="lazy" />
                <figcaption>
                  <AmenityIcon name={a.icon} size={26} />
                  <h2>{a.title}</h2>
                  <p>{a.desc}</p>
                </figcaption>
              </figure>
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
              <li key={a.title} className="card">
                {a.image && <img src={a.image} alt="" className="card__img" loading="lazy" />}
                <div className="card__body">
                  <span className="card__icon"><AmenityIcon name={a.icon} /></span>
                  <h3>{a.title}</h3>
                  <p>{a.desc}</p>
                </div>
              </li>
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
