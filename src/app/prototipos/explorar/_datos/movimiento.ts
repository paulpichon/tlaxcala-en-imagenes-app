// DATOS FALSOS del prototipo. Los puntos salen del catálogo INEGI y los nombres van cortos;
// las cifras son inventadas. La forma imita la respuesta prevista de
// `GET /api/explorar/movimiento`.

export type Periodo = "fin" | "7d";

export interface LugarMovimiento {
  municipio: string;
  nombreMunicipio: string;
  localidadClave: string;
  nombre: string;
  /** [lng, lat] del catálogo, nunca de una publicación. */
  coordenadas: [number, number];
  personas: number;
  posteos: number;
  enMovimiento: boolean;
}

export const PERIODOS: { valor: Periodo; etiqueta: string; frase: string }[] = [
  { valor: "fin", etiqueta: "Fin de semana", frase: "el último fin de semana" },
  { valor: "7d", etiqueta: "7 días", frase: "en los últimos 7 días" },
];

export const periodoDesde = (valor: string | null | undefined): Periodo =>
  PERIODOS.find((p) => p.valor === valor)?.valor ?? "7d";

export const fraseDe = (periodo: Periodo) => PERIODOS.find((p) => p.valor === periodo)!.frase;

const MINIMO_EN_MOVIMIENTO = 3;

type Conteo = [personas: number, posteos: number];
type Fila = [string, string, string, string, number, number, Record<Periodo, Conteo>];

const FILAS: Fila[] = [
  ["032", "Tetlatlahuca", "0033", "Val'Quirico", -98.291065, 19.190613, { fin: [9, 16], "7d": [11, 19] }],
  ["033", "Tlaxcala", "0001", "Tlaxcala", -98.23764, 19.316553, { fin: [6, 8], "7d": [12, 21] }],
  ["013", "Huamantla", "0001", "Huamantla", -97.923102, 19.31266, { fin: [5, 7], "7d": [7, 12] }],
  ["005", "Apizaco", "0001", "Apizaco", -98.140611, 19.416335, { fin: [3, 3], "7d": [6, 9] }],
  ["010", "Chiautempan", "0001", "Chiautempan", -98.192961, 19.31398, { fin: [2, 4], "7d": [4, 6] }],
  ["034", "Tlaxco", "0001", "Tlaxco", -98.1192, 19.614889, { fin: [4, 6], "7d": [4, 7] }],
  ["044", "Zacatelco", "0001", "Zacatelco", -98.240226, 19.21615, { fin: [1, 1], "7d": [3, 3] }],
  ["003", "Atlangatepec", "0001", "Atlangatepec", -98.208534, 19.532317, { fin: [2, 5], "7d": [2, 5] }],
  ["021", "Nanacamilpa de Mariano Arista", "0001", "Nanacamilpa", -98.536342, 19.49316, { fin: [1, 2], "7d": [2, 3] }],
  ["006", "Calpulalpan", "0001", "Calpulalpan", -98.570475, 19.588526, { fin: [0, 0], "7d": [1, 2] }],
  ["016", "Ixtenco", "0001", "Ixtenco", -97.895111, 19.251144, { fin: [1, 1], "7d": [1, 1] }],
];

/** Lugares del periodo, ordenados por personas y luego por fotos. Máximo 10. */
export function obtenerLugares(periodo: Periodo): LugarMovimiento[] {
  return FILAS.map(([municipio, nombreMunicipio, localidadClave, nombre, lng, lat, conteos]) => {
    const [personas, posteos] = conteos[periodo];
    return {
      municipio,
      nombreMunicipio,
      localidadClave,
      nombre,
      coordenadas: [lng, lat] as [number, number],
      personas,
      posteos,
      enMovimiento: personas >= MINIMO_EN_MOVIMIENTO,
    };
  })
    .filter((l) => l.personas > 0)
    .sort((a, b) => b.personas - a.personas || b.posteos - a.posteos)
    .slice(0, 10);
}

export const claveDe = (l: LugarMovimiento) => `${l.municipio}-${l.localidadClave}`;

export function buscarLugar(clave: string, periodo: Periodo) {
  const fila = FILAS.find(([m, , l]) => `${m}-${l}` === clave);
  if (!fila) return null;
  const [personas, posteos] = fila[6][periodo];
  return { nombre: fila[3], nombreMunicipio: fila[1], personas, posteos };
}

/** Punto de ejemplo para «Cerca de mí»: centro de Tlaxcala. */
export const UBICACION_EJEMPLO: [number, number] = [-98.2376, 19.3182];

/** Distancia en línea recta, en kilómetros. */
export function distanciaKm([lng1, lat1]: [number, number], [lng2, lat2]: [number, number]) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export const textoDistancia = (km: number) =>
  km < 1 ? "A menos de 1 km" : `A ${km < 10 ? km.toFixed(1) : Math.round(km)} km`;

export const textoPersonas = (n: number) => (n === 1 ? "1 persona" : `${n} personas`);
export const textoFotos = (n: number) => (n === 1 ? "1 foto" : `${n} fotos`);
