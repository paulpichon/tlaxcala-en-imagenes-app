// FUFUFU
"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import perfil from "../../ui/perfil/perfil.module.css";
import Image from "next/image";
import ImageModal from "./ImageModal";
import {
  Posteo,
  ApiResponse,
  ApiResponsePaginado,
  PublicacionesUsuarioProps,
} from "@/types/types";
import { useAuth } from "@/context/AuthContext";
import { gridLoader } from "@/lib/cloudinary/cloudinaryLoader";
import ToastGlobal from "../ToastGlobal";
import { apiGet, isNotFound, getUserMessage } from "@/lib/apiClient";
import { MENSAJE_REPORTE_EXITOSO } from "@/lib/validaciones";
import { FiCamera, FiEyeOff } from "react-icons/fi";

type NextResponse = string | { url?: string } | null | undefined;

export default function PublicacionesUsuarioGrid({
  usuarioId,
  refreshTrigger,
  onPostCountChange,
  onPostRemoved,
  insigniasAutor
}: PublicacionesUsuarioProps) {
  const { fetchWithAuth } = useAuth();
  const [posteos, setPosteos] = useState<Posteo[]>([]);
  const [nextUrl, setNextUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const observerRef = useRef<HTMLDivElement | null>(null);
  const isFirstLoad = useRef(true);
  const fetchedPages = useRef<Set<string>>(new Set());

  const [selectedImage, setSelectedImage] = useState<Posteo | null>(null);
  const [isFirstModalOpen, setIsFirstModalOpen] = useState(false);
  // Miniatura cuyo detalle se está pidiendo (muestra el velo y bloquea otros toques)
  const [openingPostId, setOpeningPostId] = useState<string | null>(null);
  // true si ya se cargó una segunda página. fetchedPages no sirve: no registra la última.
  const [haPaginado, setHaPaginado] = useState(false);

  // 🧁 Toast Global
  const [toast, setToast] = useState<{ message: string; type?: "success" | "danger" | "creacion" } | null>(null);

  // 🧠 Normaliza el next devuelto por el backend
  const normalizarNext = (next: NextResponse): string | null => {
    if (!next) return null;
    if (typeof next === "string" && next.trim() !== "") return next;
    if (typeof next === "object" && next.url) return next.url;
    return null;
  };

  // 📦 Función para obtener posteos
  const fetchPosteos = useCallback(
    async (url?: string | null) => {
      if (!usuarioId) return;

      // Solo bloqueamos si es un next ya conocido o vacío
      if (url !== undefined && (url === null || url === "" || fetchedPages.current.has(url))) {
        setNextUrl(null);
        return;
      }

      const isInitialLoad = isFirstLoad.current && !url;

      if (isInitialLoad) setLoading(true);
      else if (!url) setRefreshing(true);
      else setLoadingMore(true);

      try {
        const endpoint =
          url || `/api/posteos/usuario/${usuarioId}`;

        const data = await apiGet<ApiResponsePaginado<Posteo>>(
          fetchWithAuth,
          endpoint
        );
        const nuevosPosteos = data.data || [];
        if (url) setHaPaginado(true);

        if (nuevosPosteos.length === 0) {
          setNextUrl(null);
          return;
        }
    
        setPosteos((prev) => {
          const combinados = url ? [...prev, ...nuevosPosteos] : nuevosPosteos;
          const unicos = combinados.filter(
            (post: Posteo, index: number, self: Posteo[]) =>
              index === self.findIndex((p: Posteo) => p._id === post._id)
          );
          return unicos;
        });

        const siguiente = normalizarNext(data.pagination.next);

        if (!siguiente) {
          setNextUrl(null);
        } else {
          setNextUrl(siguiente);
          if (url) fetchedPages.current.add(url);
        }

        if (!url) {
          onPostCountChange?.(data.pagination.total);
        }

        if (isFirstLoad.current) isFirstLoad.current = false;
      } catch (err) {
        const msg = getUserMessage(err, 'cargar_publicaciones');
        console.error(msg, err);
        if (isNotFound(err)) {
          setToast({ message: "El usuario no fue encontrado", type: "danger" });
        } else {
          setToast({ message: msg, type: "danger" });
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [usuarioId, fetchWithAuth]
  );

  // 🧩 Carga inicial
  useEffect(() => {
    fetchedPages.current.clear();
    setPosteos([]);
    setNextUrl(null);
    setHaPaginado(false);
    isFirstLoad.current = true;
    fetchPosteos();
  }, [usuarioId, refreshTrigger, fetchPosteos]);

  // 📜 Scroll infinito
  useEffect(() => {
    if (!nextUrl || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !loadingMore && nextUrl) {
          if (!fetchedPages.current.has(nextUrl)) {
            fetchPosteos(nextUrl);
          }
        }
      },
      { rootMargin: "200px", threshold: 0.1 }
    );

    const currentRef = observerRef.current;
    if (currentRef) observer.observe(currentRef);

    return () => {
      if (currentRef) observer.unobserve(currentRef);
      observer.disconnect();
    };
  }, [nextUrl, loadingMore, fetchPosteos]);

  // 🖼 Modal abrir detalle
  const openFirstModal = async (posteo: Posteo) => {
    if (openingPostId) return;
    setOpeningPostId(posteo._id);
    try {
      const data = await apiGet<ApiResponse<{ posteo: Posteo; isFollowing: boolean; isFavorito: boolean }>>(
        fetchWithAuth,
        `/api/posteos/post/${posteo._id}`
      );
      setSelectedImage({
        ...data.data.posteo,
        isFollowing: data.data.isFollowing,
        isFavorito: data.data.isFavorito,
      });
      setIsFirstModalOpen(true);
    } catch (err) {
      const msg = getUserMessage(err, 'cargar_publicaciones');
      console.error(msg, err);
      if (isNotFound(err)) {
        setToast({ message: "La publicación ya no está disponible", type: "danger" });
      } else {
        setToast({ message: msg, type: "danger" });
      }
    } finally {
      setOpeningPostId(null);
    }
  };

  // 🗑️🚩 Remover post del grid (eliminación o reporte) con su mensaje de confirmación
  const removerPosteoDelGrid = (postId: string, mensaje: string) => {
    setPosteos((prev) => prev.filter((p) => p._id !== postId));
    onPostRemoved?.();
    setIsFirstModalOpen(false);
    setSelectedImage(null);
    setToast({ message: mensaje, type: "success" });
  };

  const handlePostDeleted = (postId: string) =>
    removerPosteoDelGrid(postId, "Publicación eliminada correctamente");

  const handlePostReported = (postId: string) =>
    removerPosteoDelGrid(postId, MENSAJE_REPORTE_EXITOSO);

  // ✏️ Actualizar post del grid tras su edición (vía ImageModal → onPostUpdated)
  const handlePostUpdated = (posteoEditado: Posteo) => {
    setPosteos((prev) =>
      prev.map((p) => (p._id === posteoEditado._id ? posteoEditado : p))
    );
    // Sincronizar también el snapshot abierto para no reabrir con datos viejos
    setSelectedImage((prevSel) =>
      prevSel && prevSel._id === posteoEditado._id ? posteoEditado : prevSel
    );
  };

  // 🌀 Estado inicial
  if (loading && posteos.length === 0) {
    return <p className="text-center mt-3">Cargando publicaciones...</p>;
  }

  return (
    <>
      {refreshing && (
        <div className="text-center py-2">
          <div className="spinner-border spinner-border-sm" style={{ color: "var(--tlx-beige)" }} role="status" />
          <small className="text-muted ms-2">Actualizando publicaciones...</small>
        </div>
      )}

      {/* Sin publicaciones (aquí, y no en un return aparte, para que el toast sí se vea) */}
      {posteos.length === 0 && !nextUrl && (
        <div className="text-center py-5" style={{ color: "var(--tlx-texto-secundario)" }}>
          <FiCamera size={40} aria-hidden="true" />
          <p className="mt-3 mb-0">Este usuario aún no tiene publicaciones</p>
        </div>
      )}

      {/* 🧩 Grid de publicaciones */}
      <div
        className={perfil.grid_publicaciones}
        style={{ opacity: refreshing ? 0.6 : 1, transition: "opacity 0.3s" }}
      >
        {posteos.map((posteo, index) => (
          <button
            key={posteo._id}
            type="button"
            className={perfil.celda_publicacion}
            onClick={() => openFirstModal(posteo)}
            aria-busy={openingPostId === posteo._id}
          >
            <Image
              src={posteo.public_id}
              loader={gridLoader}
              alt={posteo.texto ? `Ver publicación: ${posteo.texto}` : "Ver publicación"}
              width={200}
              height={200}
              sizes="(max-width: 767px) 33vw, 200px"
              className={perfil.imagen_grid_perfil_usuario}
              priority={index < 6}
            />
            {posteo.ocultoPorModeracion && (
              <span
                className={perfil.badge_en_revision}
                aria-label="Publicación en revisión"
              >
                <FiEyeOff size={12} /> En revisión
              </span>
            )}
            {openingPostId === posteo._id && (
              <span className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-body bg-opacity-75">
                <span
                  className="spinner-border spinner-border-sm"
                  style={{ color: "var(--tlx-cafe-enlace)" }}
                  role="status"
                  aria-label="Abriendo publicación"
                />
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Scroll infinito */}
      {nextUrl ? (
        <div ref={observerRef} className="text-center my-3">
          {loadingMore && (
            <>
              <div className="spinner-border" style={{ color: "var(--tlx-beige)" }} role="status" />
              <p className="text-muted mt-2">Cargando más publicaciones...</p>
            </>
          )}
        </div>
      ) : (
        haPaginado && posteos.length > 0 && (
          <p className="text-center text-muted mt-3">
            No hay más publicaciones para mostrar.
          </p>
        )
      )}

      {/* Modal de imagen */}
      <ImageModal
        key={selectedImage?._id || "no-image"}
        isOpen={isFirstModalOpen}
        selectedImage={selectedImage}
        onClose={() => setIsFirstModalOpen(false)}
        onPostDeleted={handlePostDeleted}
        onPostReported={handlePostReported}
        onPostUpdated={handlePostUpdated}
        insigniasAutor={insigniasAutor}
      />

      {/* ✅ Toast visual global */}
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
