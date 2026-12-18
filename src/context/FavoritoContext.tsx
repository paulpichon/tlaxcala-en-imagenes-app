"use client";

import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiPost, apiDelete, ApiErrorCode, getUserMessage, isApiErrorCode, isNotFound } from "@/lib/apiClient";
import ToastGlobal from "@/app/components/ToastGlobal";
import { actualizarPosteoEnFeeds } from "@/lib/cacheFeed";

interface FavoritoContextType {
  favoritosMap: Record<string, boolean>;
  loadingMap: Record<string, boolean>;
  /** Devuelve si quedó como favorito, o `null` si el cambio no se guardó (el provider ya avisa). */
  toggleFavorito: (
    posteoId: string,
    autorId: string,
    initialFavorito?: boolean
  ) => Promise<boolean | null>;
}

const FavoritoContext = createContext<FavoritoContextType | undefined>(
  undefined
);

export function FavoritoProvider({ children }: { children: ReactNode }) {
  const { fetchWithAuth } = useAuth();

  const [favoritosMap, setFavoritosMap] = useState<Record<string, boolean>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});

  const [error, setError] = useState<string | null>(null);
  const cerrarError = useCallback(() => setError(null), []);

  const toggleFavorito = async (
    posteoId: string,
    autorId: string,
    initialFavorito?: boolean
  ) => {
    if (!posteoId) return null;

    const nuevo = !(favoritosMap[posteoId] ?? initialFavorito ?? false);

    setLoadingMap((prev) => ({ ...prev, [posteoId]: true }));

    try {
      if (nuevo) {
        await apiPost(fetchWithAuth, `/api/favoritos/${posteoId}`, { autorId });
      } else {
        await apiDelete(fetchWithAuth, `/api/favoritos/${posteoId}`);
      }
    } catch (err) {
      // 409 al guardar = ya era favorito; 404 al quitar = ya no lo era
      const yaEstaba = nuevo ? isApiErrorCode(err, ApiErrorCode.CONFLICT) : isNotFound(err);
      if (!yaEstaba) {
        const msg = getUserMessage(err, "favorito");
        console.error(msg, err);
        setError(msg);
        return null;
      }
    } finally {
      setLoadingMap((prev) => ({ ...prev, [posteoId]: false }));
    }

    setFavoritosMap((prev) => ({ ...prev, [posteoId]: nuevo }));
    // Este provider vive en cada layout: el feed de /inicio guardado no ve su mapa
    actualizarPosteoEnFeeds(posteoId, { isFavorito: nuevo });
    return nuevo;
  };

  return (
    <FavoritoContext.Provider
      value={{ favoritosMap, loadingMap, toggleFavorito }}
    >
      {children}
      {error && <ToastGlobal message={error} type="danger" onClose={cerrarError} />}
    </FavoritoContext.Provider>
  );
}

export function useFavorito() {
  const context = useContext(FavoritoContext);
  if (!context) {
    throw new Error("useFavorito debe usarse dentro de un FavoritoProvider");
  }
  return context;
}
