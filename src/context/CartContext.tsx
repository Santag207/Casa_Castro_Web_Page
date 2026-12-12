import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useCatalogo } from "./CatalogContext";
import type { Extra, ExtraElegido } from "../lib/types";

const STORAGE_KEY = "ccc-cart-v1";

type CartLine = { productId: string; quantity: number };

export type CartLineWithProduct = CartLine & { product: Extra };

type CartContextValue = {
  lines: CartLineWithProduct[];
  /** Extras elegidos, listos para cotizar. */
  elegidos: ExtraElegido[];
  itemCount: number;
  subtotal: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  quantityOf: (id: string) => number;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function loadStored(): CartLine[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed)
      ? (parsed as CartLine[]).filter((i) => i.quantity > 0).map((i) => ({ ...i, quantity: 1 }))
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { extras } = useCatalogo();
  const [items, setItems] = useState<CartLine[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  // Lo guardado se lee después del primer dibujo, que debe ser igual al del HTML.
  const leido = useRef(false);
  useEffect(() => setItems(loadStored()), []);
  useEffect(() => {
    if (!leido.current) {
      leido.current = true;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* modo privado: no pasa nada */
    }
  }, [items]);

  const lines = useMemo(
    () =>
      items.flatMap((line) => {
        const product = extras.find((e) => e.id === line.productId);
        return product ? [{ ...line, product }] : [];
      }),
    [items, extras]
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      const rest = prev.filter((i) => i.productId !== productId);
      if (quantity <= 0) return rest;
      const q = 1; // cada extra se pide una sola vez
      return prev.some((i) => i.productId === productId)
        ? prev.map((i) => (i.productId === productId ? { ...i, quantity: q } : i))
        : [...prev, { productId, quantity: q }];
    });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      elegidos: lines.map((l) => ({
        id: l.productId,
        nombre: l.product.nombre,
        precio: l.product.precio,
        cantidad: l.quantity,
      })),
      itemCount: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.product.precio * l.quantity, 0),
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      quantityOf: (id) => items.find((i) => i.productId === id)?.quantity ?? 0,
      setQuantity,
      clearCart: () => setItems([]),
    }),
    [lines, items, isOpen, setQuantity]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}
