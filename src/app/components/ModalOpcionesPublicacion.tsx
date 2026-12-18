"use client";

import perfil from "../ui/perfil/perfil.module.css";
import FollowButton from "./FollowButton";
import FavoritoButton from "./FavoritoButton";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Posteo, PropsModalOpcionesPublicacion, ApiResponse } from "@/types/types";
import { useAuth } from "@/context/AuthContext";
import { useFavorito } from "@/context/FavoritoContext";
import { useEffect, useId, useRef, useState } from "react";
import ToastGlobal from "./ToastGlobal";
import EditarPosteoModal from "./posteo/EditarPosteoModal";
import { apiDelete, apiPut, isNotFound, getUserMessage } from "@/lib/apiClient";
import { FiLock, FiFlag, FiEyeOff, FiX } from "react-icons/fi";
import Spinner from "./spinner";
import ModalReportePublicacion from "./reportes/ModalReportePublicacion";
import { actualizarPosteoEnFeeds, quitarPosteoDeFeeds } from "@/lib/cacheFeed";

interface ModalOpcionesPublicacionProps extends PropsModalOpcionesPublicacion {
  onPostDeleted?: (postId: string) => void;
  onPostUpdated?: (posteo: Posteo) => void;
  onPostReported?: (postId: string) => void;
}

