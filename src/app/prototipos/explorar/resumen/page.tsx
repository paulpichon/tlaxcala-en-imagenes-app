import Link from "next/link";
import { connection } from "next/server";
import Encabezado from "../_componentes/Encabezado";
import Marco from "../_componentes/Marco";
import { obtenerEventos, textoDia, textoEventos, textoHora, type Evento } from "../_datos/eventos";
import estilos from "../_ui/explorar.module.css";

const MAXIMO = 6;

/** Cómo se vería el correo de los jueves. El correo real necesita su propia plantilla HTML. */
export default async function PaginaResumen() {
  await connection(); // las fechas dependen de hoy
  // Una feria de varios días ocupa un solo renglón
  const series = new Map<string, Evento[]>();
  for (const e of obtenerEventos("fin")) {
    if (e.estado !== "cancelado") series.set(e.serie ?? e.id, [...(series.get(e.serie ?? e.id) ?? []), e]);
  }
  const eventos = [...series.values()];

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
