import { useEffect, useState } from "react";
import { fotoLista } from "../lib/fotos";
import { AmenityIcon } from "./AmenityIcon";

type Props = {
  src: string;
  alt: string;
  icon: string;
  className?: string;
};

/** Muestra la foto; si todavía no existe el archivo, un aviso "Foto próximamente".
    Al guardar la foto con el nombre indicado, aparece sola. */
export function FotoEspacio({ src, alt, icon, className = "" }: Props) {
  const [falla, setFalla] = useState(false);
  useEffect(() => setFalla(false), [src]);

  if (!fotoLista(src) || falla) {
    return (
      <div className={`foto-pendiente ${className}`} role="img" aria-label={`${alt}: foto próximamente`}>
        <AmenityIcon name={icon} size={34} />
        <span>Foto próximamente</span>
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFalla(true)} />;
}
