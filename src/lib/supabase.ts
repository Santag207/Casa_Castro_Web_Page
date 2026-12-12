import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** `null` mientras no existan las variables en `.env.local`. */
export const supabase = url && key && typeof window !== "undefined" ? createClient(url, key) : null;

export const hayBackend = supabase !== null;
