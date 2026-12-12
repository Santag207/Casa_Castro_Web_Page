import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, MessageCircle } from "lucide-react";
import { PageHero } from "../components/PageHero";
import { Calendar } from "../components/Calendar";
import { Counter } from "../components/Counter";
import { NotaAseo } from "../components/NotaAseo";
import { ReservaEstado } from "../components/ReservaEstado";
import { useCart } from "../context/CartContext";
import { useCatalogo } from "../context/CatalogContext";
import { useDisponibilidad } from "../hooks/useDisponibilidad";
import { SECTION_OPTIONS } from "../data/site";
import { crearReserva, enviarCorreo } from "../lib/api";
import { fechaCorta, fromISO, hoyISO, noches, rangoLibre, toISO } from "../lib/dates";
import { cotizar, formatCOP } from "../lib/pricing";
import { recordarReserva } from "../lib/recordar";
import { contactoSchema, type Contacto } from "../lib/reservationSchema";
import { hayBackend } from "../lib/supabase";
import { mensajeSolicitud, openWhatsApp } from "../lib/whatsapp";
import type { NuevaReserva, ReservaPublica, Seccion } from "../lib/types";

const PASOS = ["Fechas", "Huéspedes", "Tus datos"];

function fechaDeURL(valor: string | null): string {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return "";
  // Descarta fechas que no existen, como un 31 de febrero.
  return toISO(fromISO(valor)) === valor && valor >= hoyISO() ? valor : "";
}

