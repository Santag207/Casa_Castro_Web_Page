import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useCatalogo } from "../context/CatalogContext";

type Props = {
  qr: string;
  codigo: string;
  descargable?: boolean;
};

/** QR que abre el pase de estadía. Se dibuja en el navegador. */
export function CodigoQR({ qr, codigo, descargable }: Props) {
  const { ajustes } = useCatalogo();
  const [imagen, setImagen] = useState("");
  const enlace = `${ajustes.url_sitio || window.location.origin}/verificar/${qr}`;

  useEffect(() => {
    let vigente = true;
    // La librería del QR solo se descarga cuando hace falta.
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(enlace, {
          width: 520,
          margin: 2,
          errorCorrectionLevel: "M",
          color: { dark: "#073f58", light: "#ffffff" },
        })
      )
      .then((url) => vigente && setImagen(url))
      .catch(() => vigente && setImagen(""));
    return () => {
      vigente = false;
    };
  }, [enlace]);

  return (
    <figure className="qr">
      {imagen ? (
        <img src={imagen} alt={`Código QR de la reserva ${codigo}`} width={220} height={220} />
      ) : (
        <span className="qr__loading" />
      )}
      {descargable && imagen && (
        <a className="btn btn--line btn--sm" href={imagen} download={`CasaCastro-${codigo}.png`}>
          <Download size={15} /> Guardar QR
        </a>
      )}
    </figure>
  );
}
