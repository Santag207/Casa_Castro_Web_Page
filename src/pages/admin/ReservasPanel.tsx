import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ClipboardCheck, FileText, Mail, MessageCircle, QrCode, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Tabs } from "../../components/Tabs";
import { useOverlay } from "../../hooks/useOverlay";
import { ESTADOS } from "../../data/estados";
import { actualizarReserva, eliminarReserva, enlaceComprobante, enviarCorreo, type ResultadoCorreo } from "../../lib/api";
import { fechaCorta, fechaLarga, hoyISO, noches } from "../../lib/dates";
import { formatCOP } from "../../lib/pricing";
import { enlaceWhatsApp } from "../../lib/whatsapp";
import type { Estado, Reserva } from "../../lib/types";

type Filtro = "atender" | "proximas" | "historial" | "todas";

const FILTROS: { id: Filtro; label: string }[] = [
  { id: "atender", label: "Por atender" },
  { id: "proximas", label: "Confirmadas" },
  { id: "historial", label: "Historial" },
  { id: "todas", label: "Todas" },
];

function pasaFiltro(r: Reserva, f: Filtro): boolean {
  if (f === "atender") return r.estado === "pendiente" || r.estado === "en_revision";
  if (f === "proximas") return r.estado === "confirmada";
  if (f === "historial") return ["completada", "rechazada", "cancelada", "expirada"].includes(r.estado);
  return true;
}

const AVISOS_CORREO: Record<ResultadoCorreo, string> = {
  enviado: "Correo enviado al huésped.",
  ya_enviado: "Ese correo ya se había enviado.",
  sin_configurar: "Falta configurar la cuenta de correo (revisa el README).",
  error: "No se pudo enviar el correo.",
};

type Props = {
  reservas: Reserva[];
  cargando: boolean;
  recargar: () => Promise<void>;
};

