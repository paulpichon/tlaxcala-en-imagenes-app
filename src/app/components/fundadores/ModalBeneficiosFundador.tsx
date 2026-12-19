"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { FiInstagram, FiMessageCircle, FiStar, FiUsers, FiX } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import { obtenerGrupoFundadores, type GrupoFundadores } from "@/lib/fundadoresApi";
import InsigniaFundador from "./InsigniaFundador";
import perfil from "@/app/ui/perfil/perfil.module.css";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

export type PedidoGrupo = Promise<GrupoFundadores | null> | null;

interface Props {
  onClose: () => void;
  /**
   * Petición del enlace, guardada en un `ref` de quien abre el modal: al cerrarlo
   * y volver a abrirlo no se pide otra vez (límite de 10 / 15 min por cuenta).
   */
  pedidoRef: RefObject<PedidoGrupo>;
}

/**
 * Beneficios de los Usuarios Fundadores (Fase 8). Se monta al abrirse y solo
 * para cuentas con la insignia: eso lo decide quien lo abre.
 *
 * - El enlace se pide al abrir el modal, no al tocar «Unirme al grupo»: Safari
 *   en iOS bloquea abrir otra pestaña después de un `await`. Vive solo en
 *   memoria (contrato §2: nada de storage, caché ni logs).
 * - Los textos no nombran la plataforma del grupo, porque puede cambiar.
 */
export default function ModalBeneficiosFundador({ onClose, pedidoRef }: Props) {
  const { fetchWithAuth } = useAuth();
  // `undefined` = cargando; `null` = sin enlace («Muy pronto»).
  const [grupo, setGrupo] = useState<GrupoFundadores | null | undefined>(undefined);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  useEffect(() => {
    let vigente = true;
    pedidoRef.current ??= obtenerGrupoFundadores(fetchRef.current);
    pedidoRef.current.then((resultado) => {
      if (vigente) setGrupo(resultado);
    });
    return () => {
      vigente = false;
    };
  }, [pedidoRef]);

  // Foco inicial en «Cerrar» y sin scroll del fondo; al cerrar, ambos vuelven a como estaban.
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

  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // encima de `ImageModal`, que escucha en `window`: se cierra solo este
      onClose();
    };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [onClose]);

  return createPortal(
    <div className={perfil.lista_fondo} onClick={onClose}>
      <div
        className={`${perfil.lista_modal} shadow-lg`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-beneficios-fundador"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}
        >
          <h2
            id="titulo-beneficios-fundador"
            className={`${perfil.modal_titulo} d-flex align-items-center gap-2 mb-0`}
          >
            <InsigniaFundador compacta />
            Beneficios de Usuario Fundador
          </h2>
          <button
            ref={botonCerrar}
            type="button"
            className={perfil.modal_cerrar}
            onClick={onClose}
            aria-label="Cerrar"
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>

        <div className={`${perfil.lista_cuerpo} p-3`}>
          <p className={`${estilos.texto} mb-3`}>
            Gracias por ser de los primeros en compartir Tlaxcala.
          </p>

          <ul className="list-unstyled mb-0 d-flex flex-column gap-3">
            <li className="d-flex gap-2">
              <FiUsers size={18} className={estilos.icono_beneficio} aria-hidden="true" />
              <div className="flex-grow-1">
                <p className={estilos.texto}>
                  Únete a la Comunidad de Usuarios Fundadores para hablar directo con el equipo.
                </p>
                <div className={estilos.zona_boton_grupo} aria-live="polite">
                  {grupo === undefined ? (
                    <span
                      className={`${estilos.esqueleto_boton} placeholder-glow`}
                      aria-label="Cargando el enlace del grupo"
                      role="status"
                    >
                      <span className="placeholder w-100 h-100" />
                    </span>
                  ) : grupo ? (
                    <a
                      href={grupo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Unirme al grupo (se abre en otra pestaña)"
                      className={`btn btn-tlx d-inline-flex align-items-center gap-2 ${estilos.boton_grupo}`}
                    >
                      <FiMessageCircle size={18} aria-hidden="true" />
                      Unirme al grupo
                    </a>
                  ) : (
                    <span className={estilos.muy_pronto}>Muy pronto</span>
                  )}
                </div>
                <p className={`${estilos.nota} mb-0`}>Tu número solo lo ve el equipo de TlaxApp.</p>
              </div>
            </li>

            <li className="d-flex gap-2">
              <FiStar size={18} className={estilos.icono_beneficio} aria-hidden="true" />
              <p className={`${estilos.texto} mb-0`}>
                Vas a probar antes que nadie las funciones nuevas. Te avisaremos en tus
                notificaciones.
              </p>
            </li>

            <li className="d-flex gap-2">
              <FiInstagram size={18} className={estilos.icono_beneficio} aria-hidden="true" />
              <p className={`${estilos.texto} mb-0`}>
                ¿Te gustaría aparecer en el Instagram de TlaxApp? Solo con tu permiso y solo con tu
                nombre de usuario de TlaxApp. Escríbenos en el grupo o por mensaje directo.
              </p>
            </li>
          </ul>
        </div>
      </div>
    </div>,
    document.body
  );
}
