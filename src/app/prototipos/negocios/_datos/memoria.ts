import type { Negocio } from "./negocios";

/* Lo que se hace en el prototipo vive aquí y se pierde al recargar. En la versión real es el backend. */

/** Negocio de quien usa el prototipo */
export const MI_NEGOCIO = "flores-del-portal";

export interface FotoComunidad { id: string; usuario: string; texto: string; url?: string }
export interface Posteo {
  id: string;
  autor: string;
  usuario: string;
  texto: string;
  /** Dirección local (`blob:`) o nada, si es de ejemplo */
  url?: string;
  municipio: string;
  localidad: string;
  negocio: string | null;
  visibilidad: "publico" | "perfil";
}

export const misPosteos: Posteo[] = [];
/** Etiquetas que quitó el dueño. La foto sigue publicada, pero ya no sale en su ficha. */
export const etiquetasQuitadas = new Set<string>();

/** Fotos públicas etiquetadas por otras personas: las del dueño no cuentan. */
export function comunidadDe(negocio: Negocio): FotoComunidad[] {
  const mias = misPosteos
    .filter((p) => p.negocio === negocio.slug && p.visibilidad === "publico" && negocio.slug !== MI_NEGOCIO)
    .map(({ id, usuario, texto, url }) => ({ id, usuario, texto, url }));
  const ejemplo = negocio.comunidad.map((f, i) => ({ ...f, id: `${negocio.slug}-${i}` }));
  return [...mias, ...ejemplo].filter((f) => !etiquetasQuitadas.has(f.id));
}
