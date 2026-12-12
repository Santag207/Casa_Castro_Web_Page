import { Link } from "react-router-dom";
import { FOOTER_LINKS, SITE } from "../data/site";
import { useCatalogo } from "../context/CatalogContext";
import { enlaceWhatsApp, SALUDO, telefonoVisible } from "../lib/whatsapp";
import { Logo } from "./Logo";

export function Footer() {
  const { ajustes } = useCatalogo();

  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo size={64} />
          <p className="footer__title">{SITE.name}</p>
          <p className="footer__desc">
            Casa completa en Melgar con piscina privada, zona BBQ y espacio para{" "}
            {ajustes.max_huespedes} personas.
          </p>
        </div>

        <div>
          <h2 className="footer__heading">Explorar</h2>
          <ul>
            {FOOTER_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="footer__heading">Contacto</h2>
          <ul>
            <li>{SITE.location}</li>
            <li>
              <a href={enlaceWhatsApp(ajustes.telefono_whatsapp, SALUDO)} target="_blank" rel="noopener noreferrer">
                WhatsApp {telefonoVisible(ajustes.telefono_whatsapp)}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="container footer__bottom">
        <p suppressHydrationWarning>© {new Date().getFullYear()} {SITE.name}</p>
        {ajustes.rnt && <p>RNT {ajustes.rnt}</p>}
        <Link to="/entrega">Entrega de la casa</Link>
        <Link to="/admin">Acceso del propietario</Link>
      </div>
    </footer>
  );
}
