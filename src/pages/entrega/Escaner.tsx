import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import jsQR from "jsqr";
import { useOverlay } from "../../hooks/useOverlay";

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const CODIGO = /^CC-[0-9A-F]{7}$/i;

type Props = {
  alLeer: (resultado: { qr: string } | { codigo: string }) => void;
  cerrar: () => void;
};

/** Cámara a pantalla completa que lee el QR de la reserva. */
export function Escaner({ alLeer, cerrar }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const leer = useRef(alLeer);
  leer.current = alLeer;
  useOverlay(true, cerrar);

  useEffect(() => {
    let activo = true;
    let flujo: MediaStream | undefined;
    let espera = 0;
    const lienzo = document.createElement("canvas");

    const revisar = () => {
      const v = video.current;
      if (!activo || !v) return;
      if (v.readyState >= 2 && v.videoWidth) {
        // Se analiza una copia pequeña: es más rápido y gasta menos batería.
        const escala = Math.min(1, 640 / v.videoWidth);
        lienzo.width = Math.round(v.videoWidth * escala);
        lienzo.height = Math.round(v.videoHeight * escala);
        const c = lienzo.getContext("2d", { willReadFrequently: true })!;
        c.drawImage(v, 0, 0, lienzo.width, lienzo.height);
        const { data, width, height } = c.getImageData(0, 0, lienzo.width, lienzo.height);
        const hallado = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
        if (hallado?.data) {
          const uuid = hallado.data.match(UUID)?.[0];
          if (uuid || CODIGO.test(hallado.data)) {
            navigator.vibrate?.(80);
            leer.current(uuid ? { qr: uuid.toLowerCase() } : { codigo: hallado.data });
            return;
          }
          setAviso("Ese QR no es de una reserva de la casa.");
        }
      }
      espera = window.setTimeout(revisar, 160);
    };

    const abrir = async () => {
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (!activo) return flujo.getTracks().forEach((t) => t.stop());
        video.current!.srcObject = flujo;
        await video.current!.play();
        revisar();
      } catch {
        if (activo) setError("No pudimos abrir la cámara. Dale permiso al navegador o escribe el código.");
      }
    };
    void abrir();

    return () => {
      activo = false;
      window.clearTimeout(espera);
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Escanear código QR">
      <video ref={video} playsInline muted />
      {!error && <div className="scanner__frame" aria-hidden />}
      <p className="scanner__text" aria-live="polite">{error || aviso || "Apunta al QR del huésped"}</p>
      <button type="button" className="scanner__close" onClick={cerrar} aria-label="Cerrar cámara">
        <X size={26} />
      </button>
    </div>
  );
}
