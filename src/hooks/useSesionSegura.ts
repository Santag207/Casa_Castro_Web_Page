/* Vigila la sesión del propietario o del trabajador mientras está abierta:
   comprueba el token con el servidor, la cierra por inactividad y la vence
   a las 12 horas. El servidor aplica ese mismo límite por su cuenta. */
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { leerActividad, marcarActividad } from "../lib/actividad";

export type Acceso = "cargando" | "fuera" | "sin-permiso" | "dentro";

const MINUTO = 60_000;
const DURACION_MAXIMA = 12 * 60 * MINUTO;
const INACTIVIDAD = {
  admin: 30 * MINUTO,
  // Quien entrega la casa deja el celular quieto más tiempo.
  personal: 4 * 60 * MINUTO,
};

/** Momento en que se escribió la contraseña, según el propio token (JWT). */
function inicioDeSesion(token: string): number | null {
  try {
    const cuerpo = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const marca = cuerpo.amr?.[0]?.timestamp;
    return typeof marca === "number" ? marca * 1000 : null;
  } catch {
    return null;
  }
}

export function useSesionSegura(rol: "admin" | "personal") {
  const [acceso, setAcceso] = useState<Acceso>("cargando");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const sb = supabase;
    if (!sb) return;
    let vivo = true;

    const salir = async (motivo: string) => {
      if (vivo) {
        setAviso(motivo);
        setAcceso("fuera");
      }
      await sb.auth.signOut();
    };

    const inactiva = () => {
      const ultima = leerActividad();
      return ultima !== null && Date.now() - ultima > INACTIVIDAD[rol];
    };

    const revisar = async () => {
      const { data } = await sb.auth.getSession();
      if (!data.session) {
        if (vivo) setAcceso("fuera");
        return;
      }
      if (inactiva()) return salir("Cerramos tu sesión porque estuvo inactiva. Vuelve a entrar.");
      const inicio = inicioDeSesion(data.session.access_token);
      if (inicio && Date.now() - inicio > DURACION_MAXIMA) {
        return salir("Tu sesión venció. Vuelve a entrar.");
      }
      if (leerActividad() === null) marcarActividad();

      // El servidor confirma que el token es auténtico y la sesión sigue abierta.
      const usuario = await sb.auth.getUser();
      if (usuario.error) {
        const estado = usuario.error.status;
        if (estado === 401 || estado === 403) return salir("Tu sesión ya no es válida. Vuelve a entrar.");
        return; // Sin internet: no se expulsa a nadie.
      }
      const permiso = await sb.rpc(rol === "admin" ? "es_admin" : "es_personal");
      if (permiso.error || !vivo) return;
      setAcceso(permiso.data === true ? "dentro" : "sin-permiso");
      if (permiso.data === true) setAviso("");
    };

    let ultimaMarca = 0;
    const alUsar = () => {
      // Si ya estaba vencida por inactividad, un toque no la revive.
      if (inactiva()) return void revisar();
      if (Date.now() - ultimaMarca > 15_000) {
        ultimaMarca = Date.now();
        marcarActividad();
      }
    };
    const alVolver = () => document.visibilityState === "visible" && void revisar();

    void revisar();
    const cada = window.setInterval(() => void revisar(), MINUTO);
    const eventos = ["pointerdown", "keydown", "scroll"] as const;
    eventos.forEach((e) => window.addEventListener(e, alUsar, { passive: true }));
    document.addEventListener("visibilitychange", alVolver);
    const { data: escucha } = sb.auth.onAuthStateChange((evento) => {
      // Fuera del callback: Supabase no permite consultar dentro de él.
      if (evento !== "INITIAL_SESSION") window.setTimeout(() => void revisar(), 0);
    });

    return () => {
      vivo = false;
      window.clearInterval(cada);
      eventos.forEach((e) => window.removeEventListener(e, alUsar));
      document.removeEventListener("visibilitychange", alVolver);
      escucha.subscription.unsubscribe();
    };
  }, [rol]);

  return { acceso, aviso };
}
