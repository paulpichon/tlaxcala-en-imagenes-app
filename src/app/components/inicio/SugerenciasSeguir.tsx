"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { apiGet } from "@/lib/apiClient";
import { ApiResponse, SugerenciaSeguir } from "@/types/types";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarPerfilLoader } from "@/lib/cloudinary/cloudinaryLoader";
import FollowButton from "../FollowButton";
import estilos from "@/app/ui/sugerencias/sugerencias.module.css";

function motivoSugerencia({ teSigue, enComun, url }: SugerenciaSeguir) {
  if (teSigue) return "Te sigue";
  if (enComun === 1) return "Le sigue 1 persona que sigues";
  if (enComun > 1) return `Le siguen ${enComun} personas que sigues`;
  return `@${url}`;
}

/**
 * «A quién seguir» dentro del feed de `/inicio`. Es contenido secundario: mientras
 * carga, si falla o si no hay a quién sugerir, no renderiza nada.
 */
export default function SugerenciasSeguir() {
  const { fetchWithAuth } = useAuth();
  const [sugerencias, setSugerencias] = useState<SugerenciaSeguir[]>([]);

  useEffect(() => {
    let activo = true;
    apiGet<ApiResponse<{ sugerencias: SugerenciaSeguir[] }>>(
      fetchWithAuth,
      "/api/followers/sugerencias"
    )
      .then((res) => {
        if (activo) setSugerencias(res.data.sugerencias);
      })
      .catch((err) => console.warn("No se pudieron cargar las sugerencias:", err));
    return () => {
      activo = false;
    };
    // Una sola carga: si la lista se recargara al seguir a alguien, las tarjetas
    // cambiarían de lugar bajo el dedo.
  }, []);

  if (sugerencias.length === 0) return null;

  return (
    <section className={`${estilos.seccion} mb-4 py-3`} aria-labelledby="titulo-sugerencias">
      <h2 id="titulo-sugerencias" className={`${estilos.titulo} px-3 mb-3`}>
        A quién seguir
      </h2>
      <ul className={`${estilos.lista} list-unstyled d-flex gap-2 px-3 mb-0`}>
        {sugerencias.map((sugerencia) => (
          <li
            key={sugerencia._id}
            className={`${estilos.tarjeta} d-flex flex-column align-items-center text-center p-3`}
          >
            <Link
              href={`/${sugerencia.url}`}
              className="text-dark text-decoration-none w-100 mb-3"
            >
              <Image
                src={obtenerImagenPerfilUsuario(sugerencia)}
                loader={avatarPerfilLoader}
                alt=""
                width={64}
                height={64}
                className="rounded-circle object-fit-cover border mb-2"
              />
              <span className={`${estilos.nombre} d-block text-truncate`}>
                {sugerencia.nombre_completo.nombre} {sugerencia.nombre_completo.apellido}
              </span>
              <span className={estilos.motivo}>{motivoSugerencia(sugerencia)}</span>
            </Link>
            <FollowButton
              userId={sugerencia._id}
              initialFollowing={sugerencia.isFollowing}
              nombreUsuario={sugerencia.url}
              className="mt-auto"
              compacto
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
