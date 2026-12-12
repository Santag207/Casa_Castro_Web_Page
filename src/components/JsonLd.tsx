/* Ficha de la casa en el formato que leen los buscadores (schema.org). */
import { AMENITIES_FULL, SITE } from "../data/site";
import { SITE_URL } from "../data/seo";
import { useCatalogo } from "../context/CatalogContext";
import { formatCOP } from "../lib/pricing";

export function JsonLd() {
  const { ajustes } = useCatalogo();
  const ficha = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${SITE_URL}/#casa`,
    name: SITE.name,
    description: `Casa vacacional completa en Melgar, Tolima, con piscina privada, zona BBQ y capacidad para ${ajustes.max_huespedes} personas.`,
    url: `${SITE_URL}/`,
    telephone: `+${ajustes.telefono_whatsapp}`,
    image: ["/images/home/hero.jpg", "/images/gallery/2-piscina.jpg", "/images/amenities/bbq.jpg", "/images/gallery/3-sala.jpg"].map(
      (i) => SITE_URL + i
    ),
    logo: `${SITE_URL}/logo-512.png`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Condominio Colinas de Maranta, vía Melgar - Carmen de Apicalá",
      addressLocality: "Melgar",
      addressRegion: "Tolima",
      addressCountry: "CO",
    },
    geo: { "@type": "GeoCoordinates", latitude: 4.1718, longitude: -74.6953 },
    hasMap: "https://maps.app.goo.gl/uJDg5qDJE2pUbNEB6",
    amenityFeature: AMENITIES_FULL.filter((a) => a.category !== "descanso" && a.id !== "clima-calido").map((a) => ({
      "@type": "LocationFeatureSpecification",
      name: a.title,
      value: true,
    })),
    numberOfRooms: SITE.rooms,
    priceRange: `Desde ${formatCOP(ajustes.precio_noche)} por noche`,
    currenciesAccepted: "COP",
  };
  return (
    <script
      type="application/ld+json"
      // Se escapa "<" para que ningún dato pueda cerrar la etiqueta.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha).replace(/</g, "\\u003c") }}
    />
  );
}
