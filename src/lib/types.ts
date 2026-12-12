export type Ajustes = {
  precio_noche: number;
  huespedes_base: number;
  precio_persona_extra: number;
  max_huespedes: number;
  aseo_normal: number;
  aseo_grupo_grande: number;
  umbral_grupo_grande: number;
  deposito: number;
  porcentaje_anticipo: number;
  horas_apartado: number;
  telefono_whatsapp: string;
  /** Dirección pública de la página; la usan el QR y los correos. */
  url_sitio: string;
  /** Registro Nacional de Turismo; obligatorio para alojar en Colombia. */
  rnt: string;
  /** "HH:MM" en 24 horas; vacío si aún no se define. */
  hora_entrada: string;
  hora_salida: string;
};

export type CategoriaExtra = "experiencias" | "gastronomia" | "confort";

export type Extra = {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  unidad: string;
  categoria: CategoriaExtra;
  imagen: string;
  popular: boolean;
  activo: boolean;
  orden: number;
};

export type Foto = {
  id: string;
  url: string;
  storage_path: string | null;
  descripcion: string;
  categoria: string;
  orden: number;
  visible: boolean;
};

export type Estado =
  | "pendiente"
  | "en_revision"
  | "confirmada"
  | "completada"
  | "rechazada"
  | "cancelada"
  | "expirada"
  | "bloqueo";

export type Seccion = "casa-completa" | "seccion-1" | "seccion-2";

export type ExtraElegido = {
  id: string;
  nombre: string;
  precio: number;
  cantidad: number;
};

export type Desglose = {
  noches: number;
  precio_noche: number;
  estadia: number;
  cantidad_personas_extra: number;
  personas_extra: number;
  aseo: number;
  extras: ExtraElegido[];
  total_extras: number;
};

/** Lo que el huésped puede ver de su propia reserva. */
export type ReservaPublica = {
  codigo: string;
  token: string;
  /** Identificador secreto del QR (solo sirve para mirar). */
  qr: string;
  estado: Estado;
  entrada: string;
  salida: string;
  nombre: string;
  adultos: number;
  ninos: number;
  ninos_menores: number;
  seccion: Seccion;
  desglose: Desglose;
  total: number;
  anticipo: number;
  deposito: number;
  pagado: number;
  tiene_comprobante: boolean;
  vence_en: string | null;
  instrucciones_pago: string;
};

/** Fila completa, solo visible para el propietario. */
export type Reserva = {
  id: string;
  codigo: string;
  token: string;
  qr: string;
  llegada_en: string | null;
  correo_apartado_en: string | null;
  correo_confirmacion_en: string | null;
  estado: Estado;
  entrada: string;
  salida: string;
  nombre: string;
  telefono: string;
  email: string;
  adultos: number;
  ninos: number;
  ninos_menores: number;
  seccion: Seccion;
  mensaje: string;
  desglose: Partial<Desglose>;
  total: number;
  anticipo: number;
  deposito: number;
  pagado: number;
  deposito_devuelto: boolean;
  comprobante_path: string | null;
  notas_admin: string;
  /** Si las fechas vienen de Airbnb, Booking u otro calendario conectado. */
  calendario_id: string | null;
  vence_en: string | null;
  creado_en: string;
};

export type Rango = { entrada: string; salida: string };

export type NuevaReserva = {
  entrada: string;
  salida: string;
  nombre: string;
  telefono: string;
  email: string;
  adultos: number;
  ninos: number;
  ninos_menores: number;
  seccion: Seccion;
  mensaje: string;
  extras: { id: string; cantidad: number }[];
};

/** Lo que muestra la página de verificación. */
export type Pase = {
  codigo: string;
  qr: string;
  estado: Estado;
  entrada: string;
  salida: string;
  noches: number;
  nombre: string;
  telefono: string;
  email: string;
  adultos: number;
  ninos: number;
  ninos_menores: number;
  seccion: Seccion;
  extras: ExtraElegido[];
  total: number;
  pagado: number;
  deposito: number;
  llegada_en: string | null;
  hoy: string;
};
