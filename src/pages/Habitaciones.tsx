import { Link } from "react-router-dom";
import { ArrowRight, BedDouble, Check, Snowflake, Users } from "lucide-react";
import { AMENITIES_FULL, ROOMS, SITE } from "../data/site";
import { PageHero } from "../components/PageHero";
import { Reveal } from "../components/Reveal";
import { TarjetaEspacio } from "../components/TarjetaEspacio";

const habitaciones = AMENITIES_FULL.filter((a) => a.id.startsWith("habitacion-"));
const banos = AMENITIES_FULL.filter((a) => a.id.startsWith("bano-"));
const camas = AMENITIES_FULL.filter((a) => a.id === "camas" || a.id === "ropa-de-cama");

export function Habitaciones() {
  return (
    <>
      <PageHero
        title="Habitaciones"
        subtitle={`${SITE.rooms} habitaciones en dos secciones, ${SITE.beds} camas en total. Todas con aire acondicionado, ropa de cama y toallas.`}
      />

      <section className="section section--flush-top">
        <div className="container rooms">
          {ROOMS.map((room) => (
            <article key={room.id} className="room">
              <Reveal variant="photo" className="room__photo">
                <img src={room.image} alt={room.title} loading="lazy" />
              </Reveal>
              <Reveal delay={80} className="room__body">
                <span className="tag">{room.section}</span>
                <h2>{room.title}</h2>
                <p>{room.description}</p>
                <ul className="room__meta">
                  <li><BedDouble size={20} /> {room.beds}</li>
                  <li><Users size={20} /> Hasta {room.capacity.replace(" pax", "")} personas</li>
                  <li><Snowflake size={20} /> Aire acondicionado</li>
                </ul>
                <ul className="room__features">
                  {room.features.map((f) => (
                    <li key={f}>
                      <Check size={16} strokeWidth={2.5} /> {f}
                    </li>
                  ))}
                </ul>
                <Link to="/reservar" className="btn btn--primary">
                  Ver fechas libres <ArrowRight size={16} />
                </Link>
              </Reveal>
            </article>
          ))}
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <h2 className="espacio__sub">Cada habitación</h2>
          <ul className="cards">
            {habitaciones.map((a) => (
              <TarjetaEspacio key={a.id} a={a} />
            ))}
          </ul>

          <h2 className="espacio__sub block-gap">Baños</h2>
          <ul className="cards">
            {banos.map((a) => (
              <TarjetaEspacio key={a.id} a={a} />
            ))}
          </ul>

          <h2 className="espacio__sub block-gap">Camas y ropa de cama</h2>
          <ul className="cards">
            {camas.map((a) => (
              <TarjetaEspacio key={a.id} a={a} />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
