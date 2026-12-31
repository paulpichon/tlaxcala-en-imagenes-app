"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCalendar, FiCamera, FiCheck, FiClock, FiMapPin, FiTag } from "react-icons/fi";
import { useAuth } from "@/context/AuthContext";
import { useAhora } from "@/app/hooks/useAhora";
import {
  ApiErrorCode,
  esInsigniaRequerida,
  isApiErrorCode,
  isNotFound,
  isValidationFailed,
} from "@/lib/apiClient";
import { actualizarEvento, anotarAsistencia, hayListaGuardada, marcarVuelta } from "@/lib/cacheExplorar";
import { descargarIcs } from "@/lib/calendario";
import { detalleLoader } from "@/lib/cloudinary/cloudinaryLoader";
import { admiteFotos, enlaceComoLlegar, lugarCompleto, ubicacionDeEvento, yaTermino } from "@/lib/eventos";
import { guardarAsistencia, mensajeErrorExplorar, obtenerEvento } from "@/lib/explorarApi";
import { textoDia, textoDiaCorto, textoDiaInicial, textoHora, textoHorario } from "@/lib/fechasTlaxcala";
import type { CuandoEventos, EventoDetalle } from "@/types/types";
import CrearPosteoModal from "../CrearPosteoModal";
import ErrorCarga from "../ErrorCarga";
import Spinner from "../spinner";
import TextoConEnlaces from "../TextoConEnlaces";
import ToastGlobal from "../ToastGlobal";
import AvisoSoloFundadores from "./AvisoSoloFundadores";
import OfrecerNotificaciones from "./OfrecerNotificaciones";
import pantalla from "@/app/ui/configuracion/pantalla.module.css";
import estilos from "@/app/ui/explorar/explorar.module.css";

interface Props {
  id: string;
  /** Fechas de la lista de donde viene. `null`: abrió la ficha desde un aviso. */
  cuando: CuandoEventos | null;
}

export default function DetalleEvento({ id, cuando }: Props) {
  const { fetchWithAuth } = useAuth();
  const router = useRouter();
  const volviendo = useRef(false);
  const [evento, setEvento] = useState<EventoDetalle | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [toast, setToast] = useState("");
  const cerrarToast = useCallback(() => setToast(""), []);
  const carga = useRef(0);

  /** Pide la ficha. Si ya hay una a la vista, se queda hasta que llegue la nueva. */
  const cargar = useCallback(async () => {
    const propia = ++carga.current;
    setError(null);
    try {
      const nuevo = await obtenerEvento(fetchWithAuth, id);
      if (propia !== carga.current) return;
      setEvento(nuevo);
      const { descripcion: _descripcion, otrosDias: _otrosDias, ...comun } = nuevo;
      actualizarEvento(comun);
    } catch (err) {
      if (propia === carga.current) setError(err);
    }
  }, [fetchWithAuth, id]);

  useEffect(() => {
    void cargar();
    return () => {
      carga.current++;
    };
  }, [cargar]);

  const alCambiarAsistencia = useCallback(
    (cambios: Partial<EventoDetalle>) => setEvento((e) => (e ? { ...e, ...cambios } : e)),
    []
  );

  /** Si vino de la lista, retrocede en el historial; si no, el enlace la abre. */
  const volver = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // abre otra pestaña
    if (!cuando || !hayListaGuardada()) return marcarVuelta();
    e.preventDefault();
    if (volviendo.current) return; // un segundo toque saldría también de la lista
    volviendo.current = true;
    router.back();
  };

  let contenido;
  if (esInsigniaRequerida(error)) contenido = <AvisoSoloFundadores />;
  // Un id con otro formato (`422`) tampoco es un evento
  else if (isNotFound(error) || isValidationFailed(error)) {
    contenido = (
      <div className="text-center p-4 mt-4">
        <FiCalendar size={40} className={`${estilos.icono_estado} mb-3`} aria-hidden="true" />
        <p>Este evento no está disponible.</p>
        <Link href="/explorar" className="btn btn-tlx">Ver eventos</Link>
      </div>
    );
  } else if (error) {
    contenido = (
      <div className="p-4">
        <ErrorCarga mensaje={mensajeErrorExplorar(error, "cargar_evento")} onReintentar={cargar} />
      </div>
    );
  } else if (!evento) {
    contenido = <div className="d-flex justify-content-center py-5" role="status" aria-label="Cargando evento"><Spinner /></div>;
  } else {
    contenido = (
      <Ficha evento={evento} cuando={cuando} onCambio={alCambiarAsistencia} onRecargar={cargar} onError={setError} onAviso={setToast} />
    );
  }

  return (
    <>
      <div className={`${pantalla.encabezado} d-flex align-items-center border-bottom px-2 py-1`}>
        <Link
          href={cuando ? `/explorar?cuando=${cuando}` : "/explorar?origen=aviso"}
          className={pantalla.volver}
          aria-label="Volver a los eventos"
          onClick={volver}
          scroll={false} // la lista fija su scroll al montarse
        >
          <FiArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className={`${pantalla.titulo} flex-grow-1 text-center`}>Evento</div>
        <span className={pantalla.espaciador} />
      </div>
      {contenido}
      <ToastGlobal message={toast} type="danger" onClose={cerrarToast} />
    </>
  );
}

