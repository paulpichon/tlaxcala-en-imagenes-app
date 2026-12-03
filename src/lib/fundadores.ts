/**
 * Campaña «Usuarios Fundadores».
 *
 * El backend decide la regla (meta, cierre, quién es fundador); aquí solo se
 * interpreta lo que manda `GET /api/auth/me` → `data.usuario.fundador`.
 * Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-USUARIOS-FUNDADORES.md`
 * y `reports/plans/2026-11-30-plan-usuarios-fundadores-backend.md`.
 */
import type { Insignia, ProgresoFundador } from "@/types/types";

/** Zona horaria de Tlaxcala: la fecha de cierre siempre se muestra en ella. */
export const ZONA_HORARIA_TLAXCALA = "America/Mexico_City";

/** Estados de la UI del progreso (tabla de la spec del backend). */
export type EstadoProgresoFundador =
  | "oculto" // sin datos, o campaña cerrada sin cumplir la meta
  | "en_progreso" // abierto && faltan > 0
  | "meta_cumplida" // abierto && faltan === 0 && !esFundador
  | "entregando" // !abierto && faltan === 0 && !esFundador
  | "fundador"; // esFundador

export function estadoProgresoFundador(
  fundador: ProgresoFundador | null | undefined
): EstadoProgresoFundador {
  if (!fundador) return "oculto";
  // `esFundador` sale de la insignia, no de `posteos >= meta`.
  if (fundador.esFundador) return "fundador";
  if (fundador.abierto) return fundador.faltan > 0 ? "en_progreso" : "meta_cumplida";
  return fundador.faltan === 0 ? "entregando" : "oculto";
}

/** «13 de diciembre, 23:59» en hora de Tlaxcala. `null` si la fecha no es válida. */
export function formatearCierreFundadores(cierreIso: string): string | null {
  const fecha = new Date(cierreIso);
  if (Number.isNaN(fecha.getTime())) return null;

  const dia = new Intl.DateTimeFormat("es-MX", {
    timeZone: ZONA_HORARIA_TLAXCALA,
    day: "numeric",
    month: "long",
  }).format(fecha);
  const hora = new Intl.DateTimeFormat("es-MX", {
    timeZone: ZONA_HORARIA_TLAXCALA,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(fecha);

  return `${dia}, ${hora}`;
}

/**
 * Día de entrega de las insignias («14 de diciembre»): el día siguiente al
 * cierre, en hora de Tlaxcala. `null` si la fecha no es válida.
 */
export function formatearEntregaFundadores(cierreIso: string): string | null {
  const fecha = new Date(cierreIso);
  if (Number.isNaN(fecha.getTime())) return null;
  // El cierre es el último milisegundo del día: 1 ms después ya es el día siguiente.
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: ZONA_HORARIA_TLAXCALA,
    day: "numeric",
    month: "long",
  }).format(new Date(fecha.getTime() + 1));
}

/**
 * Ajuste optimista tras crear un posteo propio: suma uno mientras la campaña
 * está abierta. Después se confirma con `refrescarUsuario()` (`/me`).
 */
export function sumarPosteoFundador(
  fundador: ProgresoFundador | null | undefined
): ProgresoFundador | null | undefined {
  if (!fundador || !fundador.abierto) return fundador;
  const posteos = fundador.posteos + 1;
  return { ...fundador, posteos, faltan: Math.max(0, fundador.meta - posteos) };
}

/** `true` si las insignias incluyen la de fundador. Ignora tipos desconocidos. */
export function tieneInsigniaFundador(insignias: Insignia[] | null | undefined): boolean {
  return insigniaFundador(insignias) !== null;
}

/**
 * La insignia de fundador, o `null`. Tolera `insignias` ausente o mal formado
 * (el backend puede no mandarla en algunas respuestas) e ignora tipos desconocidos.
 */
export function insigniaFundador(insignias: Insignia[] | null | undefined): Insignia | null {
  if (!Array.isArray(insignias)) return null;
  return insignias.find((insignia) => insignia?.tipo === "fundador") ?? null;
}

/** Año de otorgamiento («2026») en hora de Tlaxcala. `null` si la fecha no es válida. */
export function anioInsignia(otorgadaAt: string | null | undefined): string | null {
  if (!otorgadaAt) return null;
  const fecha = new Date(otorgadaAt);
  if (Number.isNaN(fecha.getTime())) return null;
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: ZONA_HORARIA_TLAXCALA,
    year: "numeric",
  }).format(fecha);
}
