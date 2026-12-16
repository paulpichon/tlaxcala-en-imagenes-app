"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FiX } from "react-icons/fi";
import { useLogout } from "@/app/hooks/auth/logout";
import estilos from "@/app/ui/configuracion/pantalla.module.css";
import perfil from "@/app/ui/perfil/perfil.module.css";

interface Props {
  onClose: () => void;
}

/** Confirmación de cierre de sesión. Se monta solo mientras está abierta. */
export default function ModalCerrarSesion({ onClose }: Props) {
  const { handleLogout } = useLogout();
  const [cerrando, setCerrando] = useState(false);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();

  // Foco inicial en «Cerrar» y sin scroll del fondo; al cerrar, ambos vuelven a como estaban
  useEffect(() => {
    const focoPrevio = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botonCerrar.current?.focus();
    return () => {
      document.body.style.overflow = overflowPrevio;
      focoPrevio?.focus();
    };
  }, []);

  // Escape cierra, salvo mientras se cierra la sesión
  useEffect(() => {
    if (cerrando) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [cerrando, onClose]);

  const confirmar = async () => {
    setCerrando(true);
    try {
      await handleLogout();
    } finally {
      setCerrando(false);
    }
  };

  return (
    <div
      className={perfil.lista_fondo}
      onClick={(e) => {
        if (e.target === e.currentTarget && !cerrando) onClose();
      }}
    >
      <div
        className={`${perfil.lista_modal} shadow-lg`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
      >
        <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
          <h2 id={idTitulo} className={`${perfil.modal_titulo} mb-0`}>Cerrar sesión</h2>
          <button
            ref={botonCerrar}
            type="button"
            className={perfil.modal_cerrar}
            onClick={onClose}
            disabled={cerrando}
            aria-label="Cerrar"
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="p-4">
          <p className="text-center mb-4">¿Estás seguro de que quieres cerrar sesión?</p>
          <div className="d-flex gap-2">
            <button
              type="button"
              className={`btn btn-outline-secondary flex-fill ${estilos.boton}`}
              onClick={onClose}
              disabled={cerrando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={`btn btn-danger flex-fill ${estilos.boton}`}
              onClick={confirmar}
              disabled={cerrando}
            >
              {cerrando ? "Cerrando..." : "Cerrar sesión"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
