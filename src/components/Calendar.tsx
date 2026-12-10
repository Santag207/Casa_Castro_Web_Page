import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fechaLarga, fromISO, hoyISO, nocheOcupada, rangoLibre, toISO } from "../lib/dates";
import type { Rango } from "../lib/types";

type Props = {
  entrada: string;
  salida: string;
  ocupados: Rango[];
  onChange: (entrada: string, salida: string) => void;
  meses?: 1 | 2;
};

const SEMANA = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

function diasDelMes(mes: Date): (string | null)[] {
  const primero = new Date(mes.getFullYear(), mes.getMonth(), 1);
  const huecos = (primero.getDay() + 6) % 7; // semana empieza en lunes
  const total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  return [
    ...Array<null>(huecos).fill(null),
    ...Array.from({ length: total }, (_, i) =>
      toISO(new Date(mes.getFullYear(), mes.getMonth(), i + 1, 12))
    ),
  ];
}

/* Sin animaciones al elegir fechas: es algo que se toca muchas veces y
   debe responder al instante. */
export function Calendar({ entrada, salida, ocupados, onChange, meses = 1 }: Props) {
  const hoy = hoyISO();
  const [mes, setMes] = useState(() => {
    const base = fromISO(entrada || hoy);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [hover, setHover] = useState("");

  const eligiendoSalida = Boolean(entrada && !salida);
  const inicioMesActual = hoy.slice(0, 7);
  const mover = (n: number) => setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1));

  const sirveComoSalida = (iso: string) =>
    eligiendoSalida && iso > entrada && rangoLibre(entrada, iso, ocupados);

  const elegir = (iso: string) => {
    if (sirveComoSalida(iso)) onChange(entrada, iso);
    else if (!nocheOcupada(iso, ocupados)) onChange(iso, "");
  };

  const fin = salida || (hover && sirveComoSalida(hover) ? hover : "");

  return (
    <div className="cal" onMouseLeave={() => setHover("")}>
      <div className="cal__nav">
        <button
          type="button"
          className="icon-btn"
          onClick={() => mover(-1)}
          disabled={toISO(mes).slice(0, 7) <= inicioMesActual}
          aria-label="Mes anterior"
        >
          <ChevronLeft size={18} />
        </button>
        <p className="cal__status" aria-live="polite">
          {eligiendoSalida ? "Ahora elige la salida" : salida ? "Fechas elegidas" : "Elige tu llegada"}
        </p>
        <button type="button" className="icon-btn" onClick={() => mover(1)} aria-label="Mes siguiente">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className={`cal__months cal__months--${meses}`}>
        {Array.from({ length: meses }, (_, i) => {
          const m = new Date(mes.getFullYear(), mes.getMonth() + i, 1);
          return (
            <div key={toISO(m)} className="cal__month">
              <p className="cal__title">
                {m.toLocaleDateString("es-CO", { month: "long", year: "numeric" })}
              </p>
              <div className="cal__grid">
                {SEMANA.map((d) => (
                  <span key={d} className="cal__weekday" aria-hidden>
                    {d}
                  </span>
                ))}
                {diasDelMes(m).map((iso, j) => {
                  if (!iso) return <span key={`h${j}`} />;
                  const pasado = iso < hoy;
                  const ocupado = nocheOcupada(iso, ocupados);
                  const disponible = !pasado && (!ocupado || sirveComoSalida(iso));
                  const clases = [
                    "cal__day",
                    ocupado && !pasado && !sirveComoSalida(iso) ? "cal__day--busy" : "",
                    iso === hoy ? "cal__day--today" : "",
                    iso === entrada ? "cal__day--start" : "",
                    iso === fin ? "cal__day--end" : "",
                    entrada && fin && iso > entrada && iso < fin ? "cal__day--between" : "",
                  ];
                  return (
                    <button
                      key={iso}
                      type="button"
                      className={clases.filter(Boolean).join(" ")}
                      disabled={!disponible}
                      onClick={() => elegir(iso)}
                      onMouseEnter={() => setHover(iso)}
                      aria-pressed={iso === entrada || iso === salida}
                      aria-label={`${fechaLarga(iso)}${ocupado ? ", ocupado" : ""}`}
                    >
                      {Number(iso.slice(8))}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="cal__legend">
        <span><i className="cal__key cal__key--free" /> Libre</span>
        <span><i className="cal__key cal__key--busy" /> Ocupado</span>
        <span><i className="cal__key cal__key--mine" /> Tu estadía</span>
      </div>
    </div>
  );
}
