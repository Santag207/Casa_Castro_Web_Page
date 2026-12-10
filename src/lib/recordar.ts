/* Recuerda el último apartado en este dispositivo, para no tener que
   volver a escribir el código. */
const KEY = "ccc-reserva";

export type Recordada = { codigo: string; telefono: string };

export function recordarReserva(r: Recordada) {
  try {
    localStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    /* modo privado: no pasa nada */
  }
}

export function reservaRecordada(): Recordada | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Recordada | null;
  } catch {
    return null;
  }
}
