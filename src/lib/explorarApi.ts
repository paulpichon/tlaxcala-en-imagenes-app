/**
 * Eventos de Explorar.
 * Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-APP-EVENTOS.md`.
 */
import {
  ApiErrorCode,
  apiDelete,
  apiGet,
  apiPut,
  getUserMessage,
  isApiError,
  isApiErrorCode,
  isRateLimit,
  type FetchFunction,
  type Operacion,
} from "@/lib/apiClient";
import type {
  ApiResponse,
  AsistenciaEvento,
  CuandoEventos,
  Evento,
  EventoDetalle,
  OrigenExplorar,
} from "@/types/types";

const RUTA = "/api/eventos";
const rutaDe = (id: string) => `${RUTA}/${encodeURIComponent(id)}`;

/** `GET /api/eventos`: 100 cada 15 min por persona, junto con la ficha. Sin refresco automático. */
export async function obtenerEventos(
  fetchFn: FetchFunction,
  cuando: CuandoEventos,
  origen: OrigenExplorar
): Promise<Evento[]> {
  const { data } = await apiGet<ApiResponse<Evento[]>>(fetchFn, RUTA, { cuando, origen });
  return data;
}

/** `GET /api/eventos/:id`. También abre un evento terminado. */
export async function obtenerEvento(fetchFn: FetchFunction, id: string): Promise<EventoDetalle> {
  const { data } = await apiGet<ApiResponse<EventoDetalle>>(fetchFn, rutaDe(id));
  return data;
}

/** Marca o quita «Voy a ir». Repetirlo no falla ni cambia nada. */
export async function guardarAsistencia(
  fetchFn: FetchFunction,
  id: string,
  voy: boolean
): Promise<AsistenciaEvento> {
  const enviar = voy ? apiPut : apiDelete;
  const { data } = await enviar<ApiResponse<AsistenciaEvento>>(fetchFn, `${rutaDe(id)}/asistencia`);
  return data;
}

/** Texto de un error, con los minutos de espera si el servidor los indica. */
export function mensajeErrorExplorar(err: unknown, operacion: Operacion): string {
  if (isRateLimit(err) && isApiError(err) && err.retryAfterMs) {
    const minutos = Math.ceil(err.retryAfterMs / 60_000);
    const causa = isApiErrorCode(err, ApiErrorCode.FLOOD_BLOCKED)
      ? "Demasiadas solicitudes desde tu red"
      : "Has hecho demasiadas solicitudes";
    return `${causa}. Intenta de nuevo en ${minutos} ${minutos === 1 ? "minuto" : "minutos"}.`;
  }
  return getUserMessage(err, operacion);
}
