import { MessageCircle } from "lucide-react";
import { useCatalogo } from "../context/CatalogContext";
import { enlaceWhatsApp, SALUDO } from "../lib/whatsapp";

export function WhatsAppFloat() {
  const { ajustes } = useCatalogo();
  return (
    <a
      className="whatsapp-float"
      href={enlaceWhatsApp(ajustes.telefono_whatsapp, SALUDO)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
    >
      <MessageCircle size={26} />
    </a>
  );
}
