"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ProgresoFundador } from "@/types/types";
import { useAuth } from "@/context/AuthContext";
import {
  formatearCierreFundadores,
  formatearEntregaFundadores,
  tieneInsigniaFundador,
} from "@/lib/fundadores";
import InsigniaFundador from "./InsigniaFundador";
import ModalBeneficiosFundador, { type PedidoGrupo } from "./ModalBeneficiosFundador";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

interface Props {
  show: boolean;
  onClose: () => void;
  /**
   * De `/me`: meta, fecha de cierre y si la campaña sigue abierta. `null` cuando
   * quien mira no tiene sesión (insignia en un posteo público): texto general.
   */
  fundador: ProgresoFundador | null;
}

/**
 * Explica qué es un «Usuario Fundador», cómo se obtiene y qué beneficios da.
 * Los beneficios son compromisos de producto confirmados el 2026-12-01: no
 * cambiarlos sin aprobación (son una promesa pública).
 */
export default function ModalQueEsFundador({ show, onClose, fundador }: Props) {
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const { user } = useAuth();
  const [verBeneficios, setVerBeneficios] = useState(false);
  const pedidoRef = useRef<PedidoGrupo>(null);
  const cerrarBeneficios = useCallback(() => {
    setVerBeneficios(false);
    onClose();
  }, [onClose]);

  // Escape cierra, foco inicial en «Entendido» y sin scroll del fondo (como los demás modales).
  useEffect(() => {
    if (!show || verBeneficios) return; // con los beneficios abiertos manda ese modal
    botonCerrar.current?.focus();
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Puede abrirse encima de `ImageModal`, que escucha Escape en `window`:
      // se corta aquí (en `document`) para cerrar solo este modal.
      e.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", alPresionar);
    // Se restaura el valor previo: si hay otro modal debajo, su bloqueo sigue.
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alPresionar);
      document.body.style.overflow = overflowPrevio;
    };
  }, [show, verBeneficios, onClose]);

  if (!show) return null;
  if (verBeneficios) {
    return <ModalBeneficiosFundador onClose={cerrarBeneficios} pedidoRef={pedidoRef} />;
  }

  // Sin datos de la campaña (sin sesión) no se escribe la meta a mano: texto general.
  let comoSeObtiene: string;
  let entrega: string | null = null;
  if (fundador) {
    const cierre = formatearCierreFundadores(fundador.cierre);
    entrega = formatearEntregaFundadores(fundador.cierre);
    const fotos = `${fundador.meta} fotos de Tlaxcala`;
    const plazo = cierre ? ` antes del ${cierre} (hora de Tlaxcala)` : " durante el acceso anticipado";
    comoSeObtiene = fundador.abierto
      ? `Publica ${fotos}${plazo}.`
      : `Lo recibieron quienes publicaron ${fotos}${plazo}.`;
  } else {
    comoSeObtiene =
      "Lo recibieron quienes compartieron sus primeras fotos de Tlaxcala durante el acceso anticipado de TlaxApp.";
  }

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
              {comoSeObtiene}{" "}
              Las fotos eliminadas u ocultas por moderación no cuentan.
              {entrega &&
                (fundador?.abierto
                  ? ` Las insignias se entregan el ${entrega}.`
                  : ` Las insignias se entregaron el ${entrega}.`)}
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

            {/* Fase 8: a un fundador con sesión le abre sus beneficios en lugar de este modal */}
            {tieneInsigniaFundador(user?.insignias) && (
              <button
                type="button"
                className={`btn btn-link p-0 ${estilos.enlace_beneficios}`}
                onClick={() => setVerBeneficios(true)}
              >
                Ver mis beneficios
              </button>
            )}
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
