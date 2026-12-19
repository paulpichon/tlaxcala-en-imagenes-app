"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import perfil from "../../ui/perfil/perfil.module.css";
import { UsuarioPerfil } from "@/types/types";
import FollowButton from "../FollowButton";
import { useAuth } from "@/context/AuthContext";
import { obtenerImagenPerfilUsuario } from "@/lib/cloudinary/obtenerImagenPerfilUsuario";
import { avatarPerfilLoader } from "@/lib/cloudinary/cloudinaryLoader";
import CambiarImagenModal from "../CambiarImagenModal";
import FollowersModal from "./FollowersModal";
import { FiCamera, FiEdit2, FiMapPin } from "react-icons/fi";
import FollowingModal from "./FollowingModal";
import ProgresoFundador from "../fundadores/ProgresoFundador";
import InsigniaFundadorUsuario from "../fundadores/InsigniaFundadorUsuario";
import BotonBeneficiosFundador from "../fundadores/BotonBeneficiosFundador";
import { tieneInsigniaFundador } from "@/lib/fundadores";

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
  const [totalPublicaciones, setTotalPublicaciones] = useState(usuario.totalPosteos);
  const [showFollowingModal, setShowFollowingModal] = useState(false);


  useEffect(() => {
    if (typeof totalPosteos === "number") {
      setTotalPublicaciones(totalPosteos);
    }
  }, [totalPosteos]);

  const municipio = usuario.lugar_radicacion?.nombreMunicipio;

  const avatar = (
    <Image
      priority
      key={imagenPerfil} // Asegura que se recargue la imagen al cambiar
      src={imagenPerfil}
      loader={avatarPerfilLoader}
      width={100}
      height={100}
      className={`rounded-circle object-fit-cover ${perfil.avatar_perfil}`}
      alt={`Imagen de perfil de @${usuario.url}`}
    />
  );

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
            {isOwnProfile ? (
              <button
                type="button"
                className={perfil.btn_avatar}
                onClick={() => setShowModal(true)}
                aria-label="Cambiar foto de perfil"
                aria-haspopup="dialog"
              >
                {avatar}
                <span className={perfil.insignia_camara} aria-hidden="true">
                  <FiCamera size={16} />
                </span>
              </button>
            ) : (
              avatar
            )}
          </div>

          {/* INFO: centrada en móvil, a la izquierda desde 768px */}
          <div className="col-12 col-md-8 text-center text-md-start">
            {/* IDENTIDAD + BOTON: en PC el botón va al lado si cabe; si no, debajo */}
            <div className="d-flex flex-column flex-md-row flex-md-wrap align-items-center align-items-md-start gap-3 mb-3">
              <div>
                {/* En línea, para que el sello quede tras la última palabra aunque el nombre ocupe varias líneas */}
                <div className="mb-1">
                  <h2 className="d-inline fw-semibold text-break">
                    {usuario.nombre_completo.nombre}{" "}
                    {usuario.nombre_completo.apellido}
                  </h2>
                  {"\u00A0"}
                  {/* F2: `GET /api/usuarios/:url` trae `insignias` también en el perfil propio */}
                  <InsigniaFundadorUsuario insignias={usuario.insignias} tamano={26} etiquetaAlPasar />
                </div>

                {/* URL Y UBICACION */}
                <div style={{ color: "var(--tlx-texto-secundario)" }}>
                  <p className="mb-0 text-break">@{usuario.url}</p>
                  {municipio && (
                    <p className="mb-0 mt-1 small d-flex align-items-center justify-content-center justify-content-md-start gap-1">
                      <FiMapPin size={14} className="flex-shrink-0" aria-hidden="true" />
                      {municipio}
                    </p>
                  )}
                </div>
              </div>

              {isOwnProfile ? (
                <div className="d-flex gap-2">
                  <Link href="/configuracion/editar-perfil" className={perfil.btn_accion_perfil}>
                    <FiEdit2 size={14} aria-hidden="true" /> Editar perfil
                  </Link>
                  {/* Fase 8: solo en el perfil propio y con la insignia */}
                  {tieneInsigniaFundador(usuario.insignias) && <BotonBeneficiosFundador />}
                </div>
              ) : (
                <FollowButton
                  userId={usuario._id}
                  initialFollowing={usuario.isFollowing}
                  className={perfil.btn_accion_perfil}
                />
              )}
            </div>

            {/* ESTADISTICAS */}
            <div className="d-flex justify-content-center justify-content-md-start gap-4 border-top pt-2">
              <div className={perfil.estadistica}>
                <strong>{totalPublicaciones}</strong>
                <span className={perfil.estadistica_etiqueta}>Publicaciones</span>
              </div>

              <button
                type="button"
                className={`${perfil.estadistica} ${perfil.btn_estadistica}`}
                onClick={() => setShowFollowersModal(true)}
                aria-haspopup="dialog"
              >
                <strong>{usuario.totalSeguidores}</strong>
                <span className={perfil.estadistica_etiqueta}>Seguidores</span>
              </button>

              <button
                type="button"
                className={`${perfil.estadistica} ${perfil.btn_estadistica}`}
                onClick={() => setShowFollowingModal(true)}
                aria-haspopup="dialog"
              >
                <strong>{usuario.totalSeguidos}</strong>
                <span className={perfil.estadistica_etiqueta}>Siguiendo</span>
              </button>
            </div>

            {/* Usuario Fundador (F1): solo en el perfil propio */}
            {isOwnProfile && <ProgresoFundador onPostCreated={onPostCreated} className="mt-3 text-start" />}
          </div>
        </div>
      </div>
    </div>
  );
}
