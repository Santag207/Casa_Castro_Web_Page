const CARPETA = "/images/espacios/";

/** ¿Ya existe esa foto? Las de los espacios se van agregando con el tiempo. */
export function fotoLista(src: string): boolean {
  if (!src) return false;
  return !src.startsWith(CARPETA) || __FOTOS_ESPACIOS__.includes(src.slice(CARPETA.length));
}
