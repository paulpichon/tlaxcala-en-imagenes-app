"use client";

import { useEffect, type RefObject } from "react";

interface Opciones {
  abierto: boolean;
  onClose: () => void;
  /** `false` cuando hay otro modal (o el selector de emojis) encima. */
  escape?: boolean;
  /** Elemento que recibe el foco al abrir, normalmente «Cerrar». */
  foco?: RefObject<HTMLElement | null>;
}

/** Comportamiento común de un modal: foco, fondo sin desplazamiento y cierre con Escape. */
export function useModal({ abierto, onClose, escape = true, foco }: Opciones) {
  // Al cerrar, el foco vuelve a donde estaba
  useEffect(() => {
    if (!abierto) return;
    const focoPrevio = document.activeElement as HTMLElement | null;
    foco?.current?.focus();
    return () => focoPrevio?.focus();
  }, [abierto, foco]);

  // Si el fondo ya lo bloqueó el modal de abajo no se toca: así ninguno restaura un valor ajeno
  useEffect(() => {
    if (!abierto || document.body.style.overflow === "hidden") return;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflowPrevio;
    };
  }, [abierto]);

  // En captura y sin propagar, para que Escape no cierre también el modal de abajo
  useEffect(() => {
    if (!abierto || !escape) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", alPresionar, true);
    return () => document.removeEventListener("keydown", alPresionar, true);
  }, [abierto, escape, onClose]);
}
