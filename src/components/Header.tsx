import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Menu, ShoppingBag, X } from "lucide-react";
import { NAV_LINKS, SITE } from "../data/site";
import { useCart } from "../context/CartContext";
import { Logo } from "./Logo";

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const { itemCount, openCart } = useCart();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`header${scrolled || open ? " header--solid" : ""}`}>
      <div className="header__inner container">
        <Link to="/" className="header__brand" aria-label={`${SITE.name}, ir al inicio`}>
          <Logo />
          <span>
            <span className="header__name">Casa Castro</span>
            <span className="header__tag">Carrero · Melgar</span>
          </span>
        </Link>

        <nav className="header__nav" aria-label="Principal">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className="header__link">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-activo"
                      className="header__pill"
                      transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
                    />
                  )}
                  <span>{link.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="header__actions">
          <button
            type="button"
            className="icon-btn header__cart"
            onClick={openCart}
            aria-label={`Extras elegidos: ${itemCount}`}
          >
            <ShoppingBag size={19} />
            {itemCount > 0 && (
              <span key={itemCount} className="header__badge">
                {itemCount > 9 ? "9+" : itemCount}
              </span>
            )}
          </button>
          <Link to="/reservar" className="btn btn--sun btn--sm header__cta">
            Reservar
          </Link>
          <button
            type="button"
            className="icon-btn header__menu-btn"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <nav className={`header__mobile${open ? " header__mobile--open" : ""}`} aria-label="Menú móvil">
        {[...NAV_LINKS, { to: "/mi-reserva", label: "Mi reserva" }, { to: "/verificar", label: "Verificar reserva" }].map((link) => (
          <NavLink key={link.to} to={link.to} className="header__mobile-link" tabIndex={open ? 0 : -1}>
            {link.label}
          </NavLink>
        ))}
        <Link to="/reservar" className="btn btn--sun btn--full" tabIndex={open ? 0 : -1}>
          Reservar estadía
        </Link>
      </nav>
    </header>
  );
}
