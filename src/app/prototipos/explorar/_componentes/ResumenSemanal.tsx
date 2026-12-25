"use client";

import { useState } from "react";
import Link from "next/link";
import { FiCheck, FiMail } from "react-icons/fi";
import { resumen } from "../_datos/eventos";
import estilos from "../_ui/explorar.module.css";

/** Después del estreno. El correo es opcional y nace apagado: solo llega a quien lo pide aquí. */
export default function ResumenSemanal() {
  const [activo, setActivo] = useState(resumen.activo);
  const alternar = () => {
    resumen.activo = !activo;
    setActivo(!activo);
  };

  return (
    <aside className={`${estilos.ficha} p-3 mt-3`} aria-labelledby="titulo-resumen">
      <h2 id="titulo-resumen" className={`${estilos.titulo} d-flex align-items-center gap-2 mb-1`}>
        <FiMail size={18} aria-hidden="true" /> Este fin en Tlaxcala
      </h2>
      <p className="mb-2">Cada jueves, los eventos del fin de semana en tu correo.</p>
      <div className="d-flex flex-wrap align-items-center gap-3">
        <button
          type="button"
          className={`btn ${activo ? "btn-outline-secondary" : "btn-tlx"} ${estilos.boton_voy}`}
          aria-pressed={activo}
          onClick={alternar}
        >
          {activo ? <><FiCheck size={18} aria-hidden="true" /> Lo recibes</> : "Quiero recibirlo"}
        </button>
        <Link href="/prototipos/explorar/resumen?vista=correo" className={estilos.enlace_mapa}>Ver ejemplo</Link>
      </div>
    </aside>
  );
}
