import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PageHero } from "../components/PageHero";
import { VirtualTour } from "../components/VirtualTour";
import { Reveal } from "../components/Reveal";

export function RecorridoVirtual() {
  return (
    <>
      <PageHero title="Recorrido virtual" subtitle="Toca los puntos amarillos o las miniaturas para moverte por la casa." />
      <section className="section section--flush-top">
        <div className="container">
          <VirtualTour />
        </div>
      </section>
      <section className="section section--tint">
        <div className="container">
          <Reveal className="cta">
            <h2>¿Te imaginas ahí?</h2>
            <Link to="/reservar" className="btn btn--sun btn--lg">
              Ver fechas libres <ArrowRight size={20} />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
