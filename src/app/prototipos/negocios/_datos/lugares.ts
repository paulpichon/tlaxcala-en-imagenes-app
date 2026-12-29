import { CONTORNO_TLAXCALA } from "../../explorar/_datos/contorno";
import { distanciaKm } from "../../explorar/_datos/movimiento";

export type Punto = [number, number]; // [longitud, latitud], como GeoJSON

/** Cabeceras aproximadas de los municipios de ejemplo. */
export const CABECERAS: Record<string, { localidad: string; punto: Punto }> = {
  Apizaco: { localidad: "Ciudad de Apizaco", punto: [-98.1406, 19.4163] },
  Calpulalpan: { localidad: "Calpulalpan", punto: [-98.5705, 19.5885] },
  Chiautempan: { localidad: "Santa Ana Chiautempan", punto: [-98.193, 19.314] },
  Huamantla: { localidad: "Huamantla", punto: [-97.9231, 19.3127] },
  Nanacamilpa: { localidad: "Ciudad de Nanacamilpa", punto: [-98.5363, 19.4932] },
  "San Pablo del Monte": { localidad: "Villa Vicente Guerrero", punto: [-98.17, 19.1186] },
  Tlaxcala: { localidad: "Tlaxcala de Xicohténcatl", punto: [-98.2376, 19.3166] },
  Tlaxco: { localidad: "Tlaxco", punto: [-98.1192, 19.6149] },
  Totolac: { localidad: "San Juan Totolac", punto: [-98.2512, 19.3337] },
  Zacatelco: { localidad: "Zacatelco", punto: [-98.2402, 19.2162] },
};

function dentroDeTlaxcala([x, y]: Punto) {
  let dentro = false;
  for (let i = 0, j = CONTORNO_TLAXCALA.length - 1; i < CONTORNO_TLAXCALA.length; j = i++) {
    const [xi, yi] = CONTORNO_TLAXCALA[i];
    const [xj, yj] = CONTORNO_TLAXCALA[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/**
 * Municipio y localidad propuestos para un punto, o null si cae fuera del estado.
 * Imitación: usa la cabecera de ejemplo más cercana. El backend lo decide con los polígonos reales.
 */
export function lugarDe(punto: Punto) {
  if (!dentroDeTlaxcala(punto)) return null;
  const [municipio, { localidad }] = Object.entries(CABECERAS)
    .sort(([, a], [, b]) => distanciaKm(punto, a.punto) - distanciaKm(punto, b.punto))[0];
  return { municipio, localidad };
}

/** Apps para navegar. Llevan la latitud primero, al revés que GeoJSON. */
export function appsDeNavegacion([lng, lat]: Punto, esApple: boolean) {
  return [
    { nombre: "Google Maps", href: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` },
    ...(esApple ? [{ nombre: "Apple Maps", href: `https://maps.apple.com/?daddr=${lat},${lng}` }] : []),
    { nombre: "Waze", href: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes` },
  ];
}

/** Para la barra amarilla */
export const MAPAS = { normal: "Con mapa", sinmapa: "Mapa caído", sinpermiso: "Ubicación negada" } as const;
export type MapaEjemplo = keyof typeof MAPAS;
