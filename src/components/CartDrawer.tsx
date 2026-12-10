import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MessageCircle, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useCatalogo } from "../context/CatalogContext";
import { useOverlay } from "../hooks/useOverlay";
import { formatCOP } from "../lib/pricing";
import { mensajeExtras, openWhatsApp } from "../lib/whatsapp";

const DRAWER = [0.32, 0.72, 0, 1] as const;

export function CartDrawer() {
  const { isOpen, closeCart, lines, subtotal, setQuantity, clearCart } = useCart();
  const { ajustes } = useCatalogo();
  const cerrar = useRef<HTMLButtonElement>(null);
  useOverlay(isOpen, closeCart);

  useEffect(() => {
    if (isOpen) cerrar.current?.focus();
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="fondo"
            className="drawer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeCart}
          />
          <motion.aside
            key="panel"
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Extras de tu estadía"
            initial={{ transform: "translateX(100%)" }}
            animate={{ transform: "translateX(0%)" }}
            exit={{ transform: "translateX(100%)", transition: { duration: 0.24, ease: DRAWER } }}
            transition={{ duration: 0.38, ease: DRAWER }}
          >
            <header className="drawer__head">
              <h2>Tus extras</h2>
              <button ref={cerrar} type="button" className="icon-btn" onClick={closeCart} aria-label="Cerrar">
                <X size={18} />
              </button>
            </header>

            <div className="drawer__body">
              {lines.length === 0 ? (
                <div className="empty">
                  <ShoppingBag size={36} strokeWidth={1.2} />
                  <p>Aún no has agregado extras.</p>
                  <Link to="/tienda" className="btn btn--primary" onClick={closeCart}>
                    Ver extras
                  </Link>
                </div>
              ) : (
                <ul className="cart-list">
                  {lines.map((l) => (
                    <li key={l.productId} className="cart-line">
                      {l.product.imagen && <img src={l.product.imagen} alt="" />}
                      <div className="cart-line__info">
                        <strong>{l.product.nombre}</strong>
                        <span>{formatCOP(l.product.precio * l.quantity)}</span>
                      </div>
                      <button type="button" className="icon-btn icon-btn--sm" aria-label={`Quitar ${l.product.nombre}`} onClick={() => setQuantity(l.productId, 0)}>
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {lines.length > 0 && (
              <footer className="drawer__foot">
                <div className="drawer__total">
                  <span>Total extras</span>
                  <strong>{formatCOP(subtotal)}</strong>
                </div>
                <Link to="/reservar" className="btn btn--sun btn--full" onClick={closeCart}>
                  Sumarlos a mi reserva <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  className="btn btn--line btn--full"
                  onClick={() => openWhatsApp(ajustes.telefono_whatsapp, mensajeExtras(lines))}
                >
                  <MessageCircle size={16} /> Preguntar por WhatsApp
                </button>
                <button type="button" className="link-quiet" onClick={clearCart}>
                  Quitar todo
                </button>
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
