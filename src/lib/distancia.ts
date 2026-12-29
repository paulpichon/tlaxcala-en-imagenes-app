/** Punto GeoJSON: [longitud, latitud]. */
export type Punto = [number, number];

/** Distancia en línea recta (haversine). Se calcula aquí para no enviar la ubicación a nadie. */
export function distanciaKm([lng1, lat1]: Punto, [lng2, lat2]: Punto): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export const textoDistancia = (km: number) => (km < 1 ? "a menos de 1 km" : `a ${Math.round(km)} km`);
