import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useOverlay } from "../hooks/useOverlay";
import type { Foto } from "../lib/types";

type Props = {
  fotos: Foto[];
  index: number | null;
  onChange: (index: number | null) => void;
};

export function Lightbox({ fotos, index, onChange }: Props) {
  const abierto = index !== null;
  const cerrar = useRef<HTMLButtonElement>(null);
  useOverlay(abierto, () => onChange(null));

  const mover = (paso: number) => {
    if (index === null) return;
    onChange((index + paso + fotos.length) % fotos.length);
  };

  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") mover(1);
      if (e.key === "ArrowLeft") mover(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (abierto) cerrar.current?.focus();
  }, [abierto]);

  const foto = index !== null ? fotos[index] : undefined;

  return (
    <AnimatePresence>
      {foto && (
        <motion.div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Foto ampliada"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          transition={{ duration: 0.22 }}
          onClick={() => onChange(null)}
        >
          <button ref={cerrar} type="button" className="lightbox__btn lightbox__close" aria-label="Cerrar">
            <X size={22} />
          </button>
          <button
            type="button"
            className="lightbox__btn lightbox__prev"
            aria-label="Foto anterior"
            onClick={(e) => {
              e.stopPropagation();
              mover(-1);
            }}
          >
            <ChevronLeft size={24} />
          </button>
          <motion.img
            key={foto.id}
            src={foto.url}
            alt={foto.descripcion}
            className="lightbox__image"
            draggable={false}
            initial={{ opacity: 0, transform: "scale(0.96)" }}
            animate={{ opacity: 1, transform: "scale(1)" }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            onPanEnd={(_, info) => {
              // Un gesto rápido basta, aunque sea corto.
              if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 300) {
                mover(info.offset.x < 0 ? 1 : -1);
              }
            }}
          />
          <p className="lightbox__caption">
            {foto.descripcion} · {index! + 1} de {fotos.length}
          </p>
          <button
            type="button"
            className="lightbox__btn lightbox__next"
            aria-label="Foto siguiente"
            onClick={(e) => {
              e.stopPropagation();
              mover(1);
            }}
          >
            <ChevronRight size={24} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
