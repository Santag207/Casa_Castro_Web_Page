import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Clock, Home, LogIn, LogOut, MessageCircle, Phone, X } from "lucide-react";
import { buscarFicha, enlacesFotos, type Entrega, type Ficha as Datos, type TipoEntrega } from "../../lib/entregas";
import { ESTADOS } from "../../data/estados";
import { fechaCorta, noches } from "../../lib/dates";
import { formatCOP } from "../../lib/pricing";
import { enlaceWhatsApp } from "../../lib/whatsapp";
import { Revision } from "./Revision";

type Tono = "ok" | "espera" | "no" | "dentro";

/** La respuesta que se necesita de un vistazo: ¿se entrega o no? */
function veredicto(f: Datos): { tono: Tono; titulo: string; texto: string } {
  if (f.checkout || f.estado === "completada") {
    return { tono: "dentro", titulo: "Estadía terminada", texto: "Ya se recibió la casa." };
  }
  if (f.estado === "pendiente" || f.estado === "en_revision") {
    return { tono: "no", titulo: "No entregar todavía", texto: "El pago no está confirmado." };
  }
  if (f.estado !== "confirmada") {
    return { tono: "no", titulo: "No entregar", texto: `La reserva está ${ESTADOS[f.estado].nombre.toLowerCase()}.` };
  }
  if (f.llegada_en) {
    return {
      tono: "dentro",
      titulo: "Huéspedes en la casa",
      texto: f.hoy >= f.salida ? "Hoy toca recibirla." : `Salen el ${fechaCorta(f.salida)}.`,
    };
  }
  if (f.hoy > f.salida) {
    return { tono: "no", titulo: "Fecha pasada", texto: `La estadía terminaba el ${fechaCorta(f.salida)}.` };
  }
  if (f.hoy < f.entrada) {
    const faltan = noches(f.hoy, f.entrada);
    return {
      tono: "espera",
      titulo: faltan === 1 ? "Llega mañana" : `Llega en ${faltan} días`,
      texto: `Reserva confirmada para el ${fechaCorta(f.entrada)}.`,
    };
  }
  return { tono: "ok", titulo: "Puede ingresar", texto: "Reserva confirmada y en fecha." };
}

