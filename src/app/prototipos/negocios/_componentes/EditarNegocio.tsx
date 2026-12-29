"use client";

import { useState, type FormEvent } from "react";
import { FiCheck, FiChevronRight, FiEdit3, FiImage, FiMapPin, FiTag } from "react-icons/fi";
import PasoGiro from "./PasoGiro";
import PasoDatos from "./PasoDatos";
import PasoUbicacion from "./PasoUbicacion";
import PasoFotos, { type Fotos } from "./PasoFotos";
import { buscarGiro } from "../_datos/giros";
import type { Negocio } from "../_datos/negocios";
import { datosDe, enfocarError, limpiarErrores, validarPaso, type Datos, type Errores } from "../_datos/registro";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

/** Los mismos pasos del registro, cada uno por separado: cambiar un horario no obliga a recorrer los cuatro. */
const SECCIONES = [
  { paso: 2, nombre: "Datos y contacto", ayuda: "Nombre, descripción, teléfono y redes", Icono: FiEdit3 },
  { paso: 3, nombre: "Ubicación y horario", ayuda: "Mapa, dirección y días abiertos", Icono: FiMapPin },
  { paso: 4, nombre: "Fotos", ayuda: "Logo, portada y galería", Icono: FiImage },
  { paso: 1, nombre: "Tipo de negocio", ayuda: "Giro con el que apareces", Icono: FiTag },
];

export default function EditarNegocio({ negocio }: { negocio: Negocio }) {
  const [guardados, setGuardados] = useState<Datos>(() => datosDe(negocio));
  const [datos, setDatos] = useState(guardados);
  const [fotos, setFotos] = useState<Fotos>({ logo: null, portada: null, galeria: [] });
  const [errores, setErrores] = useState<Errores>({});
  const [paso, setPaso] = useState<number | null>(null);
  const [aviso, setAviso] = useState("");
  const giro = buscarGiro(datos.giro);
  const seRevisa = datos.giro !== guardados.giro || datos.nombre.trim() !== guardados.nombre;

  const cambiar = (cambios: Partial<Datos>) => {
    setDatos((d) => ({ ...d, ...cambios }));
    setErrores((e) => limpiarErrores(e, cambios));
  };
  const abrir = (nuevo: number | null) => {
    setPaso(nuevo);
    setErrores({});
    window.scrollTo(0, 0);
  };
  const guardar = (evento: FormEvent) => {
    evento.preventDefault();
    if (!paso) return;
    // Las fotos no llevan validación: la declaración se aceptó al registrarse.
    // Un giro nuevo puede pedir cédula o permiso, que están en «Datos».
    const nuevos = paso === 4 ? {} : validarPaso(paso, datos, giro);
    setErrores(nuevos);
    if (enfocarError(nuevos)) return;
    if (paso === 1 && Object.keys(validarPaso(2, datos, giro)).length > 0) {
      setErrores(validarPaso(2, datos, giro));
      setPaso(2);
      setAviso("");
      window.scrollTo(0, 0);
      return;
    }
    setAviso(!seRevisa ? "Cambios guardados." : giro?.semaforo === "amarillo"
      ? "Cambios guardados. Este giro se revisa antes: tu negocio se oculta hasta que lo aprobemos."
      : "Cambios guardados. Como cambiaste el nombre o el giro, volveremos a revisarlo. Mientras tanto, sigue visible.");
    setGuardados(datos);
    abrir(null);
  };

  if (!paso) {
    return (
      <div className={`${base.seccion} px-3 pt-3`}>
        <h1 className={base.titulo_evento}>{guardados.nombre}</h1>
        <div role="status">
          {aviso && <div className="alert alert-tlx d-flex gap-2 py-2 px-3"><FiCheck size={20} className="flex-shrink-0" aria-hidden="true" /> {aviso}</div>}
        </div>
        <ul className="list-unstyled m-0">
          {SECCIONES.map(({ paso: p, nombre, ayuda, Icono }) => (
            <li key={p}>
              <button type="button" className={`${base.fila} ${estilos.fila_boton}`} onClick={() => abrir(p)}>
                <Icono size={20} className={base.icono_localidad} aria-hidden="true" />
                <span className="flex-grow-1">
                  <span className={`${base.nombre} d-block`}>{nombre}</span>
                  <span className={`${base.detalle} d-block`}>{ayuda}</span>
                </span>
                <FiChevronRight size={20} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <form className={`${base.seccion} px-3 pt-3`} onSubmit={guardar} noValidate>
      <h1 className={`${base.titulo_evento} mb-3`}>{SECCIONES.find((s) => s.paso === paso)?.nombre}</h1>
      {paso === 1 && <PasoGiro elegido={datos.giro} error={errores.giro} alElegir={(clave) => cambiar({ giro: clave })} />}
      {paso === 2 && <PasoDatos datos={datos} errores={errores} giro={giro} cambiar={cambiar} />}
      {paso === 3 && <PasoUbicacion datos={datos} errores={errores} mapa="normal" cambiar={cambiar} />}
      {paso === 4 && <PasoFotos fotos={fotos} cambiarFotos={(c) => setFotos((f) => ({ ...f, ...c }))} />}
      {seRevisa && paso !== 4 && paso !== 3 && (
        <p className="alert alert-tlx py-2 px-3">Si cambias el nombre o el giro, volveremos a revisar tu negocio.</p>
      )}
      <div className="d-flex gap-2 mt-4">
        <button type="button" className={`btn btn-outline-secondary ${estilos.campo}`} onClick={() => { setDatos(guardados); abrir(null); }}>Cancelar</button>
        <button type="submit" className="btn btn-tlx flex-grow-1">Guardar</button>
      </div>
    </form>
  );
}
