"use client";

import { useState } from "react";
import { FiExternalLink, FiMap, FiNavigation } from "react-icons/fi";
import MapaPunto from "./MapaPunto";
import { UBICACION_EJEMPLO, distanciaKm, textoDistancia } from "../../explorar/_datos/movimiento";
import { appsDeNavegacion, type MapaEjemplo, type Punto } from "../_datos/lugares";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

/** Nuestro mapa con el negocio. La app externa solo se usa para navegar. */
export default function ComoLlegar({ nombre, direccion, punto, estado }: { nombre: string; direccion: string; punto: Punto; estado: MapaEjemplo }) {
  const [fallo, setFallo] = useState(false);
  const [persona, setPersona] = useState<Punto | null>(null);
  const [negada, setNegada] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const sinMapa = fallo || estado === "sinmapa";

  const ubicar = () => {
    if (estado === "sinpermiso") setNegada(true);
    else setPersona(UBICACION_EJEMPLO);
  };

  return (
    <section id="como-llegar" className={`${estilos.panel} mb-3`} aria-label="Cómo llegar">
      {sinMapa ? (
        <p className={`${base.aviso_mapa} m-0 px-3 py-2`}><FiMap size={18} aria-hidden="true" /> El mapa no está disponible en este momento.</p>
      ) : (
        <MapaPunto punto={punto} persona={persona} etiqueta={nombre} alFallar={() => setFallo(true)} />
      )}
      <div className="p-3">
        <p className="mb-2 text-break">{direccion}</p>
        {!sinMapa && (
          <div aria-live="polite">
            {persona ? (
              <p className={`${base.detalle} mb-2`}>{textoDistancia(distanciaKm(persona, punto))} de ti, en línea recta</p>
            ) : negada ? (
              <p className={`${base.detalle} mb-2`}>No tenemos permiso para ver tu ubicación. Puedes activarlo en los ajustes de tu navegador.</p>
            ) : (
              <button type="button" className={`${estilos.enlace} mb-1`} onClick={ubicar}>¿A qué distancia estoy?</button>
            )}
          </div>
        )}
        <button type="button" className={`btn btn-tlx w-100 ${base.boton_voy}`} aria-expanded={eligiendo} aria-controls="apps-navegacion" onClick={() => setEligiendo(!eligiendo)}>
          <FiNavigation size={18} aria-hidden="true" /> Iniciar recorrido
        </button>
        <div id="apps-navegacion" hidden={!eligiendo}>
          <p className={`${base.detalle} mt-3 mb-2`}>Elige con qué app quieres navegar:</p>
          <div className="d-grid gap-2">
            {eligiendo && appsDeNavegacion(punto, /iPhone|iPad|Macintosh/.test(navigator.userAgent)).map(({ nombre: app, href }) => (
              <a key={app} href={href} target="_blank" rel="noopener noreferrer" className={`btn btn-outline-secondary ${base.boton_voy}`}>
                {app} <FiExternalLink size={14} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
