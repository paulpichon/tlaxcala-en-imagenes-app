// Solo para el prototipo: carga MapLibre desde un CDN para no tocar package.json.
// En la versión real se instala `maplibre-gl` y este archivo desaparece.

const BASE = "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl";
const INTEGRIDAD_JS = "sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF";
const INTEGRIDAD_CSS = "sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK";

export interface CapaMapa {
  id: string;
  type: string;
  "source-layer"?: string;
  layout?: Record<string, unknown>;
}
export interface Mapa {
  on(evento: string, accion: () => void): void;
  addControl(control: object, posicion?: string): void;
  getStyle(): { layers: CapaMapa[] };
  setLayoutProperty(capa: string, propiedad: string, valor: unknown): void;
  addSource(id: string, fuente: Record<string, unknown>): void;
  addLayer(capa: Record<string, unknown>): void;
  remove(): void;
}
export interface Marcador {
  setLngLat(punto: [number, number]): Marcador;
  addTo(mapa: Mapa): Marcador;
  remove(): void;
}
export interface MapLibre {
  Map: new (opciones: Record<string, unknown>) => Mapa;
  Marker: new (opciones: { element: HTMLElement; anchor?: "center" | "top"; offset?: [number, number] }) => Marcador;
  NavigationControl: new (opciones: { showCompass: boolean }) => object;
}

declare global {
  interface Window {
    maplibregl?: MapLibre;
  }
}

let carga: Promise<MapLibre> | null = null;

export function cargarMapLibre(): Promise<MapLibre> {
  carga ??= new Promise<MapLibre>((resolver, rechazar) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${BASE}.css`;
    css.integrity = INTEGRIDAD_CSS;
    css.crossOrigin = "anonymous";
    const js = document.createElement("script");
    js.src = `${BASE}.js`;
    js.integrity = INTEGRIDAD_JS;
    js.crossOrigin = "anonymous";
    js.onload = () =>
      window.maplibregl ? resolver(window.maplibregl) : rechazar(new Error("MapLibre no disponible"));
    js.onerror = () => rechazar(new Error("No se pudo descargar MapLibre"));
    document.head.append(css, js);
  }).catch((error) => {
    carga = null; // permite reintentar
    throw error;
  });
  return carga;
}
