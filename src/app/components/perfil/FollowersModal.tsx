// Modal para mostrar la lista de seguidores de un usuario
"use client";

import { useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { FollowerUserItemProps, ApiResponse } from "@/types/types";
import { apiGet } from "@/lib/apiClient";
import ModalListaUsuarios from "./ModalListaUsuarios";

interface Props {
  userId: string;        // usuario del perfil visitado
  loggedUserId?: string; // usuario logueado
  show: boolean;
  onClose: () => void;
}

export default function FollowersModal({ userId, loggedUserId, show, onClose }: Props) {
  const { fetchWithAuth } = useAuth();

  const cargar = useCallback(async () => {
    const data = await apiGet<ApiResponse<{ seguidores: FollowerUserItemProps[] }>>(
      fetchWithAuth,
      `/api/followers/usuario/lista-followers/${userId}`
    );
    return data.data.seguidores
      .filter((item) => item.follower) // null si la cuenta se borró físicamente
      .map((item) => ({ ...item.follower, isFollowing: item.isFollowing ?? false }));
  }, [fetchWithAuth, userId]);

  return (
    <ModalListaUsuarios
      show={show}
      onClose={onClose}
      loggedUserId={loggedUserId}
      titulo="Seguidores"
      mensajeVacio="Aún no tiene seguidores."
      operacion="cargar_seguidores"
      cargar={cargar}
    />
  );
}
