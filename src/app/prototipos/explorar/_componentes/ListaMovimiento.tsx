import Link from "next/link";
import { FiChevronRight, FiCornerDownRight, FiTrendingUp } from "react-icons/fi";
import {
  UBICACION_EJEMPLO, claveDe, distanciaKm, fraseDe, textoConteo, textoDistancia,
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

/** Top 10 de municipios. Las localidades que salen aparte van dentro del suyo y sin puesto. */
export default function ListaMovimiento({ lugares, periodo, seleccion, cerca }: Props) {
  const kmDe = (lugar: LugarMovimiento) => distanciaKm(UBICACION_EJEMPLO, lugar.coordenadas);
  const filas = lugares
    .filter((l) => l.tipo === "municipio")
    .map((lugar, i) => ({
      lugar,
      puesto: i + 1,
      localidades: lugares.filter((l) => l.tipo === "localidad" && l.municipio === lugar.municipio),
    }));
  if (cerca) filas.sort((a, b) => kmDe(a.lugar) - kmDe(b.lugar));
  const detalle = (lugar: LugarMovimiento) =>
    cerca
      ? `${textoDistancia(kmDe(lugar))} · ${textoConteo(lugar, periodo).split(" · ")[0]}` // las dos cifras no caben en un teléfono
      : textoConteo(lugar, periodo);
  const elegida = (lugar: LugarMovimiento) => (claveDe(lugar) === seleccion ? estilos.fila_elegida : "");

  return (
    <>
      <ol className="list-unstyled m-0">
        {filas.map(({ lugar, puesto, localidades }) => (
          <li key={claveDe(lugar)}>
            <Link href={enlaceLugar(lugar, periodo)} className={`${estilos.fila} ${elegida(lugar)}`}>
              <span className={estilos.puesto} aria-label={`Puesto ${puesto}`}>{puesto}</span>
              <span className="flex-grow-1" style={{ minWidth: 0 }}>
                <span className={`${estilos.nombre} d-block text-truncate`}>{lugar.nombre}</span>
                <span className={`${estilos.detalle} d-block text-truncate`}>{detalle(lugar)}</span>
                {lugar.localidadPrincipal && localidades.length === 0 && (
                  <span className={`${estilos.detalle} d-block text-truncate`}>Sobre todo en {lugar.localidadPrincipal}</span>
                )}
                {lugar.enMovimiento && (
                  <span className={`${estilos.insignia} mt-1`}>
                    <FiTrendingUp size={14} aria-hidden="true" /> En movimiento
                  </span>
                )}
              </span>
              <FiChevronRight size={20} className="flex-shrink-0" aria-hidden="true" />
            </Link>
            {localidades.length > 0 && (
              <ul className="list-unstyled m-0" aria-label={`Localidades de ${lugar.nombre}`}>
                {localidades.map((localidad) => (
                  <li key={claveDe(localidad)}>
                    <Link
                      href={enlaceLugar(localidad, periodo)}
                      className={`${estilos.fila} ${estilos.fila_localidad} ${elegida(localidad)}`}
                    >
                      <FiCornerDownRight size={18} className={`${estilos.icono_localidad} flex-shrink-0`} aria-hidden="true" />
                      <span className="flex-grow-1" style={{ minWidth: 0 }}>
                        <span className={`${estilos.nombre} d-block text-truncate`}>{localidad.nombre}</span>
                        <span className={`${estilos.detalle} d-block text-truncate`}>{detalle(localidad)}</span>
                      </span>
                      <FiChevronRight size={20} className="flex-shrink-0" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      <p className={`${estilos.detalle} mt-3 mb-0`}>
        {periodo === "inicio"
          ? "Contamos todas las fotos públicas que indican su municipio, también las más antiguas."
          : `Contamos a las personas que publicaron ${fraseDe(periodo)}, no a los visitantes.`}
        {lugares.some((l) => l.tipo === "localidad") && " Lo de cada localidad ya está incluido en su municipio."}
      </p>
    </>
  );
}
