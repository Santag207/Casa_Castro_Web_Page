import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { PageHero } from "../components/PageHero";
import { ReservaEstado } from "../components/ReservaEstado";
import { consultarReserva } from "../lib/api";
import { recordarReserva, reservaRecordada } from "../lib/recordar";
import { hayBackend } from "../lib/supabase";
import type { ReservaPublica } from "../lib/types";

export function MiReserva() {
  const [codigo, setCodigo] = useState(() => reservaRecordada()?.codigo ?? "");
  const [telefono, setTelefono] = useState(() => reservaRecordada()?.telefono ?? "");
  const [reserva, setReserva] = useState<ReservaPublica | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");

  const buscar = async (c: string, t: string) => {
    setBuscando(true);
    setError("");
    try {
      const r = await consultarReserva(c, t);
      setReserva(r);
      if (r) recordarReserva({ codigo: r.codigo, telefono: t });
      else setError("No encontramos una reserva con ese código y teléfono.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos consultar la reserva.");
    } finally {
      setBuscando(false);
    }
  };

  useEffect(() => {
    const previa = reservaRecordada();
    if (previa && hayBackend) void buscar(previa.codigo, previa.telefono);
  }, []);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (codigo.trim() && telefono.trim()) void buscar(codigo, telefono);
    else setError("Escribe el código y tu celular.");
  };

  return (
    <>
      <PageHero title="Mi reserva" subtitle="Mira el estado de tu apartado y sube el comprobante de pago." />
      <section className="section section--flush-top">
        <div className="container container--narrow">
          {!hayBackend ? (
            <div className="panel empty">
              <p>La consulta en línea aún no está disponible. Escríbenos por WhatsApp.</p>
              <Link to="/contacto" className="btn btn--primary">Contacto</Link>
            </div>
          ) : (
            <>
              <form className="panel lookup" onSubmit={enviar}>
                <div className="field">
                  <label htmlFor="codigo">Código de reserva</label>
                  <input id="codigo" placeholder="CC-XXXXXXX" autoCapitalize="characters" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} />
                </div>
                <div className="field">
                  <label htmlFor="celular">Celular con el que apartaste</label>
                  <input id="celular" type="tel" autoComplete="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
                </div>
                <button type="submit" className="btn btn--primary" disabled={buscando}>
                  <Search size={17} /> {buscando ? "Buscando…" : "Buscar"}
                </button>
              </form>
              {error && <p className="form-error" role="alert">{error}</p>}
              {reserva && <ReservaEstado reserva={reserva} onUpdate={setReserva} />}
            </>
          )}
        </div>
      </section>
    </>
  );
}
