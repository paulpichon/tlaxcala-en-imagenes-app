import { FiCheck, FiMapPin, FiNavigation } from "react-icons/fi";
import type { LocalidadCercana } from "@/types/types";

interface Props {
  ciudad: string;
  estado: string | null;
  pais: string | null;
  /** Con coordenadas (GPS) o elegida a mano. */
  detectada: boolean;
  localidadCercana: LocalidadCercana | null;
}

/** Ubicación elegida en crear y editar publicación, con su origen. */
export default function UbicacionElegida({ ciudad, estado, pais, detectada, localidadCercana }: Props) {
  const Origen = detectada ? FiNavigation : FiCheck;
  return (
    <div className="alert alert-success text-center py-2 px-3 mb-2">
      <strong>{ciudad}</strong>, {estado}, {pais}
      {/* Sugerencia del reverse geocoding (informativa; la localidad vigente es la del select) */}
      {detectada && localidadCercana && (
        <span className="d-block small mt-1">
          <FiMapPin size={14} aria-hidden="true" /> Cerca de <strong>{localidadCercana.nombre}</strong> (~
          {Math.round(localidadCercana.distancia_metros)} m)
        </span>
      )}
      <span className="d-block small mt-1">
        <Origen size={14} aria-hidden="true" /> {detectada ? "Detectada automáticamente" : "Selección manual"}
      </span>
    </div>
  );
}
