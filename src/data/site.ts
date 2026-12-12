import { IMAGES } from "./images";

export const SITE = {
  name: "Casa Castro Carrero",
  tagline: "Melgar · Tolima",
  location: "Vía Melgar — Carmen de Apicalá, Tolima, Colombia",
  maxGuests: 17,
  rooms: 4,
  beds: 15,
} as const;

export const NAV_LINKS = [
  { to: "/habitaciones", label: "Habitaciones" },
  { to: "/amenidades", label: "Amenidades" },
  { to: "/recorrido", label: "Recorrido" },
  { to: "/galeria", label: "Galería" },
  { to: "/tienda", label: "Extras" },
  { to: "/contacto", label: "Contacto" },
] as const;

export const FOOTER_LINKS = [
  { to: "/habitaciones", label: "Habitaciones" },
  { to: "/amenidades", label: "Amenidades" },
  { to: "/recorrido", label: "Recorrido virtual" },
  { to: "/galeria", label: "Galería" },
  { to: "/tienda", label: "Extras" },
  { to: "/reservar", label: "Reservar" },
  { to: "/mi-reserva", label: "Consultar mi reserva" },
  { to: "/verificar", label: "Verificar un código" },
] as const;

export type AmenityCategory = "descanso" | "exterior" | "interior" | "confort";

export const AMENITY_CATEGORIES: { id: AmenityCategory; label: string }[] = [
  { id: "descanso", label: "Descanso" },
  { id: "exterior", label: "Exterior & ocio" },
  { id: "interior", label: "Interior" },
  { id: "confort", label: "Confort" },
];

export type FotoEspacio = { url: string; texto: string };

export type Amenidad = {
  /** Va en la dirección: /amenidades/<id> */
  id: string;
  icon: string;
  title: string;
  desc: string;
  category: AmenityCategory;
  featured: boolean;
  /** Foto principal. Vacía = este lugar no necesita foto. Si el archivo todavía no
      existe, la página muestra "Foto próximamente" sola. */
  image: string;
  /** Lo que incluye, en frases cortas. */
  detalles: string[];
  /** Otras fotos de este lugar. */
  fotos: FotoEspacio[];
  /** Escena del recorrido virtual que lo muestra. */
  recorrido?: string;
};

/** Para estos lugares aún no hay fotos. Cuando las tengas, guarda cada archivo con
    el nombre del lugar en public/images/espacios/ (por ejemplo kiosko.jpg) y
    aparece sola, sin tocar código. */
const foto = (id: string) => `/images/espacios/${id}.jpg`;

const ROPA = "Ropa de cama y toallas incluidas";

