import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AMENITIES_FULL, AMENITY_CATEGORIES } from "../data/site";
import { AmenityIcon } from "../components/AmenityIcon";
import { FotoEspacio } from "../components/FotoEspacio";
import { Lightbox } from "../components/Lightbox";
import { Reveal } from "../components/Reveal";
import type { Foto } from "../lib/types";

/** Todo lo que hay que saber de un lugar de la casa: qué incluye y sus fotos. */
export function AmenidadDetalle() {
  const { id } = useParams();
  const [abierta, setAbierta] = useState<number | null>(null);
  const a = AMENITIES_FULL.find((x) => x.id === id);
  if (!a) return <Navigate to="/amenidades" replace />;

  const grupo = AMENITY_CATEGORIES.find((c) => c.id === a.category)?.label ?? "Amenidades";
  const parecidas = AMENITIES_FULL.filter((x) => x.category === a.category && x.id !== a.id);
  const fotos: Foto[] = a.fotos.map((f, i) => ({
    id: f.url,
    url: f.url,
    storage_path: null,
    descripcion: f.texto,
    categoria: grupo,
    orden: i,
    visible: true,
  }));

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <Link to="/amenidades" className="link-arrow link-arrow--back">
            <ArrowLeft size={16} aria-hidden /> Todas las amenidades
          </Link>
          <p className="espacio__grupo">{grupo}</p>
          <h1 className="espacio__titulo">{a.title}</h1>
          <p className="espacio__desc">{a.desc}</p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className={`container espacio${a.image ? "" : " espacio--sin-foto"}`}>
          {a.image && (
            <Reveal variant="photo" className="espacio__foto">
              <FotoEspacio src={a.image} alt={a.title} icon={a.icon} />
            </Reveal>
          )}
          <Reveal delay={80} className="espacio__info">
            <h2>Lo que incluye</h2>
            <ul className="espacio__lista">
              {a.detalles.map((d) => (
                <li key={d}>
                  <Check size={18} strokeWidth={2.5} aria-hidden /> {d}
                </li>
              ))}
            </ul>
            <div className="espacio__acciones">
              {a.recorrido && (
                <Link to="/recorrido" className="btn btn--line">
                  Verlo en el recorrido
                </Link>
              )}
              <Link to="/reservar" className="btn btn--primary">
                Ver fechas libres <ArrowRight size={16} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {fotos.length > 0 && (
        <section className="section section--tint">
          <div className="container">
            <h2 className="espacio__sub">Fotos</h2>
            <ul className="gallery">
              {fotos.map((f, i) => (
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
      )}

      {parecidas.length > 0 && (
        <section className="section">
          <div className="container">
            <h2 className="espacio__sub">Más en {grupo.toLowerCase()}</h2>
            <ul className="espacio__otros">
              {parecidas.map((x) => (
                <li key={x.id}>
                  <Link to={`/amenidades/${x.id}`}>
                    <AmenityIcon name={x.icon} size={20} />
                    {x.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <Lightbox fotos={fotos} index={abierta} onChange={setAbierta} />
    </>
  );
}
