import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import estilos from "../_ui/negocios.module.css";

/** Recuadro en lugar de una foto real. En la versión final es un `Image` de Cloudinary. */
export default function FotoFalsa({ Icono, tono = 0, tamano = 24, className = "", children }: {
  Icono: IconType; tono?: number; tamano?: number; className?: string; children?: ReactNode;
}) {
  return (
    <span className={`${estilos.foto} ${estilos[`foto_${tono % 3}`] ?? ""} ${className}`}>
      {children ?? <Icono size={tamano} aria-hidden="true" />}
    </span>
  );
}
