import Link from "next/link";
import { FiCamera } from "react-icons/fi";
import FotoFalsa from "./FotoFalsa";
import { giroDe, textoFotos, type Negocio } from "../_datos/negocios";
import { comunidadDe } from "../_datos/memoria";
import { estadoHorario } from "../_datos/horarios";
import base from "../../explorar/_ui/explorar.module.css";
import estilos from "../_ui/negocios.module.css";

/** Las fotos de la gente van primero: son la forma de descubrir el negocio. */
export default function TarjetaNegocio({ negocio, ahora }: { negocio: Negocio; ahora: number }) {
  const { Icono, nombre: giro } = giroDe(negocio);
  const estado = estadoHorario(negocio.horario, ahora);
  const total = comunidadDe(negocio).length;
  const conTira = total >= 3;

  return (
    <Link href={`/prototipos/negocios/${negocio.slug}`} className={`${estilos.tarjeta} shadow-sm`}>
      <span className={`${estilos.tira} ${conTira ? "" : estilos.tira_sola}`} aria-hidden="true">
        <FotoFalsa Icono={Icono} tono={negocio.slug.length} tamano={40} />
        {conTira && <FotoFalsa Icono={Icono} tono={negocio.slug.length + 1} />}
        {conTira && (
          <FotoFalsa Icono={Icono} tono={negocio.slug.length + 2}>
            {total > 3 && <span className={estilos.mas}>+{total - 3}</span>}
          </FotoFalsa>
        )}
      </span>
      <span className="d-block p-3">
        <span className={`${base.nombre} d-block text-truncate`}>{negocio.nombre}</span>
        <span className={`${base.detalle} d-block text-truncate`}>{giro} · {negocio.municipio}</span>
        {estado && (
          <span className={`${base.detalle} d-block`}>
            <span className={estado.abierto ? estilos.abierto : estilos.cerrado}>{estado.abierto ? "Abierto" : "Cerrado"}</span>
            {" · "}{estado.texto}
          </span>
        )}
        {total > 0 && (
          <span className={`${estilos.con_icono} mt-1`}><FiCamera size={14} aria-hidden="true" /> {textoFotos(total)}</span>
        )}
      </span>
    </Link>
  );
}
