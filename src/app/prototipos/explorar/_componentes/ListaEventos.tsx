import Link from "next/link";
import { FiCheck, FiChevronRight } from "react-icons/fi";
import {
  ETIQUETA_PUBLICADOR, grupoDe, misEventos, textoDiaCorto, textoHora, yaEmpezo,
  type Cuando, type Evento,
} from "../_datos/eventos";
import { UBICACION_EJEMPLO, distanciaKm, textoDistancia } from "../_datos/movimiento";
import estilos from "../_ui/explorar.module.css";

/** Lo que va bajo el título: hora, o hasta cuándo si ya empezó. */
function momento(e: Evento, conDia: boolean) {
  if (yaEmpezo(e)) return `Hasta las ${textoHora(e.fin)}`;
  return conDia ? `${textoDiaCorto(e.inicio)}, ${textoHora(e.inicio)}` : textoHora(e.inicio);
}

function Fila({ evento, cuando, km }: { evento: Evento; cuando: Cuando; km?: number }) {
  const cancelado = evento.estado === "cancelado";
  const publicador = ETIQUETA_PUBLICADOR[evento.publicador.tipo];
  return (
    <li>
      <Link href={`/prototipos/explorar/evento/${evento.id}?cuando=${cuando}`} className={estilos.fila}>
        <span className="flex-grow-1" style={{ minWidth: 0 }}>
          <span className={`${estilos.nombre} ${estilos.dos_lineas} ${cancelado ? "text-decoration-line-through" : ""}`}>
            {evento.titulo}
          </span>
          <span className={`${estilos.detalle} d-block text-truncate`}>
            {momento(evento, km !== undefined)} · {evento.localidad}
            {km !== undefined && ` · ${textoDistancia(km)}`}
          </span>
          <span className="d-flex flex-wrap gap-2">
            {cancelado && <span className={`${estilos.etiqueta} ${estilos.etiqueta_peligro} mt-1`}>Cancelado</span>}
            {evento.estado === "modificado" && <span className={`${estilos.etiqueta} ${estilos.etiqueta_aviso} mt-1`}>Cambió</span>}
            {misEventos.has(evento.id) && (
              <span className={`${estilos.insignia} mt-1`}><FiCheck size={14} aria-hidden="true" /> Vas a ir</span>
            )}
            {publicador && <span className={`${estilos.etiqueta} mt-1`}>{publicador}</span>}
          </span>
        </span>
        <FiChevronRight size={20} className="flex-shrink-0" aria-hidden="true" />
      </Link>
    </li>
  );
}

/** Eventos agrupados por día, o por distancia con «Cerca de mí». */
export default function ListaEventos({ eventos, cuando, cerca }: { eventos: Evento[]; cuando: Cuando; cerca: boolean }) {
  if (cerca) {
    const porDistancia = eventos
      .map((evento) => ({ evento, km: distanciaKm(UBICACION_EJEMPLO, evento.coordenadas) }))
      .sort((a, b) => a.km - b.km);
    return (
      <ul className="list-unstyled m-0">
        {porDistancia.map(({ evento, km }) => <Fila key={evento.id} evento={evento} cuando={cuando} km={km} />)}
      </ul>
    );
  }

  const grupos = new Map<string, Evento[]>();
  for (const evento of eventos) {
    const grupo = grupoDe(evento);
    grupos.set(grupo, [...(grupos.get(grupo) ?? []), evento]);
  }
  return [...grupos].map(([grupo, lista]) => (
    <section key={grupo} className="mb-3">
      <h2 className={`${estilos.dia} m-0 py-2`}>{grupo}</h2>
      <ul className="list-unstyled m-0">
        {lista.map((evento) => <Fila key={evento.id} evento={evento} cuando={cuando} />)}
      </ul>
    </section>
  ));
}
