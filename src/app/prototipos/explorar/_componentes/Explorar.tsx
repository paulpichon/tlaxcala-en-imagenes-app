"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FiAlertCircle, FiCalendar, FiMap, FiNavigation, FiPlus, FiTrendingUp, FiX } from "react-icons/fi";
import Spinner from "@/app/components/spinner";
import pestanas from "@/app/ui/inicio/pestanas.module.css";
import { CUANDO, cuandoDesde, obtenerEventos, textoEventos, type Evento } from "../_datos/eventos";
import { PERIODOS, claveDe, obtenerLugares, periodoDesde, textoConteo, type LugarMovimiento } from "../_datos/movimiento";
import ListaEventos from "./ListaEventos";
import ListaMovimiento, { enlaceLugar } from "./ListaMovimiento";
import ResumenSemanal from "./ResumenSemanal";
import MapaExplorar, { type PuntoMapa } from "./MapaExplorar";
import Marco from "./Marco";
import estilos from "../_ui/explorar.module.css";

const ESTADOS = {
  normal: "Normal",
  cargando: "Cargando",
  vacio: "Vacío",
  error: "Error",
  sinmapa: "Sin mapa",
  sinpermiso: "Ubicación negada",
  nofundador: "Menú de no fundador",
  correo: "A futuro: resumen por correo",
  terceros: "A futuro: negocios y usuarios",
} as const;
type Estado = keyof typeof ESTADOS;

type Capa = "eventos" | "movimiento";
const CAPAS = [
  { valor: "eventos", etiqueta: "Eventos", Icono: FiCalendar },
  { valor: "movimiento", etiqueta: "Movimiento", Icono: FiTrendingUp },
] as const;

const sumarAsistentes = (lista: Evento[]) => lista.reduce((total, e) => total + e.asistentes, 0);

/** Los días de una misma feria cuentan como un solo evento. */
const contarEventos = (lista: Evento[]) => new Set(lista.map((e) => e.serie ?? e.id)).size;

/** Un marcador por lugar, con su número de eventos. Los cancelados no cuentan. */
function puntosDeEventos(eventos: Evento[]): PuntoMapa[] {
  const porLugar = new Map<string, Evento[]>();
  for (const e of eventos) {
    if (e.estado !== "cancelado") porLugar.set(e.claveLugar, [...(porLugar.get(e.claveLugar) ?? []), e]);
  }
  return [...porLugar.values()]
    .sort((a, b) => contarEventos(b) - contarEventos(a) || sumarAsistentes(b) - sumarAsistentes(a))
    .map((lista) => ({
      clave: lista[0].claveLugar,
      coordenadas: lista[0].coordenadas,
      texto: String(contarEventos(lista)),
      etiqueta: `${lista[0].localidad}, ${textoEventos(contarEventos(lista))}`,
      lado: 26,
      destacado: true,
      forma: "cuadro",
    }));
}

