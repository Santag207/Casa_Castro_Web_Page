import { useState } from "react";
import { Wallet } from "lucide-react";
import { useCatalogo } from "../context/CatalogContext";
import { guardarPase, type DatosPase } from "../lib/paseImagen";

type Props = Omit<DatosPase, "enlace"> & { qr: string };

export function GuardarPase({ qr, ...datos }: Props) {
  const { ajustes } = useCatalogo();
  const [estado, setEstado] = useState<"" | "creando" | "error">("");

  const guardar = async () => {
    setEstado("creando");
    try {
      const sitio = ajustes.url_sitio || window.location.origin;
      await guardarPase({ ...datos, enlace: `${sitio}/verificar/${qr}` });
      setEstado("");
    } catch {
      setEstado("error");
    }
  };

  return (
    <>
      <button type="button" className="btn btn--primary btn--full" onClick={() => void guardar()} disabled={estado === "creando"}>
        <Wallet size={18} />
        {estado === "creando" ? "Creando PDF…" : "Guardar mi pase en PDF"}
      </button>
      {estado === "error" && <p className="form-error" role="alert">No se pudo crear el pase. Intenta de nuevo.</p>}
    </>
  );
}
