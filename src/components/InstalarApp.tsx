/* "Instala la app": va al final del panel y de la entrega, solo para el equipo. */
import { useEffect, useState } from "react";
import { Download, EllipsisVertical, Share, SquarePlus } from "lucide-react";
import { esApp, instalar, usePuedeInstalar } from "../lib/instalar";
import "../styles/instalar.css";

function aparato() {
  const ua = navigator.userAgent;
  // Los iPad nuevos se presentan como un Mac, pero tienen pantalla táctil.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iphone";
  return /Android/.test(ua) ? "android" : "computador";
}

/** En un computador: un código para abrirla en el celular. */
function CodigoParaElCelular() {
  const [imagen, setImagen] = useState("");
  useEffect(() => {
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(`${window.location.origin}/app`, {
          width: 360,
          margin: 1,
          color: { dark: "#073f58", light: "#ffffff" },
        })
      )
      .then(setImagen)
      .catch(() => {});
  }, []);
  if (!imagen) return null;
  return <img className="instalar__qr" src={imagen} width={170} height={170} alt="Código QR para abrir la app en el celular" />;
}

export function InstalarApp() {
  const unToque = usePuedeInstalar();
  if (esApp()) return null;
  const en = aparato();

  return (
    <section className="instalar" aria-labelledby="instalar-titulo">
      <div className="instalar__cabeza">
        <img src="/icon-192.png" alt="" width={52} height={52} />
        <div>
          <h2 id="instalar-titulo">Instala la app</h2>
          <p>Queda en tu celular con su ícono, como cualquier otra.</p>
        </div>
      </div>

      {unToque && (
        <button type="button" className="btn btn--primary btn--full" onClick={() => void instalar()}>
          <Download size={18} /> Instalar app
        </button>
      )}

      {en === "computador" && (
        <>
          <p className="instalar__nota">Para el celular, escanea este código con la cámara.</p>
          <CodigoParaElCelular />
        </>
      )}

      {en === "iphone" && !unToque && (
        <>
          <ol>
            <li>
              <span>
                En Safari, toca <Share size={18} aria-hidden /> <strong>Compartir</strong>
              </span>
            </li>
            <li>
              <span>
                Elige <SquarePlus size={18} aria-hidden /> <strong>Agregar a inicio</strong>
              </span>
            </li>
            <li>
              <span>
                Toca <strong>Agregar</strong>. ¡Listo!
              </span>
            </li>
          </ol>
          <p className="instalar__nota">Si abriste el enlace dentro de otra app, ábrelo primero en Safari.</p>
        </>
      )}

      {en === "android" && !unToque && (
        <ol>
          <li>
            <span>
              En Chrome, toca el menú <EllipsisVertical size={18} aria-label="de tres puntos" />
            </span>
          </li>
          <li>
            <span>
              Elige <strong>Instalar aplicación</strong> o <strong>Agregar a pantalla principal</strong>
            </span>
          </li>
          <li>
            <span>
              Toca <strong>Instalar</strong>. ¡Listo!
            </span>
          </li>
        </ol>
      )}
    </section>
  );
}
