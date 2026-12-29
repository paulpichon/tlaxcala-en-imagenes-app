const API_URL = process.env.NEXT_PUBLIC_API_URL;

export function apiUrl(path: string): string {
  return `${API_URL}${path}`;
}

export type FetchFunction = (
  input: RequestInfo,
  init?: RequestInit
) => Promise<Response>;

export const ApiErrorCode = {
  // Errores HTTP estándar
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  // 401 de un enlace de correo vencido (verificación / reset). No es sesión:
  // nunca debe disparar renovarSesion().
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  // 401 de contraseña actual incorrecta (cambio de contraseña / borrado de
  // cuenta). No es sesión vencida: nunca debe disparar renovarSesion().
  INVALID_CURRENT_PASSWORD: 'INVALID_CURRENT_PASSWORD',
  // 401 de sesión cerrada, revocada o vencida (o token anterior al rediseño).
  // No se renueva: cierra la sesión local de inmediato (F8).
  SESSION_REVOKED: 'SESSION_REVOKED',
  FORBIDDEN: 'FORBIDDEN',
  // 403 por cuenta restringida (estatus 2 o 3). Se decide por code, no por detail.
  ACCOUNT_RESTRICTED: 'ACCOUNT_RESTRICTED',
  // 403 de una función en prueba solo para Usuarios Fundadores (trae
  // `insignia: "fundador"`). No es de sesión: nunca dispara renovarSesion()
  // ni cierra la sesión. Ver `esInsigniaRequerida` y `SoloFundadores`.
  INSIGNIA_REQUIRED: 'INSIGNIA_REQUIRED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',

  // Rate limiters específicos
  LOGIN_BLOCKED: 'LOGIN_BLOCKED',
  RECOVERY_BLOCKED: 'RECOVERY_BLOCKED',
  EMAIL_BLOCKED: 'EMAIL_BLOCKED',
  VERIFICATION_BLOCKED: 'VERIFICATION_BLOCKED',
  REGISTER_BLOCKED: 'REGISTER_BLOCKED',
  POSTEO_BLOCKED: 'POSTEO_BLOCKED',
  IMAGEN_BLOCKED: 'IMAGEN_BLOCKED',
  SOPORTE_BLOCKED: 'SOPORTE_BLOCKED',
  READ_BLOCKED: 'READ_BLOCKED',
  COMENTARIO_BLOCKED: 'COMENTARIO_BLOCKED',
  REFRESH_BLOCKED: 'REFRESH_BLOCKED',
  POST_DETAIL_BLOCKED: 'POST_DETAIL_BLOCKED',
  REPORTE_BLOCKED: 'REPORTE_BLOCKED',
  FLOOD_BLOCKED: 'FLOOD_BLOCKED',
  PASSWORD_BLOCKED: 'PASSWORD_BLOCKED',
  // 30 / 15 min por usuario, compartido por los endpoints de sesiones activas (E6).
  SESIONES_BLOCKED: 'SESIONES_BLOCKED',
  // 30 / 15 min por usuario: marcar y quitar «Voy a ir».
  EVENTO_BLOCKED: 'EVENTO_BLOCKED',

  // 409 al marcar «Voy a ir»: el evento cambió desde que se abrió la ficha.
  EVENTO_CANCELADO: 'EVENTO_CANCELADO',
  EVENTO_TERMINADO: 'EVENTO_TERMINADO',

  // Otros
  FILE_ERROR: 'FILE_ERROR',
  INVALID_JSON: 'INVALID_JSON',
} as const;

export type ApiErrorCode = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

export interface ApiErrorData {
  code?: ApiErrorCode | string;
  msg?: string;
  detail?: string;
  error?: string;
  message?: string;
  status?: number;
  title?: string;
  type?: string;
  instance?: string;
  trace_id?: string;
  retry_after?: number;
  errors?: Array<{ field: string; code: string; message: string }>;
  [key: string]: unknown;
}

export class ApiError extends Error {
  status: number;
  data: ApiErrorData;
  /**
   * Espera indicada por el servidor en un 429 (`Retry-After` o `RateLimit-Reset`,
   * en segundos, convertidos a ms). `undefined` si el header no viene o la
   * respuesta no es 429.
   */
  retryAfterMs?: number;

  constructor(status: number, data: ApiErrorData, retryAfterMs?: number) {
    super(String(data.detail ?? data.error ?? data.message ?? 'Error desconocido'));
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.retryAfterMs = retryAfterMs;
  }
}

/**
 * Lee la espera de un 429 desde los headers. `Retry-After` tiene prioridad sobre
 * `RateLimit-Reset`. Ambos llegan en segundos enteros (express-rate-limit 8).
 * Solo se considera en 429: los demás estados pueden traer `RateLimit-*` sin
 * significar bloqueo.
 */
