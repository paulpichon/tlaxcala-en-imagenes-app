import type { Posteo } from "@/types/types";

/**
 * Caché en memoria del feed de `/inicio`, para volver de una publicación al
 * mismo punto del scroll.
 *
 * - Vive en la memoria de la pestaña (una variable de este módulo): no va al
 *   servidor, no se escribe en disco y se pierde al recargar.
 * - Una entrada por vista («Todos» / «Siguiendo»), con un tope de
 *   `MAX_POSTEOS_CACHE` posteos y `TTL_CACHE_FEED_MS` de vida.
 * - Solo se restaura al volver con «Atrás» / «Adelante» o al cambiar de
 *   pestaña; un enlace a `/inicio` carga el feed desde el principio.
 * - Los cambios hechos fuera del feed (like, comentario, favorito, edición,
 *   eliminación, reporte) se aplican aquí y en los feeds montados, para que lo
 *   guardado no muestre datos viejos.
 */

export const MAX_POSTEOS_CACHE = 100;
export const TTL_CACHE_FEED_MS = 10 * 60 * 1000;

// Ventana para asociar el montaje del feed con la navegación que lo provocó
const VENTANA_RESTAURACION_MS = 3000;

export interface EstadoFeedGuardado {
  uid: string;
  posts: Posteo[];
  nextUrl: string | null;
  finished: boolean;
  scrollY: number;
  guardadoEn: number;
}

type CambioPosteo = (posteo: Posteo) => Posteo | null;

const entradas = new Map<string, EstadoFeedGuardado>();
const feedsMontados = new Set<(cambio: CambioPosteo, postId: string) => void>();

let ultimaNavegacionHistorial = 0;
let ultimoCambioPestana = 0;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    ultimaNavegacionHistorial = Date.now();
  });
}

/** Lo llama `FeedInicio` justo antes de cambiar de pestaña. */
export function marcarCambioDePestana() {
  ultimoCambioPestana = Date.now();
}

/** `true` si la pantalla se monta por «Atrás» / «Adelante». */
export function vieneDeHistorial() {
  return Date.now() - ultimaNavegacionHistorial < VENTANA_RESTAURACION_MS;
}

/** `true` si el feed se monta por «Atrás» / «Adelante» o por un cambio de pestaña. */
export function vieneDeHistorialOPestana() {
  return vieneDeHistorial() || vieneDeCambioDePestana();
}

/** `true` si el feed se monta por un cambio de pestaña. */
export function vieneDeCambioDePestana() {
  return Date.now() - ultimoCambioPestana < VENTANA_RESTAURACION_MS;
}

/** Devuelve la entrada si es de esta cuenta y no ha caducado. */
export function leerFeed(clave: string, uid: string): EstadoFeedGuardado | null {
  const entrada = entradas.get(clave);
  if (!entrada) return null;
  if (entrada.uid !== uid || Date.now() - entrada.guardadoEn > TTL_CACHE_FEED_MS) {
    entradas.delete(clave);
    return null;
  }
  return entrada;
}

/** Guarda el feed; con más de `MAX_POSTEOS_CACHE` posteos (o ninguno) lo descarta. */
export function guardarFeed(clave: string, estado: Omit<EstadoFeedGuardado, "guardadoEn">) {
  if (estado.posts.length === 0 || estado.posts.length > MAX_POSTEOS_CACHE) {
    entradas.delete(clave);
    return;
  }
  entradas.set(clave, { ...estado, guardadoEn: Date.now() });
}

/** Al cerrar sesión, cambiar de cuenta o publicar algo nuevo. */
export function borrarFeeds() {
  entradas.clear();
}

/** Un feed montado se registra para recibir los cambios de posteos. */
export function suscribirFeed(oyente: (cambio: CambioPosteo, postId: string) => void) {
  feedsMontados.add(oyente);
  return () => {
    feedsMontados.delete(oyente);
  };
}

function aplicar(postId: string, cambio: CambioPosteo) {
  for (const entrada of entradas.values()) {
    if (!entrada.posts.some((p) => p._id === postId)) continue;
    entrada.posts = entrada.posts.flatMap((p) => {
      if (p._id !== postId) return [p];
      const nuevo = cambio(p);
      return nuevo ? [nuevo] : [];
    });
  }
  feedsMontados.forEach((oyente) => oyente(cambio, postId));
}

/** Cambia campos de un posteo en la caché y en los feeds montados. */
export function actualizarPosteoEnFeeds(
  postId: string,
  cambios: Partial<Posteo> | ((posteo: Posteo) => Partial<Posteo>)
) {
  aplicar(postId, (p) => ({ ...p, ...(typeof cambios === "function" ? cambios(p) : cambios) }));
}

/** Quita un posteo (eliminado o reportado) de la caché y de los feeds montados. */
export function quitarPosteoDeFeeds(postId: string) {
  aplicar(postId, () => null);
}
