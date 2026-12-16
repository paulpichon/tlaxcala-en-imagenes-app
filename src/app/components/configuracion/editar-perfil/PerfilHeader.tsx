// components/perfil/EditarPerfil/PerfilHeader.tsx
'use client';

import Image from 'next/image';
import { FiCamera } from 'react-icons/fi';
import { avatarPerfilLoader } from "@/lib/cloudinary/cloudinaryLoader";
// Estilos específicos de la página
import editarPerfil from "@/app/ui/configuracion/editar-perfil/EditarPerfil.module.css";

interface PerfilHeaderProps {
  url: string;
  imagenPerfil: string;
  onCambiarFoto: () => void;
}

export default function PerfilHeader({ url, imagenPerfil, onCambiarFoto }: PerfilHeaderProps) {
  return (
    <div className="d-flex flex-column align-items-center pb-4">
      <p className={`${editarPerfil.url} text-break text-center mb-3`}>{`@${url}`}</p>
      <div className="position-relative mb-3">
        <div className="rounded-circle overflow-hidden position-relative" style={{ width: '128px', height: '128px' }}>
          <Image 
            priority
            src={imagenPerfil}
            loader={avatarPerfilLoader}
            alt="Foto de perfil" 
            fill 
            sizes="128px"
            className="object-fit-cover rounded-circle" 
          />
        </div>
        <button
          type="button"
          onClick={onCambiarFoto}
          aria-label="Cambiar foto de perfil"
          className={`${editarPerfil.iconoCambiarImgPerfil} d-flex align-items-center justify-content-center rounded-circle position-absolute bottom-0 end-0 p-0`}
        >
          <FiCamera size={20} aria-hidden="true" />
        </button>
      </div>
      <button type="button" onClick={onCambiarFoto} className={editarPerfil.btnCambiarFoto}>
        Cambiar foto
      </button>
    </div>
  );
}
