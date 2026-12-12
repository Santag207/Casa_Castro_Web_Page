import { Link } from "react-router-dom";
import { ArrowRight, BedDouble, Plus, ShieldCheck, Users, Waves } from "lucide-react";
import { AMENITIES_FULL, ROOMS, SITE } from "../data/site";
import { useCatalogo } from "../context/CatalogContext";
import { AmenityIcon } from "../components/AmenityIcon";
import { BookingBar } from "../components/BookingBar";
import { Reveal } from "../components/Reveal";
import { VirtualTour } from "../components/VirtualTour";
import { formatCOP } from "../lib/pricing";
import { horaBonita } from "../lib/dates";

const MOSAICO = [
  { src: "/images/gallery/2-piscina.jpg", titulo: "La piscina", texto: "Con escalones, sombrilla y el asador al fondo." },
  { src: "/images/amenities/bbq.jpg", titulo: "Comer afuera", texto: "Mesas bajo techo, a dos pasos del agua." },
  { src: "/images/gallery/3-sala.jpg", titulo: "La sala", texto: "Aire acondicionado y televisor para la noche." },
  { src: "/images/rooms/seccion-2.jpg", titulo: "Despertar junto al agua", texto: "El anexo abre directo a la piscina." },
];

export function Home() {
  const { ajustes: a, extras } = useCatalogo();
  const limpieza = extras.find((e) => e.id === "limpieza-extra");
  const igual = a.aseo_normal === a.aseo_grupo_grande;

  const preguntas = [
    {
      q: "¿Cómo aparto una fecha?",
      r: `Eliges las fechas, dejas tus datos y quedan guardadas a tu nombre por ${a.horas_apartado} horas. Pagas el anticipo del ${a.porcentaje_anticipo}%, subes el comprobante y confirmamos tu reserva.`,
    },
    {
      q: "¿Los niños pagan?",
      r: "Los menores de 8 años no pagan estadía. Sí cuentan para la capacidad de la casa.",
    },
    {
      q: "¿Qué es el depósito?",
      r: `Son ${formatCOP(a.deposito)} que se entregan aparte y se devuelven 2 días después de la salida si todo está en orden.`,
    },
    {
      q: "¿El aseo está incluido?",
      r: igual
        ? `Sí. El aseo general ya viene en el total de tu reserva: ${formatCOP(a.aseo_normal)}, una sola vez. Es la limpieza general de la casa y no incluye lavar loza ni ollas.`
        : `Sí. El aseo general ya viene en el total de tu reserva: ${formatCOP(a.aseo_normal)} para grupos de hasta ${a.umbral_grupo_grande} personas y ${formatCOP(a.aseo_grupo_grande)} para grupos más grandes. Es la limpieza general de la casa y no incluye lavar loza ni ollas.`,
    },
    {
      q: "¿Cuándo necesito la limpieza extra?",
      r: `Casi nunca: es opcional. Sirve para limpiar el asador (BBQ) o lo que quede muy sucio${limpieza ? ` y suma ${formatCOP(limpieza.precio)} al aseo general` : ""}. Si dejan todo en estado normal, no la necesitas.`,
    },
    ...(a.hora_entrada && a.hora_salida
      ? [{
          q: "¿A qué hora se llega y se sale?",
          r: `Puedes llegar desde las ${horaBonita(a.hora_entrada)} y la salida es hasta las ${horaBonita(a.hora_salida)}`,
        }]
      : []),
    {
      q: "¿Compartimos la casa con otras personas?",
      r: "No. La propiedad es cerrada y la usa solo tu grupo.",
    },
  ];

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__text">
            <p className="hero__place">Casa en alquiler en Melgar, Tolima</p>
            <h1 className="hero__title">
              <span>Una piscina</span>{" "}
              <span>solo para</span>{" "}
              <span><em>ustedes.</em></span>
            </h1>
            <p className="hero__lead">
              Alquila {SITE.name} completa: piscina privada, BBQ y {SITE.rooms}{" "}
              habitaciones con aire acondicionado para hasta {a.max_huespedes} personas.
            </p>
          </div>

          <div className="hero__photos">
            <figure className="hero__main">
              <img src="/images/home/hero.jpg" alt="Piscina privada frente a la casa en un día soleado" />
            </figure>
            <figure className="hero__side">
              <img src="/images/amenities/bbq.jpg" alt="Comedor al aire libre junto a la piscina" />
            </figure>
          </div>

          <div className="hero__book">
            <BookingBar />
          </div>
        </div>
      </section>

      <section className="facts" aria-label="Datos de la casa">
        <ul className="container facts__list">
          <li><Users size={22} /><strong>{a.max_huespedes}</strong> personas</li>
          <li><BedDouble size={22} /><strong>{SITE.beds}</strong> camas en {SITE.rooms} habitaciones</li>
          <li><Waves size={22} /><strong>1</strong> piscina privada</li>
          <li><ShieldCheck size={22} /><strong>100%</strong> cerrada y privada</li>
        </ul>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <h2>Así se vive un fin de semana aquí</h2>
            <Link to="/galeria" className="link-arrow">
              Ver todas las fotos <ArrowRight size={16} />
            </Link>
          </Reveal>
          <div className="mosaic">
            {MOSAICO.map((f, i) => (
              <Reveal key={f.src} variant="photo" delay={i * 70} className="mosaic__item">
                <figure>
                  <img src={f.src} alt={f.titulo} loading="lazy" />
                  <figcaption>
                    <strong>{f.titulo}</strong>
                    <span>{f.texto}</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--water">
        <div className="container price">
          <Reveal>
            <h2>Precios claros, sin sorpresas</h2>
            <p className="lead">
              Repartido entre {a.huespedes_base} personas, una noche sale en{" "}
              <strong>{formatCOP(Math.round(a.precio_noche / a.huespedes_base / 100) * 100)}</strong>{" "}
              por cabeza.
            </p>
            <Link to="/reservar" className="btn btn--sun">
              Calcular mi estadía <ArrowRight size={18} />
            </Link>
          </Reveal>
          <Reveal delay={90}>
            <dl className="price__card">
              <div className="price__main">
                <dt>La casa completa, hasta {a.huespedes_base} personas</dt>
                <dd>{formatCOP(a.precio_noche)}<small> / noche</small></dd>
              </div>
              <div>
                <dt>Persona adicional (8 años o más)</dt>
                <dd>{formatCOP(a.precio_persona_extra)} / noche</dd>
              </div>
              <div>
                <dt>Menores de 8 años</dt>
                <dd>No pagan</dd>
              </div>
              <div>
                <dt>Aseo general, una sola vez (incluido en tu total)</dt>
                <dd>{igual ? formatCOP(a.aseo_normal) : `${formatCOP(a.aseo_normal)} – ${formatCOP(a.aseo_grupo_grande)}`}</dd>
              </div>
              {limpieza && (
                <div>
                  <dt>Limpieza del BBQ (opcional, se suma al aseo)</dt>
                  <dd>+{formatCOP(limpieza.precio)}</dd>
                </div>
              )}
              <div>
                <dt>Depósito que te devolvemos</dt>
                <dd>{formatCOP(a.deposito)}</dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <h2>Aparta tu fecha en tres pasos</h2>
          </Reveal>
          <ol className="steps">
            {[
              { t: "Elige las fechas", d: "El calendario te muestra qué días están libres y cuánto vale tu estadía." },
              { t: `Paga el ${a.porcentaje_anticipo}% de anticipo`, d: `Las fechas quedan guardadas ${a.horas_apartado} horas mientras haces el pago y subes el comprobante.` },
              { t: "Recibe la confirmación", d: "Verificamos el pago y tu reserva queda en firme. La puedes consultar con tu código." },
            ].map((p, i) => (
              <li key={p.t}>
                <Reveal delay={i * 80}>
                  <span className="steps__num">{i + 1}</span>
                  <h3>{p.t}</h3>
                  <p>{p.d}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <Reveal className="section-head">
            <h2>Todo esto está incluido</h2>
            <Link to="/amenidades" className="link-arrow">
              Ver detalles <ArrowRight size={16} />
            </Link>
          </Reveal>
          <ul className="chips-grid">
            {AMENITIES_FULL.filter((am) => am.category !== "descanso").map((am, i) => (
              <li key={am.id}>
                <Reveal delay={(i % 4) * 50} className="chip-card">
                  <Link to={`/amenidades/${am.id}`} aria-label={`Ver todo sobre ${am.title}`}>
                    <AmenityIcon name={am.icon} size={24} />
                    <span>{am.title}</span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-head">
            <h2>Camina por la casa antes de venir</h2>
            <p>Toca los puntos amarillos para pasar de un espacio a otro.</p>
          </Reveal>
          <Reveal>
            <VirtualTour compact />
          </Reveal>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container">
          <Reveal className="section-head">
            <h2>Dónde duerme cada quien</h2>
            <Link to="/habitaciones" className="link-arrow">
              Ver habitaciones <ArrowRight size={16} />
            </Link>
          </Reveal>
          <div className="duo">
            {ROOMS.map((room, i) => (
              <Reveal key={room.id} delay={i * 90}>
                <Link to="/habitaciones" className="duo__card">
                  <img src={room.image} alt={room.title} loading="lazy" />
                  <div>
                    <h3>{room.title}</h3>
                    <p>{room.beds}</p>
                    <span className="tag">{room.capacity}</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tint">
        <div className="container faq-grid">
          <Reveal>
            <h2>Lo que casi todos preguntan</h2>
            <p>¿Otra duda? Escríbenos por WhatsApp.</p>
          </Reveal>
          <div className="faq">
            {preguntas.map((p) => (
              <details key={p.q} name="faq">
                <summary>
                  {p.q} <Plus size={18} aria-hidden />
                </summary>
                <p>{p.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container location">
          <Reveal>
            <h2>Cómo llegar</h2>
            <p className="lead">Condominio Colinas de Maranta, Melgar, Tolima.</p>
            <a
              href="https://maps.app.goo.gl/uJDg5qDJE2pUbNEB6"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary"
            >
              Abrir en Google Maps
            </a>
          </Reveal>
          {/* Sin animación: dentro de un contenedor con transform u opacidad,
              varios celulares dibujan el mapa en miniatura en una esquina. */}
          <div className="location__map">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3771.125827478176!2d-74.69534238077324!3d4.171814663385928!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e3ed951f5b6116d%3A0xbab3cc95e9522856!2sCONDOMINIO%20COLINAS%20DE%20MARANTA%20MELGAR!5e0!3m2!1ses-419!2sco!4v1779072983707!5m2!1ses-419!2sco"
              width="600"
              height="360"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Mapa de la ubicación de Casa Castro Carrero"
            />
          </div>
        </div>
      </section>

      <section className="section section--cta">
        <Reveal className="container cta">
          <h2>¿Cuál fin de semana les sirve?</h2>
          <Link to="/reservar" className="btn btn--sun btn--lg">
            Ver fechas libres <ArrowRight size={20} />
          </Link>
        </Reveal>
      </section>
    </>
  );
}
