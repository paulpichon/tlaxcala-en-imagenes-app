import Link from "next/link";
import { FiCheck, FiChevronRight } from "react-icons/fi";
import { nombreLocalidad, yaEmpezo } from "@/lib/eventos";
import { distanciaKm, textoDistancia, type Punto } from "@/lib/distancia";
import { grupoDeFecha, textoDiaCorto, textoHora } from "@/lib/fechasTlaxcala";
import type { CuandoEventos, Evento } from "@/types/types";
import estilos from "@/app/ui/explorar/explorar.module.css";

/** Hora de inicio o, en curso, hasta cuándo. Un fin estimado no se muestra. */
function textoCuando(evento: Evento, ahora: number): string {
  if (!yaEmpezo(evento, ahora)) return textoHora(evento.inicio);
  return evento.finEstimado ? "Ya empezó" : `Hasta las ${textoHora(evento.fin)}`;
}

interface PropsFila {
  evento: Evento;
  cuando: CuandoEventos;
  ahora: number;
  /** Solo en la lista por cercanía, que no tiene encabezados de día. */
  km?: number;
}

function Fila({ evento, cuando, ahora, km }: PropsFila) {
  const cancelado = evento.estado === "cancelado";
  const detalle = [
    km !== undefined && !yaEmpezo(evento, ahora) && textoDiaCorto(evento.inicio),
    textoCuando(evento, ahora),
    nombreLocalidad(evento),
  ];
  return (
    <li>
      <Link href={`/explorar/evento/${evento.id}?cuando=${cuando}`} className={estilos.fila}>
        <span className="flex-grow-1" style={{ minWidth: 0 }}>
          <span className={`${estilos.nombre} ${estilos.dos_lineas} ${cancelado ? "text-decoration-line-through" : ""}`}>
            {evento.titulo}
          </span>
          <span className={`${estilos.detalle} ${estilos.dos_lineas}`}>{detalle.filter(Boolean).join(" · ")}</span>
          {km !== undefined && (
            <span className={`${estilos.detalle} d-block`}>
              {km === Infinity ? "Sin ubicación en el mapa" : `Está ${textoDistancia(km)}`}
            </span>
          )}
          {evento.asistentes !== null && !cancelado && (
            <span className={`${estilos.detalle} d-block`}>{evento.asistentes} personas van a ir</span>
          )}
          <span className="d-flex flex-wrap gap-2">
            {cancelado && <span className={`${estilos.etiqueta} ${estilos.etiqueta_peligro} mt-1`}>Cancelado</span>}
            {evento.estado === "modificado" && <span className={`${estilos.etiqueta} ${estilos.etiqueta_aviso} mt-1`}>Cambió</span>}
            {evento.voyAIr && !cancelado && (
              <span className={`${estilos.insignia} mt-1`}><FiCheck size={14} aria-hidden="true" /> Vas a ir</span>
            )}
          </span>
        </span>
        <FiChevronRight size={20} className="flex-shrink-0" aria-hidden="true" />
      </Link>
    </li>
  );
}

interface Props {
  eventos: Evento[];
  cuando: CuandoEventos;
  ahora: number;
  /** Posición de la persona. Con ella se ordena por cercanía. */
  desde: Punto | null;
}

/** Eventos agrupados por día de Tlaxcala o, con `desde`, del más cercano al más lejano. */
export default function ListaEventos({ eventos, cuando, ahora, desde }: Props) {
  if (desde) {
    const porCercania = eventos
      .map((evento) => ({ evento, km: evento.coordenadas ? distanciaKm(desde, evento.coordenadas) : Infinity }))
      // Sin esto, dos eventos sin coordenadas darían NaN
      .sort((a, b) => (a.km === b.km ? 0 : a.km - b.km));
    return (
      <ul className="list-unstyled m-0">
        {porCercania.map(({ evento, km }) => (
          <Fila key={evento.id} evento={evento} cuando={cuando} ahora={ahora} km={km} />
        ))}
      </ul>
    );
  }

  const grupos = new Map<string, Evento[]>();
  for (const evento of eventos) {
    const grupo = grupoDeFecha(evento.inicio, ahora);
    grupos.set(grupo, [...(grupos.get(grupo) ?? []), evento]);
  }
  return [...grupos].map(([grupo, lista]) => (
    <section key={grupo} className="mb-3">
      <h2 className={`${estilos.dia} m-0 py-2`}>{grupo}</h2>
      <ul className="list-unstyled m-0">
        {lista.map((evento) => <Fila key={evento.id} evento={evento} cuando={cuando} ahora={ahora} />)}
      </ul>
    </section>
  ));
}
