import { FiCheck, FiMapPin, FiNavigation } from "react-icons/fi";
import type { SeleccionLocalidad } from "@/types/types";

interface Props {
  ciudad: string;
  estado: string | null;
  pais: string | null;
  /** Con coordenadas (GPS) o elegida a mano. */
  detectada: boolean;
  /** La que se enviará: la sugerida por el GPS o la que se eligió después. */
  localidad: SeleccionLocalidad | null;
}

/** Ubicación elegida en crear y editar publicación, con su origen. */
export default function UbicacionElegida({ ciudad, estado, pais, detectada, localidad }: Props) {
  const Origen = detectada ? FiNavigation : FiCheck;
  return (
    <div className="alert alert-success text-center py-2 px-3 mb-2">
      <strong>{ciudad}</strong>, {estado}, {pais}
      {detectada && localidad && (
        <span className="d-block small mt-1">
          <FiMapPin size={14} aria-hidden="true" /> Localidad: <strong>{localidad.nombre}</strong>
        </span>
      )}
      <span className="d-block small mt-1">
        <Origen size={14} aria-hidden="true" /> {detectada ? "Detectada automáticamente" : "Selección manual"}
      </span>
    </div>
  );
}
