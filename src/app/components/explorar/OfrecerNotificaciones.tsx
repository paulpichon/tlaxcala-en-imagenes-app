"use client";

import { useState } from "react";
import Link from "next/link";
import { FiBell } from "react-icons/fi";
import { usePushNotifications } from "@/app/hooks/usePushNotifications";
import estilos from "@/app/ui/explorar/explorar.module.css";

/** Del dispositivo, no de la cuenta: quien dijo que no aquí no vuelve a ver la oferta. */
const CLAVE_RECHAZO = "explorarSinOfrecerPush";

function yaRechazo(): boolean {
  try {
    return localStorage.getItem(CLAVE_RECHAZO) !== null;
  } catch {
    return false; // almacenamiento bloqueado
  }
}

/**
 * Tras marcar «Voy a ir», ofrece activar el push si se puede. Con push activo,
 * permiso bloqueado o un navegador sin soporte no muestra nada.
 */
export default function OfrecerNotificaciones() {
  const { estado, procesando, error, activarNotificaciones } = usePushNotifications();
  const [oculta, setOculta] = useState(yaRechazo);
  const [activadas, setActivadas] = useState(false);

  const rechazar = () => {
    setOculta(true);
    try {
      localStorage.setItem(CLAVE_RECHAZO, "1");
    } catch {
      // Sin almacenamiento, se oculta solo en esta visita
    }
  };

  // iOS: `activarNotificaciones` va primero, sin ningún `await` antes
  const activar = async () => {
    const resultado = await activarNotificaciones();
    if (resultado === "activado") setActivadas(true);
    else if (resultado !== "error") rechazar();
  };

  if (activadas) {
    return <p className={`${estilos.detalle} text-center mt-2 mb-0`} role="status">Notificaciones activadas en este dispositivo.</p>;
  }
  if (oculta || (estado !== "permiso_pendiente" && estado !== "instalar_pwa")) return null;

  const instalar = estado === "instalar_pwa";
  return (
    <div className={`${estilos.recuadro} p-3 mt-3`}>
      <p className="mb-2">
        <FiBell size={18} aria-hidden="true" />{" "}
        {instalar
          ? "Instala TlaxApp en tu pantalla de inicio para recibir en este dispositivo los avisos de tus eventos."
          : "Activa las notificaciones para enterarte en este dispositivo si el evento cambia."}
      </p>
      {error && <p className="text-danger mb-2" role="alert">{error}</p>}
      <div className="d-flex gap-2">
        {instalar ? (
          <Link href="/configuracion/notificaciones" className={`btn btn-tlx flex-fill ${estilos.boton}`}>Ver cómo</Link>
        ) : (
          <button type="button" className={`btn btn-tlx flex-fill ${estilos.boton}`} disabled={procesando} onClick={activar}>
            {procesando ? "Un momento…" : "Activar"}
          </button>
        )}
        <button type="button" className={`btn btn-outline-secondary flex-fill ${estilos.boton}`} disabled={procesando} onClick={rechazar}>
          Ahora no
        </button>
      </div>
    </div>
  );
}
