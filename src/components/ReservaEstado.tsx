import { useEffect, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { Check, Clock, Copy, MessageCircle, Upload } from "lucide-react";
import { useCatalogo } from "../context/CatalogContext";
import { CodigoQR } from "./CodigoQR";
import { GuardarPase } from "./GuardarPase";
import { subirComprobante } from "../lib/api";
import { fechaLarga } from "../lib/dates";
import { formatCOP } from "../lib/pricing";
import { mensajeComprobante, openWhatsApp } from "../lib/whatsapp";
import type { ReservaPublica } from "../lib/types";

type Props = {
  reserva: ReservaPublica;
  onUpdate: (r: ReservaPublica) => void;
};

const TITULOS: Record<string, [string, string]> = {
  pendiente: ["Tus fechas están apartadas", "Paga el anticipo antes de que venza el tiempo para que no se liberen."],
  en_revision: ["Estamos revisando tu pago", "Ya recibimos el comprobante. Te confirmamos pronto."],
  confirmada: ["Reserva confirmada", "Todo listo. Nos vemos en la piscina."],
  completada: ["Gracias por visitarnos", "Esta estadía ya terminó."],
  rechazada: ["No pudimos confirmar esta reserva", "Escríbenos por WhatsApp para revisar qué pasó."],
  cancelada: ["Reserva cancelada", "Si fue un error, escríbenos por WhatsApp."],
  expirada: ["El apartado venció", "No recibimos el pago a tiempo y las fechas se liberaron. Puedes apartar de nuevo."],
};

function tiempoRestante(vence: string, ahora: number): string {
  const ms = new Date(vence).getTime() - ahora;
  if (ms <= 0) return "El tiempo se agotó";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return `Te quedan ${h} h ${m} min`;
}

export function ReservaEstado({ reserva: r, onUpdate }: Props) {
  const { ajustes } = useCatalogo();
  const [ahora, setAhora] = useState(Date.now());
  const [copiado, setCopiado] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const [titulo, texto] = TITULOS[r.estado] ?? ["Tu reserva", ""];
  const activa = r.estado === "pendiente" || r.estado === "en_revision";
  const avance = r.estado === "pendiente" ? 1 : r.estado === "en_revision" ? 2 : 3;
  const enProceso = activa || r.estado === "confirmada" || r.estado === "completada";

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(r.codigo);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1600);
    } catch {
      setCopiado(false);
    }
  };

  const subir = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setSubiendo(true);
    setError("");
    try {
      onUpdate(await subirComprobante(r.token, archivo));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo subir el archivo.");
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="status">
      <div className="status__head">
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <button type="button" className="status__code" onClick={copiar}>
          <span>
            <small>Tu código de reserva</small>
            <strong>{r.codigo}</strong>
          </span>
          {copiado ? <Check size={20} /> : <Copy size={20} />}
          <span className="sr-only" aria-live="polite">{copiado ? "Código copiado" : "Copiar código"}</span>
        </button>
      </div>

      {enProceso && (
        <ol className="timeline">
          {["Fechas apartadas", "Pago en revisión", "Confirmada"].map((paso, i) => (
            <li key={paso} className={i < avance ? "is-done" : ""}>
              <span>{i < avance ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
              {paso}
            </li>
          ))}
        </ol>
      )}

      {activa && (
        <div className="status__pay">
          <div className="status__amount">
            <span>Anticipo a pagar</span>
            <strong>{formatCOP(r.anticipo)}</strong>
            {r.estado === "pendiente" && r.vence_en && (
              <span className="status__timer">
                <Clock size={15} /> {tiempoRestante(r.vence_en, ahora)}
              </span>
            )}
          </div>

          <div className="status__how">
            <h3>Cómo pagar</h3>
            <p className="pre">
              {r.instrucciones_pago.trim() ||
                "Escríbenos por WhatsApp y te enviamos los datos de la cuenta."}
            </p>
            <p>Escribe el código <strong>{r.codigo}</strong> en la descripción del pago.</p>
          </div>

          <label className={`upload${subiendo ? " upload--busy" : ""}`}>
            <Upload size={22} />
            <span>
              <strong>
                {subiendo ? "Subiendo…" : r.tiene_comprobante ? "Cambiar comprobante" : "Subir comprobante de pago"}
              </strong>
              <small>Foto o PDF, máximo 5 MB</small>
            </span>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={subir} disabled={subiendo} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}

          <button
            type="button"
            className="btn btn--whatsapp btn--full"
            onClick={() => openWhatsApp(ajustes.telefono_whatsapp, mensajeComprobante(r))}
          >
            <MessageCircle size={18} /> Avisar por WhatsApp
          </button>
        </div>
      )}

      {enProceso && (
        <div className="status__qr">
          <h3>Tu código QR</h3>
          <CodigoQR qr={r.qr} codigo={r.codigo} />
          <p>Guárdalo y muéstralo al llegar. Al escanearlo se ven los datos de tu estadía.</p>
          <GuardarPase
            qr={r.qr}
            codigo={r.codigo}
            nombre={r.nombre}
            entrada={r.entrada}
            salida={r.salida}
            personas={r.adultos + r.ninos + r.ninos_menores}
            estado={r.estado}
          />
          <Link to={`/verificar/${r.qr}`} className="link-arrow">Ver mi pase de estadía</Link>
        </div>
      )}

      <dl className="lines">
        <div><dt>Llegada</dt><dd>{fechaLarga(r.entrada)}</dd></div>
        <div><dt>Salida</dt><dd>{fechaLarga(r.salida)}</dd></div>
        <div><dt>Personas</dt><dd>{r.adultos + r.ninos + r.ninos_menores}</dd></div>
        <div><dt>Total de la estadía</dt><dd>{formatCOP(r.total)}</dd></div>
        {r.pagado > 0 && (
          <>
            <div><dt>Pagado</dt><dd>{formatCOP(r.pagado)}</dd></div>
            <div><dt>Saldo pendiente</dt><dd>{formatCOP(Math.max(r.total - r.pagado, 0))}</dd></div>
          </>
        )}
        <div><dt>Depósito reembolsable (aparte)</dt><dd>{formatCOP(r.deposito)}</dd></div>
      </dl>
    </div>
  );
}
