"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentProps } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { FiCalendar, FiMap, FiNavigation, FiX } from "react-icons/fi";
import { useAhora } from "@/app/hooks/useAhora";
import { useEventos } from "@/app/hooks/useEventos";
import { useMiPosicion } from "@/app/hooks/useMiPosicion";
import { esInsigniaRequerida } from "@/lib/apiClient";
import {
  CUANDO_EVENTOS,
  claveLugar,
  leerCuando,
  leerOrigen,
  nombreLocalidad,
  puntosDeEventos,
  yaTermino,
} from "@/lib/eventos";
import { mensajeErrorExplorar } from "@/lib/explorarApi";
import type { CuandoEventos } from "@/types/types";
import ErrorCarga from "../ErrorCarga";
import { EtiquetaSoloFundadores } from "../fundadores/SoloFundadores";
import Spinner from "../spinner";
import AvisoSoloFundadores from "./AvisoSoloFundadores";
import ListaEventos from "./ListaEventos";
import type MapaExplorar from "./MapaExplorar";
import pestanas from "@/app/ui/inicio/pestanas.module.css";
import estilos from "@/app/ui/explorar/explorar.module.css";

type PropsMapa = ComponentProps<typeof MapaExplorar>;

/** Ocupa el lugar del mapa si su código no se pudo descargar. */
function MapaSinDescargar({ onError }: PropsMapa) {
  useEffect(onError, [onError]);
  return null;
}
const Mapa = dynamic<PropsMapa>(
  () => import("./MapaExplorar").then((m) => m.default).catch(() => MapaSinDescargar),
  { ssr: false }
);

/** `replace`: «Atrás» no recorre las fechas, igual que las pestañas de `/inicio`. */
function elegirFechas(valor: CuandoEventos) {
  const parametros = new URLSearchParams(window.location.search);
  parametros.set("cuando", valor);
  window.history.replaceState(null, "", `?${parametros}`);
}

// Al volver de un evento, un mapa que ya falló no se intenta otra vez: aparecería y
// desaparecería, y la lista ya no quedaría en el mismo punto
let mapaFalloAntes = false;

/** Agenda de eventos de Tlaxcala. El mapa es un apoyo: sin él, la lista funciona igual. */
export default function Explorar() {
  const parametros = useSearchParams();
  const cuando = leerCuando(parametros.get("cuando")) ?? "fin";
  const { eventos: cargados, cargando, error, reintentar, restaurada } = useEventos(
    cuando,
    leerOrigen(parametros.get("origen"))
  );
  const ahora = useAhora();
  const [mapaFallo, setMapaFallo] = useState(() => restaurada && mapaFalloAntes);
  useEffect(() => {
    mapaFalloAntes = mapaFallo;
  }, [mapaFallo]);
  const alFallarMapa = useCallback(() => setMapaFallo(true), []);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const cerca = useMiPosicion();

  // Los que terminan con la pantalla abierta salen de la lista. Depende de cuántos quedan y no
  // de la hora, para no volver a crear los marcadores cada minuto.
  const quedan = cargados.filter((e) => !yaTermino(e, ahora)).length;
  const eventos = useMemo(() => cargados.filter((e) => !yaTermino(e, ahora)), [cargados, quedan]);
  const puntos = useMemo(() => puntosDeEventos(eventos), [eventos]);
  // Sin mapa, o si el lugar elegido no tiene eventos en estas fechas, no hay selección
  const elegido = !mapaFallo && puntos.features.some((f) => f.properties.clave === seleccion) ? seleccion : null;
  const visibles = elegido ? eventos.filter((e) => claveLugar(e) === elegido) : eventos;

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

      {mapaFallo ? (
        <p className={`${estilos.aviso_mapa} m-0 px-3 py-2`} role="status">
          <FiMap size={18} aria-hidden="true" /> El mapa no está disponible en este momento.
        </p>
      ) : (
        <div className={estilos.mapa}>
          <Mapa
            puntos={puntos}
            seleccion={elegido}
            onSeleccionar={(clave) => setSeleccion(clave === elegido ? null : clave)}
            onError={alFallarMapa}
          />
        </div>
      )}

      <div aria-live="polite">
        {elegido && (
          <div className={`${estilos.recuadro} d-flex align-items-center gap-2 mx-3 mt-3 p-3`}>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
              <div className={`${estilos.nombre} ${estilos.dos_lineas}`}>{nombreLocalidad(visibles[0]) || visibles[0].lugar}</div>
              <div className={estilos.detalle}>Solo ves los eventos de este lugar</div>
            </div>
            <button type="button" className={estilos.cerrar} aria-label="Ver todos los lugares" onClick={() => setSeleccion(null)}>
              <FiX size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <section className={`${estilos.seccion} px-3 pt-3`} aria-labelledby="titulo-explorar">
        <EtiquetaSoloFundadores />
        <div className="d-flex align-items-center justify-content-between gap-2 mt-2 mb-2">
          <h1 id="titulo-explorar" className={`${estilos.titulo} m-0`}>
            {cerca.posicion ? "Más cerca de ti" : "Próximos eventos"}
          </h1>
          {eventos.length > 0 && (
            <button
              type="button"
              className={`${estilos.cerca} ${cerca.posicion ? estilos.cerca_activa : ""}`}
              aria-pressed={cerca.posicion !== null}
              onClick={cerca.alternar}
            >
              <FiNavigation size={14} aria-hidden="true" /> {cerca.buscando ? "Buscando…" : "Cerca de mí"}
            </button>
          )}
        </div>
        {cerca.error && <div className="alert alert-warning py-2 px-3" role="alert">{cerca.error}</div>}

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
          <ListaEventos eventos={visibles} cuando={cuando} ahora={ahora} desde={cerca.posicion} />
        )}
      </section>
    </>
  );
}
