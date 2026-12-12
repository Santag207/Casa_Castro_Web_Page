/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

/** Dirección pública de la página (ver vite.config.ts). */
declare const __SITIO__: string;
/** Archivos que ya existen en public/images/espacios. */
declare const __FOTOS_ESPACIOS__: string[];
