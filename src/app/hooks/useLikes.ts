import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiPost, getUserMessage } from "@/lib/apiClient";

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
      setLikeState((prev) =>
        prev.hasLiked
          ? { count: Math.max(prev.count - 1, 0), hasLiked: false }
          : { count: prev.count + 1, hasLiked: true }
      );
    } catch (err) {
      const msg = getUserMessage(err, 'like');
      console.error(msg, err);
    } finally {
      setLoading(false);
    }
  };

  return { likeState, toggleLike, loading };
}
