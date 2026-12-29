import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { aplicarCambios, conConteosRecientes, escucharCambios, guardarLista, leerLista } from "@/lib/cacheExplorar";
import { obtenerEventos } from "@/lib/explorarApi";
import type { CuandoEventos, Evento, OrigenExplorar } from "@/types/types";

/** Resultado de una carga. `clave` dice a qué fechas pertenece. */
interface Resultado {
  clave: string;
  eventos: Evento[];
  error?: unknown;
}

const VACIA: Evento[] = [];

/**
 * Lista de `/explorar`. Se pide al abrir, al cambiar de fechas y al reintentar; sin
 * refresco automático. Al volver de un evento se restaura con su scroll.
 */
export function useEventos(cuando: CuandoEventos, origen: OrigenExplorar) {
  const { fetchWithAuth, user } = useAuth();
  const uid = user?.uid;
  const [intento, setIntento] = useState(0);
  const clave = `${uid}:${cuando}:${intento}`;

  const [restaurada] = useState(() => leerLista(uid, cuando));
  const [resultado, setResultado] = useState<Resultado | null>(() =>
    restaurada ? { clave, eventos: restaurada.eventos } : null
  );
  const actual = useRef(resultado);

  useEffect(() => {
    if (actual.current?.clave === clave) return;
    let vigente = true;
    const terminar = (nuevo: Resultado) => {
      if (!vigente) return; // cambió de fechas o salió: esta respuesta ya no sirve
      actual.current = nuevo;
      setResultado(nuevo);
    };
    obtenerEventos(fetchWithAuth, cuando, origen).then(
      (eventos) => terminar({ clave, eventos: conConteosRecientes(eventos) }),
      (error: unknown) => terminar({ clave, eventos: VACIA, error })
    );
    return () => {
      vigente = false;
    };
  }, [clave, cuando, origen, fetchWithAuth]);

  useEffect(
    () =>
      escucharCambios((cambios) => {
        if (!actual.current) return;
        actual.current = { ...actual.current, eventos: aplicarCambios(actual.current.eventos, cambios) };
        setResultado(actual.current);
      }),
    []
  );

  // Para guardar la lista al salir
  const vista = useRef({ uid, cuando, clave });
  useEffect(() => {
    vista.current = { uid, cuando, clave };
  });

  // Layout effect: su limpieza corre antes de que Next lleve la página nueva arriba
  useLayoutEffect(() => {
    // `instant`: Bootstrap pone `scroll-behavior: smooth`
    window.scrollTo({ top: restaurada?.scrollY ?? 0, behavior: "instant" });
    let scrollY = window.scrollY;
    const alDesplazar = () => {
      scrollY = window.scrollY;
    };
    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      window.removeEventListener("scroll", alDesplazar);
      const { uid: cuenta, cuando: fechas, clave: claveActual } = vista.current;
      const cargada = actual.current;
      if (cuenta && cargada?.clave === claveActual && !cargada.error) {
        guardarLista({ uid: cuenta, cuando: fechas, eventos: cargada.eventos, scrollY });
      }
    };
  }, [restaurada]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);
  const vigente = resultado?.clave === clave ? resultado : null;

  return {
    eventos: vigente?.eventos ?? VACIA,
    cargando: !vigente,
    error: vigente?.error,
    reintentar,
    /** `true` si esta visita vuelve a la lista de antes. */
    restaurada: restaurada !== null,
  };
}
