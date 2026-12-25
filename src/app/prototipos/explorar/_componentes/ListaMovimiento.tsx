import Link from "next/link";
import { FiChevronRight, FiTrendingUp } from "react-icons/fi";
import {
  UBICACION_EJEMPLO, claveDe, distanciaKm, fraseDe, textoDistancia, textoFotos, textoPersonas,
  type LugarMovimiento, type Periodo,
} from "../_datos/movimiento";
import estilos from "../_ui/explorar.module.css";

export const enlaceLugar = (lugar: LugarMovimiento, periodo: Periodo) =>
  `/prototipos/explorar/lugar/${claveDe(lugar)}?periodo=${periodo}`;

interface Props {
  lugares: LugarMovimiento[];
  periodo: Periodo;
  seleccion: string | null;
  cerca: boolean;
}

/** Top 10 de lugares donde más se publica. */
export default function ListaMovimiento({ lugares, periodo, seleccion, cerca }: Props) {
  const filas = lugares.map((lugar, i) => ({
    lugar, puesto: i + 1, km: distanciaKm(UBICACION_EJEMPLO, lugar.coordenadas),
  }));
  if (cerca) filas.sort((a, b) => a.km - b.km);

  return (
    <>
      <ol className="list-unstyled m-0">
        {filas.map(({ lugar, puesto, km }) => (
          <li key={claveDe(lugar)}>
            <Link
              href={enlaceLugar(lugar, periodo)}
              className={`${estilos.fila} ${claveDe(lugar) === seleccion ? estilos.fila_elegida : ""}`}
            >
              <span className={estilos.puesto} aria-label={`Puesto ${puesto}`}>{puesto}</span>
              <span className="flex-grow-1" style={{ minWidth: 0 }}>
                <span className={`${estilos.nombre} d-block text-truncate`}>{lugar.nombre}</span>
                <span className={`${estilos.detalle} d-block text-truncate`}>
                  {cerca && `${textoDistancia(km)} · `}{textoPersonas(lugar.personas)} · {textoFotos(lugar.posteos)}
                </span>
                {lugar.enMovimiento && (
                  <span className={`${estilos.insignia} mt-1`}>
                    <FiTrendingUp size={14} aria-hidden="true" /> En movimiento
                  </span>
                )}
              </span>
              <FiChevronRight size={20} className="flex-shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
      <p className={`${estilos.detalle} mt-3 mb-0`}>
        Contamos a las personas que publicaron {fraseDe(periodo)}, no a los visitantes.
      </p>
    </>
  );
}
