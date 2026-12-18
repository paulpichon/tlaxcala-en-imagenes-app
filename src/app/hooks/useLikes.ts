import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiPost, getUserMessage } from "@/lib/apiClient";
import { actualizarPosteoEnFeeds } from "@/lib/cacheFeed";

type LikeState = {
  count: number;
  hasLiked: boolean;
};

export function useLikes(
  postId: string,
  initialCount?: number,
  initialHasLiked?: boolean
) {
  const { fetchWithAuth } = useAuth();
  const [likeState, setLikeState] = useState<LikeState>({
    count: initialCount ?? 0,
    hasLiked: initialHasLiked ?? false,
  });
  const [loading, setLoading] = useState(false);

  const toggleLike = async () => {
    if (loading) return;
    setLoading(true);
    try {
      // El backend alterna el like y solo responde `msg` («Like añadido» /
      // «Like eliminado»), sin estado ni conteo: decidir por ese texto es
      // comparar una cadena no contractual. Un 200 significa que el toggle se
      // aplicó, así que se invierte el estado local (ver `docs/api/likes.md`).
      await apiPost<unknown>(fetchWithAuth, `/api/likes/${postId}/like`);
      // `loading` impide un segundo toque, así que `likeState` está al día
      const siguiente = likeState.hasLiked
        ? { count: Math.max(likeState.count - 1, 0), hasLiked: false }
        : { count: likeState.count + 1, hasLiked: true };
      setLikeState(siguiente);
      // El feed de /inicio guardado debe verlo al volver (like en el detalle o el perfil)
      actualizarPosteoEnFeeds(postId, { likesCount: siguiente.count, hasLiked: siguiente.hasLiked });
    } catch (err) {
      const msg = getUserMessage(err, 'like');
      console.error(msg, err);
    } finally {
      setLoading(false);
    }
  };

  return { likeState, toggleLike, loading };
}
