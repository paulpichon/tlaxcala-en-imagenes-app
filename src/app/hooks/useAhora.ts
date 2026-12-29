import { useEffect, useState } from "react";

/** Hora del dispositivo, al día cada minuto. No pide nada al servidor. */
export function useAhora(): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const actualizar = () => setAhora(Date.now());
    const reloj = setInterval(actualizar, 60_000);
    // El reloj se detiene con la app en segundo plano
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, []);
  return ahora;
}
