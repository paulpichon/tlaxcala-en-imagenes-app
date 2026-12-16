"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FiArrowLeft } from "react-icons/fi";
import estilos from "@/app/ui/configuracion/pantalla.module.css";

interface Props {
  titulo: string;
  children: ReactNode;
  /** La pantalla principal de configuración no lleva botón «Volver». */
  volver?: boolean;
  /** `false` si la pantalla pinta sus propias tarjetas (varias). */
  tarjeta?: boolean;
}

/** Encabezado fijo, ancho y tarjeta de `/configuracion` y sus subpáginas. */
export default function PantallaConfiguracion({
  titulo,
  children,
  volver = true,
  tarjeta = true,
}: Props) {
  const router = useRouter();

  const onVolver = () => {
    // `canGoBack` solo cuenta páginas de TlaxApp; donde no existe (Safari antiguo)
    // se usa el historial de la pestaña. Con un enlace directo no hay a dónde volver.
    const hayAnterior = window.navigation?.canGoBack ?? window.history.length > 1;
    if (hayAnterior) router.back();
    else router.push("/configuracion");
  };

  // `pb-5`: el menú inferior fijo taparía el final en móvil
  return (
    <div className="d-flex flex-column bg-light min-vh-100 pb-5 pb-md-0">
      <header className={`${estilos.encabezado} d-flex align-items-center border-bottom px-2 py-2`}>
        {volver ? (
          <button type="button" className={estilos.volver} onClick={onVolver} aria-label="Volver">
            <FiArrowLeft size={24} aria-hidden="true" />
          </button>
        ) : (
          <span className={estilos.espaciador} aria-hidden="true" />
        )}
        <h1 className={`${estilos.titulo} flex-grow-1 text-center mb-0`}>{titulo}</h1>
        <span className={estilos.espaciador} aria-hidden="true" />
      </header>

      <div className="flex-grow-1 px-3 py-4">
        <div className={`${estilos.contenido} mx-auto`}>
          {tarjeta ? (
            <div className="bg-white shadow-sm rounded-4 p-4 border">{children}</div>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
