"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import perfil from "../ui/perfil/perfil.module.css";

interface Props {
  eliminando: boolean;
  onConfirmar: () => void;
  onClose: () => void;
}

/**
 * Confirmación para borrar un comentario. Se monta solo mientras está abierta y en
 * `body`, porque se abre desde listas con desplazamiento dentro de otros modales.
 */
export default function ModalEliminarComentario({ eliminando, onConfirmar, onClose }: Props) {
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();

  // Foco inicial en «Cerrar»; al cerrar, vuelve a donde estaba
  useEffect(() => {
    const focoPrevio = document.activeElement as HTMLElement | null;
    botonCerrar.current?.focus();
    return () => focoPrevio?.focus();
  }, []);

  // Sin scroll del fondo; si ya lo bloquea el modal de abajo, no se toca
  useEffect(() => {
    if (document.body.style.overflow === "hidden") return;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflowPrevio;
    };
  }, []);

  // En captura y sin propagar: Escape cierra solo esto y no el modal de abajo
  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (!eliminando) onClose();
    };
    document.addEventListener("keydown", alPresionar, true);
    return () => document.removeEventListener("keydown", alPresionar, true);
  }, [eliminando, onClose]);

  return createPortal(
    <div
      className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !eliminando) onClose();
      }}
    >
      <div
        className={`${perfil.lista_modal} shadow-lg`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
      >
        <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
          <h2 id={idTitulo} className={`${perfil.modal_titulo} mb-0`}>Eliminar comentario</h2>
          <button
            ref={botonCerrar}
            type="button"
            className={perfil.modal_cerrar}
            onClick={onClose}
            disabled={eliminando}
            aria-label="Cerrar"
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="p-4 text-center">
          <p className="mb-4">¿Seguro que deseas eliminar este comentario? No se puede deshacer.</p>
          <div className="d-flex gap-2">
            <button
              type="button"
              className={`btn btn-outline-secondary flex-fill ${perfil.boton_confirmar}`}
              onClick={onClose}
              disabled={eliminando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={`btn btn-danger flex-fill ${perfil.boton_confirmar}`}
              onClick={onConfirmar}
              disabled={eliminando}
            >
              {eliminando ? "Eliminando..." : "Eliminar"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
