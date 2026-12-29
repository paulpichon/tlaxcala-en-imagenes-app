"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { FiCheck, FiClock, FiShoppingBag } from "react-icons/fi";
import Declaracion from "./Declaracion";
import PasoGiro from "./PasoGiro";
import PasoDatos from "./PasoDatos";
import PasoUbicacion from "./PasoUbicacion";
import PasoFotos, { type Fotos } from "./PasoFotos";
import { buscarGiro } from "../_datos/giros";
import { MAPAS, type MapaEjemplo } from "../_datos/lugares";
import { DATOS_INICIALES, enfocarError, limpiarErrores, validarPaso, type Datos, type Errores } from "../_datos/registro";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

const PASOS = ["¿Qué tipo de negocio es?", "Datos del negocio", "Ubicación y horario", "Fotos"];

function Resultado({ Icono, titulo, children }: { Icono: typeof FiCheck; titulo: string; children: React.ReactNode }) {
  return (
    <div className="text-center px-4 py-5" role="status">
      <Icono size={40} className={`${base.icono_estado} mb-3`} aria-hidden="true" />
      <h1 className={base.titulo_evento}>{titulo}</h1>
      {children}
    </div>
  );
}

export default function Registro() {
  const [limite, setLimite] = useState(false);
  const [mapa, setMapa] = useState<MapaEjemplo>("normal");
  const [paso, setPaso] = useState(1);
  const [datos, setDatos] = useState<Datos>(DATOS_INICIALES);
  const [fotos, setFotos] = useState<Fotos>({ logo: null, portada: null, galeria: [] });
  const [errores, setErrores] = useState<Errores>({});
  const [enviado, setEnviado] = useState(false);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const primera = useRef(true);
  const giro = buscarGiro(datos.giro);
  const seRevisa = giro?.semaforo === "amarillo";

  // Al cambiar de paso se empieza desde arriba y el lector de pantalla anuncia el título
  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    window.scrollTo(0, 0);
    tituloRef.current?.focus({ preventScroll: true });
  }, [paso, enviado]);

  const cambiar = (cambios: Partial<Datos>) => {
    setDatos((d) => ({ ...d, ...cambios }));
    setErrores((e) => limpiarErrores(e, cambios));
  };

  const continuar = (evento: FormEvent) => {
    evento.preventDefault();
    const nuevos = validarPaso(paso, datos, giro);
    setErrores(nuevos);
    if (enfocarError(nuevos)) return;
    if (paso < PASOS.length) setPaso(paso + 1);
    else setEnviado(true);
  };

  const barra = (
    <div className={`${base.prototipo} px-3 py-2`}>
      <label className="d-flex align-items-center gap-2 flex-grow-1">
        <span className="text-nowrap fw-semibold">Datos falsos</span>
        <select className="form-select" value={limite ? "limite" : "normal"} onChange={(e) => setLimite(e.target.value === "limite")}>
          <option value="normal">Primer negocio</option>
          <option value="limite">Ya tiene 2 negocios</option>
        </select>
      </label>
      {paso === 3 && !enviado && !limite && (
        <select className="form-select w-auto flex-grow-1" aria-label="Estado del mapa" value={mapa} onChange={(e) => setMapa(e.target.value as MapaEjemplo)}>
          {Object.entries(MAPAS).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
        </select>
      )}
    </div>
  );

  if (limite) {
    return (
      <>
        {barra}
        <Resultado Icono={FiShoppingBag} titulo="Ya tienes 2 negocios">
          <p>Por ahora, cada persona puede registrar hasta 2.</p>
          <Link href="/prototipos/negocios" className="btn btn-tlx">Volver a Negocios</Link>
        </Resultado>
      </>
    );
  }

  if (enviado) {
    return (
      <>
        {barra}
        <Resultado Icono={seRevisa ? FiClock : FiCheck} titulo={seRevisa ? "Estamos revisando tu negocio" : "Tu negocio ya está en TlaxApp"}>
          <p>
            {seRevisa
              ? `Te avisaremos en un máximo de 5 días hábiles si ${datos.nombre.trim()} ya puede aparecer. Mientras tanto, puedes completar su ficha.`
              : `Ya pueden encontrar ${datos.nombre.trim()} y etiquetarlo en sus fotos.`}
          </p>
          <Link href="/prototipos/negocios/mis-negocios" className="btn btn-tlx">Ver mis negocios</Link>
          <p className={`${base.detalle} mt-3 mb-0`}>Prototipo: no se guardó nada.</p>
        </Resultado>
      </>
    );
  }

  return (
    <>
      {barra}
      <form className={`${base.seccion} px-3 pt-3`} onSubmit={continuar} noValidate>
        <div className={estilos.progreso} aria-hidden="true">
          {PASOS.map((nombre, i) => <span key={nombre} className={i < paso ? estilos.progreso_hecho : ""} />)}
        </div>
        <p className={`${base.detalle} mt-2 mb-0`}>Paso {paso} de {PASOS.length}</p>
        <h1 ref={tituloRef} tabIndex={-1} className={`${base.titulo_evento} mb-3`} style={{ outline: 0 }}>{PASOS[paso - 1]}</h1>

        {paso === 1 && <PasoGiro elegido={datos.giro} error={errores.giro} alElegir={(clave) => cambiar({ giro: clave })} />}
        {paso === 2 && <PasoDatos datos={datos} errores={errores} giro={giro} cambiar={cambiar} />}
        {paso === 3 && <PasoUbicacion key={mapa} datos={datos} errores={errores} mapa={mapa} cambiar={cambiar} />}
        {paso === 4 && (
          <>
            <PasoFotos fotos={fotos} cambiarFotos={(c) => setFotos((f) => ({ ...f, ...c }))} />
            <Declaracion datos={datos} errores={errores} cambiar={cambiar} />
          </>
        )}

        <div className="d-flex gap-2 mt-4">
          {paso > 1 && (
            <button type="button" className={`btn btn-outline-secondary ${estilos.campo}`} onClick={() => { setErrores({}); setPaso(paso - 1); }}>Atrás</button>
          )}
          <button type="submit" className="btn btn-tlx flex-grow-1">
            {paso < PASOS.length ? "Continuar" : seRevisa ? "Enviar a revisión" : "Publicar mi negocio"}
          </button>
        </div>
      </form>
    </>
  );
}
