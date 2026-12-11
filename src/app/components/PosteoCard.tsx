"use client";

import Image from "next/image";
import Link from "next/link";
import { FiMoreHorizontal, FiMessageCircle, FiEyeOff } from "react-icons/fi";
import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import LikeButton from "./LikeButton";
import ModalOpcionesPublicacion from "./ModalOpcionesPublicacion";
import ModalLikesUsuarios from "./ModalLikesUsuarios";
import { Posteo, LikeUsuario, PosteoCardProps, ApiResponse } from "@/types/types";
import { useAuth } from "@/context/AuthContext";
import { apiGet, isNotFound, getUserMessage } from "@/lib/apiClient";
import posteoCard from "../ui/posteos/PosteoCard.module.css";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarPerfilLoader, feedLoader, detalleLoader } from "@/lib/cloudinary/cloudinaryLoader";
import { formatearEtiquetaUbicacion } from "@/lib/etiquetaUbicacion";
import ComentariosModal from "./ComentariosModal";
import ComentariosSection from "./posteo/ComentariosSection";
import TextoConEnlaces from "./TextoConEnlaces";
import InsigniaFundadorUsuario from "./fundadores/InsigniaFundadorUsuario";
import FollowButton from "./FollowButton";
import { useFollow } from "@/context/FollowContext";



