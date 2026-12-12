import { useEffect, useState, type FormEvent } from "react";
import { useCatalogo } from "../../context/CatalogContext";
import { guardarAjustes, guardarDatosPago, leerDatosPago } from "../../lib/api";
import { normalizarTelefono } from "../../lib/whatsapp";
import type { Ajustes } from "../../lib/types";

type CampoNumero = Exclude<keyof Ajustes, "telefono_whatsapp" | "url_sitio" | "rnt" | "hora_entrada" | "hora_salida">;

const GRUPOS: { titulo: string; campos: [CampoNumero, string][] }[] = [
  {
    titulo: "Precios (COP)",
    campos: [
      ["precio_noche", "Precio por noche"],
      ["precio_persona_extra", "Persona adicional, por noche"],
      ["aseo_normal", "Aseo general"],
      ["aseo_grupo_grande", "Aseo grupo grande (igual al general si no cambia)"],
      ["deposito", "Depósito reembolsable"],
    ],
  },
  {
    titulo: "Capacidad",
    campos: [
      ["huespedes_base", "Personas incluidas en el precio"],
      ["umbral_grupo_grande", "Grupo grande: más de…"],
      ["max_huespedes", "Máximo de personas"],
    ],
  },
  {
    titulo: "Apartado",
    campos: [
      ["porcentaje_anticipo", "Anticipo para apartar (%)"],
      ["horas_apartado", "Horas para pagar antes de liberar"],
    ],
  },
];

export function AjustesPanel() {
  const { ajustes, recargar } = useCatalogo();
  const [form, setForm] = useState<Ajustes>(ajustes);
  const [pago, setPago] = useState("");
  const [avisos, setAvisos] = useState("");
  const [miWhatsApp, setMiWhatsApp] = useState("");
  const [pagoCargado, setPagoCargado] = useState(false);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado">("");
  const [error, setError] = useState("");

  useEffect(() => setForm(ajustes), [ajustes]);

  useEffect(() => {
    leerDatosPago()
      .then((d) => {
        setPago(d.instrucciones);
        setAvisos(d.correo_avisos);
        setMiWhatsApp(d.telefono_avisos);
        setPagoCargado(true);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setEstado("guardando");
    setError("");
    try {
      await guardarAjustes({ ...form, url_sitio: form.url_sitio.trim().replace(/\/+$/, "") });
      // No pisar las instrucciones si no alcanzaron a cargar.
      if (pagoCargado) {
        const telefono_avisos = normalizarTelefono(miWhatsApp);
        await guardarDatosPago({ instrucciones: pago, correo_avisos: avisos.trim(), telefono_avisos });
        setMiWhatsApp(telefono_avisos);
      }
      await recargar();
      setEstado("guardado");
    } catch (err) {
      setEstado("");
      setError(err instanceof Error ? err.message : "No se pudo guardar. Revisa los valores.");
    }
  };

  return (
    <form onSubmit={guardar} className="settings">
      <section className="panel">
        <h2>Cómo te pagan</h2>
        <p className="hint">
          Esto lo ve cada persona después de apartar. Escribe tu Nequi, cuenta bancaria y a nombre de quién está.
        </p>
        {!ajustes || !pagoCargado ? <p className="hint">Cargando…</p> : null}
        {pagoCargado && !pago.trim() && (
          <p className="form-error">Todavía no has escrito tus datos de pago.</p>
        )}
        <div className="field">
          <label htmlFor="pago">Instrucciones de pago</label>
          <textarea
            id="pago"
            rows={5}
            disabled={!pagoCargado}
            value={pago}
            onChange={(e) => {
              setPago(e.target.value);
              setEstado("");
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="avisos">Correo donde te avisamos de cada reserva</label>
          <input
            id="avisos"
            type="email"
            disabled={!pagoCargado}
            value={avisos}
            onChange={(e) => {
              setAvisos(e.target.value);
              setEstado("");
            }}
          />
          <span className="hint">Si lo dejas vacío, llega al correo con el que entras a este panel.</span>
        </div>
        <div className="field">
          <label htmlFor="mi-wa">Tu WhatsApp para recordatorios</label>
          <input
            id="mi-wa"
            inputMode="tel"
            placeholder="300 123 4567"
            disabled={!pagoCargado}
            value={miWhatsApp}
            onChange={(e) => {
              setMiWhatsApp(e.target.value);
              setEstado("");
            }}
          />
          <span className="hint">Es privado: no se muestra en la página.</span>
        </div>
        <div className="field">
          <label htmlFor="wa">WhatsApp que recibe los mensajes (con indicativo del país)</label>
          <input
            id="wa"
            inputMode="numeric"
            required
            value={form.telefono_whatsapp}
            onChange={(e) => {
              setForm({ ...form, telefono_whatsapp: e.target.value.replace(/\D/g, "") });
              setEstado("");
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="url">Dirección de tu página en internet</label>
          <input
            id="url"
            type="url"
            placeholder="https://tu-pagina.com"
            pattern="https?://[A-Za-z0-9.\-]+(:[0-9]{1,5})?/?"
            value={form.url_sitio}
            onChange={(e) => {
              setForm({ ...form, url_sitio: e.target.value });
              setEstado("");
            }}
          />
          <span className="hint">La usan el código QR y los correos. Escríbela cuando publiques la página.</span>
        </div>
      </section>

      <section className="panel">
        <h2>Datos de la casa</h2>
        <p className="hint">Los piden Airbnb, Booking y la ley colombiana. Salen en la página cuando los escribas.</p>
        <div className="field">
          <label htmlFor="rnt">Registro Nacional de Turismo (RNT)</label>
          <input
            id="rnt"
            inputMode="numeric"
            maxLength={12}
            value={form.rnt}
            onChange={(e) => {
              setForm({ ...form, rnt: e.target.value.replace(/\D/g, "") });
              setEstado("");
            }}
          />
          <span className="hint">Se tramita gratis en la Cámara de Comercio. Sin él no se puede alojar turistas.</span>
        </div>
        <div className="form-row">
          {([["hora_entrada", "Hora de llegada (desde)"], ["hora_salida", "Hora de salida (hasta)"]] as const).map(([campo, label]) => (
            <div key={campo} className="field">
              <label htmlFor={campo}>{label}</label>
              <input
                id={campo}
                type="time"
                value={form[campo]}
                onChange={(e) => {
                  setForm({ ...form, [campo]: e.target.value.slice(0, 5) });
                  setEstado("");
                }}
              />
            </div>
          ))}
        </div>
      </section>

      {GRUPOS.map((g) => (
        <section key={g.titulo} className="panel">
          <h2>{g.titulo}</h2>
          <div className="form-row">
            {g.campos.map(([campo, label]) => (
              <div key={campo} className="field">
                <label htmlFor={campo}>{label}</label>
                <input
                  id={campo}
                  type="number"
                  min={0}
                  required
                  value={form[campo]}
                  onChange={(e) => {
                    setForm({ ...form, [campo]: Math.round(Number(e.target.value)) });
                    setEstado("");
                  }}
                />
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="settings__save">
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--primary" disabled={estado === "guardando"}>
          {estado === "guardando" ? "Guardando…" : estado === "guardado" ? "Cambios guardados ✓" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