export function Reservar() {
  const [params] = useSearchParams();
  const { ajustes, extras } = useCatalogo();
  const { elegidos, quantityOf, setQuantity, clearCart } = useCart();
  const { ocupados, error: sinCalendario, recargar } = useDisponibilidad();

  const [entrada, setEntrada] = useState(() => fechaDeURL(params.get("entrada")));
  const [salida, setSalida] = useState(() => fechaDeURL(params.get("salida")));
  const [adultos, setAdultos] = useState(() => {
    const p = Number(params.get("personas"));
    return p >= 1 && p <= 17 ? Math.floor(p) : 8;
  });
  const [ninos, setNinos] = useState(0);
  const [menores, setMenores] = useState(0);
  const [seccion, setSeccion] = useState<Seccion>("casa-completa");
  const [contacto, setContacto] = useState<Contacto>({ nombre: "", telefono: "", email: "", mensaje: "" });
  const [errores, setErrores] = useState<Partial<Record<keyof Contacto, string>>>({});
  const [paso, setPaso] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [reserva, setReserva] = useState<ReservaPublica | null>(null);
  const [correoEnviado, setCorreoEnviado] = useState("");

  const n = noches(entrada, salida);
  const total = adultos + ninos + menores;
  const libre = !n || rangoLibre(entrada, salida, ocupados);
  const cotizacion = n && libre ? cotizar(ajustes, n, adultos, ninos, menores, elegidos) : null;

  // Si las fechas que venían elegidas ya están ocupadas, se borran.
  useEffect(() => {
    if (!libre) {
      setEntrada("");
      setSalida("");
      setPaso(0);
    }
  }, [libre]);

  const irA = (nuevo: number) => {
    setPaso(nuevo);
    document.getElementById("reserva")?.scrollIntoView({ block: "start" });
  };

  const cambiar = (campo: keyof Contacto, valor: string) => {
    setContacto((c) => ({ ...c, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!cotizacion) return irA(0);

    const resultado = contactoSchema.safeParse(contacto);
    if (!resultado.success) {
      const nuevos: Partial<Record<keyof Contacto, string>> = {};
      for (const issue of resultado.error.issues) {
        const campo = issue.path[0] as keyof Contacto;
        nuevos[campo] ??= issue.message;
      }
      setErrores(nuevos);
      document.getElementById(Object.keys(nuevos)[0])?.focus();
      return;
    }

    const datos: NuevaReserva = {
      ...resultado.data,
      entrada,
      salida,
      adultos,
      ninos,
      ninos_menores: menores,
      seccion,
      extras: elegidos.map((x) => ({ id: x.id, cantidad: x.cantidad })),
    };

    if (!hayBackend) {
      openWhatsApp(ajustes.telefono_whatsapp, mensajeSolicitud(datos, cotizacion));
      return;
    }

    setEnviando(true);
    setErrorEnvio("");
    try {
      const nueva = await crearReserva(datos);
      recordarReserva({ codigo: nueva.codigo, telefono: datos.telefono });
      clearCart();
      setReserva(nueva);
      window.scrollTo({ top: 0 });
      void enviarCorreo(nueva.token).then((r) => {
        if (r === "enviado") setCorreoEnviado(datos.email);
      });
    } catch (err) {
      setErrorEnvio(err instanceof Error ? err.message : "No pudimos apartar las fechas.");
      void recargar();
    } finally {
      setEnviando(false);
    }
  };

  if (reserva) {
    return (
      <section className="section">
        <div className="container container--narrow">
          <ReservaEstado reserva={reserva} onUpdate={setReserva} />
          {correoEnviado && (
            <p className="center-note" role="status">
              Te enviamos tu comprobante en PDF, con el código y el QR, a <strong>{correoEnviado}</strong>. Si no lo ves, revisa el correo no deseado.
            </p>
          )}
          <p className="center-note">
            Guarda tu código. Puedes volver cuando quieras desde <Link to="/mi-reserva">Mi reserva</Link>.
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageHero
        title="Aparta tu fecha"
        subtitle={`Pagas el ${ajustes.porcentaje_anticipo}% para guardar las fechas y el resto antes de llegar.`}
      />

      <section className="section section--flush-top" id="reserva">
        <div className="container booking">
          <div className="booking__main">
            <ol className="stepper">
              {PASOS.map((nombre, i) => (
                <li key={nombre} className={i === paso ? "is-current" : i < paso ? "is-done" : ""}>
                  <button type="button" disabled={i > paso} onClick={() => irA(i)} aria-current={i === paso ? "step" : undefined}>
                    <span>{i < paso ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                    {nombre}
                  </button>
                </li>
              ))}
            </ol>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={paso}
                className="panel"
                initial={{ opacity: 0, transform: "translateX(14px)" }}
                animate={{ opacity: 1, transform: "translateX(0px)" }}
                exit={{ opacity: 0, transform: "translateX(-10px)", transition: { duration: 0.12 } }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              >
                {paso === 0 && (
                  <>
                    <h2>¿Cuándo quieren venir?</h2>
                    {sinCalendario && (
                      <p className="form-error" role="alert">
                        No pudimos cargar las fechas ocupadas. Recarga la página o escríbenos por WhatsApp.
                      </p>
                    )}
                    <Calendar
                      meses={2}
                      entrada={entrada}
                      salida={salida}
                      ocupados={ocupados}
                      onChange={(a, b) => {
                        setEntrada(a);
                        setSalida(b);
                      }}
                    />
                    <div className="panel__nav">
                      <span />
                      <button type="button" className="btn btn--primary" disabled={!n} onClick={() => irA(1)}>
                        Continuar <ArrowRight size={17} />
                      </button>
                    </div>
                  </>
                )}

                {paso === 1 && (
                  <>
                    <h2>¿Quiénes van?</h2>
                    <Counter label="Adultos" value={adultos} min={1} max={ajustes.max_huespedes - ninos - menores} onChange={setAdultos} />
                    <Counter label="Niños" hint="8 años o más" value={ninos} max={ajustes.max_huespedes - adultos - menores} onChange={setNinos} />
                    <Counter label="Menores de 8" hint="No pagan estadía" value={menores} max={ajustes.max_huespedes - adultos - ninos} onChange={setMenores} />
                    <p className="hint">{total} de {ajustes.max_huespedes} personas</p>

                    <fieldset className="choices">
                      <legend>¿Qué parte de la casa van a usar?</legend>
                      {SECTION_OPTIONS.map((o) => (
                        <label key={o.value}>
                          <input type="radio" name="seccion" value={o.value} checked={seccion === o.value} onChange={() => setSeccion(o.value)} />
                          <span>{o.label}</span>
                        </label>
                      ))}
                    </fieldset>

                    {extras.length > 0 && (
                      <div className="addons">
                        <h3>¿Le sumamos algo?</h3>
                        <NotaAseo personas={total} />
                        {extras.map((x) => {
                          const c = quantityOf(x.id);
                          return (
                            <div key={x.id} className={`addon${c ? " addon--on" : ""}`}>
                              {x.imagen && <img src={x.imagen} alt="" loading="lazy" />}
                              <div>
                                <strong>{x.nombre}</strong>
                                <small>{x.descripcion}</small>
                                <span>{formatCOP(x.precio)} {x.unidad}</span>
                              </div>
                              <button
                                type="button"
                                className={`btn btn--sm ${c ? "btn--primary" : "btn--line"}`}
                                aria-pressed={c > 0}
                                aria-label={c ? `Quitar ${x.nombre}` : `Agregar ${x.nombre}`}
                                onClick={() => setQuantity(x.id, c ? 0 : 1)}
                              >
                                {c ? <><Check size={15} strokeWidth={3} /> Agregado</> : "Agregar"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="panel__nav">
                      <button type="button" className="btn btn--line" onClick={() => irA(0)}>
                        <ArrowLeft size={17} /> Fechas
                      </button>
                      <button type="button" className="btn btn--primary" onClick={() => irA(2)}>
                        Continuar <ArrowRight size={17} />
                      </button>
                    </div>
                  </>
                )}

                {paso === 2 && (
                  <form onSubmit={enviar} noValidate>
                    <h2>¿A nombre de quién?</h2>
                    <Campo id="nombre" label="Nombre completo" error={errores.nombre}>
                      <input id="nombre" autoComplete="name" value={contacto.nombre} onChange={(e) => cambiar("nombre", e.target.value)} aria-invalid={Boolean(errores.nombre)} />
                    </Campo>
                    <div className="form-row">
                      <Campo id="telefono" label="Celular (WhatsApp)" error={errores.telefono}>
                        <input id="telefono" type="tel" inputMode="tel" autoComplete="tel" value={contacto.telefono} onChange={(e) => cambiar("telefono", e.target.value)} aria-invalid={Boolean(errores.telefono)} />
                      </Campo>
                      <Campo id="email" label="Correo" error={errores.email}>
                        <input id="email" type="email" autoComplete="email" value={contacto.email} onChange={(e) => cambiar("email", e.target.value)} aria-invalid={Boolean(errores.email)} />
                      </Campo>
                    </div>
                    <Campo id="mensaje" label="¿Algo que debamos saber? (opcional)" error={errores.mensaje}>
                      <textarea id="mensaje" rows={3} maxLength={500} value={contacto.mensaje} onChange={(e) => cambiar("mensaje", e.target.value)} />
                    </Campo>

                    <p className="hint">
                      El aseo general ya está en tu total y no incluye lavar loza ni ollas. El depósito de{" "}
                      {formatCOP(ajustes.deposito)} se devuelve 2 días después de la salida si todo está en orden.
                    </p>
                    {errorEnvio && <p className="form-error" role="alert">{errorEnvio}</p>}

                    <div className="panel__nav">
                      <button type="button" className="btn btn--line" onClick={() => irA(1)}>
                        <ArrowLeft size={17} /> Huéspedes
                      </button>
                      <button type="submit" className={`btn ${hayBackend ? "btn--sun" : "btn--whatsapp"}`} disabled={enviando || !cotizacion}>
                        {hayBackend ? (
                          enviando ? "Apartando…" : "Apartar mis fechas"
                        ) : (
                          <><MessageCircle size={18} /> Enviar por WhatsApp</>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <aside className="summary" aria-label="Resumen de tu reserva">
            <img src="/images/gallery/2-piscina.jpg" alt="" />
            <div className="summary__body">
              <h3>Tu estadía</h3>
              <p className="summary__dates">
                {n ? (
                  <>{fechaCorta(entrada)} → {fechaCorta(salida)} · {n} {n === 1 ? "noche" : "noches"}</>
                ) : (
                  "Elige las fechas para ver el precio"
                )}
              </p>
              <p className="hint">{total} {total === 1 ? "persona" : "personas"}</p>

              {cotizacion && (
                <>
                  <dl className="lines">
                    <div>
                      <dt>{cotizacion.desglose.noches} × {formatCOP(ajustes.precio_noche)}</dt>
                      <dd>{formatCOP(cotizacion.desglose.estadia)}</dd>
                    </div>
                    {cotizacion.desglose.personas_extra > 0 && (
                      <div>
                        <dt>{cotizacion.desglose.cantidad_personas_extra} personas adicionales</dt>
                        <dd>{formatCOP(cotizacion.desglose.personas_extra)}</dd>
                      </div>
                    )}
                    <div><dt>Aseo general (ya incluido)</dt><dd>{formatCOP(cotizacion.desglose.aseo)}</dd></div>
                    {elegidos.map((x) => (
                      <div key={x.id}>
                        <dt>{x.nombre}</dt>
                        <dd>{formatCOP(x.precio * x.cantidad)}</dd>
                      </div>
                    ))}
                    <div className="lines__total">
                      <dt>Total</dt>
                      <dd key={cotizacion.total} className="flash">{formatCOP(cotizacion.total)}</dd>
                    </div>
                  </dl>
                  <div className="summary__now">
                    <span>Pagas ahora para apartar</span>
                    <strong key={cotizacion.anticipo} className="flash">{formatCOP(cotizacion.anticipo)}</strong>
                    <small>
                      Saldo {formatCOP(cotizacion.saldo)} antes de llegar, más {formatCOP(cotizacion.deposito)} de depósito reembolsable.
                    </small>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

function Campo({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="field__error" role="alert">{error}</span>}
    </div>
  );
}
