/**
 * Ruta interna relativa del mismo formato que valida el backend
 * (`Notificacion.enlace`): empieza con una sola `/`, sin `//host`, `\`,
 * esquema ni espacios.
 */
const RUTA_INTERNA = /^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$/;

/** Devuelve `enlace` si es una ruta interna segura; si no, `null` (se ignora). */
export function enlaceInternoSeguro(enlace: unknown): string | null {
  if (typeof enlace !== "string" || enlace.length > 200) return null;
  return RUTA_INTERNA.test(enlace) ? enlace : null;
}

const RUTA_LOGIN = "/cuentas/login";

/** Login que, al entrar, regresa a la pantalla actual. Llamar solo en el navegador. */
export function loginConRegreso(): string {
  const { pathname, search } = window.location;
  return `${RUTA_LOGIN}?volver=${encodeURIComponent(pathname + search)}`;
}

/**
 * Pantalla a la que se regresa tras iniciar sesión (`?volver=`), o `null`.
 * Cualquiera puede armar ese enlace: solo se acepta Explorar, que es quien lo usa.
 * Se compara la ruta ya normalizada para que `/explorar/../` no salga de ahí.
 */
export function leerRegreso(): string | null {
  const enlace = enlaceInternoSeguro(new URLSearchParams(window.location.search).get("volver"));
  if (!enlace) return null;
  const { origin, pathname, search } = new URL(enlace, window.location.origin);
  const esExplorar = pathname === "/explorar" || pathname.startsWith("/explorar/");
  return origin === window.location.origin && esExplorar ? pathname + search : null;
}
