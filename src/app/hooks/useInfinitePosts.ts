import { ApiResponsePaginado, Posteo } from "@/types/types";
import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiGet, getUserMessage } from "@/lib/apiClient";
import {
  guardarFeed,
  leerFeed,
  suscribirFeed,
  vieneDeCambioDePestana,
  vieneDeHistorialOPestana,
  type EstadoFeedGuardado,
} from "@/lib/cacheFeed";

interface OpcionesInfinitePosts {
  /**
   * Clave de la caché en memoria (`src/lib/cacheFeed.ts`). Con ella, al volver
   * con «Atrás» o al cambiar de pestaña se restauran los posteos y el scroll.
   * Solo para feeds que ocupan la página entera (usa el scroll de `window`).
   */
  claveCache?: string;
}

export function useInfinitePosts(initialUrl: string, { claveCache }: OpcionesInfinitePosts = {}) {
  const { fetchWithAuth, user } = useAuth();
  const uid = user?.uid;

  // Se decide una sola vez, al montar: se restaura solo al volver con el
  // historial o al cambiar de pestaña (un enlace a /inicio empieza de cero).
  const [restaurado] = useState<EstadoFeedGuardado | null>(() =>
    claveCache && uid && vieneDeHistorialOPestana() ? leerFeed(claveCache, uid) : null
  );

  const [posts, setPosts] = useState<Posteo[]>(() => restaurado?.posts ?? []);
  const [nextUrl, setNextUrl] = useState<string | null>(() =>
    restaurado ? restaurado.nextUrl : initialUrl
  );
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(() => restaurado?.finished ?? false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const observerRef = useRef<HTMLDivElement | null>(null);

  // Guard síncrono: `loading` (estado React) se actualiza async y el observer
  // no se desconecta hasta el re-render, así que un scroll rápido podía llamar
  // `fetchPosts` dos veces con el mismo `nextUrl` (página duplicada).
  const fetchingRef = useRef(false);

  const fetchPosts = useCallback(async () => {
    if (!nextUrl || loading || finished || fetchingRef.current) return;

    fetchingRef.current = true;
    setLoading(true);

    try {
      const data = await apiGet<ApiResponsePaginado<Posteo>>(fetchWithAuth, nextUrl);

      if (!data.data || data.data.length === 0) {
        setFinished(true);
        setNextUrl(null);
        return;
      }

      setPosts((prev) => [...prev, ...data.data]);
      setNextUrl(data.pagination.next);

      if (!data.pagination.next) setFinished(true);
    } catch (err) {
      const msg = getUserMessage(err, 'cargar_publicaciones');
      console.error(msg, err);
      setError(msg);
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  }, [nextUrl, loading, finished, fetchWithAuth]);

  // Función para actualizar follow
  const updateFollowState = useCallback((userId: string, newState: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post._idUsuario._id === userId
          ? { ...post, isFollowing: newState }
          : post
      )
    );
  }, []);

  // Función para actualizar favorito
  const updateFavoritoState = useCallback((postId: string, newState: boolean) => {
    setPosts((prev) =>
      prev.map((post) =>
        post._id === postId
          ? { ...post, isFavorito: newState }
          : post
      )
    );
  }, []);

  // Reemplaza un posteo completo en el feed tras su edición
  const updatePost = useCallback(
    (postId: string, posteoActualizado: Posteo) => {
      setPosts((prev) =>
        prev.map((post) => (post._id === postId ? posteoActualizado : post))
      );
    },
    []
  );

  // Remueve un posteo del feed (eliminación o reporte: queda oculto para el usuario)
  const removePost = useCallback(
    (postId: string) => {
      setPosts((prev) => prev.filter((post) => post._id !== postId));
    },
    []
  );

  // Cambios hechos fuera de este feed (like en el detalle, comentario, edición…)
  useEffect(() => {
    if (!claveCache) return;
    return suscribirFeed((cambio, postId) => {
      setPosts((prev) =>
        prev.some((p) => p._id === postId)
          ? prev.flatMap((p) => {
              if (p._id !== postId) return [p];
              const nuevo = cambio(p);
              return nuevo ? [nuevo] : [];
            })
          : prev
      );
    });
  }, [claveCache]);

  // Valores al día para guardarlos al desmontar
  const estadoRef = useRef({ posts, nextUrl, finished });
  useEffect(() => {
    estadoRef.current = { posts, nextUrl, finished };
  }, [posts, nextUrl, finished]);
  const scrollRef = useRef(0);

  // Layout effect: su limpieza corre antes de que Next lleve la página nueva
  // arriba, así que se guarda el scroll real y no un 0.
  useLayoutEffect(() => {
    if (!claveCache || !uid) return;

    // `instant`: Bootstrap pone `scroll-behavior: smooth` y si no, se vería
    // el feed recorrerse desde arriba durante casi un segundo.
    if (restaurado) window.scrollTo({ top: restaurado.scrollY, behavior: "instant" });
    else if (vieneDeCambioDePestana()) window.scrollTo({ top: 0, behavior: "instant" });

    scrollRef.current = window.scrollY;
    const alDesplazar = () => {
      scrollRef.current = window.scrollY;
    };
    window.addEventListener("scroll", alDesplazar, { passive: true });

    return () => {
      window.removeEventListener("scroll", alDesplazar);
      guardarFeed(claveCache, { uid, ...estadoRef.current, scrollY: scrollRef.current });
    };
    // Solo al montar y desmontar: `restaurado` no cambia después del montaje
  }, [claveCache, uid]);

  // Intersection Observer para scroll infinito
  useEffect(() => {
    if (loading || finished) return;
    const currentRef = observerRef.current;
    if (!currentRef) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchPosts();
        }
      },
      {
        rootMargin: "200px",
        threshold: 0.1,
      }
    );

    observer.observe(currentRef);

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [fetchPosts, loading, finished]);

  return {
    posts,
    loading,
    observerRef,
    finished,
    error,
    clearError,
    updateFollowState,
    updateFavoritoState,
    updatePost,
    removePost,
  };
}