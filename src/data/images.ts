/**
 * IMÁGENES CENTRALIZADAS
 * 
 * Este archivo contiene TODAS las referencias de imágenes del proyecto.
 * Aquí puedes cambiar las URLs a tus propias fotos locales.
 * 
 * Estructura: /public/images/[categoria]/[nombre].jpg
 * Ejemplo: /images/amenities/piscina.jpg
 */

export const IMAGES = {
  // ===== PÁGINA INICIO (HOME) =====
  home: {
    hero: "/images/home/hero.jpg", // Imagen de fondo principal de la página de inicio
    poolFeature: "/images/home/piscina-feature.jpg", // Sección de piscina privada en home
    bbqFeature: "/images/home/bbq-feature.jpg", // Sección de zona BBQ en home
  },

  // ===== PÁGINAS HERO (Encabezados de secciones) =====
  pageHero: {
    amenidades: "/images/hero/amenidades.jpg", // Encabezado de Amenidades
    tienda: "/images/hero/tienda.jpg", // Encabezado de Extras
    recorridoVirtual: "/images/hero/recorrido-virtual.jpg", // Encabezado de Recorrido Virtual
  },

  // ===== AMENIDADES =====
  amenities: {
    piscina: "/images/amenities/piscina.jpg", // Piscina privada | Para: AMENITIES_FULL
    bbq: "/images/amenities/bbq.jpg", // Zona BBQ | Para: AMENITIES_FULL
    casaCerrada: "/images/amenities/casa-cerrada.jpg", // Casa cerrada/privada | Para: AMENITIES_FULL
    cocina: "/images/amenities/cocina.jpg", // Cocina equipada | Para: AMENITIES_FULL
    sala: "/images/amenities/sala.jpg", // Sala de estar | Para: AMENITIES_FULL
    jardin: "/images/amenities/jardin.jpg", // Zonas verdes/jardín | Para: AMENITIES_FULL
    aireAcondicionado: "/images/amenities/aire-acondicionado.jpg", // Aire acondicionado | Para: AMENITIES_FULL
  },

  // ===== HABITACIONES =====
  rooms: {
    seccion1: "/images/rooms/seccion-1.jpg", // Casa principal (Sección 1) | Para: ROOMS
    seccion2: "/images/rooms/seccion-2.jpg", // Anexo privado (Sección 2) | Para: ROOMS
  },

  // ===== RECORRIDO VIRTUAL (TOUR SCENES) =====
  virtualTour: {
    entrada: "/images/tour/entrada.jpg", // Entrada principal | Para: TOUR_SCENES
    piscina: "/images/tour/piscina.jpg", // Piscina privada | Para: TOUR_SCENES
    sala: "/images/tour/sala.jpg", // Sala de estar | Para: TOUR_SCENES
    cocina: "/images/tour/cocina.jpg", // Cocina | Para: TOUR_SCENES
    habitacion: "/images/tour/habitacion.jpg", // Habitación principal | Para: TOUR_SCENES
    bbq: "/images/tour/bbq.jpg", // Zona BBQ | Para: TOUR_SCENES
  },
} as const;