interface PropsFicha {
  evento: EventoDetalle;
  cuando: CuandoEventos | null;
  onCambio: (cambios: Partial<EventoDetalle>) => void;
  onRecargar: () => Promise<void>;
  onError: (error: unknown) => void;
  onAviso: (mensaje: string) => void;
}

function Ficha({ evento, cuando, onCambio, onRecargar, onError, onAviso }: PropsFicha) {
  const { fetchWithAuth } = useAuth();
  const ahora = useAhora();
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);
  // Solo tras marcarlo en esta visita: al volver a abrir la ficha no se insiste
  const [recienMarcado, setRecienMarcado] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const ubicacion = useMemo(() => ubicacionDeEvento(evento), [evento]);

  const { voyAIr, recordatorioAt, asistentes } = evento;
  const cancelado = evento.estado === "cancelado";
  const vigente = !cancelado && !yaTermino(evento, ahora);

  const alternar = async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    setGuardando(true);
    try {
      const respuesta = await guardarAsistencia(fetchWithAuth, evento.id, !voyAIr);
      anotarAsistencia(respuesta);
      onCambio(respuesta);
      setRecienMarcado(respuesta.voyAIr);
    } catch (err) {
      if (isApiErrorCode(err, ApiErrorCode.EVENTO_CANCELADO) || isApiErrorCode(err, ApiErrorCode.EVENTO_TERMINADO)) {
        onAviso(
          isApiErrorCode(err, ApiErrorCode.EVENTO_CANCELADO) ? "Este evento se canceló." : "Este evento ya terminó."
        );
        await onRecargar();
      } else if (isNotFound(err) || esInsigniaRequerida(err)) onError(err);
      else onAviso(mensajeErrorExplorar(err, "asistencia_evento"));
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  };

  const notas = [
    asistentes !== null && `${asistentes} personas van a ir`,
    voyAIr &&
      recordatorioAt &&
      Date.parse(recordatorioAt) > ahora &&
      `Te lo recordaremos el ${textoDia(recordatorioAt)} a las ${textoHora(recordatorioAt)}`,
  ].filter(Boolean);

  return (
    <article className={estilos.seccion}>
      {evento.cartel && (
        <Image
          src={evento.cartel}
          loader={detalleLoader}
          alt={`Cartel de ${evento.titulo}`}
          width={620}
          height={620}
          sizes="(min-width: 768px) 620px, 100vw"
          className={estilos.cartel}
          priority
        />
      )}

      <div className="px-3 pt-3">
        <h1 className={estilos.titulo_evento}>{evento.titulo}</h1>

        {evento.estado !== "programado" && (
          <div className={`alert ${cancelado ? "alert-danger" : "alert-warning"} py-2 px-3 text-break`} role="status">
            <strong>{cancelado ? "Cancelado." : "Hubo un cambio."}</strong> {evento.aviso}
          </div>
        )}

        <ul className="list-unstyled mb-3">
          <li className={estilos.dato}><FiCalendar size={20} aria-hidden="true" /><span>{textoDiaInicial(evento.inicio)}</span></li>
          <li className={estilos.dato}><FiClock size={20} aria-hidden="true" /><span>{evento.finEstimado ? textoHora(evento.inicio) : textoHorario(evento.inicio, evento.fin)}</span></li>
          <li className={estilos.dato}>
            <FiMapPin size={20} aria-hidden="true" />
            <span>
              {lugarCompleto(evento)}
              <a className={estilos.enlace_mapa} href={enlaceComoLlegar(evento)} target="_blank" rel="noopener noreferrer">
                Cómo llegar
              </a>
            </span>
          </li>
          {evento.costo && (
            <li className={estilos.dato}><FiTag size={20} aria-hidden="true" /><span>{evento.costo}</span></li>
          )}
        </ul>

        {yaTermino(evento, ahora) && !cancelado && <p className="mb-3">Este evento ya terminó.</p>}

        {vigente ? (
          <div className="mb-3">
            <button
              type="button"
              className={`btn ${voyAIr ? "btn-outline-secondary" : "btn-tlx"} w-100 ${estilos.boton}`}
              aria-pressed={voyAIr}
              disabled={guardando}
              onClick={alternar}
            >
              {guardando ? "Guardando…" : voyAIr ? <><FiCheck size={18} aria-hidden="true" /> Vas a ir</> : "Voy a ir"}
            </button>
            <p className={`${estilos.detalle} text-center mt-2 mb-0`} aria-live="polite">{notas.join(". ")}</p>
            {voyAIr && recienMarcado && <OfrecerNotificaciones />}
          </div>
        ) : (
          voyAIr && (
            <button
              type="button"
              className={`btn btn-outline-secondary w-100 mb-3 ${estilos.boton}`}
              disabled={guardando}
              onClick={alternar}
            >
              {guardando ? "Guardando…" : "Quitar «Voy a ir»"}
            </button>
          )
        )}

        {admiteFotos(evento, ahora) && (
          <button
            type="button"
            className={`btn btn-outline-secondary w-100 mb-3 ${estilos.boton}`}
            onClick={() => setPublicando(true)}
          >
            <FiCamera size={18} aria-hidden="true" /> Publicar mi foto
          </button>
        )}

        {vigente && (
          <div className="mb-3">
            <button
              type="button"
              className={`btn btn-outline-secondary w-100 ${estilos.boton}`}
              onClick={() => descargarIcs(evento)}
            >
              <FiCalendar size={18} aria-hidden="true" /> Agregar a mi calendario
            </button>
            <p className={`${estilos.detalle} text-center mt-2 mb-0`}>
              Si el evento cambia, tu calendario no se actualiza.
            </p>
          </div>
        )}

        {evento.otrosDias.length > 0 && (
          <section className="mb-4" aria-labelledby="otros-dias">
            <h2 id="otros-dias" className={estilos.titulo}>Otros días</h2>
            <div className="d-flex flex-wrap gap-2">
              {evento.otrosDias.map((dia) => (
                <Link
                  key={dia.id}
                  href={`/explorar/evento/${dia.id}${cuando ? `?cuando=${cuando}` : ""}`}
                  className={estilos.otro_dia}
                  replace // «Atrás» vuelve a la lista, no al día anterior
                >
                  <span className={dia.estado === "cancelado" ? "text-decoration-line-through" : undefined}>
                    {textoDiaCorto(dia.inicio)}
                  </span>
                  {dia.estado === "cancelado" && (
                    <span className={`${estilos.etiqueta} ${estilos.etiqueta_peligro}`}>Cancelado</span>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {evento.descripcion && (
          <>
            <h2 className={estilos.titulo}>Acerca del evento</h2>
            <p className={estilos.descripcion}><TextoConEnlaces texto={evento.descripcion} /></p>
          </>
        )}

        {evento.publicador.nombre && (
          <p className={`${estilos.publicador} ${estilos.detalle} pt-3 mb-0`}>
            Publicado por <span className={estilos.nombre}>{evento.publicador.nombre}</span>
          </p>
        )}
      </div>

      {/* Siempre montado: su aviso de éxito se ve después de cerrarse */}
      <CrearPosteoModal show={publicando} onClose={() => setPublicando(false)} ubicacionInicial={ubicacion} />
    </article>
  );
}
