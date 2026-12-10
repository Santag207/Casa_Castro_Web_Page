import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AJUSTES_BASE, EXTRAS_BASE, FOTOS_BASE } from "../data/defaults";
import { cargarCatalogo } from "../lib/api";
import { hayBackend } from "../lib/supabase";
import type { Ajustes, Extra, Foto } from "../lib/types";

type Catalogo = {
  ajustes: Ajustes;
  /** Solo extras activos. */
  extras: Extra[];
  /** Solo fotos visibles. */
  fotos: Foto[];
  /** Todo, incluido lo oculto (el panel lo necesita). */
  todosLosExtras: Extra[];
  todasLasFotos: Foto[];
  recargar: () => Promise<void>;
};

const Ctx = createContext<Catalogo | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState({
    ajustes: AJUSTES_BASE,
    extras: EXTRAS_BASE,
    fotos: FOTOS_BASE,
  });

  const recargar = useCallback(async () => {
    if (!hayBackend) return;
    try {
      setDatos(await cargarCatalogo());
    } catch (e) {
      console.warn("Usando los datos de respaldo:", e);
    }
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const value = useMemo<Catalogo>(
    () => ({
      ajustes: datos.ajustes,
      extras: datos.extras.filter((e) => e.activo),
      fotos: datos.fotos.filter((f) => f.visible),
      todosLosExtras: datos.extras,
      todasLasFotos: datos.fotos,
      recargar,
    }),
    [datos, recargar]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalogo() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCatalogo debe usarse dentro de CatalogProvider");
  return ctx;
}
