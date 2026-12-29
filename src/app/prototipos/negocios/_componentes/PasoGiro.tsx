"use client";

import { useState } from "react";
import { FiSearch } from "react-icons/fi";
import { buscarGiro, filtrarGiros } from "../_datos/giros";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

export default function PasoGiro({ elegido, error, alElegir }: { elegido: string | null; error?: string; alElegir: (clave: string) => void }) {
  const [busqueda, setBusqueda] = useState("");
  const giros = filtrarGiros(busqueda);
  const admitidos = giros.filter((g) => g.semaforo !== "rojo");
  const rojos = giros.filter((g) => g.semaforo === "rojo");
  const actual = buscarGiro(elegido);
  // Un giro no admitido no se resuelve eligiendo «Otro»
  const otro = admitidos.length === 0 && rojos.length === 0 ? buscarGiro("otro") : undefined;

  return (
    <>
      <div className={`${estilos.buscador} mb-3`}>
        <FiSearch size={18} aria-hidden="true" />
        <input
          type="search" className="form-control" placeholder="Busca: tacos, dentista, plomero…" aria-label="Buscar giro"
          value={busqueda} maxLength={60} autoComplete="off" onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <fieldset>
        <legend className="visually-hidden">Giro del negocio</legend>
        {otro && <p className={base.detalle}>No encontramos ese giro. Puedes registrarte así:</p>}
        {(otro ? [otro] : admitidos).map(({ clave, nombre, categoria, Icono, semaforo }) => (
          <label key={clave} className={estilos.giro}>
            <input id={clave === elegido ? "giro" : undefined} type="radio" name="giro" className="form-check-input m-0 flex-shrink-0" checked={elegido === clave} onChange={() => alElegir(clave)} />
            <Icono size={20} aria-hidden="true" />
            <span className="flex-grow-1" style={{ minWidth: 0 }}>
              <span className={`${base.nombre} d-block`}>{nombre}</span>
              <span className={`${base.detalle} d-block`}>{categoria}</span>
            </span>
            {semaforo === "amarillo" && <span className={`${base.etiqueta} ${base.etiqueta_aviso}`}>Se revisa antes</span>}
          </label>
        ))}
      </fieldset>

      {rojos.map(({ clave, nombre, Icono }) => (
        <div key={clave} className={`${estilos.giro} ${estilos.giro_rojo}`}>
          <Icono size={20} aria-hidden="true" />
          <span>
            <span className={`${base.nombre} d-block`}>{nombre}</span>
            <span className={`${base.detalle} d-block`}>TlaxApp no admite este giro.</span>
          </span>
        </div>
      ))}

      <div aria-live="polite">
        {actual?.semaforo === "amarillo" && (
          <div className="alert alert-warning py-2 px-3">
            Revisaremos este negocio antes de publicarlo, en un máximo de 5 días hábiles. Ten a la mano: {actual.pide?.toLowerCase()}.
          </div>
        )}
        {actual?.soloAdultos && (
          <div className="alert alert-tlx py-2 px-3">
            No publiques nada dirigido a menores ni ofrezcas consumo ilimitado por un pago fijo.
          </div>
        )}
        {error && !actual && <p className="text-danger" role="alert">{error}</p>}
      </div>
    </>
  );
}
