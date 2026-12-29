"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FiAlertCircle, FiClock, FiCoffee, FiGift, FiPlus, FiSearch, FiShoppingBag, FiZap } from "react-icons/fi";
import Spinner from "@/app/components/spinner";
import Encabezado from "../../explorar/_componentes/Encabezado";
import Marco from "../../explorar/_componentes/Marco";
import TarjetaNegocio from "./TarjetaNegocio";
import { MUNICIPIOS, filtrarNegocios } from "../_datos/negocios";
import { HORAS, type HoraEjemplo } from "../_datos/horarios";
import type { Intencion } from "../_datos/giros";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

const ESTADOS = { normal: "Normal", cargando: "Cargando", vacio: "Aún sin negocios", error: "Error" } as const;
type Estado = keyof typeof ESTADOS;

const INTENCIONES = [
  { valor: "antojo", etiqueta: "Se me antoja", Icono: FiCoffee },
  { valor: "regalo", etiqueta: "Busco un regalo", Icono: FiGift },
  { valor: "urge", etiqueta: "Me urge", Icono: FiZap },
] as const;

export default function Directorio({ ahora: horaReal }: { ahora: number }) {
  const parametros = useSearchParams();
  const [estado, setEstado] = useState<Estado>("normal");
  const [hora, setHora] = useState<HoraEjemplo>("real");
  const ahora = HORAS[hora].valor ?? horaReal;

  // Los filtros viven en la URL: al volver de una ficha siguen puestos
  const texto = parametros.get("q") ?? "";
  const intencion = INTENCIONES.find((i) => i.valor === parametros.get("intencion"))?.valor ?? null;
  const municipio = MUNICIPIOS.find((m) => m === parametros.get("municipio")) ?? "";
  const abierto = parametros.get("abierto") === "1";
  const hayFiltros = !!(texto.trim() || intencion || municipio || abierto);

  const cambiar = (cambios: Record<string, string | null>) => {
    const url = new URLSearchParams(window.location.search);
    Object.entries(cambios).forEach(([clave, valor]) => (valor ? url.set(clave, valor) : url.delete(clave)));
    window.history.replaceState(null, "", url.size ? `?${url}` : window.location.pathname);
  };
  const quitarFiltros = () => cambiar({ q: null, intencion: null, municipio: null, abierto: null });

  const negocios = estado === "vacio" ? [] : filtrarNegocios({ texto, intencion: intencion as Intencion | null, municipio, abierto }, ahora);
  const total = negocios.length;

  return (
    <Marco>
      <Encabezado titulo="Negocios" volver="/prototipos/explorar" etiqueta="Volver a Explorar" />
      <div className={`${base.prototipo} px-3 py-2`}>
        <span className="text-nowrap fw-semibold">Datos falsos</span>
        <select className="form-select w-auto flex-grow-1" aria-label="Estado de la pantalla" value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
          {Object.entries(ESTADOS).map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
        </select>
        <select className="form-select w-auto flex-grow-1" aria-label="Hora simulada" value={hora} onChange={(e) => setHora(e.target.value as HoraEjemplo)}>
          {Object.entries(HORAS).map(([valor, { etiqueta }]) => <option key={valor} value={valor}>{etiqueta}</option>)}
        </select>
      </div>

      <div className={`${base.seccion} px-3 pt-3`}>
        <div className={`${estilos.buscador} mb-3`}>
          <FiSearch size={18} aria-hidden="true" />
          <input
            type="search" className="form-control" placeholder="¿Qué estás buscando?" aria-label="Buscar negocios"
            value={texto} maxLength={60} autoComplete="off" onChange={(e) => cambiar({ q: e.target.value })}
          />
        </div>

        <div className={`${estilos.intenciones} mb-3`} role="group" aria-label="Qué necesitas">
          {INTENCIONES.map(({ valor, etiqueta, Icono }) => (
            <button
              key={valor} type="button" aria-pressed={intencion === valor}
              className={`${estilos.intencion} ${intencion === valor ? estilos.intencion_activa : ""}`}
              onClick={() => cambiar({ intencion: intencion === valor ? null : valor })}
            >
              <Icono size={20} aria-hidden="true" /> <span className={base.nombre}>{etiqueta}</span>
            </button>
          ))}
          <button
            type="button" aria-pressed={abierto}
            className={`${estilos.intencion} ${abierto ? estilos.intencion_activa : ""}`}
            onClick={() => cambiar({ abierto: abierto ? null : "1" })}
          >
            <FiClock size={20} aria-hidden="true" /> <span className={base.nombre}>Abierto ahora</span>
          </button>
        </div>

        <select className={`form-select mb-3 ${estilos.campo}`} aria-label="Municipio" value={municipio} onChange={(e) => cambiar({ municipio: e.target.value })}>
          <option value="">Todo Tlaxcala</option>
          {MUNICIPIOS.map((m) => <option key={m}>{m}</option>)}
        </select>

        {estado === "cargando" ? (
          <div className="d-flex justify-content-center py-5" role="status" aria-label="Cargando"><Spinner /></div>
        ) : estado === "error" ? (
          <div className="text-center p-4">
            <FiAlertCircle size={40} className={`${base.icono_estado} mb-3`} aria-hidden="true" />
            <p>No pudimos cargar los negocios.</p>
            <button type="button" className="btn btn-tlx" onClick={() => setEstado("normal")}>Reintentar</button>
          </div>
        ) : (
          <>
            <div className="d-flex align-items-center justify-content-between gap-2">
              <h2 className={`${base.titulo} m-0`} aria-live="polite">
                {hayFiltros ? `${total} ${total === 1 ? "negocio" : "negocios"}` : "Para descubrir hoy"}
              </h2>
              {hayFiltros && total > 0 && <button type="button" className={estilos.enlace} onClick={quitarFiltros}>Quitar filtros</button>}
            </div>
            {!hayFiltros && total > 0 && (
              <p className={`${base.detalle} mb-3`}>El orden cambia cada día para que todos tengan la misma oportunidad.</p>
            )}

            {total === 0 ? (
              <div className="text-center p-4">
                <FiShoppingBag size={40} className={`${base.icono_estado} mb-3`} aria-hidden="true" />
                {estado === "vacio" ? (
                  <p className="mb-0">Aún no hay negocios. El tuyo puede ser el primero.</p>
                ) : (
                  <>
                    <p>Ningún negocio coincide con tu búsqueda.</p>
                    <button type="button" className="btn btn-outline-secondary" onClick={quitarFiltros}>Quitar filtros</button>
                  </>
                )}
              </div>
            ) : (
              <ul className="list-unstyled d-grid gap-3 mt-2 mb-0">
                {negocios.map((n) => <li key={n.slug} style={{ minWidth: 0 }}><TarjetaNegocio negocio={n} ahora={ahora} /></li>)}
              </ul>
            )}
          </>
        )}

        <Link href="/prototipos/negocios/registrar" className={`${base.sugerir} mt-4`}>
          <FiPlus size={18} aria-hidden="true" /> Registra tu negocio gratis
        </Link>
        <Link href="/prototipos/negocios/mis-negocios" className="d-flex align-items-center justify-content-center mt-2" style={{ minHeight: 44 }}>Mis negocios</Link>
      </div>
    </Marco>
  );
}
