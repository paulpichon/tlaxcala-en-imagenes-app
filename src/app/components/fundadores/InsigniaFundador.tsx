import { FiAward } from "react-icons/fi";
import estilos from "@/app/ui/fundadores/fundadores.module.css";

const ETIQUETA = "Usuario Fundador de TlaxApp";

interface Props {
  /** Solo el ícono (para junto al nombre en tarjetas y modales, F2). */
  compacta?: boolean;
  className?: string;
}

/**
 * Insignia de «Usuario Fundador». No depende solo del color: lleva ícono,
 * texto (o `aria-label` en la versión compacta) y `title` como tooltip.
 * El ícono definitivo está pendiente de diseño (decisión abierta del plan).
 */
export default function InsigniaFundador({ compacta = false, className = "" }: Props) {
  return (
    <span
      className={`${estilos.insignia} ${compacta ? estilos.insignia_compacta : ""} ${className}`.trim()}
      title={ETIQUETA}
      role="img"
      aria-label={ETIQUETA}
    >
      <FiAward aria-hidden="true" />
      {!compacta && <span aria-hidden="true">Fundador</span>}
    </span>
  );
}
