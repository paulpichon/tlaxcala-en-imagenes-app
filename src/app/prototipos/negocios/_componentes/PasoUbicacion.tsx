import { FiPlus, FiX } from "react-icons/fi";
import Campo from "./Campo";
import MarcarPunto from "./MarcarPunto";
import { MUNICIPIOS } from "../_datos/negocios";
import { DIAS, SEMANA, type Turno } from "../_datos/horarios";
import type { MapaEjemplo } from "../_datos/lugares";
import type { Datos, Errores } from "../_datos/registro";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

export default function PasoUbicacion({ datos, errores, mapa, cambiar }: {
  datos: Datos; errores: Errores; mapa: MapaEjemplo; cambiar: (cambios: Partial<Datos>) => void;
}) {
  const cambiarDia = (dia: number, turnos: Turno[]) => cambiar({ horario: datos.horario.map((t, i) => (i === dia ? turnos : t)) });
  const cambiarTurno = (dia: number, i: number, cambio: Partial<Turno>) =>
    cambiarDia(dia, datos.horario[dia].map((t, j) => (j === i ? { ...t, ...cambio } : t)));

  return (
    <>
      <label className={`${estilos.casilla} align-items-center mb-3`}>
        <input
          type="checkbox" className="form-check-input" checked={datos.sinLocal}
          // Sin local no se guarda ni la dirección ni el punto
          onChange={(e) => cambiar(e.target.checked ? { sinLocal: true, direccion: "", punto: null, puntoConfirmado: false } : { sinLocal: false })}
        />
        <span>No tengo local<span className={`${base.detalle} d-block`}>Solo mostraremos tu localidad y municipio.</span></span>
      </label>
      {!datos.sinLocal && <MarcarPunto datos={datos} error={errores.punto} estado={mapa} cambiar={cambiar} />}

      <div className="mb-3">
        <label htmlFor="municipio" className="form-label">Municipio</label>
        <select
          id="municipio" className={`form-select ${estilos.campo} ${errores.municipio ? "is-invalid" : ""}`} value={datos.municipio}
          aria-invalid={!!errores.municipio} aria-describedby={errores.municipio ? "municipio-error" : undefined}
          // Otro municipio obliga a revisar el punto
          onChange={(e) => cambiar({ municipio: e.target.value, puntoConfirmado: false })}
        >
          <option value="">Elige uno</option>
          {MUNICIPIOS.map((m) => <option key={m}>{m}</option>)}
        </select>
        {datos.punto && !errores.municipio && <div className="form-text">Revisa que coincida con tu punto.</div>}
        {errores.municipio && <div id="municipio-error" className="invalid-feedback">{errores.municipio}</div>}
      </div>
      <Campo id="localidad" etiqueta="Localidad" value={datos.localidad} error={errores.localidad} maxLength={100} alCambiar={(localidad) => cambiar({ localidad })} />

      {!datos.sinLocal && (
        <Campo id="direccion" etiqueta="Calle, número y colonia" value={datos.direccion} error={errores.direccion} maxLength={150} alCambiar={(direccion) => cambiar({ direccion })} />
      )}

      <h2 className={`${base.titulo} mt-4`} id="horario" tabIndex={-1}>Horario</h2>
      <p className={base.detalle}>Si cierras después de medianoche, pon la hora tal cual: de 6:00 p.m. a 2:00 a.m.</p>
      {errores.horario && <p className="text-danger" role="alert">{errores.horario}</p>}
      {SEMANA.map((dia) => {
        const turnos = datos.horario[dia];
        const nombre = DIAS[dia];
        return (
          <div key={dia} className={estilos.dia_fila}>
            <label className={`${estilos.casilla} align-items-center`}>
              <input
                type="checkbox" className="form-check-input" checked={turnos.length > 0}
                onChange={(e) => cambiarDia(dia, e.target.checked ? [{ abre: "09:00", cierra: "18:00" }] : [])}
              />
              <span className="flex-grow-1">{nombre}</span>
              {turnos.length === 0 && <span className={base.detalle}>Cerrado</span>}
            </label>
            {turnos.map((turno, i) => (
              <div key={i} className={estilos.turno}>
                <input type="time" className={`form-control ${estilos.campo}`} aria-label={`${nombre}: abre, turno ${i + 1}`} value={turno.abre} onChange={(e) => cambiarTurno(dia, i, { abre: e.target.value })} />
                <span>a</span>
                <input type="time" className={`form-control ${estilos.campo}`} aria-label={`${nombre}: cierra, turno ${i + 1}`} value={turno.cierra} onChange={(e) => cambiarTurno(dia, i, { cierra: e.target.value })} />
                {i === 0 && turnos.length === 1 && (
                  <button type="button" className={`${base.cerrar} m-0`} aria-label={`Agregar otro turno el ${nombre.toLowerCase()}`} onClick={() => cambiarDia(dia, [...turnos, { abre: "", cierra: "" }])}>
                    <FiPlus size={20} aria-hidden="true" />
                  </button>
                )}
                {i === 1 && (
                  <button type="button" className={`${base.cerrar} m-0`} aria-label={`Quitar el segundo turno del ${nombre.toLowerCase()}`} onClick={() => cambiarDia(dia, turnos.slice(0, 1))}>
                    <FiX size={20} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
            {dia === 1 && turnos.length > 0 && (
              <button type="button" className={estilos.enlace} onClick={() => cambiar({ horario: datos.horario.map(() => turnos.map((t) => ({ ...t }))) })}>
                Usar este horario todos los días
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