export function ReservasPanel({ reservas, cargando, recargar }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("atender");
  const [busqueda, setBusqueda] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const hoy = hoyISO();

  const reales = reservas.filter((r) => r.estado !== "bloqueo");
  const porRevisar = reales.filter((r) => r.estado === "en_revision").length;
  const esperando = reales.filter((r) => r.estado === "pendiente").length;
  const proximas = reales.filter((r) => r.estado === "confirmada" && r.salida >= hoy);
  const porCobrar = proximas.reduce((s, r) => s + Math.max(r.total - r.pagado, 0), 0);

  const texto = busqueda.trim().toLowerCase();
  const lista = reales
    .filter((r) => (texto ? `${r.nombre} ${r.codigo} ${r.telefono}`.toLowerCase().includes(texto) : pasaFiltro(r, filtro)))
    // Lo que tiene comprobante va primero.
    .sort((a, b) => Number(b.estado === "en_revision") - Number(a.estado === "en_revision") || a.entrada.localeCompare(b.entrada));

  const seleccionada = reservas.find((r) => r.id === abierta) ?? null;

  return (
    <>
      <div className="stats">
        <div className="stat stat--alert"><strong>{porRevisar}</strong><span>Pagos por revisar</span></div>
        <div className="stat"><strong>{esperando}</strong><span>Esperando pago</span></div>
        <div className="stat"><strong>{proximas.length}</strong><span>Llegadas confirmadas</span></div>
        <div className="stat"><strong>{formatCOP(porCobrar)}</strong><span>Saldos por cobrar</span></div>
      </div>

      <div className="toolbar">
        <Tabs id="filtro" label="Filtrar reservas" options={FILTROS} value={filtro} onChange={(f) => { setFiltro(f); setBusqueda(""); }} />
        <label className="search">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="Nombre, código o celular" aria-label="Buscar reserva" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </label>
      </div>

      {cargando ? (
        <ul className="bookings" aria-busy="true">
          {[1, 2, 3].map((i) => <li key={i} className="skeleton" />)}
        </ul>
      ) : lista.length === 0 ? (
        <div className="empty">
          <p>{texto ? "Nada coincide con la búsqueda." : filtro === "atender" ? "Estás al día: no hay reservas por atender." : "Todavía no hay reservas aquí."}</p>
        </div>
      ) : (
        <ul className="bookings">
          {lista.map((r) => (
            <li key={r.id}>
              <button type="button" className="booking-row" onClick={() => setAbierta(r.id)}>
                <span className="booking-row__who">
                  <strong>{r.nombre || "Sin nombre"}</strong>
                  <small>{r.codigo}</small>
                </span>
                <span>
                  {fechaCorta(r.entrada)} → {fechaCorta(r.salida)}
                  <small>{noches(r.entrada, r.salida)} noches · {r.adultos + r.ninos + r.ninos_menores} personas</small>
                </span>
                <span>
                  {formatCOP(r.total)}
                  <small>Pagado {formatCOP(r.pagado)}</small>
                </span>
                <span className={`badge badge--${ESTADOS[r.estado].tono}`}>{ESTADOS[r.estado].nombre}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence>
        {seleccionada && (
          <Detalle key={seleccionada.id} reserva={seleccionada} cerrar={() => setAbierta(null)} recargar={recargar} />
        )}
      </AnimatePresence>
    </>
  );
}

function Detalle({ reserva: r, cerrar, recargar }: { reserva: Reserva; cerrar: () => void; recargar: () => Promise<void> }) {
  const [pagado, setPagado] = useState(String(r.pagado || ""));
  const [notas, setNotas] = useState(r.notas_admin);
  const [comprobante, setComprobante] = useState("");
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [confirmar, setConfirmar] = useState<"" | "rechazada" | "cancelada" | "borrar">("");
  const botonCerrar = useRef<HTMLButtonElement>(null);
  useOverlay(true, cerrar);

  useEffect(() => botonCerrar.current?.focus(), []);

  useEffect(() => {
    if (!r.comprobante_path) return;
    enlaceComprobante(r.comprobante_path)
      .then(setComprobante)
      .catch(() => setError("No se pudo abrir el comprobante."));
  }, [r.comprobante_path]);

  const ejecutar = async (accion: () => Promise<void>) => {
    setTrabajando(true);
    setError("");
    try {
      await accion();
      await recargar();
      setConfirmar("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setTrabajando(false);
    }
  };

  const mandarCorreo = async (reenviar: boolean) => {
    setAviso("Enviando correo…");
    setAviso(AVISOS_CORREO[await enviarCorreo(r.token, reenviar)]);
  };

  const cambiarEstado = (estado: Estado, extra: Partial<Reserva> = {}) =>
    ejecutar(async () => {
      await actualizarReserva(r.id, { estado, notas_admin: notas, ...extra });
      // Al confirmar, el huésped recibe su pase por correo.
      if (estado === "confirmada" && r.email) void mandarCorreo(false);
    });

  const montoPagado = Math.max(0, Math.round(Number(pagado) || 0));
  const activa = r.estado === "pendiente" || r.estado === "en_revision";
  const mensaje =
    r.estado === "confirmada"
      ? `Hola ${r.nombre}, tu reserva ${r.codigo} del ${fechaLarga(r.entrada)} al ${fechaLarga(r.salida)} está *confirmada*. ¡Los esperamos!`
      : `Hola ${r.nombre}, te escribo por tu reserva ${r.codigo}.`;

  // Los celulares colombianos de 10 dígitos necesitan el 57 para WhatsApp.
  const digitos = r.telefono.replace(/\D/g, "");
  const celular = digitos.length === 10 && digitos.startsWith("3") ? `57${digitos}` : digitos;

  return (
    <>
      <motion.div className="drawer-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={cerrar} />
      <motion.aside
        className="drawer drawer--wide"
        role="dialog"
        aria-modal="true"
        aria-label={`Reserva ${r.codigo}`}
        initial={{ transform: "translateX(100%)" }}
        animate={{ transform: "translateX(0%)" }}
        exit={{ transform: "translateX(100%)", transition: { duration: 0.22, ease: [0.32, 0.72, 0, 1] } }}
        transition={{ duration: 0.36, ease: [0.32, 0.72, 0, 1] }}
      >
        <header className="drawer__head">
          <div>
            <h2>{r.nombre || "Sin nombre"}</h2>
            <span className={`badge badge--${ESTADOS[r.estado].tono}`}>{ESTADOS[r.estado].nombre}</span>
          </div>
          <button ref={botonCerrar} type="button" className="icon-btn" onClick={cerrar} aria-label="Cerrar">
            <X size={18} />
          </button>
        </header>

        <div className="drawer__body">
          <dl className="lines">
            <div><dt>Código</dt><dd>{r.codigo}</dd></div>
            <div><dt>Llegada</dt><dd>{fechaLarga(r.entrada)}</dd></div>
            <div><dt>Salida</dt><dd>{fechaLarga(r.salida)}</dd></div>
            <div><dt>Huéspedes</dt><dd>{r.adultos} adultos, {r.ninos} niños, {r.ninos_menores} menores de 8</dd></div>
            {r.telefono && <div><dt>Celular</dt><dd>{r.telefono}</dd></div>}
            {r.email && <div><dt>Correo</dt><dd><a href={`mailto:${encodeURIComponent(r.email).replace("%40", "@")}`}>{r.email}</a></dd></div>}
            {r.desglose.extras?.map((x) => (
              <div key={x.id}><dt>Extra</dt><dd>{x.nombre} × {x.cantidad}</dd></div>
            ))}
            <div className="lines__total"><dt>Total</dt><dd>{formatCOP(r.total)}</dd></div>
            <div><dt>Anticipo pedido</dt><dd>{formatCOP(r.anticipo)}</dd></div>
            <div><dt>Depósito reembolsable</dt><dd>{formatCOP(r.deposito)}</dd></div>
          </dl>

          {r.mensaje && <blockquote className="quote">{r.mensaje}</blockquote>}

          {r.telefono && (
            <a className="btn btn--whatsapp btn--full" href={enlaceWhatsApp(celular, mensaje)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> Escribirle por WhatsApp
            </a>
          )}

          <div className="actions actions--stack">
            {(r.estado === "confirmada" || r.estado === "completada") && (
              <Link to={`/entrega/${r.qr}`} className="btn btn--primary btn--sm">
                <ClipboardCheck size={16} /> Check-in / check-out
              </Link>
            )}
            <Link to={`/verificar/${r.qr}`} className="btn btn--line btn--sm">
              <QrCode size={16} /> Ver pase y QR
            </Link>
            {r.email && ["pendiente", "en_revision", "confirmada"].includes(r.estado) && (
              <button type="button" className="btn btn--line btn--sm" onClick={() => void mandarCorreo(true)}>
                <Mail size={16} /> Reenviar correo
              </button>
            )}
          </div>
          {aviso && <p className="hint" role="status">{aviso}</p>}
          {r.llegada_en && (
            <p className="hint">
              Llegada registrada: {new Date(r.llegada_en).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })}
            </p>
          )}

          <section className="block">
            <h3>Comprobante de pago</h3>
            {!r.comprobante_path ? (
              <p className="hint">Todavía no ha subido comprobante.</p>
            ) : !comprobante ? (
              <p className="hint">Cargando…</p>
            ) : r.comprobante_path.endsWith(".pdf") ? (
              <a href={comprobante} target="_blank" rel="noopener noreferrer" className="btn btn--line">
                <FileText size={17} /> Abrir PDF
              </a>
            ) : (
              <a href={comprobante} target="_blank" rel="noopener noreferrer">
                <img src={comprobante} alt="Comprobante de pago" className="receipt" />
              </a>
            )}
          </section>

          <section className="block">
            <div className="field">
              <label htmlFor="pagado">Cuánto dinero has recibido</label>
              <input id="pagado" type="number" min={0} step={1000} placeholder={String(r.anticipo)} value={pagado} onChange={(e) => setPagado(e.target.value)} />
              <span className="hint">Saldo: {formatCOP(Math.max(r.total - montoPagado, 0))}</span>
            </div>
            <div className="field">
              <label htmlFor="notas">Notas privadas</label>
              <textarea id="notas" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
            </div>
            <button
              type="button"
              className="btn btn--line btn--sm"
              disabled={trabajando}
              onClick={() => void ejecutar(() => actualizarReserva(r.id, { pagado: montoPagado, notas_admin: notas }))}
            >
              Guardar pago y notas
            </button>
            {(r.estado === "confirmada" || r.estado === "completada") && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={r.deposito_devuelto}
                  disabled={trabajando}
                  onChange={(e) => void ejecutar(() => actualizarReserva(r.id, { deposito_devuelto: e.target.checked }))}
                />
                Ya devolví el depósito
              </label>
            )}
          </section>
        </div>

        <footer className="drawer__foot">
          {error && <p className="form-error" role="alert">{error}</p>}

          {confirmar ? (
            <>
              <p>
                {confirmar === "borrar"
                  ? "¿Borrar esta reserva para siempre? No se puede deshacer."
                  : confirmar === "rechazada"
                    ? "¿Rechazar la reserva? Las fechas vuelven a quedar libres."
                    : "¿Cancelar la reserva? Las fechas vuelven a quedar libres."}
              </p>
              <div className="actions">
                <button type="button" className="btn btn--line" onClick={() => setConfirmar("")}>No, volver</button>
                <button
                  type="button"
                  className="btn btn--danger"
                  disabled={trabajando}
                  onClick={() => {
                    if (confirmar === "borrar") {
                      void ejecutar(async () => {
                        await eliminarReserva(r.id);
                        cerrar();
                      });
                    } else void cambiarEstado(confirmar);
                  }}
                >
                  Sí, {confirmar === "borrar" ? "borrar" : confirmar === "rechazada" ? "rechazar" : "cancelar"}
                </button>
              </div>
            </>
          ) : (
            <>
              {activa && (
                <>
                  <button
                    type="button"
                    className="btn btn--ok btn--full"
                    disabled={trabajando}
                    onClick={() => void cambiarEstado("confirmada", { pagado: montoPagado || r.anticipo, vence_en: null })}
                  >
                    Recibí el pago: confirmar reserva
                  </button>
                  <button type="button" className="btn btn--line btn--full" onClick={() => setConfirmar("rechazada")}>
                    Rechazar
                  </button>
                </>
              )}
              {r.estado === "confirmada" && (
                <div className="actions">
                  <button type="button" className="btn btn--line" onClick={() => setConfirmar("cancelada")}>Cancelar reserva</button>
                  <button type="button" className="btn btn--primary" disabled={trabajando} onClick={() => void cambiarEstado("completada")}>
                    Marcar como completada
                  </button>
                </div>
              )}
              {["expirada", "rechazada", "cancelada"].includes(r.estado) && (
                <div className="actions">
                  <button type="button" className="btn btn--line" onClick={() => setConfirmar("borrar")}>Borrar</button>
                  <button
                    type="button"
                    className="btn btn--ok"
                    disabled={trabajando}
                    onClick={() => void cambiarEstado("confirmada", { pagado: montoPagado || r.anticipo, vence_en: null })}
                  >
                    Sí pagó: confirmar
                  </button>
                </div>
              )}
            </>
          )}
        </footer>
      </motion.aside>
    </>
  );
}
