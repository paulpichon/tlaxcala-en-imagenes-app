"use client";

import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import { useModal } from "../hooks/useModal";
import perfil from "../ui/perfil/perfil.module.css";

interface Props {
  titulo: string;
  children: ReactNode;
  /** Texto del botón de la acción, y el que muestra mientras `ocupado`. */
  accion: string;
  accionOcupado?: string;
  ocupado?: boolean;
  onConfirmar: () => void;
  onClose: () => void;
  /**
   * Para elegir entre dos caminos en lugar de confirmar algo destructivo: `accion`
   * pasa a ser el botón principal y esta opción ocupa el lugar de «Cancelar».
   */
  alternativa?: { texto: string; onElegir: () => void };
}

/**
 * Confirmación de una acción, destructiva salvo que haya `alternativa`. Se monta solo
 * mientras está abierta y en `body`, porque se abre encima de otros modales y desde listas con desplazamiento.
 */
export default function ModalConfirmar({
  titulo,
  children,
  accion,
  accionOcupado = accion,
  ocupado = false,
  onConfirmar,
  onClose,
  alternativa,
}: Props) {
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();
  const cerrar = () => {
    if (!ocupado) onClose();
  };
  useModal({ abierto: true, onClose: cerrar, foco: botonCerrar });

  return createPortal(
    <div
      className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
    >
      <div
        className={`${perfil.lista_modal} shadow-lg`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
      >
        <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
          <h2 id={idTitulo} className={`${perfil.modal_titulo} mb-0`}>{titulo}</h2>
          <button
            ref={botonCerrar}
            type="button"
            className={perfil.modal_cerrar}
            onClick={cerrar}
            disabled={ocupado}
            aria-label="Cerrar"
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="p-4 text-center">
          <p className="mb-4">{children}</p>
          {alternativa ? (
            <div className="d-flex flex-column gap-2">
              <button
                type="button"
                className={`btn btn-tlx ${perfil.boton_confirmar}`}
                onClick={onConfirmar}
                disabled={ocupado}
              >
                {ocupado ? accionOcupado : accion}
              </button>
              <button
                type="button"
                className={`btn btn-outline-secondary ${perfil.boton_confirmar}`}
                onClick={alternativa.onElegir}
                disabled={ocupado}
              >
                {alternativa.texto}
              </button>
            </div>
          ) : (
            <div className="d-flex gap-2">
              <button
                type="button"
                className={`btn btn-outline-secondary flex-fill ${perfil.boton_confirmar}`}
                onClick={cerrar}
                disabled={ocupado}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`btn btn-danger flex-fill ${perfil.boton_confirmar}`}
                onClick={onConfirmar}
                disabled={ocupado}
              >
                {ocupado ? accionOcupado : accion}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