export function Ficha({ qr }: { qr: string }) {
  const [f, setF] = useState<Datos | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [haciendo, setHaciendo] = useState<TipoEntrega | null>(null);

  useEffect(() => {
    buscarFicha({ qr })
      .then(setF)
      .catch((e: Error) => setError(e.message));
  }, [qr]);

  const volver = (
    <Link to="/entrega" className="back">
      <ArrowLeft size={18} /> Volver
    </Link>
  );

  if (error) return <>{volver}<p className="form-error" role="alert">{error}</p></>;
  if (f === undefined) return <>{volver}<p className="hint">Cargando…</p></>;
  if (f === null) {
    return <>{volver}<p className="form-error" role="alert">Este código no corresponde a ninguna reserva. No entregues la casa.</p></>;
  }

  if (haciendo) {
    return (
      <Revision
        ficha={f}
        tipo={haciendo}
        cancelar={() => setHaciendo(null)}
        listo={(nueva) => {
          setF(nueva);
          setHaciendo(null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const v = veredicto(f);
  const saldo = Math.max(f.total - f.pagado, 0);
  const personas = f.adultos + f.ninos + f.ninos_menores;
  const digitos = f.telefono.replace(/\D/g, "");
  const celular = digitos.length === 10 && digitos.startsWith("3") ? `57${digitos}` : digitos;
  const puedeEntrar = f.estado === "confirmada" && !f.llegada_en && !f.checkin && f.hoy <= f.salida;
  const puedeSalir = f.estado === "confirmada" && Boolean(f.llegada_en) && !f.checkout;

  return (
    <>
      {volver}
      <div className={`verdict verdict--${v.tono}`} role="status">
        {v.tono === "ok" ? <Check size={36} strokeWidth={3} /> : v.tono === "espera" ? <Clock size={34} /> : v.tono === "no" ? <X size={36} strokeWidth={3} /> : <Home size={32} />}
        <div>
          <strong>{v.titulo}</strong>
          <span>{v.texto}</span>
        </div>
      </div>

      <section className="sheet">
        <div className="sheet__who">
          <div>
            <h1>{f.nombre || "Sin nombre"}</h1>
            <small>{f.codigo}</small>
          </div>
          {celular && (
            <div className="sheet__contact">
              <a className="icon-btn" href={`tel:+${celular}`} aria-label="Llamar"><Phone size={18} /></a>
              <a className="icon-btn" href={enlaceWhatsApp(celular, `Hola ${f.nombre}, te escribo de Casa Castro.`)} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp">
                <MessageCircle size={18} />
              </a>
            </div>
          )}
        </div>

        <div className="facts-grid">
          <div>
            <span>Personas</span>
            <strong>{personas}</strong>
            <small>{f.adultos} adultos · {f.ninos} niños · {f.ninos_menores} menores</small>
          </div>
          <div>
            <span>Noches</span>
            <strong>{f.noches}</strong>
            <small>{fechaCorta(f.entrada)} → {fechaCorta(f.salida)}</small>
          </div>
          <div className={saldo > 0 ? "is-due" : ""}>
            <span>Saldo por cobrar</span>
            <strong>{formatCOP(saldo)}</strong>
            <small>Total {formatCOP(f.total)}</small>
          </div>
          <div>
            <span>Depósito</span>
            <strong>{formatCOP(f.deposito)}</strong>
            <small>{f.checkin?.deposito_recibido ? `Recibido ${formatCOP(f.checkin.deposito_recibido)}` : "Reembolsable"}</small>
          </div>
        </div>

        {f.extras.length > 0 && (
          <p className="sheet__extras">
            <strong>Pidió:</strong> {f.extras.map((x) => x.nombre).join(", ")}
          </p>
        )}
        {f.mensaje && <p className="sheet__note">“{f.mensaje}”</p>}
      </section>

      {f.checkin && <Resumen titulo="Check-in" entrega={f.checkin} />}
      {f.checkout && <Resumen titulo="Check-out" entrega={f.checkout} />}

      {(puedeEntrar || puedeSalir) && (
        <div className="action-bar">
          {puedeEntrar ? (
            <button type="button" className="btn btn--ok btn--lg btn--full" onClick={() => setHaciendo("checkin")}>
              <LogIn size={21} /> Hacer check-in
            </button>
          ) : (
            <button type="button" className="btn btn--primary btn--lg btn--full" onClick={() => setHaciendo("checkout")}>
              <LogOut size={21} /> Hacer check-out
            </button>
          )}
        </div>
      )}
    </>
  );
}

function Resumen({ titulo, entrega: e }: { titulo: string; entrega: Entrega }) {
  const [fotos, setFotos] = useState<string[]>([]);
  const problemas = e.lista.filter((p) => !p.ok);

  useEffect(() => {
    enlacesFotos(e.fotos).then(setFotos).catch(() => setFotos([]));
  }, [e.fotos]);

  return (
    <section className="sheet">
      <h2>{titulo} ✓</h2>
      <p className="hint">
        {new Date(e.hecho_en).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })}
        {e.hecho_por_correo && ` · ${e.hecho_por_correo}`}
      </p>
      <p>
        {problemas.length === 0
          ? `Todo en orden (${e.lista.length} puntos revisados).`
          : `${problemas.length} ${problemas.length === 1 ? "novedad" : "novedades"}:`}
      </p>
      {problemas.length > 0 && (
        <ul className="issues">
          {problemas.map((p) => (
            <li key={p.nombre}>
              <strong>{p.nombre}</strong> {p.nota}
            </li>
          ))}
        </ul>
      )}
      {e.saldo_recibido > 0 && <p>Saldo cobrado: {formatCOP(e.saldo_recibido)}</p>}
      {e.descuento > 0 && <p>Descuento del depósito: {formatCOP(e.descuento)}</p>}
      {e.notas && <p className="sheet__note">“{e.notas}”</p>}
      {fotos.length > 0 && (
        <div className="thumbs">
          {fotos.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer">
              <img src={url} alt={`Foto ${i + 1} del ${titulo.toLowerCase()}`} loading="lazy" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
