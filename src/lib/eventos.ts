import type { CuandoEventos, Evento, OrigenExplorar, UbicacionInicial } from "@/types/types";
import type { PuntosMapa } from "@/app/components/explorar/MapaExplorar";
import type { Punto } from "@/lib/distancia";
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

/** «Mariano Matamoros, Huamantla», o solo la localidad. Los nombres pueden faltar en el catálogo. */
export const nombreLocalidad = (e: Evento) =>
  [e.localidad.asentamiento, e.localidad.nombre ?? e.localidad.municipioNombre].filter(Boolean).join(", ");

/** «Recinto ferial, Mariano Matamoros, Huamantla», del lugar al municipio, sin repetir ni dejar huecos. */
export const lugarCompleto = (e: Evento) =>
  [...new Set([e.lugar, e.localidad.asentamiento, e.localidad.nombre, e.localidad.municipioNombre].filter(Boolean))].join(", ");

/** Agrupa los eventos por barrio o colonia o, si no tienen, por localidad. */
export const claveLugar = ({ localidad: { municipio, clave, asentamiento } }: Evento) =>
  `${municipio}-${clave}-${asentamiento ?? ""}`;

/** Un punto por lugar (ver `claveLugar`), con cuántos eventos tiene. Los días de una feria cuentan como uno. */
export function puntosDeEventos(eventos: Evento[]): PuntosMapa {
  const lugares = new Map<string, { nombre: string; coordenadas: Punto; distintos: Set<string> }>();
  for (const e of eventos) {
    if (e.estado === "cancelado" || !e.coordenadas) continue;
    const clave = claveLugar(e);
    const lugar = lugares.get(clave) ?? { nombre: nombreLocalidad(e) || e.lugar, coordenadas: e.coordenadas, distintos: new Set() };
    lugar.distintos.add(e.serie ?? e.id);
    lugares.set(clave, lugar);
  }
  return {
    type: "FeatureCollection",
    features: [...lugares]
      .sort(([, a], [, b]) => b.distintos.size - a.distintos.size)
      .map(([clave, { nombre, coordenadas, distintos: { size } }]) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: coordenadas },
        properties: { clave, texto: String(size), etiqueta: `${nombre}, ${size} ${size === 1 ? "evento" : "eventos"}` },
      })),
  };
}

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
