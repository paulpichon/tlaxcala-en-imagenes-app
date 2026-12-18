'use client';

import { useEffect, useRef, useState } from "react";
import { FiInbox, FiUsers } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import { useFollow } from "@/context/FollowContext";
import { apiGet } from "@/lib/apiClient";
import { ApiResponse, UsuarioPerfil } from "@/types/types";
import Spinner from "../spinner";
import SugerenciasSeguir from "./SugerenciasSeguir";

type SituacionSeguidos = "cargando" | "sin_seguidos" | "con_seguidos" | "desconocida";

const TEXTOS: Record<Exclude<SituacionSeguidos, "cargando">, { titulo: string; detalle: string }> = {
  sin_seguidos: {
    titulo: "Aún no sigues a nadie",
    detalle: "Sigue a otras cuentas para ver aquí solo sus publicaciones.",
  },
  con_seguidos: {
    titulo: "Todavía no hay publicaciones",
    detalle: "Las cuentas que sigues aún no han publicado nada. Sus publicaciones aparecerán aquí.",
  },
  desconocida: {
    titulo: "No hay publicaciones para mostrar",
    detalle: "Aquí verás las publicaciones de las cuentas que sigues.",
  },
};

const contarSeguidos = (mapa: Record<string, boolean>) =>
  Object.values(mapa).filter(Boolean).length;

/**
 * Estado vacío de la pestaña «Siguiendo». El backend responde igual (`data: []`)
 * si no sigue a nadie o si sus cuentas no tienen posteos visibles; para
 * distinguirlos se usan los datos de seguidos de la app: el `FollowContext` de
 * esta sesión y, si no basta, `totalSeguidos` del perfil propio.
 */
export default function EstadoVacioSiguiendo({ onRecargar }: { onRecargar: () => void }) {
  const { fetchWithAuth, user } = useAuth();
  const { isFollowingMap } = useFollow();
  const [situacion, setSituacion] = useState<SituacionSeguidos>("cargando");

  // Seguidos de esta sesión al aparecer el estado vacío: si sigue a alguien más
  // desde las sugerencias, se ofrece recargar el feed.
  const seguidosAlMontar = useRef(contarSeguidos(isFollowingMap));
  const siguioAlguienNuevo = contarSeguidos(isFollowingMap) > seguidosAlMontar.current;

  useEffect(() => {
    if (seguidosAlMontar.current > 0) {
      setSituacion("con_seguidos");
      return;
    }
    if (!user?.url) {
      setSituacion("desconocida");
      return;
    }
    let activo = true;
    apiGet<ApiResponse<{ usuario?: UsuarioPerfil }>>(fetchWithAuth, `/api/usuarios/${user.url}`)
      .then((res) => {
        if (!activo) return;
        const total = res.data.usuario?.totalSeguidos;
        if (typeof total !== "number") setSituacion("desconocida");
        else setSituacion(total > 0 ? "con_seguidos" : "sin_seguidos");
      })
      .catch((err) => {
        // Dato secundario: sin él se muestra un texto que vale para ambos casos
        console.warn("No se pudo saber si sigues a alguien:", err);
        if (activo) setSituacion("desconocida");
      });
    return () => {
      activo = false;
    };
    // Una sola consulta al aparecer el estado vacío
  }, []);

  if (situacion === "cargando") {
    return (
      <div className="d-flex justify-content-center py-5">
        <Spinner />
      </div>
    );
  }

  const { titulo, detalle } = TEXTOS[situacion];
  const Icono = situacion === "sin_seguidos" ? FiUsers : FiInbox;

  return (
    <div className="pb-5">
      <div className="text-center mt-4 mb-4 px-3">
        <div className="mb-3" style={{ color: "var(--tlx-beige)" }}>
          <Icono size={40} aria-hidden="true" />
        </div>
        <h2 className="mb-2" style={{ fontSize: "var(--tlx-letra-lg)", fontWeight: 600 }}>
          {titulo}
        </h2>
        <p className="text-muted mb-0">{detalle}</p>
        {siguioAlguienNuevo && (
          <button type="button" className="btn btn-tlx mt-3" onClick={onRecargar}>
            Ver sus publicaciones
          </button>
        )}
      </div>
      <SugerenciasSeguir />
    </div>
  );
}
