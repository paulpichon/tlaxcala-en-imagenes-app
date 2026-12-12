/**
 * Cierre de la lista de acceso anticipado.
 *
 * El formulario se cierra el 13 de diciembre de 2026 a las 23:59:59 hora de
 * Tlaxcala (America/Mexico_City, UTC−6, sin horario de verano) =
 * 2026-12-14T05:59:59.999Z. Es el mismo corte que la campaña «Usuarios
 * Fundadores» del backend (`CIERRE_FUNDADORES`).
 *
 * La página decide por fecha: se despliega antes del cierre y cambia sola a
 * las 00:00 del 14, sin desplegar a medianoche.
 *
 * Para probar en local: `NEXT_PUBLIC_CIERRE_ACCESO_ANTICIPADO=2026-01-01T00:00:00Z`.
 */

const CIERRE_POR_DEFECTO = "2026-12-14T05:59:59.999Z";

function leerCierre(): number {
  const desdeEnv = process.env.NEXT_PUBLIC_CIERRE_ACCESO_ANTICIPADO;
  if (desdeEnv) {
    const ms = Date.parse(desdeEnv);
    if (!Number.isNaN(ms)) return ms;
  }
  return Date.parse(CIERRE_POR_DEFECTO);
}

export const CIERRE_ACCESO_ANTICIPADO_MS = leerCierre();

/** `true` a partir del primer milisegundo después del cierre. */
export function accesoAnticipadoCerrado(ahora: number = Date.now()): boolean {
  return ahora > CIERRE_ACCESO_ANTICIPADO_MS;
}
