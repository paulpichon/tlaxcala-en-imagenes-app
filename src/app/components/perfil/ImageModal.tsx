'use client';

import { useState, useEffect, useRef } from "react";
import { Posteo, Insignia } from "@/types/types";
import InsigniaFundadorUsuario from "../fundadores/InsigniaFundadorUsuario";
import perfil from "../../ui/perfil/perfil.module.css";
import posteoCard from "../../ui/posteos/PosteoCard.module.css";
import Image from "next/image";
import { FiMoreHorizontal, FiX, FiSend, FiEyeOff, FiSmile } from "react-icons/fi";
import ModalOpcionesPublicacion from "../ModalOpcionesPublicacion";
import LikeButton from "../LikeButton";
import ModalLikesUsuarios from "../ModalLikesUsuarios";
import { motion, AnimatePresence } from "framer-motion";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarMiniLoader, imageModalLoader } from "@/lib/cloudinary/cloudinaryLoader";
import { useComentarios } from "@/app/hooks/useComentarios";
import ComentarioItem from "../ComentarioItem";
import ErrorComentarios from "../ErrorComentarios";
import comentariosCss from "../../ui/posteos/ComentariosModal.module.css";
import { comentarioSchema, MAX_TEXTO_COMENTARIO } from "@/lib/validaciones";
import { formatearEtiquetaUbicacion } from "@/lib/etiquetaUbicacion";
import ToastGlobal from "../ToastGlobal";
import EmojiPicker from "../EmojiPicker";
import TextoConEnlaces from "../TextoConEnlaces";
import { insertEmojiAtCursor } from "@/app/lib/emoji";

interface PropsImageModal {
  isOpen: boolean;
  selectedImage: Posteo | null;
  onClose: () => void;
  onPostDeleted?: (id: string) => void;
  onPostUpdated?: (posteo: Posteo) => void; // ✅ Nueva prop para actualizar posteo
  onPostReported?: (id: string) => void; // Oculta el posteo tras reportarlo
  /** Insignias del dueño del perfil: la grilla no trae las del autor (F2). */
  insigniasAutor?: Insignia[];
}

