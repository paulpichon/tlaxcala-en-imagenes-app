'use client';

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { ToastGlobalProps } from "@/types/types";

/**
 * ToastGlobal — Componente de notificación flotante global
 * Tipos permitidos: "success" | "danger" | "warning" | "creacion"
 */

export default function ToastGlobal({
  message,
  type = "creacion",
  onClose,
  duration,
  actions,
}: ToastGlobalProps) {
  // Cerrar automáticamente después de unos segundos
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => onClose?.(), duration ?? 4000);
    return () => clearTimeout(timer);
  }, [message, onClose, duration]);

  if (!message) return null;

  // Mapa de colores según tipo
  const colorMap: Record<string, { bg: string; text: string }> = {
    success: { bg: "#28a745", text: "#ffffff" },
    danger: { bg: "var(--tlx-peligro)", text: "#ffffff" },
    warning: { bg: "var(--tlx-aviso-borde)", text: "#000000" },
    creacion: { bg: "var(--tlx-beige)", text: "#000000" },
  };

  const { bg, text } = colorMap[type] ?? colorMap.creacion;

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.25 }}
          className="position-fixed top-0 start-50 translate-middle-x mt-3"
          style={{ zIndex: 4000 }}
        >
          <div
            className="px-4 py-2 rounded-pill shadow-lg d-flex align-items-center gap-3"
            style={{
              background: bg,
              color: text,
              fontWeight: 600,
              minWidth: 260,
              textAlign: "center",
            }}
          >
            <span style={{ flex: 1 }}>{message}</span>
            {actions?.map((action, i) => (
              <button
                key={i}
                type="button"
                onClick={action.onClick}
                className={`btn btn-sm ${action.variant === 'primary' ? 'btn-tlx' : 'btn-outline-light'}`}
              >
                {action.label}
              </button>
            ))}
            {onClose && (
              <button
                type="button"
                aria-label="Cerrar"
                onClick={onClose}
                className="btn btn-sm"
                style={{
                  background: "transparent",
                  border: "none",
                  color: text,
                  fontSize: "16px",
                  lineHeight: 1,
                  cursor: "pointer",
                }}
              >
                <FiX size={18} />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
