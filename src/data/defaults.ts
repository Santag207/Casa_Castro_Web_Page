/* Valores que usa la página mientras carga la base de datos (o si aún no
   está conectada). Una vez conectada, mandan los del panel del propietario. */
import type { Ajustes, Extra, Foto } from "../lib/types";

export const AJUSTES_BASE: Ajustes = {
  precio_noche: 800000,
  huespedes_base: 12,
  precio_persona_extra: 40000,
  max_huespedes: 17,
  aseo_normal: 80000,
  aseo_grupo_grande: 80000,
  umbral_grupo_grande: 13,
  deposito: 200000,
  porcentaje_anticipo: 50,
  horas_apartado: 24,
  telefono_whatsapp: "15512408511",
  url_sitio: "",
  rnt: "",
  hora_entrada: "",
  hora_salida: "",
};

const extra = (
  id: string,
  nombre: string,
  descripcion: string,
  precio: number,
  unidad: string,
  categoria: Extra["categoria"],
  orden: number,
  popular = false
): Extra => ({
  id,
  nombre,
  descripcion,
  precio,
  unidad,
  categoria,
  imagen: `/images/shop/${id}.jpg`,
  popular,
  activo: true,
  orden,
});

export const EXTRAS_BASE: Extra[] = [
  extra("kit-bbq", "Kit BBQ premium", "Carbón, encendedor, utensilios y especias para una parrillada sin preocupaciones.", 85000, "por estadía", "gastronomia", 1, true),
  extra("decoracion", "Decoración celebración", "Globos, banner personalizado y mesa lista para cumpleaños o aniversario.", 120000, "por evento", "experiencias", 2),
  extra("checkout-tardio", "Check-out tardío", "Disfruta la piscina hasta las 6:00 p.m. el día de salida.", 50000, "por servicio", "experiencias", 3),
  extra("limpieza-extra", "Limpieza extra", "Opcional: limpieza del asador (BBQ) y de lo que quede muy sucio. Se suma al aseo general.", 20000, "por servicio", "confort", 4),
];

const FOTOS: [string, string, string][] = [
  ["/images/gallery/2-piscina.jpg", "Piscina privada con zona BBQ al fondo", "Piscina"],
  ["/images/home/hero.jpg", "La casa vista desde la piscina", "Exterior"],
  ["/images/amenities/bbq.jpg", "Comedor al aire libre junto a la piscina", "BBQ"],
  ["/images/amenities/piscina.jpg", "Piscina y corredor de las habitaciones", "Piscina"],
  ["/images/gallery/3-sala.jpg", "Sala de estar con aire acondicionado", "Interior"],
  ["/images/gallery/4-cocina.jpg", "Cocina equipada", "Interior"],
  ["/images/gallery/5-habitacion.jpg", "Habitación de la casa principal", "Habitaciones"],
  ["/images/rooms/seccion-2.jpg", "Habitación del anexo con salida a la piscina", "Habitaciones"],
  ["/images/tour/habitacion.jpg", "Camarotes con aire acondicionado", "Habitaciones"],
  ["/images/gallery/6-bbq.jpg", "Paso hacia la piscina y el asador", "BBQ"],
  ["/images/gallery/7-jardin.jpg", "Jardín y zonas verdes", "Exterior"],
  ["/images/gallery/1-fachada.jpg", "Fachada y sendero de entrada", "Exterior"],
  ["/images/amenities/casa-cerrada.jpg", "Portón privado de la propiedad", "Exterior"],
];

export const FOTOS_BASE: Foto[] = FOTOS.map(([url, descripcion, categoria], i) => ({
  id: url,
  url,
  storage_path: null,
  descripcion,
  categoria,
  orden: i + 1,
  visible: true,
}));
