import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { TOUR_SCENES } from "../data/virtualTour";

type Props = { compact?: boolean };

export function VirtualTour({ compact = false }: Props) {
  const [sceneId, setSceneId] = useState(TOUR_SCENES[0].id);
  const [fullscreen, setFullscreen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const scene = TOUR_SCENES.find((s) => s.id === sceneId) ?? TOUR_SCENES[0];

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ref.current?.requestFullscreen?.();
  };

  return (
    <div ref={ref} className={`tour${compact ? " tour--compact" : ""}${fullscreen ? " tour--fs" : ""}`}>
      <div className="tour__view">
        {/* Fondo borroso: las fotos son verticales y así no se recortan. */}
        <AnimatePresence initial={false}>
          <motion.div
            key={scene.id}
            className="tour__scene"
            initial={{ opacity: 0, filter: "blur(8px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          >
            <img src={scene.image} alt="" className="tour__backdrop" />
            <div className="tour__stage">
              <img src={scene.image} alt={scene.name} className="tour__photo" />
              {scene.hotspots.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  className="tour__spot"
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  onClick={() => setSceneId(spot.targetSceneId)}
                >
                  <span className="tour__dot" />
                  <span className="tour__label">{spot.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="tour__top">
          <div>
            <strong>{scene.name}</strong>
            <span>{scene.description}</span>
          </div>
          <div className="tour__actions">
            <button type="button" className="tour__action" onClick={() => setSceneId(TOUR_SCENES[0].id)} aria-label="Volver al inicio del recorrido">
              <RotateCcw size={17} />
            </button>
            <button type="button" className="tour__action" onClick={toggleFullscreen} aria-label={fullscreen ? "Salir de pantalla completa" : "Pantalla completa"}>
              {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>
          </div>
        </div>
      </div>

      <div className="tour__thumbs" aria-label="Espacios de la casa">
        {TOUR_SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            className="tour__thumb"
            aria-pressed={s.id === sceneId}
            onClick={() => setSceneId(s.id)}
          >
            <img src={s.image} alt="" loading="lazy" />
            <span>{s.name}</span>
          </button>
        ))}
        {compact && (
          <Link to="/recorrido" className="tour__more">
            Ver en grande
          </Link>
        )}
      </div>
    </div>
  );
}
