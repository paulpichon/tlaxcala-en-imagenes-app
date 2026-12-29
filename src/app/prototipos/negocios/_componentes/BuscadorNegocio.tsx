"use client";

import { useState } from "react";
import { FiSearch, FiShoppingBag, FiX } from "react-icons/fi";
import { buscarNegocio, filtrarNegocios, giroDe, type Negocio } from "../_datos/negocios";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

const MAX_RESULTADOS = 5;

/** «¿En qué negocio?» del formulario de publicar. */
export default function BuscadorNegocio({ elegido, municipio, alElegir }: {
  elegido: string | null; municipio: string; alElegir: (negocio: Negocio | null) => void;
}) {
  const [texto, setTexto] = useState("");
  const negocio = elegido ? buscarNegocio(elegido) : undefined;

  if (negocio) {
    const giro = giroDe(negocio);
    return (
      <div className={`${estilos.elegido} d-flex align-items-center gap-2 p-2`}>
        <span className={base.avatar}><giro.Icono size={20} aria-hidden="true" /></span>
        <span className="flex-grow-1 text-start" style={{ minWidth: 0 }}>
          <span className={`${base.nombre} d-block text-truncate`}>{negocio.nombre}</span>
          <span className={`${base.detalle} d-block text-truncate`}>{giro.nombre} · {negocio.municipio}</span>
        </span>
        <button type="button" className={`${base.cerrar} m-0`} aria-label={`Quitar ${negocio.nombre}`} onClick={() => alElegir(null)}>
          <FiX size={20} aria-hidden="true" />
        </button>
      </div>
    );
  }

  const buscando = texto.trim().length >= 2;
  // Con el municipio ya elegido se proponen los de ahí sin tener que escribir
  const resultados = buscando || municipio
    ? filtrarNegocios({ texto: buscando ? texto : "", intencion: null, municipio: buscando ? "" : municipio, abierto: false }, 0).slice(0, buscando ? MAX_RESULTADOS : 3)
    : [];

  return (
    <>
      <div className={estilos.buscador}>
        <FiSearch size={18} aria-hidden="true" />
        <input
          type="search" className="form-control" placeholder="Busca el negocio" aria-label="Buscar el negocio de la foto"
          value={texto} maxLength={60} autoComplete="off" onChange={(e) => setTexto(e.target.value)}
        />
      </div>
      <div aria-live="polite">
        {!buscando && resultados.length > 0 && <p className={`${base.detalle} text-start mt-2 mb-0`}>En {municipio}</p>}
        {buscando && resultados.length === 0 && (
          <p className={`${base.detalle} mt-2 mb-0`}>No está en TlaxApp todavía. Puedes publicar tu foto sin negocio.</p>
        )}
      </div>
      {resultados.length > 0 && (
        <ul className="list-unstyled mt-1 mb-0">
          {resultados.map((n) => (
            <li key={n.slug}>
              <button type="button" className={estilos.resultado} onClick={() => { setTexto(""); alElegir(n); }}>
                <FiShoppingBag size={18} aria-hidden="true" />
                <span style={{ minWidth: 0 }}>
                  <span className={`${base.nombre} d-block text-truncate`}>{n.nombre}</span>
                  <span className={`${base.detalle} d-block text-truncate`}>{giroDe(n).nombre} · {n.municipio}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
