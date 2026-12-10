import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, Check, ClipboardCheck, Clock, Search, ShieldCheck, Users, X } from "lucide-react";
import { PageHero } from "../components/PageHero";
import { CodigoQR } from "../components/CodigoQR";
import { GuardarPase } from "../components/GuardarPase";
import { Logo } from "../components/Logo";
import { ESTADOS } from "../data/estados";
import { SECTION_OPTIONS, SITE } from "../data/site";
import { verificarCodigo, verificarQR } from "../lib/api";
import { soyPersonal } from "../lib/entregas";
import { fechaLarga, noches } from "../lib/dates";
import { formatCOP } from "../lib/pricing";
import { hayBackend } from "../lib/supabase";
import type { Pase } from "../lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODIGO = /^CC-[0-9A-F]{7}$/;

type Resultado = "si" | "espera" | "no";
type Filtro = { nombre: string; detalle: string; resultado: Resultado };

/** Cada reserva pasa por cuatro filtros antes de darse por válida. */
function revisar(p: Pase, porQR: boolean): Filtro[] {
  const muerta = ["rechazada", "cancelada", "expirada"].includes(p.estado);

  const pago: Filtro =
    p.estado === "confirmada" || p.estado === "completada"
      ? { nombre: "Pago confirmado", detalle: `Recibido ${formatCOP(p.pagado)}`, resultado: "si" }
      : p.estado === "en_revision"
        ? { nombre: "Pago en revisión", detalle: "Tenemos el comprobante y lo estamos verificando", resultado: "espera" }
        : p.estado === "pendiente"
          ? { nombre: "Falta el pago", detalle: "El anticipo aún no ha llegado", resultado: "espera" }
          : { nombre: "Sin pago válido", detalle: `La reserva está ${ESTADOS[p.estado].nombre.toLowerCase()}`, resultado: "no" };

  let fechas: Filtro;
  if (muerta) {
    fechas = { nombre: "Fechas liberadas", detalle: "Estas fechas ya no están reservadas", resultado: "no" };
  } else if (p.hoy > p.salida || p.estado === "completada") {
    fechas = { nombre: "Estadía terminada", detalle: `Salida: ${fechaLarga(p.salida)}`, resultado: "no" };
  } else if (p.hoy >= p.entrada) {
    fechas = { nombre: "Fechas vigentes", detalle: "La estadía es hoy: puede ingresar", resultado: "si" };
  } else {
    const faltan = noches(p.hoy, p.entrada);
    fechas = { nombre: "Fechas vigentes", detalle: faltan === 1 ? "Llega mañana" : `Llega en ${faltan} días`, resultado: "si" };
  }

  return [
    { nombre: "Código auténtico", detalle: "Emitido por Casa Castro Carrero", resultado: "si" },
    {
      nombre: "Identidad comprobada",
      detalle: porQR ? "Se leyó el código QR original" : "El celular coincide con la reserva",
      resultado: "si",
    },
    pago,
    fechas,
  ];
}

const VEREDICTOS: Record<Resultado, { titulo: string; texto: string }> = {
  si: { titulo: "Reserva verificada", texto: "Todo en orden." },
  espera: { titulo: "Reserva pendiente", texto: "Existe, pero todavía no está confirmada." },
  no: { titulo: "No válida para ingresar", texto: "Revisa los puntos marcados en rojo." },
};

