/* Lo que ven Google y quien comparte un enlace: título, descripción e imagen
   de cada página. Lo usan la página (usePageSEO) y scripts/prerender.mjs. */
import { fotoLista } from "../lib/fotos";
import { AMENITIES_FULL, SITE } from "./site";

export type SEOConfig = {
  title: string;
  description: string;
  path: string;
  imagen: string;
  /** Fotos que se ven en la página (van en el sitemap). */
  fotos: string[];
  /** `false`: no debe aparecer en buscadores. */
  indexar: boolean;
};

export const SITE_URL = __SITIO__;

const IMAGEN = "/og.jpg";

const pagina = (path: string, title: string, description: string, indexar = true, fotos: string[] = []): SEOConfig => ({
  title,
  description,
  path,
  imagen: IMAGEN,
  fotos,
  indexar,
});

const CASA = [
  "/images/home/hero.jpg",
  "/images/gallery/1-fachada.jpg",
  "/images/gallery/2-piscina.jpg",
  "/images/gallery/3-sala.jpg",
  "/images/gallery/4-cocina.jpg",
  "/images/gallery/5-habitacion.jpg",
  "/images/gallery/6-bbq.jpg",
  "/images/gallery/7-jardin.jpg",
  "/images/rooms/seccion-2.jpg",
];

const PAGINAS: SEOConfig[] = [
  pagina(
    "/",
    `Casa en Melgar con piscina privada | ${SITE.name}`,
    "Alquila una casa completa en Melgar, Tolima, con piscina privada, BBQ y 4 habitaciones con aire acondicionado para 17 personas. Mira fechas y precios.",
    true,
    CASA
  ),
  pagina(
    "/habitaciones",
    `Habitaciones: 4 cuartos y 15 camas en Melgar | ${SITE.name}`,
    "4 habitaciones con aire acondicionado, 15 camas y 4 baños, entre la casa principal y el anexo. Para grupos y familias de hasta 17 personas en Melgar."
  ),
  pagina(
    "/amenidades",
    `Piscina, BBQ, WiFi y todo lo incluido | ${SITE.name}`,
    "Piscina privada, zona BBQ, cocina equipada, parqueadero y propiedad totalmente cerrada. Todo lo que incluye tu estadía en Melgar, Tolima."
  ),
  pagina(
    "/recorrido",
    `Recorrido virtual de la casa en Melgar | ${SITE.name}`,
    "Camina por la casa antes de venir: piscina, sala, cocina, habitaciones y zona BBQ de Casa Castro Carrero, en Melgar."
  ),
  pagina(
    "/galeria",
    `Fotos de la casa con piscina en Melgar | ${SITE.name}`,
    "Fotos reales de la piscina, la sala, la cocina, las habitaciones y el jardín de nuestra casa vacacional en Melgar, Tolima.",
    true,
    CASA
  ),
  pagina(
    "/tienda",
    `Extras para tu estadía en Melgar | ${SITE.name}`,
    "Kit BBQ, decoración para celebraciones, check-out tardío y limpieza del asador. Agrégalos a tu reserva en Melgar."
  ),
  pagina(
    "/contacto",
    `Contacto y ubicación en Melgar, Tolima | ${SITE.name}`,
    "Escríbenos por WhatsApp. Estamos en el Condominio Colinas de Maranta, vía Melgar a Carmen de Apicalá, Tolima."
  ),
  pagina(
    "/reservar",
    `Reservar casa en Melgar: fechas y precios | ${SITE.name}`,
    "Mira las fechas libres, calcula el precio exacto de tu estadía y aparta la casa con piscina en Melgar con un anticipo."
  ),
  // Muestran datos de huéspedes: fuera de los buscadores.
  pagina("/mi-reserva", `Consultar mi reserva | ${SITE.name}`, "Revisa tu apartado con el código de reserva.", false),
  pagina("/verificar", `Verificar reserva | ${SITE.name}`, "Comprueba que una reserva es auténtica.", false),
];

const LUGARES: SEOConfig[] = AMENITIES_FULL.map((a) => ({
  title: `${a.title} en Melgar | ${SITE.name}`,
  description: `${a.desc} ${a.detalles.join(". ")}.`,
  path: `/amenidades/${a.id}`,
  imagen: fotoLista(a.image) ? a.image : IMAGEN,
  fotos: [...new Set([a.image, ...a.fotos.map((f) => f.url)].filter(fotoLista))],
  // Sin foto la página dice muy poco: a Google no le sirve todavía.
  indexar: fotoLista(a.image),
}));

const TODAS = new Map([...PAGINAS, ...LUGARES].map((p) => [p.path, p]));

/** Páginas con dirección propia, para generarlas y para el sitemap. */
export const RUTAS_PUBLICAS = [...TODAS.values()].filter(
  (p) => p.path !== "/mi-reserva" && p.path !== "/verificar"
);

export function getSEO(pathname: string): SEOConfig {
  const limpia = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const ruta = limpia.startsWith("/verificar/") ? "/verificar" : limpia;
  return (
    TODAS.get(ruta) ??
    pagina(limpia, `Página no encontrada | ${SITE.name}`, "Esta página no existe.", false)
  );
}
