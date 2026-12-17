"use client";

import { useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { ApiResponse, LikeUsuario } from "@/types/types";
import { apiGet } from "@/lib/apiClient";
import ModalListaUsuarios from "./perfil/ModalListaUsuarios";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  posteoId: string;
}

/** Personas a las que les gustó una publicación. */
export default function ModalLikesUsuarios({ isOpen, onClose, posteoId }: Props) {
  const { fetchWithAuth } = useAuth();

  const cargar = useCallback(async () => {
    const data = await apiGet<ApiResponse<{ likes_usuarios_posteo: LikeUsuario[] }>>(
      fetchWithAuth,
      `/api/likes/${posteoId}/likes/usuarios`
    );
    return (data.data.likes_usuarios_posteo ?? [])
      .filter((like) => like._idUsuario) // null si la cuenta se borró físicamente
      .map(({ _idUsuario: { _id, url, nombre_completo, imagen_perfil } }) => ({ _id, url, nombre_completo, imagen_perfil }));
  }, [fetchWithAuth, posteoId]);

  return (
    <ModalListaUsuarios
      show={isOpen}
      onClose={onClose}
      titulo="Personas a las que les gustó"
      mensajeVacio="Nadie ha dado «Me gusta» aún."
      operacion="cargar_likes"
      cargar={cargar}
    />
  );
}
