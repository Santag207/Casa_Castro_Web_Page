/* Última vez que alguien usó una sesión abierta en este dispositivo. */
const CLAVE = "ccc-ultima-actividad";

export function leerActividad(): number | null {
  const v = Number(localStorage.getItem(CLAVE));
  return v > 0 ? v : null;
}

export function marcarActividad() {
  localStorage.setItem(CLAVE, String(Date.now()));
}

export function olvidarActividad() {
  localStorage.removeItem(CLAVE);
}
