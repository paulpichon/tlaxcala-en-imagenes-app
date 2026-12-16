"use client";

import Image from "next/image";
import Link from "next/link";
import { useNuevosUsuarios } from "@/context/NuevosUsuariosContext";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarMiniLoader } from "@/lib/cloudinary/cloudinaryLoader";
import FollowButton from "./FollowButton";

export default function NuevosUsuariosRegistrados() {
  const { usuarios, loading, error, clearError } = useNuevosUsuarios();

  return (
    <>
      <h5 className="text-center mt-2 mb-3 titulo_h5_sugerencias_imagenesvotadas">
        Nuevos usuarios
      </h5>

      {loading && <p className="text-center">Cargando...</p>}

      {error && (
        <div className="alert alert-danger alert-sm mx-2" role="alert">
          {error}
          <button
            type="button"
            className="btn btn-sm btn-outline-dark ms-2"
            onClick={clearError}
          >
            Cerrar
          </button>
        </div>
      )}

      <div className="d-flex flex-column gap-3">
        {usuarios.map((u) => (
          <div key={u._id} className="d-flex align-items-center gap-2 p-2">
            <Link
              href={`/${u.url}`}
              className="d-flex align-items-center gap-3 flex-grow-1 text-decoration-none text-dark"
              style={{ minWidth: 0 }} // recorta los nombres largos en lugar de empujar el botón
            >
              <Image
                src={obtenerImagenPerfilUsuario(u)}
                loader={avatarMiniLoader}
                alt=""
                width={50}
                height={50}
                className="rounded-circle object-fit-cover flex-shrink-0"
              />
              <span style={{ minWidth: 0 }}>
                <span className="d-block fw-bold text-truncate">
                  {u.nombre_completo.nombre} {u.nombre_completo.apellido}
                </span>
                <span className="d-block text-muted small text-truncate">@{u.url}</span>
              </span>
            </Link>

            <FollowButton
              userId={u._id}
              initialFollowing={u.isFollowing}
              nombreUsuario={u.url}
              compacto
            />
          </div>
        ))}
      </div>
    </>
  );
}
