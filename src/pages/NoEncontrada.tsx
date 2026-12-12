import { Link } from "react-router-dom";
import { PageHero } from "../components/PageHero";

export function NoEncontrada() {
  return (
    <>
      <PageHero title="Esta página no existe" subtitle="Puede que el enlace esté incompleto o haya cambiado." />
      <section className="section section--flush-top">
        <div className="container espacio__acciones">
          <Link to="/" className="btn btn--primary">Ir al inicio</Link>
          <Link to="/reservar" className="btn btn--line">Ver fechas libres</Link>
        </div>
      </section>
    </>
  );
}
