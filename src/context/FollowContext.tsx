"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiPost, apiDelete, isNotFound, getUserMessage } from "@/lib/apiClient";
import ToastGlobal from "@/app/components/ToastGlobal";

interface FollowContextType {
  isFollowingMap: Record<string, boolean>;
  loadingMap: Record<string, boolean>;
  /** Devuelve `true` si el cambio se guardó en el backend. */
  toggleFollow: (userId: string, initialFollowing?: boolean) => Promise<boolean>;
}

const FollowContext = createContext<FollowContextType | undefined>(undefined);

export function FollowProvider({ children }: { children: ReactNode }) {
  const { fetchWithAuth, user } = useAuth();

  const [isFollowingMap, setIsFollowingMap] = useState<Record<string, boolean>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});

  const [error, setError] = useState<string | null>(null);
  const cerrarError = useCallback(() => setError(null), []);

  // El provider vive en el layout raíz y sobrevive al cierre de sesión: sin esto,
  // otra cuenta en la misma pestaña heredaría a quién seguía la anterior.
  useEffect(() => {
    setIsFollowingMap({});
  }, [user?.uid]);

  const toggleFollow = async (userId: string, initialFollowing?: boolean) => {
    if (!userId) return false;

    setLoadingMap((prev) => ({ ...prev, [userId]: true }));

    try {
      const current = isFollowingMap[userId] ?? initialFollowing ?? false;

      if (current) {
        await apiDelete(fetchWithAuth, `/api/followers/unfollow/${userId}`);
      } else {
        await apiPost(fetchWithAuth, `/api/followers/follow/${userId}`);
      }

      setIsFollowingMap((prev) => ({
        ...prev,
        [userId]: !current,
      }));
      return true;
    } catch (err) {
      if (isNotFound(err)) {
        console.warn("El usuario no existe:", userId);
      } else {
        console.error("Error al actualizar el seguimiento:", err);
      }
      setError(getUserMessage(err, 'follow'));
      return false;
    } finally {
      setLoadingMap((prev) => ({ ...prev, [userId]: false }));
    }
  };

  return (
    <FollowContext.Provider value={{ isFollowingMap, loadingMap, toggleFollow }}>
      {children}
      {error && <ToastGlobal message={error} type="danger" onClose={cerrarError} />}
    </FollowContext.Provider>
  );
}

export function useFollow() {
  const context = useContext(FollowContext);
  if (!context) {
    throw new Error("useFollow debe usarse dentro de un FollowProvider");
  }
  return context;
}