const ImageModal: React.FC<PropsImageModal> = ({
  isOpen,
  selectedImage,
  onClose,
  onPostDeleted,
  onPostUpdated,
  onPostReported,
  insigniasAutor
}) => {
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isLikesModalOpen, setIsLikesModalOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  
  // ✅ Estado local para el posteo (se actualiza cuando se edita)
  const [posteoActual, setPosteoActual] = useState<Posteo | null>(selectedImage);

  // ✅ Sincronizar cuando cambia selectedImage
  useEffect(() => {
    setPosteoActual(selectedImage);
  }, [selectedImage]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Sin scroll del fondo. Solo depende de `isOpen`: si se repitiera al abrir un modal
  // encima, guardaría "hidden" como valor previo y la página quedaría bloqueada al cerrar.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Cerrar con Escape, salvo que haya otro modal encima
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isOptionsOpen && !isLikesModalOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isOptionsOpen, isLikesModalOpen, onClose]);

  const fechaFormateada = posteoActual
    ? new Date(posteoActual.fecha_creacion).toLocaleDateString()
    : "";

  const openLikesModal = () => setIsLikesModalOpen(true);

  const textoUbicacion = formatearEtiquetaUbicacion(posteoActual?.ubicacion);
  // La grilla no trae `insignias` del autor: se usan las del perfil (el modal
  // solo se abre desde la grilla del dueño). Si algún día llegan en el posteo, mandan esas.
  const insigniasDelAutor = posteoActual?._idUsuario?.insignias ?? insigniasAutor;

  const {
    comentarios,
    total,
    loadingList,
    loadingMore,
    hasMore,
    errorCarga,
    fetchComentarios,
    cargarMasComentarios,
    agregarComentario,
    eliminarComentario,
  } = useComentarios(posteoActual?._id || "");

  const [comentarioTexto, setComentarioTexto] = useState("");
  const [sendingComentario, setSendingComentario] = useState(false);
  const [toastComentario, setToastComentario] = useState<{ message: string; type: "success" | "danger" } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const activeInputRef = useRef<HTMLInputElement | null>(null);
  // Contenedor con scroll de la lista. Solo se monta un layout a la vez
  // (móvil o escritorio), así que un único ref basta.
  const listaComentariosRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && posteoActual?._id) {
      fetchComentarios();
    }
  }, [isOpen, fetchComentarios]);

  const handleEliminarComentario = async (commentId: string) => {
    const ok = await eliminarComentario(commentId);
    if (!ok) {
      setToastComentario({ message: "Error al eliminar comentario", type: "danger" });
    }
    return ok;
  };

  const handleEnviarComentario = async () => {
    const result = comentarioSchema.safeParse({ texto: comentarioTexto });
    if (!result.success) {
      setToastComentario({
        message: result.error.issues[0]?.message || "Comentario inválido",
        type: "danger",
      });
      return;
    }

    setSendingComentario(true);
    const ok = await agregarComentario(result.data.texto);
    setSendingComentario(false);

    if (ok) {
      setComentarioTexto("");
      // Orden cronológico: el comentario nuevo queda al final de la lista.
      requestAnimationFrame(() => {
        const el = listaComentariosRef.current;
        el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      });
    } else {
      setToastComentario({ message: "Error al publicar comentario", type: "danger" });
    }
  };

  const handleKeyDownComentario = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleEnviarComentario();
    }
  };

  const renderComentariosList = () => {
    if (loadingList) {
      return <div className="text-center py-3"><div className="spinner-border spinner-border-sm text-secondary" role="status" /></div>;
    }
    if (errorCarga && comentarios.length === 0) {
      return <ErrorComentarios mensaje={errorCarga} onReintentar={fetchComentarios} />;
    }
    if (comentarios.length === 0) {
      return <p className="text-muted small text-center py-2">Sin comentarios</p>;
    }
    return (
      <>
        {comentarios.map((c) => (
          <ComentarioItem key={c._id} comentario={c} onDelete={handleEliminarComentario} posteoAutorId={posteoActual?._idUsuario._id} />
        ))}
        {hasMore && (
          <div className="text-center py-2">
            <button
              onClick={cargarMasComentarios}
              disabled={loadingMore}
              className="btn btn-sm btn-outline-secondary"
            >
              {loadingMore ? (
                <span className="spinner-border spinner-border-sm" role="status" />
              ) : (
                "Cargar más"
              )}
            </button>
          </div>
        )}
      </>
    );
  };

  // ✅ Función para actualizar el posteo localmente
  const handlePosteoActualizado = (posteoEditado: Posteo) => {
    setPosteoActual(posteoEditado);
    // ✅ Propagar al componente padre si existe el callback
    if (onPostUpdated) {
      onPostUpdated(posteoEditado);
    }
  };

  // ⚠️ Aviso de posteo oculto por moderación (solo el autor lo ve). Se renderiza
  // en flujo (no sobrepuesto) para no tapar nombre de usuario ni botones del modal.
  const avisoEnRevision = posteoActual?.ocultoPorModeracion ? (
    <div
      role="alert"
      className="d-flex align-items-center gap-2 px-3 py-2"
      style={{
        backgroundColor: "var(--tlx-aviso-fondo)",
        borderBottom: "1px solid var(--tlx-aviso-borde)",
        color: "var(--tlx-aviso-texto)",
        fontSize: "0.85rem",
      }}
    >
      <FiEyeOff size={16} className="flex-shrink-0" />
      <span>Tu publicación está en revisión por moderación y no es visible para otros usuarios.</span>
    </div>
  ) : null;

  const autor = posteoActual?._idUsuario;
  const nombreAutor =
    [autor?.nombre_completo?.nombre, autor?.nombre_completo?.apellido].filter(Boolean).join(" ") || autor?.url;

  // Mismo autor que en `PosteoCard`. Sin enlace: la foto se abre desde su propio perfil.
  const encabezado = autor && (
    <div className="d-flex align-items-center">
      <Image
        priority
        src={obtenerImagenPerfilUsuario(autor)}
        loader={avatarMiniLoader}
        alt={`Foto de perfil de @${autor.url}`}
        width={40}
        height={40}
        className="rounded-circle border object-fit-cover flex-shrink-0 me-2"
      />
      <div className="d-flex flex-column flex-grow-1" style={{ minWidth: 0 }}>
        <div className="d-flex align-items-center gap-1">
          <span className={`${posteoCard.nombre} text-truncate`}>{nombreAutor}</span>
          <InsigniaFundadorUsuario insignias={insigniasDelAutor} compacta tamano={18} />
        </div>
        <span className={`${posteoCard.url} text-truncate`}>@{autor.url}</span>
        {textoUbicacion && <span className={`${posteoCard.url} text-break`}>{textoUbicacion}</span>}
      </div>
      <button
        type="button"
        className={`${perfil.modal_cerrar} flex-shrink-0`}
        aria-label="Opciones de la publicación"
        onClick={() => setIsOptionsOpen(true)}
      >
        <FiMoreHorizontal size={20} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={`${perfil.modal_cerrar} flex-shrink-0`}
        aria-label="Cerrar"
        onClick={onClose}
      >
        <FiX size={20} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && posteoActual && (
        <motion.div
          key="image-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center"
          style={{ backgroundColor: "rgba(0,0,0,0.8)", zIndex: 1050 }}
          onClick={(e) => {
            // Solo el fondo: aquí también llegan los clics de los modales y avisos de abajo
            if (e.target === e.currentTarget) onClose();
          }}
        >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="bg-white shadow-lg d-flex flex-column flex-md-row"
          style={{
            width: isMobile ? "100%" : "95%",
            maxWidth: isMobile ? "none" : "1500px",
            height: isMobile ? "100%" : "92%",
            borderRadius: isMobile ? 0 : undefined,
            overflow: "hidden",
          }}
          onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}
        >
          {isMobile ? (
            <div className="d-flex flex-column" style={{ height: "100%", overflow: "hidden" }}>
              <div className="ps-3 pe-1 py-1 border-bottom bg-white flex-shrink-0">{encabezado}</div>

              {avisoEnRevision}

              <div
                className="bg-black position-relative d-flex justify-content-center align-items-center"
                // Con el selector de emojis abierto la foto cede espacio: si no, quedaría cortado
                style={{ width: "100%", aspectRatio: "1 / 1", maxHeight: "55vh", minHeight: 0, flexShrink: showEmojiPicker ? 1 : 0, overflow: "hidden" }}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="w-100 h-100 position-relative"
                >
                  <Image
                    src={posteoActual.public_id}
                    loader={imageModalLoader}
                    alt={`Posteo de @${posteoActual._idUsuario.url}, texto: ${posteoActual.texto || "Imagen del post"}`}
                    fill
                    priority
                    sizes="100vw"
                    className="object-contain"
                    style={{ objectFit: "contain" }}
                  />
                </motion.div>
              </div>

              <div className="bg-white px-3 py-2 border-bottom flex-shrink-0">
                <div className="d-flex gap-3 align-items-center mb-2">
                  <LikeButton postId={posteoActual._id} likesCount={posteoActual.likesCount} hasLiked={posteoActual.hasLiked} onOpenLikesModal={openLikesModal} />
                </div>
                {posteoActual.texto && (
                  <p className="mb-1 text-break">
                    <span className="fw-bold">{posteoActual._idUsuario.url} </span>
                    <TextoConEnlaces texto={posteoActual.texto} />
                  </p>
                )}
                <p className="text-muted small mb-0">{fechaFormateada}</p>
              </div>

              {posteoActual.comentariosActivos !== false && (
                <div ref={listaComentariosRef} style={{ flex: 1, overflowY: "auto", minHeight: 0 }} className="bg-white px-3">
                  <small className="fw-bold text-muted d-block py-1">
                    {total} {total === 1 ? "comentario" : "comentarios"}
                  </small>
                  {renderComentariosList()}
                </div>
              )}

              {posteoActual.comentariosActivos !== false && (
                <>
                  <div className="d-flex align-items-center bg-white ps-3 pe-1 py-1 border-top flex-shrink-0">
                    <input
                      className="form-control border-0 shadow-none"
                      placeholder="Escribe un comentario..."
                      maxLength={MAX_TEXTO_COMENTARIO}
                      value={comentarioTexto}
                      onChange={(e) => setComentarioTexto(e.target.value)}
                      onKeyDown={handleKeyDownComentario}
                      onFocus={(e) => { activeInputRef.current = e.currentTarget; }}
                      disabled={sendingComentario}
                    />
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker((v) => !v)}
                      className={comentariosCss.sendBtn}
                      aria-label="Abrir selector de emojis"
                      aria-expanded={showEmojiPicker}
                      data-abre-emojis
                    >
                      <FiSmile size={18} />
                    </button>
                    <button
                      onClick={handleEnviarComentario}
                      disabled={sendingComentario || !comentarioTexto.trim()}
                      className={comentariosCss.sendBtn}
                      aria-label="Enviar comentario"
                    >
                      {sendingComentario ? (
                        <span className="spinner-border spinner-border-sm" role="status" />
                      ) : (
                        <FiSend size={18} />
                      )}
                    </button>
                  </div>
                  <div className={`bg-white px-3 flex-shrink-0 ${showEmojiPicker ? "pb-2" : ""}`}>
                    <EmojiPicker
                      open={showEmojiPicker}
                      onClose={() => setShowEmojiPicker(false)}
                      onSelect={(emoji) =>
                        insertEmojiAtCursor(
                          emoji,
                          activeInputRef.current,
                          setComentarioTexto,
                          MAX_TEXTO_COMENTARIO
                        )
                      }
                    />
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <div
                className="flex-grow-1 bg-black position-relative d-flex justify-content-center align-items-center"
                style={{ width: "auto", height: "100%", minHeight: "400px", maxHeight: "92vh", overflow: "hidden" }}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="w-100 h-100 position-relative"
                >
                  <Image
                    src={posteoActual.public_id}
                    loader={imageModalLoader}
                    alt={`Posteo de @${posteoActual._idUsuario.url}, texto: ${posteoActual.texto || "Imagen del post"}`}
                    fill
                    priority
                    sizes="calc(min(95vw, 1500px) - 350px)"
                    className="object-contain"
                    style={{ objectFit: "contain" }}
                  />
                </motion.div>
              </div>

              <div
                className="d-flex flex-column bg-white"
                style={{ width: "350px", borderLeft: "1px solid #ddd", height: "100%" }}
              >
                {avisoEnRevision}
                <div className="ps-3 pe-1 pt-2">{encabezado}</div>
                <div className="px-3 pt-2 pb-3">
                  {posteoActual.texto && (
                    <p className="mb-1 text-break">
                      <span className="fw-bold">{posteoActual._idUsuario.url} </span>
                      <TextoConEnlaces texto={posteoActual.texto} />
                    </p>
                  )}
                </div>

                {posteoActual.comentariosActivos !== false && (
                  <div ref={listaComentariosRef} className="flex-grow-1 overflow-auto px-3" style={{ minHeight: 0 }}>
                    <small className="fw-bold text-muted d-block mb-1">
                      {total} {total === 1 ? "comentario" : "comentarios"}
                    </small>
                    {renderComentariosList()}
                  </div>
                )}

                {posteoActual.comentariosActivos !== false && (
                  <>
                    <div className="d-flex align-items-center ps-3 pe-1 py-1 border-top">
                      <input
                        className="form-control border-0 shadow-none"
                        placeholder="Escribe un comentario..."
                        maxLength={MAX_TEXTO_COMENTARIO}
                        value={comentarioTexto}
                        onChange={(e) => setComentarioTexto(e.target.value)}
                        onKeyDown={handleKeyDownComentario}
                        onFocus={(e) => { activeInputRef.current = e.currentTarget; }}
                        disabled={sendingComentario}
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker((v) => !v)}
                        className={comentariosCss.sendBtn}
                        aria-label="Abrir selector de emojis"
                        aria-expanded={showEmojiPicker}
                        data-abre-emojis
                      >
                        <FiSmile size={18} />
                      </button>
                      <button
                        onClick={handleEnviarComentario}
                        disabled={sendingComentario || !comentarioTexto.trim()}
                        className={comentariosCss.sendBtn}
                        aria-label="Enviar comentario"
                      >
                        {sendingComentario ? (
                          <span className="spinner-border spinner-border-sm" role="status" />
                        ) : (
                          <FiSend size={18} />
                        )}
                      </button>
                    </div>
                    <div className={`px-3 flex-shrink-0 ${showEmojiPicker ? "pb-2" : ""}`}>
                      <EmojiPicker
                        open={showEmojiPicker}
                        onClose={() => setShowEmojiPicker(false)}
                        onSelect={(emoji) =>
                          insertEmojiAtCursor(
                            emoji,
                            activeInputRef.current,
                            setComentarioTexto,
                            MAX_TEXTO_COMENTARIO
                          )
                        }
                      />
                    </div>
                  </>
                )}

                <div className={`px-3 py-2 ${posteoActual.comentariosActivos !== false ? "border-top" : ""}`}>
                  <div className="d-flex gap-3 align-items-center mb-2">
                    <LikeButton postId={posteoActual._id} likesCount={posteoActual.likesCount} hasLiked={posteoActual.hasLiked} onOpenLikesModal={openLikesModal} />
                  </div>
                  <p className="text-muted small mb-0">{fechaFormateada}</p>
                </div>
              </div>
            </>
          )}
        </motion.div>

        <ModalOpcionesPublicacion
          isOpen={isOptionsOpen}
          selectedImage={posteoActual}
          onClose={() => setIsOptionsOpen(false)}
          onPostDeleted={() => {
            setIsOptionsOpen(false);
            onClose();
            onPostDeleted?.(posteoActual?._id ?? "");
          }}
          onPostReported={() => {
            setIsOptionsOpen(false);
            onClose();
            onPostReported?.(posteoActual?._id ?? "");
          }}
          onPostUpdated={handlePosteoActualizado} // ✅ Pasar callback
        />

        <ModalLikesUsuarios
          isOpen={isLikesModalOpen}
          onClose={() => setIsLikesModalOpen(false)}
          posteoId={posteoActual._id}
        />

        {toastComentario && (
          <ToastGlobal
            message={toastComentario.message}
            type={toastComentario.type}
            onClose={() => setToastComentario(null)}
          />
        )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ImageModal;