export const AMENITIES_FULL: Amenidad[] = [
  // ---------- Los tres destacados ----------
  {
    id: "piscina",
    icon: "pool",
    title: "Piscina Privada",
    desc: "Refrescante piscina de uso exclusivo para los huéspedes.",
    category: "exterior",
    featured: true,
    image: IMAGES.amenities.piscina,
    detalles: [
      "Solo para tu grupo",
      "Con escalones, sombrilla y el asador al fondo",
      "Baño exterior para quienes están en la piscina",
      "Con el extra de check-out tardío, disfrútala hasta las 6:00 p.m. el día de salida",
    ],
    fotos: [
      { url: "/images/gallery/2-piscina.jpg", texto: "Piscina privada con zona BBQ al fondo" },
      { url: "/images/home/hero.jpg", texto: "La casa vista desde la piscina" },
      { url: "/images/amenities/piscina.jpg", texto: "Piscina y corredor de las habitaciones" },
    ],
    recorrido: "piscina",
  },
  {
    id: "zona-bbq",
    icon: "bbq",
    title: "Zona BBQ",
    desc: "Asador de ladrillo junto a la piscina y mesas al aire libre.",
    category: "exterior",
    featured: true,
    image: IMAGES.amenities.bbq,
    detalles: [
      "Asador de ladrillo junto a la piscina",
      "Mesas bajo techo, a dos pasos del agua",
      "Kit BBQ premium disponible como extra",
      "La limpieza del asador es opcional: se agrega como extra",
    ],
    fotos: [
      { url: "/images/amenities/bbq.jpg", texto: "Comedor al aire libre junto a la piscina" },
      { url: "/images/gallery/6-bbq.jpg", texto: "Paso hacia la piscina y el asador" },
    ],
    recorrido: "bbq",
  },
  {
    id: "casa-cerrada",
    icon: "private",
    title: "Casa Cerrada",
    desc: "Propiedad totalmente cerrada y privada para tu tranquilidad.",
    category: "exterior",
    featured: true,
    image: IMAGES.amenities.casaCerrada,
    detalles: ["Propiedad cerrada con portón privado", "No se comparte: la usa solo tu grupo"],
    fotos: [
      { url: "/images/amenities/casa-cerrada.jpg", texto: "Portón privado de la propiedad" },
      { url: "/images/gallery/1-fachada.jpg", texto: "Fachada y sendero de entrada" },
    ],
    recorrido: "entrada",
  },

  // ---------- Descanso ----------
  {
    id: "habitacion-principal",
    icon: "bed",
    title: "Habitación principal",
    desc: "En la casa principal, con baño propio y aire acondicionado.",
    category: "descanso",
    featured: false,
    image: foto("habitacion-principal"),
    detalles: ["Casa principal (Sección 1)", "Baño propio dentro de la habitación", "Aire acondicionado", ROPA],
    fotos: [],
    recorrido: "habitacion",
  },
  {
    id: "habitacion-2",
    icon: "bed",
    title: "Habitación 2",
    desc: "En la casa principal, con aire acondicionado.",
    category: "descanso",
    featured: false,
    image: foto("habitacion-2"),
    detalles: ["Casa principal (Sección 1)", "Aire acondicionado", ROPA],
    fotos: [],
    recorrido: "habitacion",
  },
  {
    id: "habitacion-3",
    icon: "bed",
    title: "Habitación 3",
    desc: "En la casa principal, con aire acondicionado.",
    category: "descanso",
    featured: false,
    image: foto("habitacion-3"),
    detalles: ["Casa principal (Sección 1)", "Aire acondicionado", ROPA],
    fotos: [],
    recorrido: "habitacion",
  },
  {
    id: "habitacion-anexo",
    icon: "bed",
    title: "Habitación del anexo",
    desc: "Independiente, con acceso directo a la piscina.",
    category: "descanso",
    featured: false,
    image: IMAGES.rooms.seccion2,
    detalles: ["Anexo privado (Sección 2)", "Acceso directo a la piscina", "Baño completo", "Aire acondicionado", ROPA],
    fotos: [{ url: IMAGES.rooms.seccion2, texto: "Habitación del anexo con salida a la piscina" }],
    recorrido: "habitacion",
  },
  {
    id: "bano-habitacion-principal",
    icon: "bath",
    title: "Baño de la habitación principal",
    desc: "Dentro de la habitación principal, en la casa principal.",
    category: "descanso",
    featured: false,
    image: foto("bano-habitacion-principal"),
    detalles: ["Casa principal (Sección 1)", "Dentro de la habitación principal"],
    fotos: [],
  },
  {
    id: "bano-comunal",
    icon: "bath",
    title: "Baño comunal",
    desc: "En la casa principal, para uso compartido.",
    category: "descanso",
    featured: false,
    image: foto("bano-comunal"),
    detalles: ["Casa principal (Sección 1)", "Para uso compartido"],
    fotos: [],
  },
  {
    id: "bano-anexo",
    icon: "bath",
    title: "Baño del anexo",
    desc: "Baño completo en la otra sección de la casa.",
    category: "descanso",
    featured: false,
    image: foto("bano-anexo"),
    detalles: ["Anexo privado (Sección 2)", "Baño completo"],
    fotos: [],
  },
  {
    id: "bano-piscina",
    icon: "bath",
    title: "Baño de la piscina",
    desc: "Baño exterior para quienes están en la piscina.",
    category: "descanso",
    featured: false,
    image: foto("bano-piscina"),
    detalles: ["Afuera de la casa", "Para quienes están en la piscina"],
    fotos: [],
    recorrido: "piscina",
  },
  {
    id: "camas",
    icon: "bed",
    title: "Camas",
    desc: "15 camas en total: 2 dobles, 6 camarotes y 1 sencilla.",
    category: "descanso",
    featured: false,
    image: foto("camas"),
    detalles: [
      "Casa principal: 1 cama doble y 5 camarotes",
      "Anexo: 1 cama doble, 1 camarote y 1 cama sencilla",
    ],
    fotos: [{ url: "/images/tour/habitacion.jpg", texto: "Camarotes con aire acondicionado" }],
    recorrido: "habitacion",
  },
  {
    id: "ropa-de-cama",
    icon: "linens",
    title: "Ropa de cama y toallas",
    desc: "Incluidas en todas las habitaciones.",
    category: "descanso",
    featured: false,
    image: foto("ropa-de-cama"),
    detalles: ["Sin costo adicional"],
    fotos: [],
  },

  // ---------- Interior ----------
  {
    id: "cocina",
    icon: "kitchen",
    title: "Cocina Equipada",
    desc: "Cocina completa con utensilios, nevera y estufa.",
    category: "interior",
    featured: false,
    image: IMAGES.amenities.cocina,
    detalles: [
      "Utensilios completos",
      "Nevera y estufa",
      "Lavar la loza y las ollas queda por cuenta del grupo",
    ],
    fotos: [{ url: "/images/gallery/4-cocina.jpg", texto: "Cocina equipada" }],
    recorrido: "cocina",
  },
  {
    id: "sala",
    icon: "living",
    title: "Sala de Estar",
    desc: "Sala cómoda para reunirse con la familia.",
    category: "interior",
    featured: false,
    image: IMAGES.amenities.sala,
    detalles: ["Cómoda para reunirse en familia", "Aire acondicionado y televisor para la noche"],
    fotos: [{ url: "/images/gallery/3-sala.jpg", texto: "Sala de estar con aire acondicionado" }],
    recorrido: "sala",
  },

  // ---------- Exterior ----------
  {
    id: "zonas-verdes",
    icon: "garden",
    title: "Zonas Verdes",
    desc: "Áreas exteriores con vegetación.",
    category: "exterior",
    featured: false,
    image: IMAGES.amenities.jardin,
    detalles: ["Jardín y sendero de entrada", "Áreas con vegetación para descansar al aire libre"],
    fotos: [{ url: "/images/gallery/7-jardin.jpg", texto: "Jardín y zonas verdes" }],
    recorrido: "jardin",
  },
  {
    id: "parqueadero",
    icon: "parking",
    title: "Parqueadero privado",
    desc: "Estacionamiento privado dentro de la propiedad.",
    category: "exterior",
    featured: false,
    image: foto("parqueadero"),
    detalles: ["Dentro de la propiedad cerrada", "Sin costo adicional"],
    fotos: [],
  },
  {
    id: "kiosko",
    icon: "kiosk",
    title: "Kiosko",
    desc: "Un espacio de kiosko para compartir en grupo.",
    category: "exterior",
    featured: false,
    image: foto("kiosko"),
    detalles: ["Sin costo adicional"],
    fotos: [],
  },
  {
    id: "sillas-asoleadoras",
    icon: "sunbed",
    title: "Sillas asoleadoras",
    desc: "Sillas para tomar el sol y descansar.",
    category: "exterior",
    featured: false,
    image: foto("sillas-asoleadoras"),
    detalles: ["Sin costo adicional"],
    fotos: [],
  },
  {
    id: "clima-calido",
    icon: "sun",
    title: "Clima Cálido",
    desc: "Disfruta el sol de Melgar durante todo el año.",
    category: "exterior",
    featured: false,
    image: "",
    detalles: ["El sol de Melgar durante todo el año"],
    fotos: [],
  },

  // ---------- Confort ----------
  {
    id: "aire-acondicionado",
    icon: "ac",
    title: "Aire Acondicionado",
    desc: "Todos los cuartos cuentan con aire acondicionado.",
    category: "confort",
    featured: false,
    image: IMAGES.amenities.aireAcondicionado,
    detalles: ["En las 4 habitaciones", "En la sala"],
    fotos: [{ url: "/images/tour/habitacion.jpg", texto: "Camarotes con aire acondicionado" }],
    recorrido: "habitacion",
  },
  {
    id: "wifi",
    icon: "wifi",
    title: "WiFi",
    desc: "Internet inalámbrico en toda la casa.",
    category: "confort",
    featured: false,
    image: "",
    detalles: ["En toda la casa"],
    fotos: [],
  },
  {
    id: "lavadora",
    icon: "washer",
    title: "Lavadora",
    desc: "Lavadora disponible para estadías largas.",
    category: "confort",
    featured: false,
    image: "",
    detalles: ["Disponible para estadías largas"],
    fotos: [],
  },
];

export const ROOMS = [
  {
    id: "seccion-1",
    section: "Sección 1",
    title: "Casa principal",
    description:
      "Una cama doble y cinco camarotes perfectos para grupos grandes o familias numerosas.",
    beds: "1 cama doble y 5 camarotes",
    capacity: "12 pax",
    climate: "A/A",
    image: IMAGES.rooms.seccion1,
    features: [
      "Aire acondicionado",
      "Closet",
      "Vista al jardín",
    ],
  },
  {
    id: "seccion-2",
    section: "Sección 2",
    title: "Anexo privado",
    description:
      "Una cama doble, un camarote y una cama sencilla — ideal para parejas o familias que buscan más independencia.",
    beds: "1 cama doble, un camarote y una cama sencilla",
    capacity: "5 pax",
    climate: "A/A",
    image: IMAGES.rooms.seccion2,
    features: [
      "Aire acondicionado",
      "Acceso directo a piscina",
      "Espacio íntimo",
      "Baño completo",
    ],
  },
] as const;

export const SECTION_OPTIONS = [
  { value: "casa-completa", label: "Casa completa" },
  { value: "seccion-1", label: "Sección 1 · Casa principal" },
  { value: "seccion-2", label: "Sección 2 · Anexo" },
] as const;
