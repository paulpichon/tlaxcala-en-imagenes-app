"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { FiCalendar } from "react-icons/fi";
import { useAhora } from "@/app/hooks/useAhora";
import { useEventos } from "@/app/hooks/useEventos";
import { esInsigniaRequerida } from "@/lib/apiClient";
import { CUANDO_EVENTOS, leerCuando, leerOrigen, yaTermino } from "@/lib/eventos";
import { mensajeErrorExplorar } from "@/lib/explorarApi";
import type { CuandoEventos } from "@/types/types";
import ErrorCarga from "../ErrorCarga";
import { EtiquetaSoloFundadores } from "../fundadores/SoloFundadores";
import Spinner from "../spinner";
import AvisoSoloFundadores from "./AvisoSoloFundadores";
import ListaEventos from "./ListaEventos";
import pestanas from "@/app/ui/inicio/pestanas.module.css";
import estilos from "@/app/ui/explorar/explorar.module.css";

/** `replace`: «Atrás» no recorre las fechas, igual que las pestañas de `/inicio`. */
function elegirFechas(valor: CuandoEventos) {
  const parametros = new URLSearchParams(window.location.search);
  parametros.set("cuando", valor);
  window.history.replaceState(null, "", `?${parametros}`);
}

/** Agenda de eventos de Tlaxcala. */
export default function Explorar() {
  const parametros = useSearchParams();
  const cuando = leerCuando(parametros.get("cuando")) ?? "fin";
  const { eventos: cargados, cargando, error, reintentar } = useEventos(cuando, leerOrigen(parametros.get("origen")));
  const ahora = useAhora();
  // Los que terminan con la pantalla abierta salen de la lista
  const eventos = useMemo(() => cargados.filter((e) => !yaTermino(e, ahora)), [cargados, ahora]);

  if (esInsigniaRequerida(error)) return <AvisoSoloFundadores />;

  return (
    <>
      <div className={pestanas.barra} role="group" aria-label="Cuándo">
        {CUANDO_EVENTOS.map(({ valor, etiqueta }) => (
          <button
            key={valor}
            type="button"
            aria-pressed={valor === cuando}
            className={`${pestanas.pestana} ${valor === cuando ? pestanas.activa : ""}`}
            onClick={() => elegirFechas(valor)}
          >
            {etiqueta}
          </button>
        ))}
      </div>

      <section className={`${estilos.seccion} px-3 pt-3`} aria-labelledby="titulo-explorar">
        <EtiquetaSoloFundadores />
        <div className="d-flex align-items-center justify-content-between gap-2 mt-2 mb-2">
          <h1 id="titulo-explorar" className={`${estilos.titulo} m-0`}>Próximos eventos</h1>
        </div>

        {cargando ? (
          <div className="d-flex justify-content-center py-5" role="status" aria-label="Cargando eventos"><Spinner /></div>
        ) : error ? (
          <ErrorCarga mensaje={mensajeErrorExplorar(error, "cargar_eventos")} onReintentar={reintentar} />
        ) : eventos.length === 0 ? (
          <div className="text-center p-4">
            <FiCalendar size={40} className={`${estilos.icono_estado} mb-3`} aria-hidden="true" />
            <p>No hay eventos en estas fechas.</p>
            {cuando !== "30d" && (
              <button type="button" className="btn btn-tlx" onClick={() => elegirFechas("30d")}>Ver 30 días</button>
            )}
          </div>
        ) : (
          <ListaEventos eventos={eventos} cuando={cuando} ahora={ahora} />
        )}
      </section>
    </>
  );
}
