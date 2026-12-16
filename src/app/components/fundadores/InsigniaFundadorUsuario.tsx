"use client";

import { useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import type { Insignia } from "@/types/types";
import { useAuth } from "@/context/AuthContext";
import { anioInsignia, insigniaFundador } from "@/lib/fundadores";
import InsigniaFundador, { ETIQUETA_INSIGNIA_FUNDADOR, SelloFundador } from "./InsigniaFundador";
import ModalQueEsFundador from "./ModalQueEsFundador";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

interface Props {
  /** `insignias` del usuario (perfil o autor del posteo). Ausente = sin insignia. */
  insignias: Insignia[] | null | undefined;
  /** Solo el sello (posteos y modales) o sello + «Fundador» (perfil). */
  compacta?: boolean;
  /** Solo el sello; al pasar el cursor, «Fundador» sale de detrás y forma la pastilla (encabezado del perfil). */
  etiquetaAlPasar?: boolean;
  tamano?: number;
  className?: string;
}

/**
 * Insignia de «Usuario Fundador» junto al nombre de un usuario (F2). No
 * renderiza nada si el usuario no la tiene. Al tocarla abre «¿Qué es un
 * Usuario Fundador?» (en el celular el `title` no aparece al tocar).
 *
 * Va **fuera** de los `<Link>` del nombre: un botón dentro de un enlace no es
 * HTML válido. El modal se monta en un portal para salir de tarjetas y modales
 * con `overflow: hidden`.
 */
export default function InsigniaFundadorUsuario({ insignias, compacta = false, etiquetaAlPasar = false, tamano, className = "" }: Props) {
  const { user } = useAuth();
  const [abierto, setAbierto] = useState(false);

  const insignia = insigniaFundador(insignias);
  if (!insignia) return null;

  const anio = anioInsignia(insignia.otorgadaAt);
  const etiqueta = anio ? `${ETIQUETA_INSIGNIA_FUNDADOR} · ${anio}` : ETIQUETA_INSIGNIA_FUNDADOR;

  const abrir = (e: MouseEvent) => {
    // Que el toque no llegue a la tarjeta o al modal que la contiene.
    e.preventDefault();
    e.stopPropagation();
    setAbierto(true);
  };

  return (
    <>
      <button
        type="button"
        className={`${estilos.insignia_boton} ${etiquetaAlPasar ? estilos.insignia_con_etiqueta : ""} ${className}`.trim()}
        onClick={abrir}
        // Con la pastilla desplegable, el `title` nativo repetiría lo mismo.
        title={etiquetaAlPasar ? undefined : etiqueta}
        aria-label={`${etiqueta}. Ver qué es`}
        aria-haspopup="dialog"
      >
        {/* La etiqueta accesible la lleva el botón: el interior no se anuncia dos veces. */}
        <span aria-hidden="true" className="d-inline-flex">
          {etiquetaAlPasar ? (
            <SelloFundador tamano={tamano} />
          ) : (
            <InsigniaFundador compacta={compacta} tamano={tamano} etiqueta={etiqueta} />
          )}
        </span>
        {etiquetaAlPasar && (
          <span aria-hidden="true" className={`${estilos.insignia} ${estilos.pastilla_desplegable}`}>
            <span>Fundador</span>
          </span>
        )}
      </button>

      {abierto &&
        createPortal(
          // Los eventos de React cruzan el portal: se cortan aquí para que un
          // clic en el modal no cierre ni active lo que hay detrás.
          <div onClick={(e) => e.stopPropagation()}>
            <ModalQueEsFundador
              show
              onClose={() => setAbierto(false)}
              // El progreso de quien mira (si tiene sesión) trae meta y fechas;
              // sin sesión el modal usa un texto general.
              fundador={user?.fundador ?? null}
            />
          </div>,
          document.body
        )}
    </>
  );
}
