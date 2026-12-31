/** Lectura del detalle de una publicación. Contrato: `docs/api/posteos.md`. */
import { apiGet, isNotFound, type FetchFunction } from "@/lib/apiClient";
import type { ApiResponse, Posteo } from "@/types/types";

export interface DetallePosteo {
  posteo: Posteo;
  /** Solo vienen si el backend reconoció la sesión. */
  isFollowing?: boolean;
  isFavorito?: boolean;
}

/**
 * `GET /api/posteos/post/:id`. La sesión es opcional: con el access token vencido el
 * backend no responde `401`, sino como a un visitante (sin `isFollowing` ni las
 * coordenadas del autor, o `404` si la publicación está oculta por moderación), y
 * `fetchWithAuth` no renueva. En ese caso se renueva con `/me`, que sí responde `401`,
 * y se vuelve a pedir una sola vez. Si algo de eso falla, vale la primera respuesta.
 *
 * No usar `refrescarUsuario()` para renovar: cambia `user` sin necesidad.
 */
export async function obtenerPosteo(
  fetchWithAuth: FetchFunction,
  id: string,
  haySesion: boolean
): Promise<DetallePosteo> {
  const pedir = async (fetchFn: FetchFunction) =>
    (await apiGet<ApiResponse<DetallePosteo>>(fetchFn, `/api/posteos/post/${id}`)).data;

  if (!haySesion) return pedir(fetch);

  let primera: DetallePosteo | null = null;
  let noEncontrado: unknown;
  try {
    primera = await pedir(fetchWithAuth);
    if (primera.isFollowing !== undefined) return primera;
  } catch (err) {
    if (!isNotFound(err)) throw err;
    noEncontrado = err;
  }

  try {
    await apiGet(fetchWithAuth, "/api/auth/me");
    return await pedir(fetchWithAuth);
  } catch {
    // Los cierres de sesión ya los aplicó `fetchWithAuth`
    if (primera) return primera;
    throw noEncontrado;
  }
}
