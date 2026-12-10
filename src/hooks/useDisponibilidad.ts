import { useCallback, useEffect, useState } from "react";
import { disponibilidad } from "../lib/api";
import { hayBackend } from "../lib/supabase";
import type { Rango } from "../lib/types";

export function useDisponibilidad() {
  const [ocupados, setOcupados] = useState<Rango[]>([]);
  const [error, setError] = useState(false);

  const recargar = useCallback(async () => {
    if (!hayBackend) return;
    try {
      setOcupados(await disponibilidad());
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  return { ocupados, error, recargar };
}
