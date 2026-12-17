'use client';

import { useEffect, useId, useState, useRef } from "react";
import { FiSend, FiMessageCircle, FiSmile, FiX } from "react-icons/fi";
import { useComentarios } from "@/app/hooks/useComentarios";
import { comentarioSchema, MAX_TEXTO_COMENTARIO } from "@/lib/validaciones";
import ComentarioItem from "./ComentarioItem";
import ErrorComentarios from "./ErrorComentarios";
import styles from "../ui/posteos/ComentariosModal.module.css";
import perfil from "../ui/perfil/perfil.module.css";
import ToastGlobal from "./ToastGlobal";
import EmojiPicker from "./EmojiPicker";
import { insertEmojiAtCursor } from "@/app/lib/emoji";

interface ComentariosModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
  comentariosActivos?: boolean;
  posteoAutorId?: string;
}

export default function ComentariosModal({
  isOpen,
  onClose,
  postId,
  comentariosActivos,
  posteoAutorId,
}: ComentariosModalProps) {
  const {
    comentarios,
    loadingList,
    loadingMore,
    hasMore,
    errorCarga,
    fetchComentarios,
    cargarMasComentarios,
    agregarComentario,
    eliminarComentario,
  } = useComentarios(postId);

  const [texto, setTexto] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "danger" } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const hasFetched = useRef(false);
  const listaRef = useRef<HTMLDivElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    if (isOpen && !hasFetched.current) {
      hasFetched.current = true;
      fetchComentarios();
    }
    if (!isOpen) {
      hasFetched.current = false;
      setTexto("");
      setShowEmojiPicker(false);
    }
  }, [isOpen, fetchComentarios]);

  // Sin scroll del fondo y foco en el campo (o en «Cerrar» si no hay campo); al cerrar,
  // ambos vuelven a como estaban
  useEffect(() => {
    if (!isOpen) return;
    const focoPrevio = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (inputRef.current ?? botonCerrar.current)?.focus();
    return () => {
      document.body.style.overflow = overflowPrevio;
      focoPrevio?.focus();
    };
  }, [isOpen]);

  // Con el selector de emojis abierto, Escape cierra solo el selector
  useEffect(() => {
    if (!isOpen || showEmojiPicker) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [isOpen, showEmojiPicker, onClose]);

  const handleSend = async () => {
    const result = comentarioSchema.safeParse({ texto });
    if (!result.success) {
      setToast({
        message: result.error.issues[0]?.message || "Comentario inválido",
        type: "danger",
      });
      return;
    }

    setSending(true);
    const ok = await agregarComentario(result.data.texto);
    setSending(false);

    if (ok) {
      setTexto("");
      if (inputRef.current) inputRef.current.focus();
      // Orden cronológico: el comentario nuevo queda al final de la lista.
      requestAnimationFrame(() => {
        const el = listaRef.current;
        el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      });
    } else {
      setToast({ message: "Error al publicar comentario", type: "danger" });
    }
  };

  const handleEliminar = async (commentId: string) => {
    const ok = await eliminarComentario(commentId);
    if (!ok) {
      setToast({ message: "Error al eliminar comentario", type: "danger" });
    }
    return ok;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) return null;

  const desactivados = comentariosActivos === false;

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
          aria-labelledby={idTitulo}
        >
            <div className={`${perfil.modal_encabezado} d-flex align-items-center justify-content-between ps-3 pe-1 py-1`}>
              <h2 id={idTitulo} className={`${perfil.modal_titulo} d-flex align-items-center gap-2 mb-0`}>
                <FiMessageCircle size={18} aria-hidden="true" />
                Comentarios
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

            <div ref={listaRef} className={`${perfil.lista_cuerpo} ${styles.comentariosList} px-3 py-2`}>
              {loadingList ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-secondary" role="status" />
                </div>
              ) : desactivados ? (
                <p className="text-muted text-center py-4">
                  Los comentarios están desactivados
                </p>
              ) : errorCarga && comentarios.length === 0 ? (
                <ErrorComentarios mensaje={errorCarga} onReintentar={fetchComentarios} />
              ) : comentarios.length === 0 ? (
                <p className="text-muted text-center py-4">
                  No hay comentarios aún. Sé el primero en comentar.
                </p>
              ) : (
                <>
                  {comentarios.map((c) => (
                    <ComentarioItem
                      key={c._id}
                      comentario={c}
                      onDelete={handleEliminar}
                      posteoAutorId={posteoAutorId}
                    />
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
              )}
            </div>

            {!desactivados && (
              <>
                <div className={`${styles.comentariosInput} d-flex align-items-center ps-3 pe-1 py-2`}>
                  <textarea
                    ref={inputRef}
                    className="form-control border-0 shadow-none"
                    rows={1}
                    maxLength={MAX_TEXTO_COMENTARIO}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Escribe un comentario..."
                    aria-label="Escribe un comentario"
                    style={{ resize: "none" }}
                    disabled={sending}
                  />
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((v) => !v)}
                    className={styles.sendBtn}
                    aria-label="Abrir selector de emojis"
                    aria-expanded={showEmojiPicker}
                    data-abre-emojis
                  >
                    <FiSmile size={20} />
                  </button>
                  <button
                    onClick={handleSend}
                    disabled={sending || !texto.trim()}
                    className={styles.sendBtn}
                    aria-label="Enviar comentario"
                  >
                    {sending ? (
                      <span className="spinner-border spinner-border-sm" role="status" />
                    ) : (
                      <FiSend size={20} />
                    )}
                  </button>
                </div>
                {showEmojiPicker && (
                  <div className="px-3 pb-2 flex-shrink-0">
                    <EmojiPicker
                      open
                      onClose={() => setShowEmojiPicker(false)}
                      onSelect={(emoji) =>
                        insertEmojiAtCursor(emoji, inputRef.current, setTexto, MAX_TEXTO_COMENTARIO)
                      }
                    />
                  </div>
                )}
              </>
            )}
        </div>
      </div>

      {toast && (
        <ToastGlobal
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}
