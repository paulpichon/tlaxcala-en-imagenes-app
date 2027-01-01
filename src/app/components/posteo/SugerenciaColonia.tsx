import { useId } from "react";
import type { SeleccionColonia } from "@/types/types";
import formulario from "@/app/ui/posteos/CrearPosteoModal.module.css";

interface Props {
  /** La que propone el GPS. */
  sugerida: SeleccionColonia;
  /** La que se enviará: es la misma que muestra el selector. */
  elegida: SeleccionColonia | null;
  onElegir: (colonia: SeleccionColonia | null) => void;
}

/** Colonia sugerida por el GPS. Sale sin marcar: solo se publica si la persona la confirma. */
export default function SugerenciaColonia({ sugerida, elegida, onElegir }: Props) {
  const idAyuda = useId();
  return (
    <label className={`${formulario.sugerencia} d-flex align-items-center gap-2 text-start px-3 py-2 mb-2`}>
      <input
        type="checkbox"
        className="form-check-input flex-shrink-0 m-0"
        checked={elegida?.id === sugerida.id}
        onChange={({ target }) => onElegir(target.checked ? sugerida : null)}
        aria-describedby={idAyuda}
      />
      <span className="text-break">
        ¿Mostrar también <strong>{sugerida.nombre}</strong>?
        <small id={idAyuda} className="d-block text-muted">
          Se verá en tu publicación
        </small>
      </span>
    </label>
  );
}
