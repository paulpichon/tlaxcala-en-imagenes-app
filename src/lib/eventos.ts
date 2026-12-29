import type { CuandoEventos, Evento, OrigenExplorar, UbicacionInicial } from "@/types/types";
import { DIA_MS } from "@/lib/fechasTlaxcala";

export const CUANDO_EVENTOS: { valor: CuandoEventos; etiqueta: string }[] = [
  { valor: "hoy", etiqueta: "Hoy" },
  { valor: "fin", etiqueta: "Este fin" },
  { valor: "30d", etiqueta: "30 días" },
];

/** Valor de `?cuando=`, o `null` si falta o no es válido. */
export const leerCuando = (valor: unknown): CuandoEventos | null =>
  CUANDO_EVENTOS.find((c) => c.valor === valor)?.valor ?? null;

/** Por dónde llegó la persona, según `?origen=`. Sin él, por el menú. */
export const leerOrigen = (valor: unknown): OrigenExplorar =>
  valor === "resumen" || valor === "aviso" ? valor : "menu";

export const yaEmpezo = (e: Evento, ahora: number) => Date.parse(e.inicio) <= ahora;
export const yaTermino = (e: Evento, ahora: number) => Date.parse(e.fin) <= ahora;

/** «Publicar mi foto»: desde que empieza hasta 7 días después de terminar. */
export const admiteFotos = (e: Evento, ahora: number) =>
  e.estado !== "cancelado" && yaEmpezo(e, ahora) && ahora <= Date.parse(e.fin) + 7 * DIA_MS;

/** Localidad para la lista. Los nombres pueden faltar en el catálogo. */
export const nombreLocalidad = (e: Evento) => e.localidad.nombre ?? e.localidad.municipioNombre ?? "";

/** «Recinto ferial, Val'Quirico, Nativitas», sin repetir ni dejar huecos. */
export const lugarCompleto = (e: Evento) =>
  [...new Set([e.lugar, e.localidad.nombre, e.localidad.municipioNombre].filter(Boolean))].join(", ");

export function enlaceComoLlegar(e: Evento): string {
  const destino = e.coordenadas
    ? `${e.coordenadas[1]},${e.coordenadas[0]}`
    : encodeURIComponent(`${lugarCompleto(e)}, Tlaxcala, México`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destino}`;
}

/** Lugar del evento para el formulario de publicar. Sin nombres del catálogo no se propone nada. */
export function ubicacionDeEvento(e: Evento): UbicacionInicial | undefined {
  const { municipio, municipioNombre, clave, nombre } = e.localidad;
  if (!municipioNombre) return undefined;
  return { municipioId: municipio, municipioNombre, localidad: nombre ? { clave, nombre } : null };
}
