"use client";

import { useCallback, useRef, useState } from "react";
import { FiGift } from "react-icons/fi";
import ModalBeneficiosFundador, { type PedidoGrupo } from "./ModalBeneficiosFundador";
import perfil from "@/app/ui/perfil/perfil.module.css";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

/**
 * Botón «Beneficios» junto a «Editar perfil». Va solo en el perfil propio de una
 * cuenta con la insignia: lo decide quien lo monta, con `isOwnProfile` y
 * `tieneInsigniaFundador`. El enlace del grupo no se pide hasta abrir el modal.
 */
export default function BotonBeneficiosFundador() {
  const [abierto, setAbierto] = useState(false);
  const pedidoRef = useRef<PedidoGrupo>(null);
  const cerrar = useCallback(() => setAbierto(false), []);

  return (
    <>
      <button
        type="button"
        className={`${perfil.btn_accion_perfil} ${estilos.boton_beneficios}`}
        onClick={() => setAbierto(true)}
        aria-haspopup="dialog"
        aria-label="Beneficios de Usuario Fundador"
      >
        <FiGift size={14} aria-hidden="true" /> Beneficios
      </button>
      {abierto && <ModalBeneficiosFundador onClose={cerrar} pedidoRef={pedidoRef} />}
    </>
  );
}
