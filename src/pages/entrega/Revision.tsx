/* Check-in y check-out: lista rápida, fotos y dinero. */
import { useEffect, useState, type ChangeEvent } from "react";
import { ArrowLeft, Camera, Check, CheckCheck, X } from "lucide-react";
import { Counter } from "../../components/Counter";
import {
  itemsRevision,
  registrarEntrega,
  subirFotoEntrega,
  type Ficha,
  type ItemRevision,
  type TipoEntrega,
} from "../../lib/entregas";
import { formatCOP } from "../../lib/pricing";

type Props = {
  ficha: Ficha;
  tipo: TipoEntrega;
  cancelar: () => void;
  listo: (ficha: Ficha) => void;
};

type Respuesta = { ok: boolean; nota: string };
type Foto = { ruta: string; vista: string };

export function Revision({ ficha: f, tipo, cancelar, listo }: Props) {
  const entrando = tipo === "checkin";
  const saldo = Math.max(f.total - f.pagado, 0);

  const [items, setItems] = useState<ItemRevision[] | null>(null);
  const [respuestas, setRespuestas] = useState<Record<string, Respuesta>>({});
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [subiendo, setSubiendo] = useState(0);
  const [personas, setPersonas] = useState(f.checkin?.personas ?? f.adultos + f.ninos + f.ninos_menores);
  const [cobreSaldo, setCobreSaldo] = useState(false);
  const [recibiDeposito, setRecibiDeposito] = useState(false);
  const [descuento, setDescuento] = useState("");
  const [devolvi, setDevolvi] = useState(false);
  const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0 });
    itemsRevision()
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, []);

  // Libera la memoria de las vistas previas al salir.
  useEffect(() => () => fotos.forEach((x) => URL.revokeObjectURL(x.vista)), []);

  const lista = items ?? [];
  const revisados = lista.filter((i) => respuestas[i.id]).length;
  const problemas = lista.filter((i) => respuestas[i.id]?.ok === false).length;
  const areas = [...new Set(lista.map((i) => i.area))];
  const falta =
    revisados < lista.length
      ? `Faltan ${lista.length - revisados} puntos por revisar`
      : !entrando && fotos.length === 0
        ? "Toma al menos una foto"
        : subiendo > 0
          ? "Subiendo fotos…"
          : "";

  const marcar = (id: string, ok: boolean) =>
    setRespuestas((r) => ({ ...r, [id]: { ok, nota: r[id]?.nota ?? "" } }));

  const todoBien = () =>
    setRespuestas((r) => Object.fromEntries(lista.map((i) => [i.id, r[i.id] ?? { ok: true, nota: "" }])));

  const agregarFotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []).slice(0, 30 - fotos.length);
    e.target.value = "";
    setError("");
    for (const archivo of archivos) {
      setSubiendo((n) => n + 1);
      try {
        const ruta = await subirFotoEntrega(f.id, tipo, archivo);
        setFotos((x) => [...x, { ruta, vista: URL.createObjectURL(archivo) }]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo subir la foto.");
      } finally {
        setSubiendo((n) => n - 1);
      }
    }
  };

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      listo(
        await registrarEntrega(f.id, tipo, {
          personas,
          lista: lista.map((i) => ({
            area: i.area,
            nombre: i.nombre,
            ok: respuestas[i.id].ok,
            nota: respuestas[i.id].ok ? "" : respuestas[i.id].nota,
          })),
          fotos: fotos.map((x) => x.ruta),
          notas,
          saldo_recibido: cobreSaldo ? saldo : 0,
          deposito_recibido: entrando && recibiDeposito ? f.deposito : 0,
          descuento: entrando ? 0 : Math.max(0, Math.round(Number(descuento) || 0)),
          deposito_devuelto: !entrando && devolvi,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
      setGuardando(false);
    }
  };

  return (
    <>
      <button type="button" className="back" onClick={cancelar}>
        <ArrowLeft size={18} /> Volver
      </button>
      <h1 className="review-title">{entrando ? "Check-in" : "Check-out"}</h1>
      <p className="hint">{f.nombre} · {f.codigo}</p>

      {entrando && (
        <section className="sheet">
          <Counter label="Personas que llegaron" value={personas} min={1} max={60} onChange={setPersonas} />
          {personas > f.adultos + f.ninos + f.ninos_menores && (
            <p className="form-error">Llegaron más personas de las que reservaron.</p>
          )}
          {saldo > 0 && (
            <label className="tick">
              <input type="checkbox" checked={cobreSaldo} onChange={(e) => setCobreSaldo(e.target.checked)} />
              <span>Cobré el saldo de <strong>{formatCOP(saldo)}</strong></span>
            </label>
          )}
          <label className="tick">
            <input type="checkbox" checked={recibiDeposito} onChange={(e) => setRecibiDeposito(e.target.checked)} />
            <span>Recibí el depósito de <strong>{formatCOP(f.deposito)}</strong></span>
          </label>
        </section>
      )}

      <section className="sheet">
        <div className="review-head">
          <div>
            <h2>{entrando ? "Cómo se entrega" : "Cómo la dejan"}</h2>
            <p className="hint">{revisados} de {lista.length} revisados</p>
          </div>
          <button type="button" className="btn btn--line btn--sm" onClick={todoBien} disabled={!lista.length}>
            <CheckCheck size={16} /> Todo bien
          </button>
        </div>
        <div className="progress" aria-hidden>
          <span style={{ transform: `scaleX(${lista.length ? revisados / lista.length : 0})` }} />
        </div>

        {!items && !error && <p className="hint">Cargando lista…</p>}
        {areas.map((area) => (
          <div key={area} className="area">
            <h3>{area}</h3>
            {lista
              .filter((i) => i.area === area)
              .map((i) => {
                const r = respuestas[i.id];
                return (
                  <div key={i.id} className="point">
                    <span>{i.nombre}</span>
                    <div className="point__btns">
                      <button type="button" className="point__btn point__btn--ok" aria-pressed={r?.ok === true} aria-label={`${i.nombre}: bien`} onClick={() => marcar(i.id, true)}>
                        <Check size={20} strokeWidth={3} />
                      </button>
                      <button type="button" className="point__btn point__btn--bad" aria-pressed={r?.ok === false} aria-label={`${i.nombre}: con problema`} onClick={() => marcar(i.id, false)}>
                        <X size={20} strokeWidth={3} />
                      </button>
                    </div>
                    {r?.ok === false && (
                      <input
                        className="point__note"
                        placeholder="¿Qué pasó?"
                        aria-label={`Qué pasó con ${i.nombre}`}
                        maxLength={300}
                        value={r.nota}
                        onChange={(e) => setRespuestas((x) => ({ ...x, [i.id]: { ok: false, nota: e.target.value } }))}
                      />
                    )}
                  </div>
                );
              })}
          </div>
        ))}
      </section>

      <section className="sheet">
        <h2>Fotos {entrando ? "(opcional)" : "(obligatorio)"}</h2>
        <p className="hint">
          {entrando ? "Sirven para comparar al final." : "Piscina, asador, cocina, habitaciones y cualquier daño."}
        </p>
        <div className="thumbs">
          {fotos.map((x, n) => (
            <figure key={x.ruta}>
              <img src={x.vista} alt={`Foto ${n + 1}`} />
              <button type="button" aria-label={`Quitar foto ${n + 1}`} onClick={() => setFotos((y) => y.filter((z) => z.ruta !== x.ruta))}>
                <X size={14} />
              </button>
            </figure>
          ))}
          <label className="thumbs__add">
            <Camera size={26} />
            <span>{subiendo ? "Subiendo…" : "Tomar foto"}</span>
            <input type="file" accept="image/*" capture="environment" onChange={(e) => void agregarFotos(e)} />
          </label>
          <label className="thumbs__add">
            <span>Elegir de la galería</span>
            <input type="file" accept="image/*" multiple onChange={(e) => void agregarFotos(e)} />
          </label>
        </div>
      </section>

      <section className="sheet">
        {!entrando && (
          <>
            {saldo > 0 && (
              <label className="tick">
                <input type="checkbox" checked={cobreSaldo} onChange={(e) => setCobreSaldo(e.target.checked)} />
                <span>Cobré el saldo pendiente de <strong>{formatCOP(saldo)}</strong></span>
              </label>
            )}
            {problemas > 0 && (
              <div className="field">
                <label htmlFor="descuento">Descontar del depósito por daños (COP)</label>
                <input id="descuento" type="number" inputMode="numeric" min={0} max={5000000} step={1000} value={descuento} onChange={(e) => setDescuento(e.target.value)} />
                <span className="hint">
                  A devolver: {formatCOP(Math.max((f.checkin?.deposito_recibido || f.deposito) - (Number(descuento) || 0), 0))}
                </span>
              </div>
            )}
            <label className="tick">
              <input type="checkbox" checked={devolvi} onChange={(e) => setDevolvi(e.target.checked)} />
              <span>Ya devolví el depósito</span>
            </label>
          </>
        )}
        <div className="field">
          <label htmlFor="notas">Notas (opcional)</label>
          <textarea id="notas" rows={3} maxLength={1000} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
      </section>

      <div className="action-bar">
        {error && <p className="form-error" role="alert">{error}</p>}
        <button
          type="button"
          className={`btn btn--lg btn--full ${entrando ? "btn--ok" : "btn--primary"}`}
          disabled={guardando || !lista.length || Boolean(falta)}
          onClick={() => void guardar()}
        >
          {guardando ? "Guardando…" : falta || (entrando ? "Registrar entrada" : "Terminar check-out")}
        </button>
      </div>
    </>
  );
}
