'use client';

import { Fragment, useState, useEffect } from "react";
import { useInfinitePosts } from "@/app/hooks/useInfinitePosts";
import { FiInbox } from "react-icons/fi";
import Spinner from "../spinner";
import PosteoCard from "../PosteoCard";
import SugerenciasSeguir from "./SugerenciasSeguir";
import EstadoVacioSiguiendo from "./EstadoVacioSiguiendo";
import ToastGlobal from "../ToastGlobal";
import { Posteo } from "@/types/types";
import { MENSAJE_REPORTE_EXITOSO } from "@/lib/validaciones";

// «A quién seguir» va después de este número de posteos (o al final si hay menos)
const POSTEOS_ANTES_DE_SUGERENCIAS = 3;

export type VistaFeed = "todos" | "siguiendo";

/**
 * Feed infinito de `/inicio`. Con `vista="siguiendo"` pide solo las cuentas
 * seguidas (`?siguiendo=true`); después sigue `pagination.next` tal cual, que ya
 * conserva el filtro. Quien lo usa lo remonta con una `key` al cambiar de vista.
 *
 * Al dejar de seguir a alguien desde «Siguiendo», sus posteos se quedan hasta
 * recargar (decisión de la Fase 2): quitarlos movería el feed bajo el dedo.
 */
export default function PublicacionUsuario({
  vista = "todos",
  onRecargar,
}: {
  vista?: VistaFeed;
  /** Remonta el feed (lo usa el estado vacío de «Siguiendo» tras seguir a alguien). */
  onRecargar?: () => void;
}) {
  const esSiguiendo = vista === "siguiendo";
  const {
    posts,
    loading,
    observerRef,
    finished,
    error,
    clearError,
    updatePost,
    removePost,
  } = useInfinitePosts(
    `${process.env.NEXT_PUBLIC_API_URL}/api/posteos${esSiguiendo ? "?siguiendo=true" : ""}`,
    // Al volver de una publicación o de la otra pestaña, mismo punto del scroll
    { claveCache: `inicio:${vista}` },
  );

  const [toast, setToast] = useState<{ message: string; type?: "success" | "danger" | "creacion" } | null>(null);

  // 🚩 Toast post-navegación: al reportar desde /posteo/[id] se redirige aquí
  useEffect(() => {
    const flag = sessionStorage.getItem("reporteExitoso");
    if (flag) {
      sessionStorage.removeItem("reporteExitoso");
      setToast({ message: MENSAJE_REPORTE_EXITOSO, type: "success" });
    }
  }, []);

  const handlePostUpdated = (posteoEditado: Posteo) =>
    updatePost(posteoEditado._id, posteoEditado);

  const handlePostDeleted = (postId: string) => {
    removePost(postId);
    setToast({ message: "Publicación eliminada correctamente", type: "success" });
  };

  const handlePostReported = (postId: string) => {
    removePost(postId);
    setToast({ message: MENSAJE_REPORTE_EXITOSO, type: "success" });
  };

  // Loading inicial
  if (loading && posts.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <Spinner />
      </div>
    );
  }

  // «Siguiendo» vacío: no sigue a nadie o sus cuentas no tienen posteos visibles
  if (esSiguiendo && !loading && posts.length === 0 && finished) {
    return <EstadoVacioSiguiendo onRecargar={onRecargar ?? (() => window.location.reload())} />;
  }

  // No hay posts en toda la BD
  if (!loading && posts.length === 0 && finished) {
    return (
      <div className="text-center mt-5 p-4">
        <div className="mb-3" style={{ color: "var(--tlx-beige)" }}>
          <FiInbox size={40} aria-hidden="true" />
        </div>
        <h4 className="mb-2" style={{ fontSize: "var(--tlx-letra-lg)", fontWeight: 600 }}>No hay publicaciones para mostrar</h4>
        <p className="text-muted">
          Las publicaciones aparecerán aquí cuando estén disponibles.
        </p>
      </div>
    );
  }

  // En «Siguiendo» no va «A quién seguir» a mitad del feed (solo en el estado vacío)
  const indiceSugerencias = esSiguiendo
    ? -1
    : Math.min(POSTEOS_ANTES_DE_SUGERENCIAS, posts.length) - 1;

  return (
    <>
      {error && (
        <div className="alert alert-danger mx-3 mt-3" role="alert">
          {error}
          <button
            type="button"
            className="btn btn-sm btn-outline-dark ms-3"
            onClick={clearError}
          >
            Cerrar
          </button>
        </div>
      )}
      {posts.map((post, indice) => (
        <Fragment key={post._id}>
          <PosteoCard
            post={post}
            onPostUpdated={handlePostUpdated}
            onPostDeleted={handlePostDeleted}
            onPostReported={handlePostReported}
          />
          {indice === indiceSugerencias && <SugerenciasSeguir />}
        </Fragment>
      ))}
      <div ref={observerRef} />
      {loading && !finished && <div className="d-flex justify-content-center align-items-center mb-5 pb-5"><Spinner /></div>}
      {finished && posts.length > 0 && (
        <p className="text-center mt-3 mb-5 pb-5 text-muted">
          No hay más publicaciones
        </p>
      )}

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