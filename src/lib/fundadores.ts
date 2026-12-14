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
  | "oculto" // sin datos, o campaña cerrada (salvo la tarjeta temporal de fundador)
  | "en_progreso" // abierto && faltan > 0
  | "meta_cumplida" // abierto && faltan === 0 && !esFundador
  | "fundador"; // esFundador, durante DIAS_TARJETA_FUNDADOR desde el otorgamiento

/**
 * Días que se muestra la tarjeta «Eres Usuario Fundador» desde que se otorgó la
 * insignia (decisión del 2026-12-14). Después se oculta para no ocupar espacio;
 * la insignia sigue visible en el perfil y en los posteos.
 */
export const DIAS_TARJETA_FUNDADOR = 5;

/**
 * Estado de la tarjeta de la campaña. Con la campaña cerrada (2026-12-14) no se
 * muestra ninguna tarjeta de progreso a nadie, ni siquiera «¡Cumpliste la meta!»
 * a las cuentas excluidas del otorgamiento.
 *
 * @param insignias - `user.insignias` de `/me`: de ahí sale `otorgadaAt`.
 * @param ahora - Momento de evaluación (inyectable para pruebas).
 */
export function estadoProgresoFundador(
  fundador: ProgresoFundador | null | undefined,
  insignias?: Insignia[] | null,
  ahora: Date = new Date()
): EstadoProgresoFundador {
  if (!fundador) return "oculto";
  // `esFundador` sale de la insignia, no de `posteos >= meta`.
  if (fundador.esFundador) {
    return tarjetaFundadorVigente(insignias, ahora) ? "fundador" : "oculto";
  }
  if (fundador.abierto) return fundador.faltan > 0 ? "en_progreso" : "meta_cumplida";
  return "oculto";
}

/** `true` mientras no pasen `DIAS_TARJETA_FUNDADOR` desde `otorgadaAt`. Sin fecha válida → `false`. */
function tarjetaFundadorVigente(insignias: Insignia[] | null | undefined, ahora: Date): boolean {
  const otorgadaAt = insigniaFundador(insignias)?.otorgadaAt;
  if (!otorgadaAt) return false;
  const desde = new Date(otorgadaAt).getTime();
  if (Number.isNaN(desde)) return false;
  return ahora.getTime() < desde + DIAS_TARJETA_FUNDADOR * 24 * 60 * 60 * 1000;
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