export function Verificar() {
  const { qr } = useParams();
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState("");
  const [celular, setCelular] = useState("");
  const [pase, setPase] = useState<Pase | null>(null);
  const [porQR, setPorQR] = useState(false);
  const [buscando, setBuscando] = useState(Boolean(qr));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!qr || !hayBackend) return;
    let vigente = true;
    setBuscando(true);
    setError("");
    const consulta = UUID.test(qr) ? verificarQR(qr) : Promise.resolve(null);
    consulta
      .then((p) => {
        if (!vigente) return;
        setPase(p);
        setPorQR(true);
        if (!p) setError("Este código QR no corresponde a ninguna reserva. No lo aceptes.");
      })
      .catch((e: Error) => vigente && setError(e.message))
      .finally(() => vigente && setBuscando(false));
    return () => {
      vigente = false;
    };
  }, [qr]);

  const verificar = async (e: FormEvent) => {
    e.preventDefault();
    // Acepta "cc 1a2b3c4", "1A2B3C4" o "CC-1A2B3C4".
    const limpio = `CC-${codigo.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^CC/, "")}`;
    if (!CODIGO.test(limpio)) return setError("El código tiene la forma CC- seguido de 7 letras o números.");
    if (celular.replace(/\D/g, "").length < 7) return setError("Escribe el celular con el que se hizo la reserva.");

    setBuscando(true);
    setError("");
    setPase(null);
    try {
      const p = await verificarCodigo(limpio, celular);
      setPase(p);
      setPorQR(false);
      if (!p) setError("No hay ninguna reserva con ese código y ese celular.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos verificar. Intenta de nuevo.");
    } finally {
      setBuscando(false);
    }
  };

  const otra = () => {
    setPase(null);
    setError("");
    setCodigo("");
    setCelular("");
    if (qr) navigate("/verificar");
  };

  return (
    <>
      <PageHero title="Verificar reserva" subtitle="Escribe el código de la reserva o escanea su código QR." />
      <section className="section section--flush-top">
        <div className="container container--narrow">
          {!hayBackend ? (
            <div className="panel empty">
              <p>La verificación en línea aún no está disponible.</p>
            </div>
          ) : buscando && !pase ? (
            <div className="panel empty" aria-live="polite">
              <span className="spinner" />
              <p>Verificando…</p>
            </div>
          ) : pase ? (
            <>
              <PaseDeEstadia pase={pase} porQR={porQR} />
              <button type="button" className="btn btn--line btn--full pass__again" onClick={otra}>
                Verificar otra reserva
              </button>
            </>
          ) : (
            <form className="panel lookup" onSubmit={verificar} noValidate>
              <div className="field">
                <label htmlFor="v-codigo">Código de reserva</label>
                <input
                  id="v-codigo"
                  className="input--code"
                  placeholder="CC-XXXXXXX"
                  maxLength={14}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                />
              </div>
              <div className="field">
                <label htmlFor="v-celular">Celular con el que se reservó</label>
                <input id="v-celular" type="tel" inputMode="tel" maxLength={25} autoComplete="tel" value={celular} onChange={(e) => setCelular(e.target.value)} />
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="submit" className="btn btn--primary" disabled={buscando}>
                <Search size={17} /> Verificar
              </button>
              <p className="lookup__safe">
                <ShieldCheck size={15} /> Después de 5 intentos fallidos se bloquea por 15 minutos.
              </p>
            </form>
          )}
          {qr && !pase && !buscando && error && (
            <p className="form-error" role="alert">{error}</p>
          )}
          {!pase && (
            <p className="center-note">
              ¿Quieres subir tu comprobante de pago? Ve a <Link to="/mi-reserva">Mi reserva</Link>.
            </p>
          )}
        </div>
      </section>
    </>
  );
}

