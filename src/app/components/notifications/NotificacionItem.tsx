"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarMiniLoader } from "@/lib/cloudinary/cloudinaryLoader";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Notificacion } from "@/types/types";
import { FiMoreVertical, FiTrash2, FiShield, FiHeart, FiLock, FiFlag, FiBell, FiCalendar, FiClock, FiMap } from "react-icons/fi";
import type { IconType } from "react-icons";
import estilos from "@/app/ui/notificaciones/Notificaciones.module.css";

// Tipos 100% sistema (sin emisor): el `mensaje` ya es la frase completa y no se
// antepone nombre. Cada uno lleva su icono en lugar del avatar.
const ICONOS_SISTEMA: Partial<Record<Notificacion["tipo"], { Icono: IconType; color: string }>> = {
  posteo_eliminado_moderacion: { Icono: FiShield, color: "var(--tlx-aviso-texto)" },
  reporte_resuelto: { Icono: FiFlag, color: "var(--tlx-aviso-texto)" },
  reporte_descartado: { Icono: FiFlag, color: "var(--tlx-aviso-texto)" },
  seguridad: { Icono: FiLock, color: "var(--tlx-cafe-enlace)" },
  sistema: { Icono: FiBell, color: "var(--tlx-texto-secundario)" },
  evento_recordatorio: { Icono: FiClock, color: "var(--tlx-cafe-enlace)" },
  evento_cambio: { Icono: FiCalendar, color: "var(--tlx-aviso-texto)" },
  resumen_semanal: { Icono: FiMap, color: "var(--tlx-cafe-enlace)" },
};

interface Props {
  notif: Notificacion;
  onClick: (id: string, urlUsuario: string) => void;
  /** Elimina y avisa del resultado; si sale bien, la tarjeta se desmonta. */
  onEliminar: (id: string) => Promise<void>;
}

export default function NotificacionItem({ notif, onClick, onEliminar }: Props) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Notificación de sistema (100% backend): sin identidad de emisor.
  // Ej.: 'posteo_eliminado_moderacion' y, desde la Fase 6, 'reporte_resuelto',
  // 'reporte_descartado', 'seguridad' y 'sistema' (mensaje completo, no se
  // antepone nombre).
  // CONTRATO: `emisor` puede llegar undefined y `referencia` puede llegar
  // null/ausente (el cron de hard-delete borra el posteo referenciado pasado el
  // plazo). Este render usa SOLO `mensaje`, `createdAt` y `notificacion_leida`.
  // Si en el futuro se añade miniatura/preview, comprobar `notif.referencia?.public_id`
  // con optional chaining y fallback, sin renderizar "undefined".
  const iconoSistema = ICONOS_SISTEMA[notif.tipo];
  const esSistema = iconoSistema !== undefined;
  // Like (Fase 3): una notificación por posteo; `mensaje` ya trae «y N−1 más…»,
  // así que el texto no usa `contador`.
  const esLike = notif.tipo === "like";

  const nombre = [notif.emisor?.nombre_completo?.nombre, notif.emisor?.nombre_completo?.apellido]
    .filter(Boolean)
    .join(" ");

  // El menú se cierra al tocar fuera o con Escape
  useEffect(() => {
    if (!menuAbierto) return;
    const alTocar = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuAbierto(false);
    };
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuAbierto(false);
      menuRef.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", alTocar);
    document.addEventListener("keydown", alPulsar);
    return () => {
      document.removeEventListener("pointerdown", alTocar);
      document.removeEventListener("keydown", alPulsar);
    };
  }, [menuAbierto]);

  const handleEliminar = async () => {
    setEliminando(true);
    await onEliminar(notif._id);
    setEliminando(false);
    setMenuAbierto(false);
  };

  return (
    <div
      className={`list-group-item ${estilos.tarjeta} ${notif.notificacion_leida ? "" : estilos.no_leida}`}
    >
      <button
        type="button"
        className={estilos.contenido}
        onClick={() => onClick(notif._id, notif.emisor?.url ?? "")}
      >
        {iconoSistema ? (
          <span
            className="d-flex align-items-center justify-content-center rounded-circle border bg-light flex-shrink-0"
            style={{ width: 50, height: 50, color: iconoSistema.color }}
            aria-hidden="true"
          >
            <iconoSistema.Icono size={24} />
          </span>
        ) : (
          <span className="position-relative flex-shrink-0" style={{ width: 50, height: 50 }}>
            <Image
              src={obtenerImagenPerfilUsuario(notif.emisor)}
              loader={avatarMiniLoader}
              alt=""
              width={50}
              height={50}
              className="rounded-circle border object-fit-cover"
            />
            {/* Like agrupado: corazón sobre el avatar de la última persona. */}
            {esLike && (
              <span
                className="position-absolute d-flex align-items-center justify-content-center rounded-circle bg-white border"
                style={{ width: 22, height: 22, right: -4, bottom: -4, color: "var(--tlx-peligro)" }}
                aria-hidden="true"
              >
                <FiHeart size={12} fill="currentColor" />
              </span>
            )}
          </span>
        )}

        <span className="flex-grow-1" style={{ minWidth: 0 }}>
          {/* Los avisos de sistema pueden traer saltos de línea (p. ej. la nota del
              equipo de moderación en `posteo_eliminado_moderacion`): `pre-line` los
              respeta. Sigue siendo texto plano de React, nunca HTML. */}
          <span
            className={`d-block text-break mb-1 ${notif.notificacion_leida ? "" : "fw-semibold"}`}
            style={esSistema ? { whiteSpace: "pre-line" } : undefined}
          >
            {esSistema ? (
              notif.mensaje
            ) : (
              <>
                <strong>{nombre}</strong> {notif.mensaje}
              </>
            )}
          </span>
          <small className="text-secondary">
            {format(new Date(notif.createdAt), "d MMM, HH:mm", { locale: es })}
          </small>
        </span>

        {!notif.notificacion_leida && (
          <span className={estilos.punto}>
            <span className="visually-hidden">No leída</span>
          </span>
        )}
      </button>

      <div className={estilos.menu} ref={menuRef}>
        <button
          type="button"
          className={estilos.opciones}
          onClick={() => setMenuAbierto(!menuAbierto)}
          disabled={eliminando}
          aria-label="Opciones de notificación"
          aria-expanded={menuAbierto}
        >
          <FiMoreVertical size={18} aria-hidden="true" />
        </button>

        {menuAbierto && (
          <button
            type="button"
            className={`${estilos.eliminar} shadow-sm`}
            onClick={handleEliminar}
            disabled={eliminando}
          >
            <FiTrash2 size={16} aria-hidden="true" />
            {eliminando ? "Eliminando..." : "Eliminar"}
          </button>
        )}
      </div>
    </div>
  );
}