const ModalOpcionesPublicacion: React.FC<ModalOpcionesPublicacionProps> = ({
  isOpen,
  selectedImage,
  onClose,
  onPostDeleted,
  onPostUpdated,
  onPostReported,
}) => {
  const { user, fetchWithAuth, refrescarUsuario } = useAuth();
  const pathname = usePathname();
  const { favoritosMap } = useFavorito();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [cambiandoComentarios, setCambiandoComentarios] = useState(false);
  const [showShareWarning, setShowShareWarning] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reporteRechazado, setReporteRechazado] = useState(false);
  const [toast, setToast] = useState<{ message: string; type?: "success" | "danger" | "creacion" | "warning" } | null>(null);

  const botonCerrar = useRef<HTMLButtonElement>(null);
  const botonCerrarConfirmar = useRef<HTMLButtonElement>(null);
  const idConfirmar = useId();

  // Foco inicial en «Cerrar»; al cerrar, vuelve a donde estaba
  useEffect(() => {
    if (!isOpen) return;
    const focoPrevio = document.activeElement as HTMLElement | null;
    botonCerrar.current?.focus();
    return () => focoPrevio?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (showConfirmDelete) botonCerrarConfirmar.current?.focus();
  }, [showConfirmDelete]);

  // Sin scroll del fondo. Si ya está bloqueado (`ImageModal`) no se toca, y mientras
  // el reporte está abierto lo bloquea él: así ninguno restaura un valor ajeno.
  useEffect(() => {
    if (!isOpen || showReportModal || document.body.style.overflow === "hidden") return;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflowPrevio;
    };
  }, [isOpen, showReportModal]);

  // Escape cierra solo lo que está encima: la confirmación o el menú
  useEffect(() => {
    if (!isOpen || showEditModal || showReportModal) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // `ImageModal` escucha en `window` y también se cerraría
      if (isDeleting) return;
      if (showConfirmDelete) setShowConfirmDelete(false);
      else onClose();
    };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [isOpen, showEditModal, showReportModal, showConfirmDelete, isDeleting, onClose]);

  if (!selectedImage) return null;

  const avisoToast = toast && (
    <ToastGlobal message={toast.message} type={toast.type} onClose={() => setToast(null)} />
  );
  // El aviso sobrevive al cierre del menú («Enlace copiado»)
  if (!isOpen) return avisoToast;

  const isDetallePage = pathname.startsWith(`/posteo/`);
  const isOwnPost = user?.uid === selectedImage._idUsuario._id;
  const esFavoritoGlobal = favoritosMap[selectedImage._id] ?? selectedImage.isFavorito;
  const isPublicView = !user;
  const esSoloPerfil = selectedImage.visibilidad === "perfil";
  const esOcultoModeracion = selectedImage.ocultoPorModeracion === true;
  // Un posteo "Solo perfil" o "En revisión" nunca genera link de compartir.
  const bloquearShare = esSoloPerfil || esOcultoModeracion;

  const mensajeShareWarning = esSoloPerfil
    ? 'Este posteo solo se puede ver dentro de TlaxApp porque está configurado como "Solo perfil".'
    : 'Esta publicación está en revisión por moderación y no se puede compartir.';

  const handleShare = async () => {
    if (!selectedImage) return;

    if (bloquearShare) {
      setShowShareWarning(true);
      setTimeout(() => setShowShareWarning(false), 5000);
      return;
    }

    const link = `${process.env.NEXT_PUBLIC_BASE_URL}/posteo/${selectedImage._id}`;
  
    const shareData = {
      title: `Mira la publicación de ${selectedImage._idUsuario.nombre_completo.nombre} en TlaxApp`,
      text: selectedImage.texto ?? "Publicación interesante",
      url: link,
    };
  
    if (typeof navigator.share === "function" && (navigator.canShare?.(shareData) ?? true)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return; // la persona canceló
        console.error("Error al compartir:", error);
      }
    }

    // Sin menú nativo para compartir (o si falló): se copia el enlace
    try {
      await navigator.clipboard.writeText(link);
      setToast({ message: "Enlace copiado al portapapeles", type: "success" });
      onClose();
    } catch (error) {
      console.error("Error al copiar el enlace:", error);
      setToast({ message: "No se pudo copiar el enlace. Intenta de nuevo.", type: "danger" });
    }
  };

  const handleDeletePost = async () => {
    if (!selectedImage?._id) return;
    setIsDeleting(true);
    try {
      const data = await apiDelete<{ msg: string }>(
        fetchWithAuth,
        `/api/posteos/${selectedImage._id}`
      );

      setToast({ message: data.msg || "Publicación eliminada correctamente", type: "success" });
      setShowConfirmDelete(false);
      onClose?.();
      onPostDeleted?.(selectedImage._id);
      // También del feed de /inicio guardado (se borre desde el detalle o el perfil)
      quitarPosteoDeFeeds(selectedImage._id);
      // Usuario Fundador: el conteo baja antes del cierre. Se pide a /me en
      // lugar de restar localmente (un posteo oculto por moderación no contaba).
      void refrescarUsuario();
    } catch (err) {
      const msg = getUserMessage(err, 'eliminar_posteo');
      console.error(msg, err);
      if (isNotFound(err)) {
        quitarPosteoDeFeeds(selectedImage._id);
        setToast({ message: "La publicación ya no existe", type: "danger" });
      } else {
        setToast({ message: msg, type: "danger" });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleComentarios = async () => {
    if (!selectedImage?._id || cambiandoComentarios) return;

    const activar = selectedImage.comentariosActivos === false;

    setCambiandoComentarios(true);
    try {
      const data = await apiPut<ApiResponse<{ comentariosActivos: boolean }>>(
        fetchWithAuth,
        `/api/comentarios/${selectedImage._id}/comentarios/toggle`,
        { activar }
      );

      const posteoActualizado: Posteo = {
        ...selectedImage,
        comentariosActivos: data.data.comentariosActivos,
      };
      onPostUpdated?.(posteoActualizado);
      actualizarPosteoEnFeeds(selectedImage._id, { comentariosActivos: data.data.comentariosActivos });
      setToast({
        message: data.msg || "Comentarios actualizados",
        type: "success",
      });
    } catch (err) {
      const msg = getUserMessage(err, 'editar_posteo');
      console.error(msg, err);
      if (isNotFound(err)) {
        setToast({ message: "La publicación no fue encontrada", type: "danger" });
      } else {
        setToast({ message: msg, type: "danger" });
      }
    } finally {
      setCambiandoComentarios(false);
    }
  };

  const botonCompartir = (
    <button
      type="button"
      className={perfil.btn_opciones_publicaciones}
      onClick={handleShare}
      style={bloquearShare ? { opacity: 0.6 } : undefined}
    >
      {"share" in navigator ? "Compartir publicación" : "Copiar enlace de la publicación"}
    </button>
  );

  return (
    <>
      <div
        className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`${perfil.lista_modal} shadow-lg`}
          role="dialog"
          aria-modal="true"
          aria-label="Opciones de la publicación"
        >
          {showShareWarning && (
            <div
              role="alert"
              className="d-flex align-items-center gap-2 ps-3"
              style={{
                flexShrink: 0,
                backgroundColor: "var(--tlx-aviso-fondo)",
                borderBottom: "1px solid var(--tlx-aviso-borde)",
                color: "var(--tlx-aviso-texto)",
              }}
            >
              {esOcultoModeracion ? (
                <FiEyeOff size={14} className="flex-shrink-0" aria-hidden="true" />
              ) : (
                <FiLock size={14} className="flex-shrink-0" aria-hidden="true" />
              )}
              <small className="py-2 flex-grow-1">{mensajeShareWarning}</small>
              <button
                type="button"
                className={`${perfil.modal_cerrar} flex-shrink-0`}
                aria-label="Cerrar advertencia"
                onClick={() => setShowShareWarning(false)}
              >
                <FiX size={18} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Las filas son hijas directas: el separador se quita en la última */}
          <div className={perfil.lista_cuerpo}>
            {!isPublicView && isOwnPost && (
              <>
                <button
                  type="button"
                  className={`${perfil.btn_opciones_publicaciones} text-danger`}
                  onClick={() => setShowConfirmDelete(true)}
                >
                  Eliminar
                </button>
                <button
                  type="button"
                  className={perfil.btn_opciones_publicaciones}
                  onClick={() => setShowEditModal(true)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className={perfil.btn_opciones_publicaciones}
                  onClick={handleToggleComentarios}
                  disabled={cambiandoComentarios}
                >
                  {cambiandoComentarios ? (
                    <Spinner size="18px" />
                  ) : selectedImage.comentariosActivos === false ? (
                    "Activar comentarios"
                  ) : (
                    "Desactivar comentarios"
                  )}
                </button>
              </>
            )}

            {!isPublicView && !isOwnPost && (
              <>
                <FollowButton
                  userId={selectedImage._idUsuario._id}
                  initialFollowing={selectedImage.isFollowing}
                  className={perfil.btn_opciones_publicaciones}
                />
                <FavoritoButton
                  posteoId={selectedImage._id}
                  autorId={selectedImage._idUsuario._id}
                  initialFavorito={esFavoritoGlobal}
                  className={perfil.btn_opciones_publicaciones}
                />
                <button
                  type="button"
                  className={`${perfil.btn_opciones_publicaciones} text-danger`}
                  onClick={() => setShowReportModal(true)}
                  disabled={reporteRechazado}
                  style={reporteRechazado ? { opacity: 0.6 } : undefined}
                >
                  {reporteRechazado ? (
                    "Ya reportaste esta publicación"
                  ) : (
                    <>
                      <FiFlag size={14} aria-hidden="true" />
                      Reportar publicación
                    </>
                  )}
                </button>
              </>
            )}

            {isPublicView || isDetallePage ? (
              botonCompartir
            ) : (
              <Link
                href={`/posteo/${selectedImage._id}/`}
                className={perfil.btn_opciones_publicaciones}
              >
                Ir a la publicación
              </Link>
            )}

            <button
              ref={botonCerrar}
              type="button"
              className={perfil.btn_opciones_publicaciones}
              onClick={onClose}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>

      {showConfirmDelete && (
        <div
          className={`${perfil.lista_fondo} ${perfil.opciones_fondo}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) setShowConfirmDelete(false);
          }}
        >
          <div
            className={`${perfil.lista_modal} shadow-lg`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={idConfirmar}
          >
            <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
              <h2 id={idConfirmar} className={`${perfil.modal_titulo} mb-0`}>Eliminar publicación</h2>
              <button
                ref={botonCerrarConfirmar}
                type="button"
                className={perfil.modal_cerrar}
                onClick={() => setShowConfirmDelete(false)}
                disabled={isDeleting}
                aria-label="Cerrar"
              >
                <FiX size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="p-4 text-center">
              <p className="mb-1">¿Seguro que deseas eliminar esta publicación?</p>
              <p className="text-danger small mb-4">Se eliminará también la imagen asociada.</p>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className={`btn btn-outline-secondary flex-fill ${perfil.boton_confirmar}`}
                  onClick={() => setShowConfirmDelete(false)}
                  disabled={isDeleting}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className={`btn btn-danger flex-fill ${perfil.boton_confirmar}`}
                  onClick={handleDeletePost}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Eliminando..." : "Eliminar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {avisoToast}

      {showEditModal && (
        <EditarPosteoModal
          isOpen={showEditModal}
          posteo={selectedImage}
          onClose={(updated, posteoActualizado) => {
            setShowEditModal(false);

            if (updated && posteoActualizado) {
              onPostUpdated?.(posteoActualizado);
              // Solo los campos editables: los contadores del feed guardado son
              // tan nuevos como los de este posteo o más.
              const { texto, ubicacion, visibilidad, fecha_actualizacion } = posteoActualizado;
              actualizarPosteoEnFeeds(posteoActualizado._id, { texto, ubicacion, visibilidad, fecha_actualizacion });
              // Tras un guardado exitoso se cierra también el modal de opciones:
              // los cambios quedan visibles detrás y se evita reabrir "Editar"
              // con snapshots intermedias desactualizadas.
              onClose();
            }
          }}
        />
      )}

      {showReportModal && selectedImage && (
        <ModalReportePublicacion
          isOpen={showReportModal}
          posteoId={selectedImage._id}
          onFinish={(reported, conflict) => {
            setShowReportModal(false);

            if (conflict) {
              // 409: el usuario ya reportó este posteo. Deshabilitar el botón
              // y mostrar aviso (el backend no expone isReportado en los GETs).
              setReporteRechazado(true);
              setToast({
                message: "Ya reportaste esta publicación",
                type: "warning",
              });
              return;
            }

            if (reported) {
              // El toast de confirmación lo muestra el dueño de la lista
              // (feed / grid de perfil), que sobrevive al desmontaje del modal.
              onPostReported?.(selectedImage._id);
              quitarPosteoDeFeeds(selectedImage._id);
              onClose();
            }
          }}
        />
      )}
    </>
  );
};

export default ModalOpcionesPublicacion;
