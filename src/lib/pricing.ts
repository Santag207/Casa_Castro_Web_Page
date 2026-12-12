import type { Ajustes, Desglose, ExtraElegido } from "./types";

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCOP(valor: number): string {
  return cop.format(valor);
}

/** Cuánto cuesta el aseo general: un solo valor, o el rango si cambia según el grupo. */
export function textoAseo(a: Ajustes): string {
  return a.aseo_normal === a.aseo_grupo_grande
    ? formatCOP(a.aseo_normal)
    : `${formatCOP(a.aseo_normal)} a ${formatCOP(a.aseo_grupo_grande)} según el grupo`;
}

export type Cotizacion = {
  desglose: Desglose;
  total: number;
  anticipo: number;
  saldo: number;
  deposito: number;
};

/* Vista previa del precio. La base de datos repite este cálculo en
   `crear_reserva` (supabase/migrations) y ese es el que vale: si cambias
   la fórmula aquí, cámbiala también allá. */
export function cotizar(
  a: Ajustes,
  numNoches: number,
  adultos: number,
  ninos: number,
  menores: number,
  extras: ExtraElegido[]
): Cotizacion {
  const totalPax = adultos + ninos + menores;
  const cantidadExtra = Math.max(adultos + ninos - a.huespedes_base, 0);
  const estadia = numNoches * a.precio_noche;
  const personasExtra = cantidadExtra * a.precio_persona_extra * numNoches;
  const aseo =
    totalPax > a.umbral_grupo_grande ? a.aseo_grupo_grande : a.aseo_normal;
  const totalExtras = extras.reduce((s, e) => s + e.precio * e.cantidad, 0);
  const total = estadia + personasExtra + aseo + totalExtras;
  const anticipo = Math.min(
    total,
    Math.ceil((total * a.porcentaje_anticipo) / 100 / 1000) * 1000
  );

  return {
    desglose: {
      noches: numNoches,
      precio_noche: a.precio_noche,
      estadia,
      cantidad_personas_extra: cantidadExtra,
      personas_extra: personasExtra,
      aseo,
      extras,
      total_extras: totalExtras,
    },
    total,
    anticipo,
    saldo: total - anticipo,
    deposito: a.deposito,
  };
}
