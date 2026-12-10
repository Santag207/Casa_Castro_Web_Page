import { Link } from "react-router-dom";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { SITE } from "../data/site";
import { useCatalogo } from "../context/CatalogContext";
import { PageHero } from "../components/PageHero";
import { Reveal } from "../components/Reveal";
import { enlaceWhatsApp, SALUDO } from "../lib/whatsapp";

export function Contacto() {
  const { ajustes } = useCatalogo();
  const canales = [
    { icon: MessageCircle, titulo: "WhatsApp", dato: SITE.phone, href: enlaceWhatsApp(ajustes.telefono_whatsapp, SALUDO) },
    { icon: Phone, titulo: "Llamada", dato: SITE.phone, href: `tel:+${SITE.phoneRaw}` },
    { icon: Mail, titulo: "Correo", dato: SITE.email, href: `mailto:${SITE.email}` },
    { icon: MapPin, titulo: "Ubicación", dato: SITE.location, href: "https://maps.app.goo.gl/uJDg5qDJE2pUbNEB6" },
  ];

  return (
    <>
      <PageHero title="Hablemos" subtitle="La forma más rápida de resolver una duda es por WhatsApp." />

      <section className="section section--flush-top">
        <div className="container contact">
          <ul className="contact__list">
            {canales.map((c, i) => (
              <li key={c.titulo}>
                <Reveal delay={i * 60}>
                  <a
                    href={c.href}
                    className="contact__card"
                    target={c.href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                  >
                    <c.icon size={24} />
                    <span>
                      <strong>{c.titulo}</strong>
                      {c.dato}
                    </span>
                  </a>
                </Reveal>
              </li>
            ))}
          </ul>

          <Reveal delay={120} className="contact__side">
            <h2>¿Ya sabes las fechas?</h2>
            <p>Apártalas en línea y ves el precio exacto antes de pagar.</p>
            <Link to="/reservar" className="btn btn--sun">
              Reservar <ArrowRight size={18} />
            </Link>
            <Link to="/mi-reserva" className="link-arrow">
              Ya aparté, quiero ver mi reserva
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
