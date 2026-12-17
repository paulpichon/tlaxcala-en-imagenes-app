'use client';

import { useLikes } from "@/app/hooks/useLikes";
import { LikeButtonProps } from "@/types/types";
import { FiHeart } from "react-icons/fi";
import estilos from "@/app/ui/posteos/Interacciones.module.css";

export default function LikeButton({ postId, likesCount, hasLiked, onOpenLikesModal, readOnly = false }: LikeButtonProps) {
  const { likeState, toggleLike, loading } = useLikes(postId, likesCount, hasLiked);

  return (
    <div className="d-flex align-items-center flex-shrink-0">
      <button
        type="button"
        onClick={toggleLike}
        disabled={loading || readOnly}
        className={`${estilos.control} ${estilos.corazon} ${likeState.hasLiked ? estilos.con_like : ""}`}
        aria-label="Me gusta"
        aria-pressed={likeState.hasLiked}
      >
        {loading ? (
          <span className="spinner-border spinner-border-sm" role="status" />
        ) : (
          <FiHeart size={24} aria-hidden="true" />
        )}
      </button>

      {/* Abre la lista de personas; sin «Me gusta» no hay nada que mostrar */}
      <button
        type="button"
        className={`${estilos.control} ${estilos.numero}`}
        onClick={onOpenLikesModal}
        disabled={readOnly || !onOpenLikesModal || likeState.count === 0}
      >
        <span>
          <strong>{likeState.count}</strong> Me gusta
        </span>
      </button>
    </div>
  );
}
