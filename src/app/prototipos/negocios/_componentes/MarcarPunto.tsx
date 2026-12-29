"use client";

import { useState } from "react";
import { FiCheck, FiCrosshair, FiMap } from "react-icons/fi";
import MapaPunto from "./MapaPunto";
import { UBICACION_EJEMPLO } from "../../explorar/_datos/movimiento";
import { CABECERAS, lugarDe, type MapaEjemplo, type Punto } from "../_datos/lugares";
import type { Datos } from "../_datos/registro";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

interface Props { datos: Datos; error?: string; estado: MapaEjemplo; cambiar: (cambios: Partial<Datos>) => void }

export default function MarcarPunto({ datos, error, estado, cambiar }: Props) {
  const [fallo, setFallo] = useState(false);
  const [aviso, setAviso] = useState("");
  const { punto, puntoConfirmado, municipio } = datos;

  const marcar = (nuevo: Punto) => {
    const lugar = lugarDe(nuevo);
    if (!lugar) {
      setAviso("Ese punto está fuera de Tlaxcala. Marca otro.");
      // El marcador arrastrado vuelve a su sitio: el arreglo nuevo obliga a redibujarlo
      if (punto) cambiar({ punto: [...punto] });
      return;
    }
    setAviso("");
    cambiar({ punto: nuevo, puntoConfirmado: false, ...((lugar.municipio !== municipio || !datos.localidad.trim()) && lugar) });
  };
  const ubicar = () => {
    if (estado === "sinpermiso") setAviso("No tenemos permiso para ver tu ubicación. Puedes tocar el mapa para marcarlo.");
    else marcar(UBICACION_EJEMPLO);
  };

  if (fallo || estado === "sinmapa") {
    return (
      <p className={`${base.aviso_mapa} rounded mb-3 px-3 py-2`}>
        <FiMap size={18} className="flex-shrink-0" aria-hidden="true" /> El mapa no está disponible. Continúa con tu dirección y marca el punto después.
      </p>
    );
  }

  return (
    <div className="mb-3" id="punto" tabIndex={-1} style={{ outline: 0 }}>
      <h2 className={base.titulo}>Marca tu negocio en el mapa</h2>
      <p className={`${base.detalle} mb-2`}>Es opcional, pero sin el punto tu ficha no mostrará «Cómo llegar».</p>
      <button type="button" className={`btn btn-outline-secondary w-100 mb-2 ${base.boton_voy}`} onClick={ubicar}>
        <FiCrosshair size={18} aria-hidden="true" /> Estoy en mi negocio: usar mi ubicación
      </button>
      <div className={estilos.panel}>
        <MapaPunto punto={punto} centro={CABECERAS[municipio]?.punto} etiqueta="Tu negocio" alMarcar={marcar} alFallar={() => setFallo(true)} />
        <div className="p-3" aria-live="polite">
          {!punto && <p className="mb-0">O toca el mapa donde está tu negocio.</p>}
          {punto && !puntoConfirmado && (
            <>
              <p className="mb-2">¿El punto está bien? Puedes arrastrarlo o tocar otro lugar.</p>
              <div className="d-flex gap-2">
                <button type="button" className={`btn btn-outline-secondary ${estilos.campo}`} onClick={() => cambiar({ punto: null })}>Quitar</button>
                <button type="button" className="btn btn-tlx flex-grow-1" onClick={() => cambiar({ puntoConfirmado: true })}>Mi negocio está aquí</button>
              </div>
            </>
          )}
          {punto && puntoConfirmado && (
            <div className="d-flex align-items-center gap-2">
              <FiCheck size={20} className={estilos.abierto} aria-hidden="true" />
              <span className="flex-grow-1">Punto confirmado</span>
              <button type="button" className={estilos.enlace} onClick={() => cambiar({ punto: null, puntoConfirmado: false })}>Quitar</button>
            </div>
          )}
          {aviso && <p className="text-danger mt-2 mb-0" role="alert">{aviso}</p>}
          {error && <p className="text-danger mt-2 mb-0" role="alert">{error}</p>}
        </div>
      </div>
    </div>
  );
}
