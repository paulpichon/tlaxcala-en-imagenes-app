import Link from "next/link";
import { FiCheck, FiChevronRight } from "react-icons/fi";
import { nombreLocalidad, yaEmpezo } from "@/lib/eventos";
import { grupoDeFecha, textoHora } from "@/lib/fechasTlaxcala";
import type { CuandoEventos, Evento } from "@/types/types";
import estilos from "@/app/ui/explorar/explorar.module.css";

function Fila({ evento, cuando, ahora }: { evento: Evento; cuando: CuandoEventos; ahora: number }) {
  const cancelado = evento.estado === "cancelado";
  const hora = yaEmpezo(evento, ahora) ? `Hasta las ${textoHora(evento.fin)}` : textoHora(evento.inicio);
  const detalle = [hora, nombreLocalidad(evento)];
  return (
    <li>
      <Link href={`/explorar/evento/${evento.id}?cuando=${cuando}`} className={estilos.fila}>
        <span className="flex-grow-1" style={{ minWidth: 0 }}>
          <span className={`${estilos.nombre} ${estilos.dos_lineas} ${cancelado ? "text-decoration-line-through" : ""}`}>
            {evento.titulo}
          </span>
          <span className={`${estilos.detalle} d-block text-truncate`}>{detalle.filter(Boolean).join(" · ")}</span>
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
}

/** Eventos agrupados por día de Tlaxcala. */
export default function ListaEventos({ eventos, cuando, ahora }: Props) {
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
