// Modal para mostrar la lista de usuarios que sigue un usuario
"use client";

import { useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { FollowingUserItemProps, ApiResponse } from "@/types/types";
import { apiGet } from "@/lib/apiClient";
import ModalListaUsuarios from "./ModalListaUsuarios";

interface Props {
  userId: string;        // usuario del perfil visitado
  loggedUserId?: string; // usuario logueado
  show: boolean;
  onClose: () => void;
}

export default function FollowingModal({ userId, loggedUserId, show, onClose }: Props) {
  const { fetchWithAuth } = useAuth();

  const cargar = useCallback(async () => {
    const data = await apiGet<ApiResponse<{ siguiendo: FollowingUserItemProps[] }>>(
      fetchWithAuth,
      `/api/followers/usuario/lista-followings/${userId}`
    );
    return data.data.siguiendo
      .filter((item) => item.following) // null si la cuenta se borró físicamente
      .map((item) => ({ ...item.following, isFollowing: item.isFollowing ?? false }));
  }, [fetchWithAuth, userId]);

  return (
    <ModalListaUsuarios
      show={show}
      onClose={onClose}
      loggedUserId={loggedUserId}
      titulo="Siguiendo"
      mensajeVacio="Aún no sigue a nadie."
      operacion="cargar_seguidos"
      cargar={cargar}
    />
  );
}
