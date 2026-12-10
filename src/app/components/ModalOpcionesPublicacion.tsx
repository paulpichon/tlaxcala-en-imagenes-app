"use client";

import perfil from "../ui/perfil/perfil.module.css";
import FollowButton from "./FollowButton";
import FavoritoButton from "./FavoritoButton";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Posteo, PropsModalOpcionesPublicacion, ApiResponse } from "@/types/types";
import { useAuth } from "@/context/AuthContext";
import { useFavorito } from "@/context/FavoritoContext";
import { useState } from "react";
import ToastGlobal from "./ToastGlobal";
import EditarPosteoModal from "./posteo/EditarPosteoModal";
import { apiDelete, apiPut, isNotFound, getUserMessage } from "@/lib/apiClient";
import { FiLock, FiFlag, FiEyeOff } from "react-icons/fi";
import ModalReportePublicacion from "./reportes/ModalReportePublicacion";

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
  const [showShareWarning, setShowShareWarning] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reporteRechazado, setReporteRechazado] = useState(false);
  const [toast, setToast] = useState<{ message: string; type?: "success" | "danger" | "creacion" | "warning" } | null>(null);

  if (!isOpen || !selectedImage) return null;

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
  
    try {
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
      } else {
        await navigator.share(shareData);
      }
    } catch (error: any) {
      if (error?.name !== "AbortError") {
        console.error("Error al compartir:", error);
      }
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
      // Usuario Fundador: el conteo baja antes del cierre. Se pide a /me en
      // lugar de restar localmente (un posteo oculto por moderación no contaba).
      void refrescarUsuario();
    } catch (err) {
      const msg = getUserMessage(err, 'eliminar_posteo');
      console.error(msg, err);
      if (isNotFound(err)) {
        setToast({ message: "La publicación ya no existe", type: "danger" });
      } else {
        setToast({ message: msg, type: "danger" });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleComentarios = async () => {
    if (!selectedImage?._id) return;

    const activar = selectedImage.comentariosActivos === false;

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
    }
  };

  return (
    <>
      <div
        className="modal show d-block"
        tabIndex={-1}
        style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-body">
              <div className="row text-center">
                {isPublicView ? (
                  <>
                    <div className="col-md-12 mb-2">
                      <button
                        type="button"
                        className={`${perfil.btn_opciones_publicaciones}`}
                        onClick={handleShare}
                        style={bloquearShare ? { opacity: 0.6 } : undefined}
                      >
                        {"share" in navigator
                          ? "Compartir publicación"
                          : "Copiar enlace de la publicación"}
                      </button>
                    </div>
                  </>
                ) : isOwnPost ? (
                  <>
                    <button
                      className={`${perfil.btn_opciones_publicaciones} text-danger`}
                      onClick={() => setShowConfirmDelete(true)}
                    >
                      Eliminar
                    </button>
                    <button
                      className={perfil.btn_opciones_publicaciones}
                      onClick={() => setShowEditModal(true)}
                    >
                      Editar
                    </button>
                    <button
                      className={perfil.btn_opciones_publicaciones}
                      onClick={handleToggleComentarios}
                    >
                      {selectedImage.comentariosActivos === false
                        ? "Activar comentarios"
                        : "Desactivar comentarios"}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="col-md-12 mb-2">
                      <FollowButton
                        userId={selectedImage._idUsuario._id}
                        initialFollowing={selectedImage.isFollowing}
                        className={perfil.btn_opciones_publicaciones}
                      />
                    </div>

                    <div className="col-md-12 mb-2">
                      <FavoritoButton
                        posteoId={selectedImage._id}
                        autorId={selectedImage._idUsuario._id}
                        initialFavorito={esFavoritoGlobal}
                        className={perfil.btn_opciones_publicaciones}
                      />
                    </div>

                    <div className="col-md-12 mb-2">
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
                            <FiFlag className="me-1" size={14} style={{ verticalAlign: "-2px" }} />
                            Reportar publicación
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}

                {!isPublicView && (
                  <div className="col-md-12 mb-2">
                    {!isDetallePage ? (
                      <Link
                        href={`/posteo/${selectedImage._id}/`}
                        className={`${perfil.btn_opciones_publicaciones}`}
                      >
                        Ir a la publicación
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className={`${perfil.btn_opciones_publicaciones}`}
                        onClick={handleShare}
                        style={bloquearShare ? { opacity: 0.6 } : undefined}
                      >
                        {"share" in navigator
                          ? "Compartir publicación"
                          : "Copiar enlace de la publicación"}
                      </button>
                    )}
                  </div>
                )}

                <div className="col-md-12">
                  <button
                    type="button"
                    className={`${perfil.btn_opciones_publicaciones}`}
                    onClick={onClose}
                  >
                    Cerrar
                  </button>
                </div>
              </div>

              {showShareWarning && (
                <div
                  role="alert"
                  className="mt-3 d-flex align-items-start gap-2 p-2 rounded"
                  style={{
                    backgroundColor: "var(--tlx-aviso-fondo)",
                    border: "1px solid var(--tlx-aviso-borde)",
                    color: "var(--tlx-aviso-texto)",
                  }}
                >
                  {esOcultoModeracion ? (
                    <FiEyeOff size={14} className="flex-shrink-0 mt-0.5" />
                  ) : (
                    <FiLock size={14} className="flex-shrink-0 mt-0.5" />
                  )}
                  <small>{mensajeShareWarning}</small>
                  <button
                    type="button"
                    className="btn-close ms-auto"
                    style={{ fontSize: "10px" }}
                    aria-label="Cerrar advertencia"
                    onClick={() => setShowShareWarning(false)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showConfirmDelete && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.6)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content text-center">
              <div className="modal-header">
                <h5 className="modal-title">Eliminar publicación</h5>
              </div>
              <div className="modal-body">
                <p className="mb-0">¿Seguro que deseas eliminar esta publicación?</p>
                <p className="text-danger small mt-1">
                  Se eliminará también la imagen asociada.
                </p>
              </div>
              <div className="modal-footer justify-content-center">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowConfirmDelete(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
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

      {toast && (
        <ToastGlobal
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {showEditModal && (
        <EditarPosteoModal
          isOpen={showEditModal}
          posteo={selectedImage}
          onClose={(updated, posteoActualizado) => {
            setShowEditModal(false);

            if (updated && posteoActualizado) {
              onPostUpdated?.(posteoActualizado);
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
              onClose();
            }
          }}
        />
      )}
    </>
  );
};

export default ModalOpcionesPublicacion;
