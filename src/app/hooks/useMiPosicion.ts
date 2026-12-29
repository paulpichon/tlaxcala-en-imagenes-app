import { useCallback, useEffect, useRef, useState } from "react";
import type { Punto } from "@/lib/distancia";

/**
 * Posición de la persona para ordenar por cercanía. Se pide solo al tocar el botón y
 * vive en el estado de la pantalla: no se envía, no se guarda y no se registra.
 * (`useObtenerUbicacion` es otra cosa: consulta al backend para publicar una foto.)
 */
export function useMiPosicion() {
  const [posicion, setPosicion] = useState<Punto | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");
  const intento = useRef(0);

  // Al salir, una respuesta tardía ya no cuenta
  useEffect(() => () => void intento.current++, []);

  /** Debe llamarse directamente desde el clic. Si ya hay posición o se está buscando, la quita. */
  const alternar = useCallback(() => {
    const propio = ++intento.current;
    setError("");
    if (posicion || buscando) {
      setPosicion(null);
      setBuscando(false);
      return;
    }
    const terminar = (punto: Punto | null, mensaje = "") => {
      if (propio !== intento.current) return;
      setBuscando(false);
      setPosicion(punto);
      setError(mensaje);
    };
    if (!navigator.geolocation) {
      terminar(null, "Tu navegador no permite conocer tu ubicación.");
      return;
    }
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => terminar([coords.longitude, coords.latitude]),
      (fallo) =>
        terminar(
          null,
          fallo.code === fallo.PERMISSION_DENIED
            ? "No tenemos permiso para ver tu ubicación. Puedes activarlo en los ajustes de tu navegador."
            : "No pudimos obtener tu ubicación. Intenta de nuevo."
        ),
      { timeout: 10_000, maximumAge: 5 * 60_000 }
    );
  }, [posicion, buscando]);

  return { posicion, buscando, error, alternar };
}