export default function Explorar() {
  const parametros = useSearchParams();
  const capa: Capa = parametros.get("capa") === "movimiento" ? "movimiento" : "eventos";
  const periodo = periodoDesde(parametros.get("periodo"));
  const cuando = cuandoDesde(parametros.get("cuando"));
  const [estado, setEstado] = useState<Estado>("normal");
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [cerca, setCerca] = useState(false);
  const [avisoUbicacion, setAvisoUbicacion] = useState(false);
  const [mapaFallo, setMapaFallo] = useState(false);

  const enEventos = capa === "eventos";
  const lugares = useMemo(
    () => (estado === "vacio" ? [] : obtenerLugares(periodo)),
    [periodo, estado]
  );
  const eventos = useMemo(
    () => (estado === "vacio" ? [] : obtenerEventos(cuando, estado === "terceros")),
    [cuando, estado]
  );
  const puntos = useMemo<PuntoMapa[]>(() => {
    if (enEventos) return puntosDeEventos(eventos);
    // Lo mismo que ordena la lista da el tamaño: personas o, desde el inicio, fotos
    const pesoDe = (l: LugarMovimiento) => (periodo === "inicio" ? l.posteos : l.personas);
    const maximo = Math.max(...lugares.map(pesoDe), 1);
    const municipios = lugares.filter((l) => l.tipo === "municipio");
    return [
      ...municipios.map((l, i): PuntoMapa => ({
        clave: claveDe(l),
        coordenadas: l.coordenadas,
        texto: String(i + 1),
        etiqueta: `${l.nombre}, puesto ${i + 1}`,
        lado: Math.round(22 + 12 * Math.sqrt(pesoDe(l) / maximo)),
        destacado: l.enMovimiento,
        forma: "circulo",
      })),
      ...lugares.filter((l) => l.tipo === "localidad").map((l): PuntoMapa => ({
        clave: claveDe(l),
        coordenadas: l.coordenadas,
        texto: l.nombre,
        etiqueta: `${l.nombre}, localidad de ${l.nombreMunicipio}`,
        lado: 0,
        destacado: l.enMovimiento,
        forma: "rotulo",
      })),
    ];
  }, [enEventos, eventos, lugares, periodo]);

  // Si el lugar elegido no está en lo que se muestra ahora, no hay selección
  const elegido = puntos.some((p) => p.clave === seleccion) ? seleccion : null;
  const lugarElegido = lugares.find((l) => claveDe(l) === elegido);
  const eventosVisibles = elegido ? eventos.filter((e) => e.claveLugar === elegido) : eventos;
  const sinMapa = mapaFallo || estado === "sinmapa";
  const hayDatos = enEventos ? eventos.length > 0 : lugares.length > 0;

  /** `replace`: «Atrás» no recorre capas ni periodos, igual que las pestañas de /inicio. */
  const cambiarUrl = (cambios: { capa?: Capa; periodo?: string; cuando?: string }) => {
    const url = new URLSearchParams(window.location.search);
    Object.entries(cambios).forEach(([clave, valor]) => url.set(clave, valor));
    window.history.replaceState(null, "", `?${url}`);
  };
  const tiempos = enEventos
    ? CUANDO.map((c) => ({ ...c, activo: c.valor === cuando, elegir: () => cambiarUrl({ cuando: c.valor }) }))
    : PERIODOS.map((p) => ({ ...p, activo: p.valor === periodo, elegir: () => cambiarUrl({ periodo: p.valor }) }));

  const alternarCerca = () => {
    if (estado === "sinpermiso") setAvisoUbicacion(true);
    else setCerca((v) => !v);
  };

  let titulo = enEventos ? "Próximos eventos" : "Donde más se está publicando";
  if (!enEventos && periodo === "inicio") titulo = "Lugares con más fotos";
  if (cerca) titulo = "Más cerca de ti";

  return (
    <Marco fundador={estado !== "nofundador"}>
      <div className={`${estilos.prototipo} px-3 py-2`}>
        <label className="d-flex align-items-center gap-2 flex-grow-1">
          <span className="text-nowrap fw-semibold">Datos falsos</span>
          <select
            className="form-select"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value as Estado);
              setCerca(false);
              setAvisoUbicacion(false);
              setMapaFallo(false);
            }}
          >
            {Object.entries(ESTADOS).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
          </select>
        </label>
        {enEventos && <Link href="/prototipos/explorar/resumen">Aviso del jueves</Link>}
      </div>

      <div className={`${estilos.capas} mx-3 my-2`} role="group" aria-label="Qué ver en el mapa">
        {CAPAS.map(({ valor, etiqueta, Icono }) => (
          <button
            key={valor}
            type="button"
            aria-pressed={valor === capa}
            className={`${estilos.capa} ${valor === capa ? estilos.capa_activa : ""}`}
            onClick={() => {
              setSeleccion(null);
              cambiarUrl({ capa: valor });
            }}
          >
            <Icono size={18} aria-hidden="true" /> {etiqueta}
          </button>
        ))}
      </div>

      <div className={`${pestanas.barra} ${estilos.pestanas}`} role="group" aria-label={enEventos ? "Cuándo" : "Periodo"}>
        {tiempos.map(({ valor, etiqueta, activo, elegir }) => (
          <button
            key={valor}
            type="button"
            aria-pressed={activo}
            className={`${pestanas.pestana} ${estilos.periodo} ${activo ? pestanas.activa : ""}`}
            onClick={elegir}
          >
            {etiqueta}
          </button>
        ))}
      </div>

      {estado === "cargando" ? (
        <div className="d-flex justify-content-center py-5" role="status" aria-label="Cargando"><Spinner /></div>
      ) : estado === "error" ? (
        <div className="text-center p-4 mt-4">
          <FiAlertCircle size={40} className={`${estilos.icono_estado} mb-3`} aria-hidden="true" />
          <p>No pudimos cargar {enEventos ? "los eventos" : "los lugares"}.</p>
          <button type="button" className="btn btn-tlx" onClick={() => setEstado("normal")}>Reintentar</button>
        </div>
      ) : (
        <>
          {sinMapa ? (
            <p className={`${estilos.aviso_mapa} m-0 px-3 py-2`}>
              <FiMap size={18} aria-hidden="true" /> El mapa no está disponible en este momento.
            </p>
          ) : (
            <div className={estilos.mapa}>
              <MapaExplorar
                puntos={puntos}
                seleccion={elegido}
                onSeleccionar={setSeleccion}
                onError={() => setMapaFallo(true)}
              />
            </div>
          )}

          <div aria-live="polite">
            {!sinMapa && elegido && (
              <div className={`${estilos.ficha} d-flex align-items-center gap-2 mx-3 mt-3 p-3`}>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <div className={`${estilos.nombre} text-truncate`}>
                    {enEventos ? eventosVisibles[0]?.localidad : lugarElegido?.nombre}
                  </div>
                  <div className={estilos.detalle}>
                    {enEventos
                      ? "Solo ves los eventos de este lugar"
                      : lugarElegido && textoConteo(lugarElegido, periodo)}
                  </div>
                  {lugarElegido && (lugarElegido.tipo === "localidad" || lugarElegido.localidadPrincipal) && (
                    <div className={estilos.detalle}>
                      {lugarElegido.tipo === "localidad"
                        ? `En ${lugarElegido.nombreMunicipio}`
                        : `Sobre todo en ${lugarElegido.localidadPrincipal}`}
                    </div>
                  )}
                </div>
                {!enEventos && lugarElegido && (
                  <Link href={enlaceLugar(lugarElegido, periodo)} className="btn btn-tlx flex-shrink-0">Ver fotos</Link>
                )}
                <button type="button" className={estilos.cerrar} aria-label="Quitar selección" onClick={() => setSeleccion(null)}>
                  <FiX size={20} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <section className={`${estilos.seccion} px-3 pt-3`} aria-labelledby="titulo-explorar">
            <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
              <h1 id="titulo-explorar" className={`${estilos.titulo} m-0`}>{titulo}</h1>
              {hayDatos && (
                <button
                  type="button"
                  className={`${estilos.cerca} ${cerca ? estilos.cerca_activa : ""}`}
                  aria-pressed={cerca}
                  onClick={alternarCerca}
                >
                  <FiNavigation size={14} aria-hidden="true" /> Cerca de mí
                </button>
              )}
            </div>

            {avisoUbicacion && (
              <div className="alert alert-warning py-2 px-3" role="alert">
                No tenemos permiso para ver tu ubicación. Puedes activarlo en los ajustes de tu navegador.
              </div>
            )}

            {!hayDatos && enEventos && (
              <div className="text-center p-4">
                <FiCalendar size={40} className={`${estilos.icono_estado} mb-3`} aria-hidden="true" />
                <p>No hay eventos en estas fechas.</p>
                {cuando !== "30d" && (
                  <button type="button" className="btn btn-tlx" onClick={() => cambiarUrl({ cuando: "30d" })}>Ver 30 días</button>
                )}
              </div>
            )}
            {!hayDatos && !enEventos && (
              <div className="text-center p-4">
                <FiMap size={40} className={`${estilos.icono_estado} mb-3`} aria-hidden="true" />
                <p>Aún no hay publicaciones en este periodo.</p>
                {periodo !== "inicio" && (
                  <button type="button" className="btn btn-outline-secondary me-2" onClick={() => cambiarUrl({ periodo: "inicio" })}>Desde el inicio</button>
                )}
                <button type="button" className="btn btn-tlx">Publicar</button>
              </div>
            )}
            {hayDatos && enEventos && <ListaEventos eventos={eventosVisibles} cuando={cuando} cerca={cerca} />}
            {hayDatos && !enEventos && (
              <ListaMovimiento lugares={lugares} periodo={periodo} seleccion={elegido} cerca={cerca} />
            )}

            {enEventos && (
              <>
                {estado === "correo" && <ResumenSemanal />}
                {estado !== "nofundador" && (
                  <Link href="/prototipos/explorar/sugerir" className={`${estilos.sugerir} mt-3`}>
                    <FiPlus size={18} aria-hidden="true" /> ¿Falta un evento? Sugiérelo
                  </Link>
                )}
              </>
            )}
          </section>
        </>
      )}
    </Marco>
  );
}
