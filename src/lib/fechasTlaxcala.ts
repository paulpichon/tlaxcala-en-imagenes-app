/**
 * Fechas de Explorar en hora de Tlaxcala (America/Mexico_City), nunca en la del
 * teléfono: quien consulta desde otra ciudad debe leer la hora del evento.
 *
 * El desfase es fijo porque Tlaxcala es UTC-6 todo el año desde 2022, igual que en
 * el backend (`helpers/fecha-tlaxcala.js`). Sin `Intl`: un teléfono con la tabla de
 * zonas vieja todavía aplica horario de verano.
 */
const HORA = 3_600_000;
export const DIA_MS = 24 * HORA;
const DESFASE = 6 * HORA;

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Los campos getUTC* de esta fecha dan la hora de Tlaxcala. */
const enTlaxcala = (iso: string | number) => new Date(new Date(iso).getTime() - DESFASE);
/** Número de día de Tlaxcala, para comparar fechas. */
const numeroDeDia = (iso: string | number) => Math.floor((new Date(iso).getTime() - DESFASE) / DIA_MS);
const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** «11:00 a. m.» */
export function textoHora(iso: string): string {
  const d = enTlaxcala(iso);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}

/** «sábado 6 de febrero» */
export function textoDia(iso: string): string {
  const d = enTlaxcala(iso);
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}
export const textoDiaInicial = (iso: string) => mayuscula(textoDia(iso));

/** «6 feb» */
export function textoDiaCorto(iso: string): string {
  const d = enTlaxcala(iso);
  return `${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`;
}

/** «11:00 a. m. a 6:00 p. m.», con el día del final si es otro. */
export function textoHorario(inicio: string, fin: string): string {
  // Terminar a medianoche sigue siendo el mismo día
  const otroDia = numeroDeDia(new Date(fin).getTime() - 1) !== numeroDeDia(inicio);
  return `${textoHora(inicio)} a ${textoHora(fin)}${otroDia ? ` del ${DIAS[enTlaxcala(fin).getUTCDay()]}` : ""}`;
}

/** Encabezado de la lista: «En curso», «Hoy, …», «Mañana, …» o el día. */
export function grupoDeFecha(inicio: string, ahora: number): string {
  if (Date.parse(inicio) <= ahora) return "En curso";
  const faltan = numeroDeDia(inicio) - numeroDeDia(ahora);
  if (faltan === 0) return `Hoy, ${textoDia(inicio)}`;
  if (faltan === 1) return `Mañana, ${textoDia(inicio)}`;
  return textoDiaInicial(inicio);
}