export default function PosteoCard({ post, isDetail = false, showUserUrl = false, onPostUpdated, onPostDeleted, onPostReported }: PosteoCardProps) {
  const { fetchWithAuth, user } = useAuth();
  const router = useRouter();
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isLikesOpen, setIsLikesOpen] = useState(false);
  const [likesUsuarios, setLikesUsuarios] = useState<LikeUsuario[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [posteoActual, setPosteoActual] = useState<Posteo>(post);

  const [showComments, setShowComments] = useState(false);

  const isPublicView = !user;

  // «Seguir» a la vista solo si no se seguía al autor al cargar (tras tocarlo queda
  // «Siguiendo») o si se dejó de seguir en esta sesión. Para dejar de seguir a los
  // demás está el menú de opciones.
  const { isFollowingMap } = useFollow();
  const autorId = posteoActual._idUsuario._id;
  const mostrarSeguir =
    !isPublicView &&
    user.uid !== autorId &&
    (!posteoActual.isFollowing || isFollowingMap[autorId] === false);

  const openLikesModal = async () => {
    if (!user) return;
    try {
      const data = await apiGet<ApiResponse<{ likes_usuarios_posteo: LikeUsuario[] }>>(
        fetchWithAuth,
        `/api/likes/${posteoActual._id}/likes/usuarios`
      );
      setLikesUsuarios(data.data.likes_usuarios_posteo ?? []);
      setIsLikesOpen(true);
    } catch (err) {
      if (isNotFound(err)) {
        console.warn("El posteo no existe al cargar usuarios de likes");
      } else {
        const msg = getUserMessage(err, 'like');
        console.error(msg, err);
      }
    }
  };

  const closeLikesModal = () => setIsLikesOpen(false);
  const openOptions = () => setIsOptionsOpen(true);
  const closeOptions = () => setIsOptionsOpen(false);

  const textoUbicacion = formatearEtiquetaUbicacion(posteoActual.ubicacion);

  const handlePostDeleted = () => {
    closeOptions();
    onPostDeleted?.(posteoActual._id);
    if (isDetail && user) {
      router.push(`/${user.url}`);
    }
  };

  const handlePostReported = (postId: string) => {
    closeOptions();
    onPostReported?.(postId);
    if (isDetail && user) {
      // El toast del modal se pierde al navegar; se persiste un flag en
      // sessionStorage para que la página destino (feed) muestre la confirmación.
      sessionStorage.setItem("reporteExitoso", "true");
      router.push(`/inicio`);
    }
  };

  const handlePostUpdated = (posteoEditado: Posteo) => {
    setPosteoActual(posteoEditado);
    // Propaga la edición a la lista contenedora (feed, grid, etc.) si se registró
    onPostUpdated?.(posteoEditado);
  };

  const fechaFormateada = new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(posteoActual.fecha_creacion));

  const postImageLoader = isDetail ? detalleLoader : feedLoader;

  // Total autoritativo del backend (feed y perfil ya lo envían); el fallback a
  // comentariosCount protege la vista pública y endpoints que aún no lo envían.
  // Nada de pedir /count por tarjeta: era la causa del 429 READ_BLOCKED.
  const displayedCommentsCount = posteoActual.totalComentarios
    ?? posteoActual.comentariosCount
    ?? 0;

  const displayedLikesCount = posteoActual.likesCount ?? 0;

  return (
    <>
      <div
        className={`card shadow-sm mb-4 border-0 rounded-3 overflow-hidden ${
          isDetail ? posteoCard.detalleCard : ""
        }`}
      >
        {/* Header */}
        <div className="card-header bg-light d-flex align-items-center border-0">
          <Link 
            className="flex-shrink-0"
            href={`/${posteoActual._idUsuario.url}`}
            aria-label={`Perfil de ${posteoActual._idUsuario.url}`}
            >
            <Image
              src={obtenerImagenPerfilUsuario(posteoActual._idUsuario)}
              loader={avatarPerfilLoader}
              alt={`Foto de perfil de @${posteoActual._idUsuario.url}`}
              width={40}
              height={40}
              className="rounded-circle me-2 border"
            />
          </Link>

          <div className="d-flex flex-column me-2" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
          <div className="d-flex align-items-center gap-1">
            <Link
              className="text-dark text-decoration-none fw-bold"
              href={`/${posteoActual._idUsuario.url}`}
              aria-label={`Perfil de ${posteoActual._idUsuario.url}`}
            >
              {posteoActual._idUsuario.url}
            </Link>
            {/* F2: insignia del autor (fuera del Link: es un botón) */}
            <InsigniaFundadorUsuario insignias={posteoActual._idUsuario.insignias} compacta tamano={18} />
          </div>
          {showUserUrl && (
            <Link  
                className="text-dark text-decoration-none fw-bold"
                href={`/${posteoActual._idUsuario.url}`}
                aria-label={`Perfil de ${posteoActual._idUsuario.url}`}
              >
              <span className="fw-normal small text-muted">
                {posteoActual._idUsuario.nombre_completo.nombre}{" "}
                {posteoActual._idUsuario.nombre_completo.apellido}
              </span>
            </Link>
          )}

          {textoUbicacion && (
            <span className="text-muted small d-flex align-items-center">
              {textoUbicacion}
            </span>
          )}
        </div>


          {mostrarSeguir && (
            <FollowButton
              userId={autorId}
              initialFollowing={posteoActual.isFollowing ?? false}
              nombreUsuario={posteoActual._idUsuario.url}
              className="ms-auto"
              compacto
            />
          )}

          <button
            type="button"
            className={`btn btn-sm flex-shrink-0 ${mostrarSeguir ? "" : "ms-auto"}`}
            aria-label="Opciones de la publicación"
            onClick={openOptions}
          >
            <FiMoreHorizontal size={18} />
          </button>
        </div>

        {/* ⚠️ Aviso de posteo oculto por moderación (solo el autor llega aquí por link directo) */}
        {isDetail && posteoActual.ocultoPorModeracion && (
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
            <span>Tu publicación está en revisión y solo tú puedes verla.</span>
          </div>
        )}

        {/* Imagen del post */}
        {isDetail ? (
          <div
            className="d-flex justify-content-center align-items-center bg-black"
            style={{ backgroundColor: "black", maxHeight: "90vh", overflow: "hidden" }}
          >
            <Image
              src={posteoActual.public_id}
              loader={postImageLoader}
              alt={`Fotografía por @${posteoActual._idUsuario.url}, texto: ${posteoActual.texto || "Imagen del post"}`}
              fill={false}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 600px"
              width={1080}
              height={1080}
              loading="eager"
              className={`${posteoCard.detalleImagen} ${loaded ? posteoCard.fadeIn : posteoCard.hidden}`}
              priority
              onLoad={() => setLoaded(true)}
            />
          </div>
        ) : (
          <Link
            href={`/posteo/${posteoActual._id}`}
            className="ratio ratio-1x1 d-block"
            style={{ "--bs-aspect-ratio": "125%" } as CSSProperties}
            aria-label="Ver publicación completa"
          >
            <Image
              src={posteoActual.public_id}
              loader={postImageLoader}
              alt={`Fotografía por @${posteoActual._idUsuario.url}, texto: ${posteoActual.texto || "Imagen del post"}`}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 600px"
              loading="eager"
              className={`object-fit-cover ${loaded ? posteoCard.fadeIn : posteoCard.hidden}`}
              onLoad={() => setLoaded(true)}
            />
          </Link>
        )}

        {/* Body */}
        <div className="card-body bg-light">
          <div className="d-flex align-items-center gap-3 mb-2">
            <LikeButton
              postId={posteoActual._id}
              likesCount={posteoActual.likesCount}
              hasLiked={posteoActual.hasLiked}
              onOpenLikesModal={isPublicView ? undefined : openLikesModal}
              readOnly={isPublicView}
            />

            <button
              onClick={() => !isPublicView && setShowComments(true)}
              className="like-button"
              aria-label="Comentar"
              disabled={isPublicView || posteoActual.comentariosActivos === false}
            >
              <FiMessageCircle
                size={24}
                color={
                  isPublicView || posteoActual.comentariosActivos === false
                    ? "#ccc"
                    : "black"
                }
              />
            </button>
            <span
              className={`small ${posteoActual.comentariosActivos === false ? "text-muted" : ""}`}
              style={{ cursor: isPublicView ? "default" : "pointer" }}
              onClick={() => !isPublicView && posteoActual.comentariosActivos !== false && setShowComments(true)}
            >
              {posteoActual.comentariosActivos === false
                ? "Comentarios desactivados"
                : `${displayedCommentsCount} ${displayedCommentsCount === 1 ? "comentario" : "comentarios"}`}
            </span>
          </div>

          <p className="mb-1">
            <Link
              className="link_perfil_usuario text-dark text-decoration-none"
              href={`/${posteoActual._idUsuario.url}`}
              aria-label={`Perfil de ${posteoActual._idUsuario.url}`}
            >
              <strong className="me-1">
                { posteoActual._idUsuario.url }
              </strong>
            </Link>
            <TextoConEnlaces texto={posteoActual.texto} />
          </p>
          <p className="text-muted small mb-0">{fechaFormateada}</p>
        </div>
      </div>

      {/* Modales */}
      <ModalOpcionesPublicacion
        isOpen={isOptionsOpen}
        selectedImage={posteoActual}
        onClose={closeOptions}
        onPostDeleted={handlePostDeleted}
        onPostUpdated={handlePostUpdated}
        onPostReported={handlePostReported}
      />

      {!isPublicView && (
        <ModalLikesUsuarios
          isOpen={isLikesOpen}
          onClose={closeLikesModal}
          usuarios={likesUsuarios}
        />
      )}

      {!isDetail && !isPublicView && (
        <ComentariosModal
          isOpen={showComments}
          onClose={() => setShowComments(false)}
          postId={posteoActual._id}
          comentariosActivos={posteoActual.comentariosActivos}
          posteoAutorId={posteoActual._idUsuario._id}
        />
      )}

      {isDetail && !isPublicView && (
        <ComentariosSection
          postId={posteoActual._id}
          comentariosActivos={posteoActual.comentariosActivos}
          posteoAutorId={posteoActual._idUsuario._id}
        />
      )}
    </>
  );
}