function leerEsperaMs(res: Response): number | undefined {
  if (res.status !== 429) return undefined;
  const valor = res.headers.get('Retry-After') ?? res.headers.get('RateLimit-Reset');
  if (valor === null || valor.trim() === '') return undefined;
  const segundos = Number(valor);
  return Number.isFinite(segundos) && segundos >= 0 ? segundos * 1000 : undefined;
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

export function getApiErrorCode(err: unknown): string | undefined {
  return isApiError(err) ? err.data?.code : undefined;
}

export function isApiErrorCode(err: unknown, code: string): boolean {
  return getApiErrorCode(err) === code;
}

export function isNotFound(err: unknown): boolean {
  return isApiErrorCode(err, ApiErrorCode.NOT_FOUND);
}

export function isUnauthorized(err: unknown): boolean {
  const code = getApiErrorCode(err);
  // 'AUTHENTICATION_ERROR' es el 401 que devuelve el backend para recursos
  // que exigen sesión (ej. detalle de un posteo con visibilidad 'perfil').
  return (
    code === ApiErrorCode.UNAUTHORIZED ||
    code === ApiErrorCode.AUTHENTICATION_ERROR
  );
}

/**
 * Enlace de correo vencido (`401 TOKEN_EXPIRED`): verificar-correo,
 * validar-token-reset-password, reestablecer-password y reenviar-correo.
 * Un token con firma inválida o mal formado es `401 UNAUTHORIZED` (`isUnauthorized`).
 * Ninguno de los dos es una sesión expirada: no llamar a `renovarSesion()`.
 */
export function isTokenExpired(err: unknown): boolean {
  return isApiErrorCode(err, ApiErrorCode.TOKEN_EXPIRED);
}

export function isForbidden(err: unknown): boolean {
  return isApiErrorCode(err, ApiErrorCode.FORBIDDEN);
}

/** `403 INSIGNIA_REQUIRED`: la función solo está disponible para Usuarios Fundadores. */
export function esInsigniaRequerida(err: unknown): boolean {
  return isApiErrorCode(err, ApiErrorCode.INSIGNIA_REQUIRED);
}

/** Texto del `403 INSIGNIA_REQUIRED` (§3 del contrato de beneficios de fundadores). */
export const MENSAJE_SOLO_FUNDADORES =
  'Esta función está disponible por ahora solo para Usuarios Fundadores.';

export function isAuthError(err: unknown): boolean {
  const code = getApiErrorCode(err);
  return code === ApiErrorCode.UNAUTHORIZED || code === ApiErrorCode.FORBIDDEN;
}

export function isValidationFailed(err: unknown): boolean {
  return isApiErrorCode(err, ApiErrorCode.VALIDATION_FAILED);
}

export function isRateLimit(err: unknown): boolean {
  const code = getApiErrorCode(err);
  if (!code) return false;
  return code === ApiErrorCode.RATE_LIMIT_EXCEEDED || code.endsWith('_BLOCKED');
}

/**
 * Códigos que el backend coloca en `errors[]` cuando rechaza un duplicado.
 * **No** son códigos de primer nivel: el `code` de la respuesta es `CONFLICT`
 * y el detalle del duplicado viaja anidado.
 *
 * - `'DUPLICATE_KEY'`: handler global ante un `E11000` de Mongo (p. ej. `url`).
 * - `'duplicate'`: chequeo previo de `POST /api/usuarios` para `correo`
 *   (`helpers/validar-correo-usuario.js`, documentado en `usuarios.md`).
 */
const CODIGOS_DUPLICADO: ReadonlySet<string> = new Set([
  'DUPLICATE_KEY',
  'duplicate',
]);

/**
 * Detecta un duplicado real (`409 CONFLICT` + `errors[].code` de duplicado).
 *
 * No basta con mirar `code === 'CONFLICT'`: el backend usa ese status para
 * otros conflictos, y asumir "correo duplicado" mostraría un mensaje falso.
 *
 * @param field Campo opcional a comprobar (p. ej. `'correo'`, `'url'`).
 */
export function isDuplicateKey(err: unknown, field?: string): boolean {
  if (!isApiError(err) || err.status !== 409) return false;
  const errors = err.data?.errors;
  if (!Array.isArray(errors)) return false;
  return errors.some(
    (e) =>
      CODIGOS_DUPLICADO.has(e?.code) &&
      (field === undefined || e.field === field)
  );
}

export function getApiErrorMessage(
  err: unknown,
  fallback = 'Ocurrió un error inesperado. Intenta de nuevo.'
): string {
  if (isApiError(err)) {
    return String(err.data.detail ?? err.data.message ?? err.data.error ?? fallback);
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export type Operacion =
  | 'comentar'
  | 'eliminar_comentario'
  | 'crear_posteo'
  | 'editar_posteo'
  | 'quitar_ubicacion'
  | 'eliminar_posteo'
  | 'like'
  | 'follow'
  | 'favorito'
  | 'cargar_favoritos'
  | 'cargar_publicaciones'
  | 'cargar_comentarios'
  | 'cargar_notificaciones'
  | 'cargar_perfil'
  | 'cargar_seguidores'
  | 'cargar_seguidos'
  | 'cargar_likes'
  | 'actualizar_perfil'
  | 'actualizar_imagen_perfil'
  | 'obtener_ubicacion'
  | 'notificaciones_push'
  | 'marcar_todas_leidas'
  | 'eliminar_todas_notificaciones'
  | 'cargar_dispositivos'
  | 'cerrar_dispositivo'
  | 'cargar_preferencias'
  | 'guardar_preferencias'
  | 'recuperar_password'
  | 'restablecer_password'
  | 'registro'
  | 'reenviar_correo'
  | 'soporte'
  | 'eliminar_cuenta'
  | 'cambiar_password'
  | 'reportar'
  | 'cargar_sesiones'
  | 'cerrar_sesion'
  | 'cerrar_otras_sesiones'
  | 'cargar_eventos'
  | 'cargar_evento'
  | 'asistencia_evento'
  | 'default';

const MENSAJES_POR_DEFECTO: Record<Operacion, string> = {
  comentar: 'No se pudo publicar el comentario. Intenta de nuevo.',
  eliminar_comentario: 'No se pudo eliminar el comentario. Intenta de nuevo.',
  crear_posteo: 'No se pudo crear la publicación. Intenta de nuevo.',
  editar_posteo: 'No se pudo editar la publicación. Intenta de nuevo.',
  quitar_ubicacion: 'No se pudo quitar la ubicación. Intenta de nuevo.',
  eliminar_posteo: 'No se pudo eliminar la publicación. Intenta de nuevo.',
  like: 'No se pudo guardar el like. Intenta de nuevo.',
  follow: 'No se pudo actualizar el seguimiento. Intenta de nuevo.',
  favorito: 'No se pudieron actualizar tus favoritos. Intenta de nuevo.',
  cargar_favoritos: 'No se pudieron cargar tus favoritos. Intenta de nuevo.',
  cargar_publicaciones: 'No se pudieron cargar las publicaciones. Intenta de nuevo.',
  cargar_comentarios: 'No se pudieron cargar los comentarios. Intenta de nuevo.',
  cargar_notificaciones: 'No se pudieron cargar las notificaciones. Intenta de nuevo.',
  cargar_perfil: 'No se pudo cargar el perfil de usuario. Intenta de nuevo.',
  cargar_seguidores: 'No se pudieron cargar los seguidores. Intenta de nuevo.',
  cargar_seguidos: 'No se pudieron cargar los seguidos. Intenta de nuevo.',
  cargar_likes: 'No se pudieron cargar los «Me gusta». Intenta de nuevo.',
  actualizar_perfil: 'No se pudo actualizar el perfil. Intenta de nuevo.',
  actualizar_imagen_perfil: 'No se pudo actualizar la imagen de perfil. Intenta de nuevo.',
  obtener_ubicacion: 'No se pudo obtener la ubicación automáticamente.',
  notificaciones_push: 'No se pudieron activar las notificaciones. Intenta de nuevo.',
  marcar_todas_leidas: 'No se pudieron marcar las notificaciones como leídas. Intenta de nuevo.',
  eliminar_todas_notificaciones: 'No se pudieron eliminar las notificaciones. Intenta de nuevo.',
  cargar_dispositivos: 'No se pudieron cargar tus dispositivos con notificaciones.',
  cerrar_dispositivo: 'No se pudo desactivar el dispositivo. Intenta de nuevo.',
  cargar_preferencias: 'No se pudieron cargar tus preferencias de notificaciones.',
  guardar_preferencias: 'No se pudo guardar el cambio. Intenta de nuevo.',
  recuperar_password: 'No se pudo procesar la solicitud. Intenta de nuevo.',
  restablecer_password: 'No se pudo restablecer la contraseña. Intenta de nuevo.',
  registro: 'No se pudo completar el registro. Intenta de nuevo.',
  reenviar_correo: 'No se pudo reenviar el correo. Intenta de nuevo en unos minutos.',
  soporte: 'No se pudo enviar la solicitud de soporte. Intenta de nuevo.',
  eliminar_cuenta: 'No se pudo eliminar la cuenta. Intenta de nuevo.',
  cambiar_password: 'No se pudo cambiar la contraseña. Intenta de nuevo.',
  reportar: 'No se pudo enviar el reporte. Intenta de nuevo.',
  cargar_sesiones: 'No se pudieron cargar tus sesiones activas. Intenta de nuevo.',
  cerrar_sesion: 'No se pudo cerrar la sesión. Intenta de nuevo.',
  cerrar_otras_sesiones: 'No se pudieron cerrar las demás sesiones. Intenta de nuevo.',
  cargar_eventos: 'No pudimos cargar los eventos. Intenta de nuevo.',
  cargar_evento: 'No pudimos cargar el evento. Intenta de nuevo.',
  asistencia_evento: 'No se pudo guardar tu asistencia. Intenta de nuevo.',
  default: 'Ocurrió un error inesperado. Intenta de nuevo.',
};

export function getUserMessage(err: unknown, operacion: Operacion): string {
  if (isNotFound(err)) {
    return 'El recurso al que intentas acceder ya no existe o fue eliminado.';
  }
  // Función en prueba para fundadores: mensaje propio, nunca el genérico ni el `detail`.
  if (esInsigniaRequerida(err)) return MENSAJE_SOLO_FUNDADORES;
  if (isRateLimit(err)) {
    // FLOOD_BLOCKED: límite por IP/red compartida, no por actividad del usuario.
    if (isApiErrorCode(err, ApiErrorCode.FLOOD_BLOCKED)) {
      return 'Demasiadas solicitudes desde tu red. Espera un momento e intenta de nuevo.';
    }
    return 'Has hecho demasiadas solicitudes. Espera un momento e intenta de nuevo.';
  }
  if (isApiError(err)) {
    const detail = err.data.detail;
    if (detail) return detail;
  }
  return MENSAJES_POR_DEFECTO[operacion];
}

export function getValidationErrors(
  err: unknown
): Array<{ field: string; message: string }> | undefined {
  if (!isApiError(err)) return undefined;
  const errors = err.data.errors;
  if (!Array.isArray(errors)) return undefined;
  return errors
    .filter((e) => typeof e.field === 'string' && typeof e.message === 'string')
    .map((e) => ({ field: e.field, message: e.message }));
}

export async function handleApiResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;

  const contentType = res.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new ApiError(
      res.status,
      { msg: `Respuesta inesperada del servidor (${res.status})` },
      leerEsperaMs(res)
    );
  }

  const data = await res.json();
  if (!res.ok) {
    throw new ApiError(res.status, data, leerEsperaMs(res));
  }
  return data as T;
}

export async function apiGet<T>(
  fetchFn: FetchFunction,
  path: string,
  params?: Record<string, string | number | undefined>,
  init?: Omit<RequestInit, 'method'>
): Promise<T> {
  const searchParams = params
    ? '?' +
      new URLSearchParams(
        Object.entries(params)
          .filter(([_, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)])
      ).toString()
    : '';
  const url = path.startsWith('http') ? path : `${apiUrl(path)}${searchParams}`;
  const res = await fetchFn(url, { credentials: 'include', ...init });
  return handleApiResponse<T>(res);
}

export async function apiPost<T>(
  fetchFn: FetchFunction,
  path: string,
  body?: unknown,
  init?: Omit<RequestInit, 'method' | 'body'>
): Promise<T> {
  const isFormData = body instanceof FormData;
  const res = await fetchFn(apiUrl(path), {
    method: 'POST',
    credentials: 'include',
    ...(isFormData || body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' } }),
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    ...init,
  });
  return handleApiResponse<T>(res);
}

export async function apiPut<T>(
  fetchFn: FetchFunction,
  path: string,
  body?: unknown,
  init?: Omit<RequestInit, 'method' | 'body'>
): Promise<T> {
  const isFormData = body instanceof FormData;
  const res = await fetchFn(apiUrl(path), {
    method: 'PUT',
    credentials: 'include',
    ...(isFormData || body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' } }),
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    ...init,
  });
  return handleApiResponse<T>(res);
}

export async function apiPatch<T>(
  fetchFn: FetchFunction,
  path: string,
  body?: unknown,
  init?: Omit<RequestInit, 'method' | 'body'>
): Promise<T> {
  const res = await fetchFn(apiUrl(path), {
    method: 'PATCH',
    credentials: 'include',
    ...(body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    ...init,
  });
  return handleApiResponse<T>(res);
}

export async function apiDelete<T>(
  fetchFn: FetchFunction,
  path: string,
  body?: unknown,
  init?: Omit<RequestInit, 'method' | 'body'>
): Promise<T> {
  const res = await fetchFn(apiUrl(path), {
    method: 'DELETE',
    credentials: 'include',
    ...(body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    ...init,
  });
  return handleApiResponse<T>(res);
}
