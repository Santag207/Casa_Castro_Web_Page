/* Cuentas del equipo y recordatorios. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { BellRing, MessageCircle, Pencil, ScanLine, ShieldCheck, Trash2, UserPlus, Wand2 } from "lucide-react";
import {
  cambiarClave,
  crearPersona,
  editarPersona,
  eliminarPersona,
  enviarRecordatorio,
  equipo,
  soyDueno,
  tablero,
  type EstadoEnvio,
  type Persona,
  type Rol,
  type Turno,
} from "../../lib/entregas";
import { fechaCorta } from "../../lib/dates";
import { enlaceWhatsApp, normalizarTelefono } from "../../lib/whatsapp";

/** Contraseña al azar, sin letras que se confundan (l, 1, O, 0). */
function claveAlAzar(): string {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
  const numeros = "23456789";
  const azar = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(azar, (n, i) => {
    const grupo = i % 4 === 3 ? numeros : letras;
    return grupo[n % grupo.length];
  }).join("");
}

function proximasFechas(nombre: string, hoy: string, turnos: Turno[]): string {
  const filas = turnos
    .filter((t) => t.estado === "confirmada" && t.salida >= hoy)
    .slice(0, 8)
    .map((t) => `• ${fechaCorta(t.entrada)} a ${fechaCorta(t.salida)}: ${t.nombre}, ${t.personas} personas`);
  return [
    `Hola ${nombre}, estas son las próximas fechas de Casa Castro:`,
    filas.length ? filas.join("\n") : "Por ahora no hay reservas confirmadas.",
    `${window.location.origin}/entrega`,
  ].join("\n\n");
}

const ENVIO: Record<EstadoEnvio, string> = {
  enviado: "enviado ✓",
  nada: "no había nada que avisar",
  sin_configurar: "todavía no está configurado",
  sin_destino: "nadie tiene ese dato escrito",
  error: "falló el envío",
};

const ROL: Record<Rol, string> = {
  dueno: "Dueño",
  administrador: "Administrador",
  trabajador: "Trabajador",
};

const NUEVA = { nombre: "", correo: "", telefono: "", clave: "", rol: "trabajador" as Exclude<Rol, "dueno"> };

/** Dónde entra cada quien. */
const puerta = (rol: Rol) => (rol === "trabajador" ? "/entrega" : "/admin");

