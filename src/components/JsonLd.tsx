/* Ficha de la casa en el formato que leen los buscadores (schema.org).
   Sigue lo que Google pide para alojamientos vacacionales (VacationRental). */
import { AMENITIES_FULL, SITE } from "../data/site";
import { SITE_URL } from "../data/seo";
import { useCatalogo } from "../context/CatalogContext";
import { formatCOP } from "../lib/pricing";

// Fotos reales de la casa. Google pide 8 o más.
const FOTOS = [
  "/images/home/hero.jpg",
  "/images/gallery/2-piscina.jpg",
  "/images/rooms/seccion-2.jpg",
  "/images/gallery/5-habitacion.jpg",
  "/images/gallery/3-sala.jpg",
  "/images/gallery/4-cocina.jpg",
  "/images/amenities/bbq.jpg",
  "/images/gallery/7-jardin.jpg",
  "/images/gallery/1-fachada.jpg",
  "/images/tour/habitacion.jpg",
];

export function JsonLd() {
  const { ajustes } = useCatalogo();
  const servicios = AMENITIES_FULL.filter((a) => a.category !== "descanso" && a.id !== "clima-calido").map((a) => ({
    "@type": "LocationFeatureSpecification",
    name: a.title,
    value: true,
  }));
  const cama = (numberOfBeds: number, typeOfBed: string) => ({ "@type": "BedDetails", numberOfBeds, typeOfBed });

  const ficha = {
    "@context": "https://schema.org",
    "@type": "VacationRental",
    "@id": `${SITE_URL}/#casa`,
    identifier: "casa-castro-carrero-melgar",
    additionalType: "House",
    name: SITE.name,
    description: `Casa vacacional completa en Melgar, Tolima, con piscina privada, zona BBQ y capacidad para ${ajustes.max_huespedes} personas.`,
    url: `${SITE_URL}/`,
    telephone: `+${ajustes.telefono_whatsapp}`,
    image: FOTOS.map((i) => SITE_URL + i),
    logo: `${SITE_URL}/logo-512.png`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Condominio Colinas de Maranta, vía Melgar - Carmen de Apicalá",
      addressLocality: "Melgar",
      addressRegion: "Tolima",
      addressCountry: "CO",
    },
    latitude: 4.17181,
    longitude: -74.69534,
    geo: { "@type": "GeoCoordinates", latitude: 4.17181, longitude: -74.69534 },
    hasMap: "https://maps.app.goo.gl/uJDg5qDJE2pUbNEB6",
    knowsLanguage: "es",
    checkinTime: ajustes.hora_entrada || undefined,
    checkoutTime: ajustes.hora_salida || undefined,
    containsPlace: {
      "@type": "Accommodation",
      additionalType: "EntirePlace",
      occupancy: { "@type": "QuantitativeValue", value: ajustes.max_huespedes },
      numberOfBedrooms: SITE.rooms,
      numberOfBathroomsTotal: 4,
      numberOfRooms: SITE.rooms,
      bed: [cama(2, "Double"), cama(6, "Bunk"), cama(1, "Single")],
      amenityFeature: servicios,
    },
    amenityFeature: servicios,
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
