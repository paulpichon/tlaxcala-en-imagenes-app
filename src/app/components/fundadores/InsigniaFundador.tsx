import estilos from "@/app/ui/fundadores/fundadores.module.css";

export const ETIQUETA_INSIGNIA_FUNDADOR = "Usuario Fundador de TlaxApp";

interface Props {
  /** Solo el sello, sin la pastilla «Fundador» (junto al nombre en posteos y modales). */
  compacta?: boolean;
  /** Lado del sello en px. Por defecto 20 (compacta) o 22 (pastilla). */
  tamano?: number;
  /** Texto accesible y tooltip; por defecto «Usuario Fundador de TlaxApp». */
  etiqueta?: string;
  className?: string;
}

/**
 * Sello de «Usuario Fundador»: círculo beige con la montaña del logo (La
 * Malinche) y su cumbre nevada. Diseño elegido el 2026-12-02.
 * El borde y la figura van en `#6B4A12` porque el beige solo tiene 1.6:1 de
 * contraste sobre blanco (WCAG 1.4.11 pide 3:1).
 *
 * Va en línea (sin petición extra) y es el mismo dibujo que
 * `public/assets/insignias/insignia-fundador.svg`, que queda como asset para
 * usos fuera de React. Si cambia uno, cambiar el otro.
 */
export function SelloFundador({ tamano = 20 }: { tamano?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      aria-hidden="true"
      focusable="false"
      className={estilos.sello}
    >
      <circle cx="12" cy="12" r="10" fill="#EBCA9A" stroke="#6B4A12" strokeWidth="1.5" />
      <path
        d="M5 17L10.2 9Q12 6.6 13.8 9L19 17Z"
        fill="#6B4A12"
        stroke="#6B4A12"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10 10.6L10.9 9.4Q12 7.9 13.1 9.4L14 10.6L13 10.1L12 11.2L11 10.1Z" fill="#FFFAF2" />
    </svg>
  );
}

/**
 * Insignia de «Usuario Fundador» (no interactiva). No depende solo del color:
 * lleva forma propia, texto (o `aria-label` en la versión compacta) y `title`.
 * Para mostrarla junto al nombre de un usuario, con el modal explicativo al
 * tocarla, usar `InsigniaFundadorUsuario`.
 */
export default function InsigniaFundador({
  compacta = false,
  tamano,
  etiqueta = ETIQUETA_INSIGNIA_FUNDADOR,
  className = "",
}: Props) {
  return (
    <span
      className={`${compacta ? estilos.insignia_compacta : estilos.insignia} ${className}`.trim()}
      title={etiqueta}
      role="img"
      aria-label={etiqueta}
    >
      <SelloFundador tamano={tamano ?? (compacta ? 20 : 22)} />
      {!compacta && <span aria-hidden="true">Fundador</span>}
    </span>
  );
}
