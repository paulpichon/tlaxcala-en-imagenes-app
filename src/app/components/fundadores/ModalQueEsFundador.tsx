"use client";

import { useEffect, useRef } from "react";
import { ProgresoFundador } from "@/types/types";
import { formatearCierreFundadores, formatearEntregaFundadores } from "@/lib/fundadores";
import InsigniaFundador from "./InsigniaFundador";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

interface Props {
  show: boolean;
  onClose: () => void;
  /** De `/me`: meta, fecha de cierre y si la campaña sigue abierta. */
  fundador: ProgresoFundador;
}

/**
 * Explica qué es un «Usuario Fundador», cómo se obtiene y qué beneficios da.
 * Los beneficios son compromisos de producto confirmados el 2026-12-01: no
 * cambiarlos sin aprobación (son una promesa pública).
 */
export default function ModalQueEsFundador({ show, onClose, fundador }: Props) {
  const botonCerrar = useRef<HTMLButtonElement>(null);

  // Escape cierra, foco inicial en «Cerrar» y sin scroll del fondo (como los demás modales).
  useEffect(() => {
    if (!show) return;
    botonCerrar.current?.focus();
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", alPresionar);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alPresionar);
      document.body.style.overflow = "auto";
    };
  }, [show, onClose]);

  if (!show) return null;

  const { meta, abierto } = fundador;
  const cierre = formatearCierreFundadores(fundador.cierre);
  const entrega = formatearEntregaFundadores(fundador.cierre);
  const fotos = `${meta} fotos de Tlaxcala`;
  const plazo = cierre ? ` antes del ${cierre} (hora de Tlaxcala)` : " durante el acceso anticipado";

  return (
    <div
      className="modal fade show"
      tabIndex={-1}
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-que-es-fundador"
      onClick={(e) => {
        // Clic en el fondo (fuera del cuadro) cierra.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5 d-flex align-items-center gap-2" id="titulo-que-es-fundador">
              <InsigniaFundador compacta />
              ¿Qué es un Usuario Fundador?
            </h2>
            <button type="button" className="btn-close" aria-label="Cerrar" onClick={onClose} />
          </div>

          <div className="modal-body">
            <p className={estilos.texto}>
              Es el reconocimiento para quienes ayudaron a construir TlaxApp durante su acceso
              anticipado, compartiendo fotos de Tlaxcala.
            </p>

            <h3 className={estilos.titulo}>Cómo se obtiene</h3>
            <p className={estilos.texto}>
              {abierto
                ? `Publica ${fotos}${plazo}.`
                : `Lo recibieron quienes publicaron ${fotos}${plazo}.`}{" "}
              Las fotos eliminadas u ocultas por moderación no cuentan.
              {entrega && ` Las insignias se entregan el ${entrega}.`}
            </p>

            <h3 className={estilos.titulo}>Beneficios</h3>
            <ul className={`${estilos.texto} ps-3`}>
              <li>
                <strong>Insignia permanente</strong> de Usuario Fundador en tu perfil. No se pierde
                aunque después borres tus fotos, salvo que la cuenta sea suspendida por no respetar
                las reglas de la comunidad.
              </li>
              <li>
                <strong>Aparecer en el Instagram de TlaxApp</strong>, solo si nos das permiso y
                siempre con tu nombre de usuario de TlaxApp (nunca con tus otras redes sociales).
              </li>
              <li>
                <strong>Probar antes que nadie</strong> las funciones nuevas de TlaxApp.
              </li>
              <li>
                <strong>Un grupo directo con el equipo</strong> de TlaxApp para compartir ideas y
                sugerencias.
              </li>
            </ul>
          </div>

          <div className="modal-footer">
            <button
              ref={botonCerrar}
              type="button"
              className={`btn ${estilos.boton_publicar}`}
              onClick={onClose}
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
