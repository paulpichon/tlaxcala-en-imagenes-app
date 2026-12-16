"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import perfil from "../../ui/perfil/perfil.module.css";
import { UsuarioPerfil } from "@/types/types";
import FollowButton from "../FollowButton";
import { useAuth } from "@/context/AuthContext";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarPerfilLoader } from "@/lib/cloudinary/cloudinaryLoader";
import CambiarImagenModal from "../CambiarImagenModal";
import FollowersModal from "./FollowersModal";
import { FiCamera } from "react-icons/fi";
import FollowingModal from "./FollowingModal";
import ProgresoFundador from "../fundadores/ProgresoFundador";
import InsigniaFundadorUsuario from "../fundadores/InsigniaFundadorUsuario";

interface Props {
  usuario: UsuarioPerfil;
  totalPosteos?: number;
  /** Tras publicar desde la tarjeta de Usuario Fundador (recarga el grid). */
  onPostCreated?: () => void;
}

export default function InformacionUsuarioPerfil({ usuario, totalPosteos, onPostCreated }: Props) {
  const { user } = useAuth();
  const isOwnProfile = user?.uid === usuario._id;

  const [imagenPerfil, setImagenPerfil] = useState(
    obtenerImagenPerfilUsuario(usuario)
  );
  const [showModal, setShowModal] = useState(false);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [hover, setHover] = useState(false);
  const [totalPublicaciones, setTotalPublicaciones] = useState(usuario.totalPosteos);
  const [showFollowingModal, setShowFollowingModal] = useState(false);


  useEffect(() => {
    if (typeof totalPosteos === "number") {
      setTotalPublicaciones(totalPosteos);
    }
  }, [totalPosteos]);

  return (
    <div className={perfil.contenedor_info_usuario}>
      {/* Modal cambiar imagen */}
      {/* Cualquier PROP que se necesite agregar o quitar, tambien debe de revisarse en el archivo InformacionUsuarioPerfil.tsx ya que es el que llama a este modal y se le pasan los props */}
      <CambiarImagenModal
        currentImage={imagenPerfil}
        show={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={(newUrl) => setImagenPerfil(newUrl)}
      />

      {/* Modal de seguidores */}
      <FollowersModal
        userId={usuario._id}
        loggedUserId={user?.uid}
        show={showFollowersModal}
        onClose={() => setShowFollowersModal(false)}
      />
      {/* Modal de Seguidos */}
      <FollowingModal
        userId={usuario._id}
        loggedUserId={user?.uid}
        show={showFollowingModal}
        onClose={() => setShowFollowingModal(false)}
      />


      <div className="container mt-4">
  <div className="row align-items-start">
    
    {/* FOTO */}
    <div className="col-12 col-md-4 text-center mb-3 mb-md-0">
      <div
        className="position-relative d-inline-block"
        style={{
          width: "100px",
          height: "100px",
          cursor: isOwnProfile ? "pointer" : "default",
        }}
        onClick={() => isOwnProfile && setShowModal(true)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        <Image
          priority
          key={imagenPerfil} // Asegura que se recargue la imagen al cambiar
          src={imagenPerfil}
          loader={avatarPerfilLoader}
          width={100}
          height={100}
          className="rounded-circle object-cover"
          alt={`Imagen de perfil de @${usuario.url}`}
        />
      </div>
    </div>

    {/* INFO */}
    <div className="col-12 col-md-8">

      {/* NOMBRE + BOTON */}
      <div className="d-flex align-items-center flex-wrap gap-3 mb-2">
        <div className="d-flex align-items-center gap-2">
          <h2 className="mb-0 fw-semibold text-break">
            {usuario.nombre_completo.nombre}{" "}
            {usuario.nombre_completo.apellido}
          </h2>
          {/* F2: `GET /api/usuarios/:url` trae `insignias` también en el perfil propio */}
          <InsigniaFundadorUsuario insignias={usuario.insignias} tamano={22} />
        </div>

        {!isOwnProfile && (
          <FollowButton
            userId={usuario._id}
            initialFollowing={usuario.isFollowing}
          />
        )}
      </div>

      {/* URL Y UBICACION */}
      <div className="mb-3">
        <p className="mb-0 text-break" style={{ color: "var(--tlx-texto-secundario)" }}>
          @{usuario.url}
        </p>
        <p className="text-muted small">
          {usuario.lugar_radicacion?.nombreMunicipio || ""}
        </p>
      </div>

      {/* ESTADISTICAS */}
      <div className="d-flex gap-4 border-top pt-3">
        <div className="stat-item">
          <strong>{totalPublicaciones}</strong>
          <div className="text-muted small">Publicaciones</div>
        </div>

        <div
          className="stat-item cursor-pointer"
          onClick={() => setShowFollowersModal(true)}
        >
          <strong>{usuario.totalSeguidores}</strong>
          <div className="text-muted small">Seguidores</div>
        </div>

        <div
          className="stat-item cursor-pointer"
          onClick={() => setShowFollowingModal(true)}
        >
          <strong>{usuario.totalSeguidos}</strong>
          <div className="text-muted small">Siguiendo</div>
        </div>
      </div>

      {/* Usuario Fundador (F1): solo en el perfil propio */}
      {isOwnProfile && <ProgresoFundador onPostCreated={onPostCreated} className="mt-3" />}

    </div>
  </div>
</div>

    </div>
  );
}
