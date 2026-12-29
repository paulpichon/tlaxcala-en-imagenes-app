/* Horario de un negocio, siempre en hora de Tlaxcala */

export interface Turno { abre: string; cierra: string }
/** De domingo (0) a sábado (6). Un día sin turnos está cerrado. */
export type Horario = Turno[][];

export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
/** La semana se muestra empezando en lunes */
export const SEMANA = [1, 2, 3, 4, 5, 6, 0];

const DIA_MINUTOS = 24 * 60;
const minutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};
/** Un cierre igual o menor que la apertura es del día siguiente */
const cierreReal = ({ abre, cierra }: Turno) => minutos(cierra) + (minutos(cierra) <= minutos(abre) ? DIA_MINUTOS : 0);

export function textoHora(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
}

export const textoTurnos = (turnos: Turno[]) =>
  turnos.length ? turnos.map((t) => `${textoHora(t.abre)} a ${textoHora(t.cierra)}`).join(", ") : "Cerrado";

export function diaYMinutos(ahora: number) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(ahora);
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "0";
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parte("weekday"));
  return { dia, minuto: Number(parte("hour")) * 60 + Number(parte("minute")) };
}

export interface EstadoHorario { abierto: boolean; texto: string }

export function estadoHorario(horario: Horario, ahora: number): EstadoHorario | null {
  if (!horario.some((turnos) => turnos.length)) return null;
  const { dia, minuto } = diaYMinutos(ahora);

  // Turno de ayer que pasó de medianoche
  const ayer = horario[(dia + 6) % 7].find((t) => cierreReal(t) - DIA_MINUTOS > minuto);
  const actual = ayer ?? horario[dia].find((t) => minutos(t.abre) <= minuto && minuto < cierreReal(t));
  if (actual) return { abierto: true, texto: `Cierra a las ${textoHora(actual.cierra)}` };

  for (let i = 0; i <= 7; i++) {
    const siguiente = horario[(dia + i) % 7]
      .filter((t) => i > 0 || minutos(t.abre) > minuto)
      .sort((a, b) => minutos(a.abre) - minutos(b.abre))[0];
    if (siguiente) {
      const cuando = i === 0 ? "" : i === 1 ? "mañana " : `el ${DIAS[(dia + i) % 7].toLowerCase()} `;
      return { abierto: false, texto: `Abre ${cuando}a las ${textoHora(siguiente.abre)}` };
    }
  }
  return null;
}

/** Horas de ejemplo para la barra amarilla, siempre en hora de Tlaxcala (UTC-6) */
export const HORAS = {
  real: { etiqueta: "Hora real", valor: null },
  manana: { etiqueta: "Martes, 11:00 a.m.", valor: Date.UTC(2027, 1, 16, 17, 0) },
  noche: { etiqueta: "Viernes, 11:30 p.m.", valor: Date.UTC(2027, 1, 20, 5, 30) },
  domingo: { etiqueta: "Domingo, 1:00 p.m.", valor: Date.UTC(2027, 1, 21, 19, 0) },
} as const;
export type HoraEjemplo = keyof typeof HORAS;
