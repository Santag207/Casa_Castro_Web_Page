import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Calendar } from "./Calendar";
import { useCatalogo } from "../context/CatalogContext";
import { useDisponibilidad } from "../hooks/useDisponibilidad";
import { fechaCorta, noches } from "../lib/dates";
import { cotizar, formatCOP } from "../lib/pricing";

/** Buscador de fechas de la portada. */
export function BookingBar() {
  const navigate = useNavigate();
  const { ajustes } = useCatalogo();
  const { ocupados } = useDisponibilidad();
  const [abierto, setAbierto] = useState(false);
  const [entrada, setEntrada] = useState("");
  const [salida, setSalida] = useState("");
  const [personas, setPersonas] = useState(8);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  const n = noches(entrada, salida);
  const total = n ? cotizar(ajustes, n, personas, 0, 0, []).total : 0;

  const continuar = () => {
    const params = new URLSearchParams({ personas: String(personas) });
    if (n) {
      params.set("entrada", entrada);
      params.set("salida", salida);
    }
    navigate(`/reservar?${params}`);
  };

  return (
    <div className="bookbar" ref={ref}>
      <div className="bookbar__fields">
        <button type="button" className="bookbar__field" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}>
          <span>Llegada</span>
          <strong>{entrada ? fechaCorta(entrada) : "Elegir fecha"}</strong>
        </button>
        <button type="button" className="bookbar__field" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}>
          <span>Salida</span>
          <strong>{salida ? fechaCorta(salida) : "Elegir fecha"}</strong>
        </button>
        <label className="bookbar__field">
          <span>Personas</span>
          <select value={personas} onChange={(e) => setPersonas(Number(e.target.value))}>
            {Array.from({ length: ajustes.max_huespedes }, (_, i) => i + 1).map((p) => (
              <option key={p} value={p}>
                {p} {p === 1 ? "persona" : "personas"}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn--sun bookbar__go" onClick={continuar}>
          {n ? "Apartar" : "Ver precio"} <ArrowRight size={18} />
        </button>
      </div>

      <p className="bookbar__total" aria-live="polite">
        {n
          ? `${n} ${n === 1 ? "noche" : "noches"} · ${formatCOP(total)} en total, aseo incluido`
          : `Desde ${formatCOP(ajustes.precio_noche)} la noche, hasta ${ajustes.huespedes_base} personas`}
      </p>

      <AnimatePresence>
        {abierto && (
          <motion.div
            className="bookbar__pop"
            initial={{ opacity: 0, transform: "translateY(-6px) scale(0.97)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transform: "translateY(-4px) scale(0.98)", transition: { duration: 0.12 } }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <Calendar
              entrada={entrada}
              salida={salida}
              ocupados={ocupados}
              onChange={(a, b) => {
                setEntrada(a);
                setSalida(b);
                if (b) setAbierto(false);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
