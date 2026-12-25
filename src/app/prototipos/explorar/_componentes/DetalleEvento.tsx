"use client";

import { useState } from "react";
import Link from "next/link";
import { FiCalendar, FiCamera, FiCheck, FiClock, FiImage, FiMapPin, FiShare2, FiTag, FiUser } from "react-icons/fi";
import {
  ETIQUETA_PUBLICADOR, calcularRecordatorio, fechaCompleta, misEventos, textoAsistentes, textoDia, textoDiaCorto, textoHora, yaEmpezo,
  type Cuando, type Evento,
} from "../_datos/eventos";
import estilos from "../_ui/explorar.module.css";

type Momento = "real" | "antes" | "encurso" | "termino";

interface Props {
  evento: Evento;
  /** Otros días de la misma serie */
  dias: Evento[];
  cuando: Cuando;
  /** Vista de quien abre el enlace sin tener cuenta */
  publica: boolean;
}

export default function DetalleEvento({ evento, dias, cuando, publica }: Props) {
  const [momento, setMomento] = useState<Momento>("real");
  const [pideCuenta, setPideCuenta] = useState(false);
  const [foto, setFoto] = useState(false);
  const [compartido, setCompartido] = useState("");
  const [voy, setVoy] = useState(() => misEventos.has(evento.id));
  const cancelado = evento.estado === "cancelado";
  const termino = momento === "real" ? Date.parse(evento.fin) <= Date.now() : momento === "termino";
  const empezo = momento === "real" ? yaEmpezo(evento) : momento !== "antes";
  const asistentes = evento.asistentes + (voy ? 1 : 0);
  const [lng, lat] = evento.coordenadas;
  const etiqueta = ETIQUETA_PUBLICADOR[evento.publicador.tipo];

  // Solo se promete un aviso si de verdad da tiempo de mandarlo
  const recordatorio = voy && !empezo ? calcularRecordatorio(Date.parse(evento.inicio)) : null;
  const fechaAviso = recordatorio ? new Date(recordatorio).toISOString() : null;
  const notas = [
    textoAsistentes(asistentes),
    fechaAviso && `Te lo recordaremos el ${textoDia(fechaAviso)} a las ${textoHora(fechaAviso)}`,
  ].filter(Boolean);

  const compartir = async () => {
    const url = `${window.location.origin}/prototipos/explorar/evento/${evento.id}?vista=publica`;
    const texto = `${evento.titulo}: ${textoDia(evento.inicio)}, ${textoHora(evento.inicio)}, ${evento.localidad}`;
    try {
      if (navigator.share) await navigator.share({ title: evento.titulo, text: texto, url });
      else {
        await navigator.clipboard.writeText(url);
        setCompartido("Enlace copiado");
      }
    } catch (error) {
      // Cerrar el menú de compartir no es un error
      if ((error as Error).name !== "AbortError") setCompartido("No se pudo compartir. Inténtalo de nuevo.");
    }
  };

  const alternar = () => {
    if (publica) return setPideCuenta(true);
    if (voy) misEventos.delete(evento.id);
    else misEventos.add(evento.id);
    setVoy(!voy);
  };

  return (
    <article className={estilos.seccion}>
      <div className={`${estilos.prototipo} px-3 py-2`}>
        <label className="d-flex align-items-center gap-2 flex-grow-1">
          <span className="text-nowrap fw-semibold">Datos falsos</span>
          <select className="form-select" value={momento} onChange={(e) => setMomento(e.target.value as Momento)}>
            <option value="real">Fecha real</option>
            <option value="antes">Aún no empieza</option>
            <option value="encurso">En curso</option>
            <option value="termino">Ya terminó</option>
          </select>
        </label>
        <Link href={`/prototipos/explorar/evento/${evento.id}?cuando=${cuando}${publica ? "" : "&vista=publica"}`} className="btn btn-outline-secondary">
          {publica ? "Ver con cuenta" : "Ver sin cuenta"}
        </Link>
      </div>
      <div className={estilos.cartel}><FiImage size={40} aria-hidden="true" /><span>Cartel de ejemplo</span></div>

      <div className="px-3 pt-3">
        <h1 className={estilos.titulo_evento}>{evento.titulo}</h1>

        {evento.aviso && (
          <div className={`alert ${cancelado ? "alert-danger" : "alert-warning"} py-2 px-3`} role="alert">
            <strong>{cancelado ? "Cancelado." : "Hubo un cambio."}</strong> {evento.aviso}
          </div>
        )}

        <ul className="list-unstyled mb-3">
          <li className={estilos.dato}><FiCalendar size={20} aria-hidden="true" /><span>{fechaCompleta(evento)}</span></li>
          <li className={estilos.dato}>
            <FiClock size={20} aria-hidden="true" />
            <span>{textoHora(evento.inicio)} a {textoHora(evento.fin)}</span>
          </li>
          <li className={estilos.dato}>
            <FiMapPin size={20} aria-hidden="true" />
            <span>
              {evento.lugar}, {evento.localidad}
              <a
                className={estilos.enlace_mapa}
                href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Cómo llegar
              </a>
            </span>
          </li>
          <li className={estilos.dato}><FiTag size={20} aria-hidden="true" /><span>{evento.costo}</span></li>
        </ul>

        {termino && !cancelado && <p className="mb-3">Este evento ya terminó.</p>}

        {!cancelado && !termino && (
          <div className="mb-3">
            <button
              type="button"
              className={`btn ${voy ? "btn-outline-secondary" : "btn-tlx"} w-100 ${estilos.boton_voy}`}
              aria-pressed={voy}
              onClick={alternar}
            >
              {voy ? <><FiCheck size={18} aria-hidden="true" /> Vas a ir</> : "Voy a ir"}
            </button>
            <p className={`${estilos.detalle} text-center mt-2 mb-0`} aria-live="polite">
              {notas.join(". ")}
            </p>
            {pideCuenta && (
              <div className={`${estilos.ficha} p-3 mt-2`} role="status">
                <p className="mb-2">Necesitas una cuenta para apuntarte. Te avisaremos si el evento cambia.</p>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-tlx flex-fill">Crear cuenta</button>
                  <button type="button" className="btn btn-outline-secondary flex-fill">Iniciar sesión</button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="d-flex gap-2 mb-1">
          {empezo && !cancelado && !publica && (
            <button type="button" className={`btn btn-outline-secondary flex-fill ${estilos.boton_voy}`} aria-expanded={foto} onClick={() => setFoto(!foto)}>
              <FiCamera size={18} aria-hidden="true" /> Publicar mi foto
            </button>
          )}
          <button type="button" className={`btn btn-outline-secondary flex-fill ${estilos.boton_voy}`} onClick={compartir}>
            <FiShare2 size={18} aria-hidden="true" /> Compartir
          </button>
        </div>
        <p className={`${estilos.detalle} text-center mb-3`} aria-live="polite">{compartido}</p>

        {foto && empezo && (
          <div className={`${estilos.ficha} p-3 mb-3`}>
            <div className={`${estilos.nombre} mb-1`}>Nueva publicación</div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <FiMapPin size={18} aria-hidden="true" /> {evento.localidad}, ya elegido
            </div>
            <div className={estilos.detalle}>Aquí se abre el formulario de siempre. La persona elige su foto y puede cambiar el lugar.</div>
          </div>
        )}

        {dias.length > 0 && (
          <section className="mb-4" aria-labelledby="otros-dias">
            <h2 id="otros-dias" className={estilos.titulo}>Otros días</h2>
            <div className="d-flex flex-wrap gap-2">
              {dias.map((d) => (
                <Link key={d.id} href={`/prototipos/explorar/evento/${d.id}?cuando=${cuando}${publica ? "&vista=publica" : ""}`} className={estilos.otro_dia}>
                  {textoDiaCorto(d.inicio)}
                </Link>
              ))}
            </div>
          </section>
        )}

        <h2 className={estilos.titulo}>Acerca del evento</h2>
        <p className="text-break">{evento.descripcion}</p>

        <div className={`${estilos.publicador} d-flex align-items-center gap-2 pt-3`}>
          <span className={estilos.avatar}><FiUser size={20} aria-hidden="true" /></span>
          <span className="flex-grow-1" style={{ minWidth: 0 }}>
            <span className={`${estilos.detalle} d-block`}>Publicado por</span>
            <span className={`${estilos.nombre} d-block text-truncate`}>{evento.publicador.nombre}</span>
          </span>
          {etiqueta && <span className={estilos.etiqueta}>{etiqueta}</span>}
        </div>
      </div>
    </article>
  );
}