export function PersonasEquipo() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [dueno, setDueno] = useState(false);
  const [fechas, setFechas] = useState<{ hoy: string; reservas: Turno[] }>({ hoy: "", reservas: [] });
  const [nueva, setNueva] = useState(NUEVA);
  const [verClave, setVerClave] = useState(false);
  const [creada, setCreada] = useState<typeof NUEVA | null>(null);
  const [editando, setEditando] = useState<(Persona & { clave: string }) | null>(null);
  const [porBorrar, setPorBorrar] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [errorAlta, setErrorAlta] = useState("");
  const [envio, setEnvio] = useState("");

  const cargar = useCallback(async () => {
    const [lista, esDueno] = await Promise.all([equipo(), soyDueno()]);
    setPersonas(lista);
    setDueno(esDueno);
  }, []);

  useEffect(() => {
    cargar().catch((e: Error) => setError(e.message));
    tablero().then(setFechas).catch(() => {});
  }, [cargar]);

  const intentar = async (accion: () => Promise<void>, avisar = setError) => {
    setError("");
    setErrorAlta("");
    setOcupado(true);
    try {
      await accion();
      await cargar();
    } catch (e) {
      avisar(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setOcupado(false);
    }
  };

  const crear = (e: FormEvent) => {
    e.preventDefault();
    const datos = {
      nombre: nueva.nombre.trim(),
      correo: nueva.correo.trim().toLowerCase(),
      telefono: normalizarTelefono(nueva.telefono),
      clave: nueva.clave,
      rol: nueva.rol,
    };
    setCreada(null);
    void intentar(async () => {
      await crearPersona(datos);
      setCreada(datos);
      setNueva(NUEVA);
      setVerClave(false);
    }, setErrorAlta);
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!editando) return;
    const { clave, ...persona } = editando;
    void intentar(async () => {
      await editarPersona({ ...persona, telefono: normalizarTelefono(persona.telefono) });
      if (clave) await cambiarClave(persona.user_id, clave);
      setEditando(null);
    });
  };

  const recordar = async () => {
    setError("");
    setEnvio("Enviando…");
    try {
      const r = await enviarRecordatorio();
      setEnvio(`Correo: ${ENVIO[r.correo]}. WhatsApp automático: ${ENVIO[r.whatsapp]}.`);
    } catch (e) {
      setEnvio(e instanceof Error ? e.message : "No se pudo enviar.");
    }
  };

  return (
    <div className="equipo">
      <section className="panel">
        <h2>Tu equipo</h2>
        <Link to="/entrega" className="btn btn--primary btn--full">
          <ScanLine size={18} /> Abrir la entrega de la casa
        </Link>

        {error && <p className="form-error" role="alert">{error}</p>}

        <ul className="personas block">
          {personas.map((p) => {
            const nombre = p.nombre || p.correo;
            // El dueño no se toca; a un administrador solo lo maneja el dueño.
            const puedeManejar = p.rol === "trabajador" || (p.rol === "administrador" && dueno);
            return (
              <li key={p.user_id} className="persona">
                <div className="persona__datos">
                  <strong>
                    {nombre} <span className={`rol rol--${p.rol}`}>{ROL[p.rol]}</span>
                  </strong>
                  {p.nombre && <span>{p.correo}</span>}
                  {p.rol === "dueno" ? (
                    <span className="persona__fija">
                      <ShieldCheck size={15} aria-hidden /> Esta cuenta no se puede eliminar
                    </span>
                  ) : (
                    <span>
                      {p.telefono ? `WhatsApp +${p.telefono}` : "Sin WhatsApp"}
                      {!p.avisos && " · sin recordatorios"}
                    </span>
                  )}
                </div>

                {porBorrar === p.user_id ? (
                  <div className="persona__acciones">
                    <span className="hint">¿Eliminar su cuenta? No podrá volver a entrar.</span>
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      disabled={ocupado}
                      onClick={() => void intentar(async () => {
                        await eliminarPersona(p.user_id);
                        setPorBorrar("");
                      })}
                    >
                      {ocupado ? "Eliminando…" : "Sí, eliminar"}
                    </button>
                    <button type="button" className="btn btn--line btn--sm" onClick={() => setPorBorrar("")}>
                      Cancelar
                    </button>
                  </div>
                ) : (
                  puedeManejar && (
                    <div className="persona__acciones">
                      {p.telefono && (
                        <a
                          className="btn btn--line btn--sm"
                          href={enlaceWhatsApp(p.telefono, proximasFechas(nombre, fechas.hoy, fechas.reservas))}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle size={16} /> Enviarle las fechas
                        </a>
                      )}
                      <button
                        type="button"
                        className="icon-btn icon-btn--sm"
                        aria-label={`Editar a ${nombre}`}
                        aria-expanded={editando?.user_id === p.user_id}
                        onClick={() => setEditando(editando?.user_id === p.user_id ? null : { ...p, clave: "" })}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--sm"
                        aria-label={`Eliminar a ${nombre}`}
                        onClick={() => {
                          setEditando(null);
                          setPorBorrar(p.user_id);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )
                )}

                {editando?.user_id === p.user_id && (
                  <form onSubmit={guardar} className="persona__editar">
                    <div className="field">
                      <label htmlFor="e-nombre">Nombre</label>
                      <input id="e-nombre" maxLength={60} value={editando.nombre} onChange={(e) => setEditando({ ...editando, nombre: e.target.value })} />
                    </div>
                    <div className="field">
                      <label htmlFor="e-tel">WhatsApp</label>
                      <input id="e-tel" inputMode="tel" value={editando.telefono} onChange={(e) => setEditando({ ...editando, telefono: e.target.value })} />
                    </div>
                    <div className="field">
                      <label htmlFor="e-clave">Contraseña nueva (opcional)</label>
                      <input id="e-clave" autoComplete="new-password" minLength={8} maxLength={72} value={editando.clave} onChange={(e) => setEditando({ ...editando, clave: e.target.value })} />
                    </div>
                    <label className="check">
                      <input type="checkbox" checked={editando.avisos} onChange={(e) => setEditando({ ...editando, avisos: e.target.checked })} />
                      Recibe recordatorios
                    </label>
                    <button type="submit" className="btn btn--primary btn--sm" disabled={ocupado}>
                      {ocupado ? "Guardando…" : "Guardar"}
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel">
        <h2>Agregar persona</h2>
        <form onSubmit={crear}>
          {dueno && (
            <div className="field">
              <label htmlFor="t-rol">Qué puede hacer</label>
              <select id="t-rol" value={nueva.rol} onChange={(e) => setNueva({ ...nueva, rol: e.target.value as typeof nueva.rol })}>
                <option value="trabajador">Trabajador: solo entrega la casa</option>
                <option value="administrador">Administrador: todo el panel</option>
              </select>
              <span className="hint">
                {nueva.rol === "administrador"
                  ? "Es tu respaldo: puede ver y cambiar reservas, precios y datos de pago. No puede eliminarte."
                  : "Ve las reservas y hace check-in y check-out. No cambia precios ni pagos."}
              </span>
            </div>
          )}
          <div className="field">
            <label htmlFor="t-nombre">Nombre</label>
            <input id="t-nombre" required maxLength={60} autoComplete="off" value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="t-correo">Correo</label>
            <input id="t-correo" type="email" required maxLength={120} autoComplete="off" value={nueva.correo} onChange={(e) => setNueva({ ...nueva, correo: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="t-tel">WhatsApp (opcional)</label>
            <input id="t-tel" inputMode="tel" placeholder="300 123 4567" autoComplete="off" value={nueva.telefono} onChange={(e) => setNueva({ ...nueva, telefono: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="t-clave">Contraseña</label>
            <input id="t-clave" type={verClave ? "text" : "password"} required minLength={8} maxLength={72} autoComplete="new-password" value={nueva.clave} onChange={(e) => setNueva({ ...nueva, clave: e.target.value })} />
            <span className="hint">Mínimo 8, con letras y números.</span>
          </div>
          <div className="equipo__botones">
            <button type="button" className="btn btn--line btn--sm" onClick={() => setVerClave(!verClave)}>
              {verClave ? "Ocultar" : "Ver"}
            </button>
            <button
              type="button"
              className="btn btn--line btn--sm"
              onClick={() => {
                setNueva({ ...nueva, clave: claveAlAzar() });
                setVerClave(true);
              }}
            >
              <Wand2 size={16} /> Crear una por mí
            </button>
          </div>
          {errorAlta && <p className="form-error" role="alert">{errorAlta}</p>}
          <button type="submit" className="btn btn--primary btn--full" disabled={ocupado}>
            <UserPlus size={18} /> {ocupado ? "Creando…" : "Crear cuenta"}
          </button>
        </form>

        {creada && (
          <div className="equipo__lista" role="status">
            <p>
              <strong>{creada.nombre} ya puede entrar</strong> en {window.location.host}{puerta(creada.rol)} con:
            </p>
            <p>
              Correo: <code>{creada.correo}</code>
              <br />
              Contraseña: <code>{creada.clave}</code>
            </p>
            <p className="hint">Anótala ahora: no se vuelve a mostrar.</p>
            {creada.telefono && (
              <a
                className="btn btn--whatsapp btn--sm"
                // La contraseña no va en el enlace: quedaría guardada en historiales.
                href={enlaceWhatsApp(creada.telefono, `Hola ${creada.nombre}, ya tienes cuenta de Casa Castro.\n\nEntra en ${window.location.origin}${puerta(creada.rol)}\nCorreo: ${creada.correo}\n\nLa contraseña te la paso aparte.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} /> Enviarle el enlace
              </a>
            )}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Recordatorios</h2>
        <p className="hint">
          Cada mañana a las 7 se avisa de llegadas y salidas a ti y a tu equipo. A ti, además, de los pagos
          por revisar. Tu correo y tu WhatsApp se escriben en “Precios y pagos”.
        </p>
        <button type="button" className="btn btn--line btn--sm" onClick={() => void recordar()} disabled={envio === "Enviando…"}>
          <BellRing size={16} /> Enviar ahora
        </button>
        {envio && <p className="hint" role="status">{envio}</p>}
      </section>
    </div>
  );
}