function PaseDeEstadia({ pase: p, porQR }: { pase: Pase; porQR: boolean }) {
  const filtros = revisar(p, porQR);
  const veredicto: Resultado = filtros.some((f) => f.resultado === "no")
    ? "no"
    : filtros.some((f) => f.resultado === "espera")
      ? "espera"
      : "si";
  const seccion = SECTION_OPTIONS.find((s) => s.value === p.seccion)?.label;
  const personas = p.adultos + p.ninos + p.ninos_menores;

  return (
    <article className="pass">
      <header className={`pass__verdict pass__verdict--${veredicto}`} role="status">
        <span>
          {veredicto === "si" ? <BadgeCheck size={34} /> : veredicto === "espera" ? <Clock size={34} /> : <X size={34} />}
        </span>
        <div>
          <h2>{VEREDICTOS[veredicto].titulo}</h2>
          <p>{VEREDICTOS[veredicto].texto}</p>
        </div>
      </header>

      <ul className="pass__filters stagger">
        {filtros.map((f) => (
          <li key={f.nombre} className={`pass__filter pass__filter--${f.resultado}`}>
            <span>
              {f.resultado === "si" ? <Check size={15} strokeWidth={3} /> : f.resultado === "espera" ? <Clock size={15} /> : <X size={15} strokeWidth={3} />}
            </span>
            <div>
              <strong>{f.nombre}</strong>
              <small>{f.detalle}</small>
            </div>
          </li>
        ))}
      </ul>

      <div className="pass__brand">
        <Logo size={52} />
        <div>
          <strong>{SITE.name}</strong>
          <span>Pase de estadía · {p.codigo}</span>
        </div>
      </div>

      <p className="pass__guest">
        <span>Titular</span>
        <strong>{p.nombre || "Sin nombre"}</strong>
      </p>

      <div className="pass__dates">
        <div>
          <span>Llegada</span>
          <strong>{fechaLarga(p.entrada)}</strong>
        </div>
        <div className="pass__nights">
          {p.noches} {p.noches === 1 ? "noche" : "noches"}
        </div>
        <div>
          <span>Salida</span>
          <strong>{fechaLarga(p.salida)}</strong>
        </div>
      </div>

      <div className="pass__people">
        <p>
          <Users size={22} />
          <strong>{personas}</strong> {personas === 1 ? "persona" : "personas"}
        </p>
        <ul>
          <li><strong>{p.adultos}</strong> adultos</li>
          <li><strong>{p.ninos}</strong> niños (8+)</li>
          <li><strong>{p.ninos_menores}</strong> menores de 8</li>
        </ul>
      </div>

      <dl className="lines">
        <div><dt>Espacio</dt><dd>{seccion}</dd></div>
        {p.extras.map((x) => (
          <div key={x.id}><dt>Extra</dt><dd>{x.nombre} × {x.cantidad}</dd></div>
        ))}
        {p.telefono && <div><dt>Celular</dt><dd>{p.telefono}</dd></div>}
        {p.email && <div><dt>Correo</dt><dd>{p.email}</dd></div>}
        <div className="lines__total"><dt>Total</dt><dd>{formatCOP(p.total)}</dd></div>
        <div><dt>Pagado</dt><dd>{formatCOP(p.pagado)}</dd></div>
        <div><dt>Saldo pendiente</dt><dd>{formatCOP(Math.max(p.total - p.pagado, 0))}</dd></div>
        <div><dt>Depósito reembolsable</dt><dd>{formatCOP(p.deposito)}</dd></div>
      </dl>

      <AccionesEquipo qr={p.qr} llegada={p.llegada_en} />

      <div className="pass__tear" aria-hidden />
      <CodigoQR qr={p.qr} codigo={p.codigo} />
      <GuardarPase
        qr={p.qr}
        codigo={p.codigo}
        nombre={p.nombre}
        entrada={p.entrada}
        salida={p.salida}
        personas={personas}
        estado={p.estado}
      />
    </article>
  );
}

/** Solo aparece si quien escanea es del equipo y tiene la sesión abierta. */
function AccionesEquipo({ qr, llegada }: { qr: string; llegada: string | null }) {
  const [equipo, setEquipo] = useState(false);

  useEffect(() => {
    soyPersonal().then(setEquipo).catch(() => setEquipo(false));
  }, []);

  return (
    <>
      {llegada && (
        <p className="pass__arrived">
          <Check size={17} /> Llegada registrada:{" "}
          {new Date(llegada).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" })}
        </p>
      )}
      {equipo && (
        <Link to={`/entrega/${qr}`} className="btn btn--ok btn--lg btn--full">
          <ClipboardCheck size={20} /> Hacer check-in / check-out
        </Link>
      )}
    </>
  );
}
