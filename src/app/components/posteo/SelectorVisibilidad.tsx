import { FiLock } from "react-icons/fi";
import type { Visibilidad } from "@/types/types";
import formulario from "@/app/ui/posteos/CrearPosteoModal.module.css";

const OPCIONES: { valor: Visibilidad; titulo: string; ayuda: string }[] = [
  { valor: "publico", titulo: "Público", ayuda: "Aparecerá en el inicio de todos los usuarios y en tu perfil." },
  { valor: "perfil", titulo: "Solo perfil", ayuda: "Solo se muestra en tu perfil; no aparece en el inicio." },
];

interface Props {
  valor: Visibilidad;
  onCambiar: (valor: Visibilidad) => void;
}

/** Sección «Visibilidad» de crear y editar publicación. */
export default function SelectorVisibilidad({ valor, onCambiar }: Props) {
  return (
    <div className={`${formulario.seccion} p-3 text-center`}>
      <h3 className={`${formulario.seccion_titulo} mb-3`}>
        <FiLock size={18} aria-hidden="true" />
        Visibilidad
      </h3>
      <div className="d-flex flex-column flex-sm-row gap-2" role="group" aria-label="Visibilidad">
        {OPCIONES.map((opcion) => (
          <button
            key={opcion.valor}
            type="button"
            aria-pressed={valor === opcion.valor}
            className={`${formulario.visibilidad} ${valor === opcion.valor ? formulario.visibilidad_elegida : ""}`}
            onClick={() => onCambiar(opcion.valor)}
          >
            <span className="d-block fw-bold">{opcion.titulo}</span>
            <small className="text-muted">{opcion.ayuda}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
