import Link from "next/link";
import { connection } from "next/server";
import { FiCalendar } from "react-icons/fi";
import notificaciones from "@/app/ui/notificaciones/Notificaciones.module.css";
import Encabezado from "../_componentes/Encabezado";
import Marco from "../_componentes/Marco";
import { obtenerEventos, textoDia, textoEventos, textoHora, type Evento } from "../_datos/eventos";
import estilos from "../_ui/explorar.module.css";

const MAXIMO = 6;

/**
 * Resumen de los jueves. Se estrena como aviso en la app y push; `?vista=correo` muestra
 * el correo, que viene después y necesita su propia plantilla HTML.
 */
export default async function PaginaResumen({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string | string[] }>;
}) {
  await connection(); // las fechas dependen de hoy
  const enCorreo = (await searchParams).vista === "correo";
  // Una feria de varios días ocupa un solo renglón
  const series = new Map<string, Evento[]>();
  for (const e of obtenerEventos("fin")) {
    if (e.estado !== "cancelado") series.set(e.serie ?? e.id, [...(series.get(e.serie ?? e.id) ?? []), e]);
  }
  const eventos = [...series.values()];

  if (!enCorreo) {
    return (
      <Marco>
        <Encabezado titulo="Notificaciones" volver="/prototipos/explorar" etiqueta="Volver a Eventos" />
        <div className={`${estilos.seccion} px-3 pt-3`}>
          <p className={estilos.detalle}>Ejemplo del aviso de los jueves a las 10:00. Abre los eventos del fin de semana.</p>
          <div className={`list-group-item ${notificaciones.tarjeta} ${notificaciones.no_leida}`}>
            <Link href="/prototipos/explorar?cuando=fin" className={`${notificaciones.contenido} text-decoration-none`}>
              <span className={estilos.aviso_icono}><FiCalendar size={24} aria-hidden="true" /></span>
              <span className="flex-grow-1" style={{ minWidth: 0 }}>
                <span className="d-block text-break fw-semibold mb-1">Este fin en Tlaxcala: {textoEventos(eventos.length)}</span>
                <small className="text-secondary">Jueves, 10:00</small>
              </span>
              <span className={notificaciones.punto}><span className="visually-hidden">No leída</span></span>
            </Link>
          </div>
        </div>
      </Marco>
    );
  }

  return (
    <Marco>
      <Encabezado titulo="Correo de ejemplo" volver="/prototipos/explorar" etiqueta="Volver a Eventos" />
      <div className={`${estilos.seccion} px-3 pt-3`}>
        <p className={estilos.detalle}>De: TlaxApp<br />Asunto: Este fin en Tlaxcala: {textoEventos(eventos.length)}</p>
        <article className={`${estilos.correo} p-3`}>
          <h1 className={estilos.titulo_evento}>Este fin en Tlaxcala</h1>
          <ul className="list-unstyled m-0">
            {eventos.slice(0, MAXIMO).map(([e, ...resto]) => (
              <li key={e.id}>
                <Link href={`/prototipos/explorar/evento/${e.id}?vista=publica`} className={estilos.fila}>
                  <span style={{ minWidth: 0 }}>
                    <span className={`${estilos.nombre} d-block`}>{e.titulo}</span>
                    <span className={`${estilos.detalle} d-block`}>
                      {textoDia(e.inicio)}, {textoHora(e.inicio)}
                      {resto.length > 0 && ` y ${resto.length === 1 ? "otro día" : `${resto.length} días más`}`} · {e.localidad} · {e.costo}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/prototipos/explorar?cuando=fin" className={`btn btn-tlx w-100 my-3 ${estilos.boton_voy}`}>
            Ver todos los eventos
          </Link>
          <p className={`${estilos.detalle} mb-0`}>
            Recibes este correo porque lo pediste en TlaxApp. <span className="text-decoration-underline">Dejar de recibirlo</span>
          </p>
        </article>
      </div>
    </Marco>
  );
}
