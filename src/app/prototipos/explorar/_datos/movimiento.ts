// DATOS FALSOS del prototipo. Los puntos salen del catálogo INEGI y los nombres van cortos;
// las cifras son inventadas. La forma imita la respuesta prevista de
// `GET /api/explorar/movimiento`.

export type Periodo = "fin" | "7d" | "inicio";

export interface LugarMovimiento {
  /** La app dibuja los dos tipos; el backend decide qué localidades salen aparte. */
  tipo: "municipio" | "localidad";
  municipio: string;
  nombreMunicipio: string;
  /** `null` en los de municipio */
  localidadClave: string | null;
  nombre: string;
  /** Solo en municipios: la localidad que no es cabecera y junta a la mayoría */
  localidadPrincipal: string | null;
  /** [lng, lat] del catálogo, nunca de una publicación. */
  coordenadas: [number, number];
  personas: number;
  posteos: number;
  enMovimiento: boolean;
}

export const PERIODOS: { valor: Periodo; etiqueta: string; frase: string }[] = [
  { valor: "fin", etiqueta: "Fin de semana", frase: "el último fin de semana" },
  { valor: "7d", etiqueta: "7 días", frase: "en los últimos 7 días" },
  { valor: "inicio", etiqueta: "Desde el inicio", frase: "desde el inicio" },
];

export const periodoDesde = (valor: string | null | undefined): Periodo =>
  PERIODOS.find((p) => p.valor === valor)?.valor ?? "7d";

export const fraseDe = (periodo: Periodo) => PERIODOS.find((p) => p.valor === periodo)!.frase;

const MINIMO_EN_MOVIMIENTO = 3;
/** Personas para que una localidad salga aparte. Es del backend: la app no lo conoce. */
const MINIMO_LOCALIDAD = 3;

type Conteos = Record<Periodo, [personas: number, posteos: number]>;
interface FilaLocalidad {
  clave: string;
  nombre: string;
  punto: [number, number];
  conteos: Conteos;
}
interface FilaMunicipio extends FilaLocalidad {
  /** Solo las que no son cabecera. Sus cifras ya están dentro de las del municipio. */
  localidades?: FilaLocalidad[];
}

const FILAS: FilaMunicipio[] = [
  { clave: "033", nombre: "Tlaxcala", punto: [-98.23764, 19.316553], conteos: { fin: [6, 8], "7d": [12, 21], inicio: [41, 163] } },
  {
    clave: "032", nombre: "Tetlatlahuca", punto: [-98.295728, 19.231639], conteos: { fin: [10, 18], "7d": [13, 23], inicio: [34, 121] },
    localidades: [
      { clave: "0033", nombre: "Val'Quirico", punto: [-98.291065, 19.190613], conteos: { fin: [9, 16], "7d": [11, 19], inicio: [22, 74] } },
    ],
  },
  { clave: "013", nombre: "Huamantla", punto: [-97.923102, 19.31266], conteos: { fin: [5, 7], "7d": [7, 12], inicio: [29, 98] } },
  { clave: "005", nombre: "Apizaco", punto: [-98.140611, 19.416335], conteos: { fin: [3, 3], "7d": [6, 9], inicio: [18, 52] } },
  { clave: "010", nombre: "Chiautempan", punto: [-98.192961, 19.31398], conteos: { fin: [2, 4], "7d": [4, 6], inicio: [14, 37] } },
  { clave: "034", nombre: "Tlaxco", punto: [-98.1192, 19.614889], conteos: { fin: [4, 6], "7d": [4, 7], inicio: [16, 61] } },
  { clave: "044", nombre: "Zacatelco", punto: [-98.240226, 19.21615], conteos: { fin: [1, 1], "7d": [3, 3], inicio: [9, 20] } },
  {
    clave: "021", nombre: "Nanacamilpa", punto: [-98.536342, 19.49316], conteos: { fin: [1, 2], "7d": [3, 4], inicio: [15, 58] },
    localidades: [
      { clave: "0011", nombre: "San Felipe Hidalgo", punto: [-98.559518, 19.469011], conteos: { fin: [1, 2], "7d": [2, 3], inicio: [9, 35] } },
    ],
  },
  { clave: "003", nombre: "Atlangatepec", punto: [-98.208534, 19.532317], conteos: { fin: [2, 5], "7d": [2, 5], inicio: [8, 26] } },
  { clave: "006", nombre: "Calpulalpan", punto: [-98.570475, 19.588526], conteos: { fin: [0, 0], "7d": [1, 2], inicio: [6, 13] } },
  { clave: "016", nombre: "Ixtenco", punto: [-97.895111, 19.251144], conteos: { fin: [1, 1], "7d": [1, 1], inicio: [5, 11] } },
];

const localidadesAparte = (m: FilaMunicipio, periodo: Periodo) =>
  (m.localidades ?? []).filter((l) => l.conteos[periodo][0] >= MINIMO_LOCALIDAD);

function aLugar(m: FilaMunicipio, periodo: Periodo, l?: FilaLocalidad): LugarMovimiento {
  const { nombre, punto, conteos } = l ?? m;
  const [personas, posteos] = conteos[periodo];
  const principal = l ? undefined : m.localidades?.find((x) => x.conteos[periodo][0] > personas / 2);
  return {
    tipo: l ? "localidad" : "municipio",
    municipio: m.clave,
    nombreMunicipio: m.nombre,
    localidadClave: l?.clave ?? null,
    nombre,
    localidadPrincipal: principal?.nombre ?? null,
    coordenadas: punto,
    personas,
    posteos,
    enMovimiento: periodo !== "inicio" && personas >= MINIMO_EN_MOVIMIENTO,
  };
}

/**
 * Los 10 primeros municipios y, después de cada uno, sus localidades aparte. Ordena por
 * personas; «Desde el inicio», por fotos.
 */
export function obtenerLugares(periodo: Periodo): LugarMovimiento[] {
  const [primero, segundo] = periodo === "inicio" ? [1, 0] : [0, 1];
  return FILAS.filter((m) => m.conteos[periodo][0] > 0)
    .sort((a, b) => {
      const [x, y] = [a.conteos[periodo], b.conteos[periodo]];
      return y[primero] - x[primero] || y[segundo] - x[segundo];
    })
    .slice(0, 10)
    .flatMap((m) => [aLugar(m, periodo), ...localidadesAparte(m, periodo).map((l) => aLugar(m, periodo, l))]);
}

/** «032» para un municipio, «032-0033» para una localidad. */
export const claveDe = (l: LugarMovimiento) =>
  l.localidadClave ? `${l.municipio}-${l.localidadClave}` : l.municipio;

/** El lugar y los que se pueden abrir desde él: sus localidades o su municipio. */
export function buscarLugar(clave: string, periodo: Periodo) {
  const [municipio, localidad] = clave.split("-");
  const m = FILAS.find((f) => f.clave === municipio);
  const l = m?.localidades?.find((x) => x.clave === localidad);
  if (!m || (localidad && !l)) return null;
  return {
    lugar: aLugar(m, periodo, l),
    relacionados: l ? [aLugar(m, periodo)] : localidadesAparte(m, periodo).map((x) => aLugar(m, periodo, x)),
  };
}

/** Recientes: primero las personas. «Desde el inicio»: primero las fotos, que son las que ordenan. */
export const textoConteo = (l: LugarMovimiento, periodo: Periodo) => {
  const partes = [textoPersonas(l.personas), textoFotos(l.posteos)];
  return (periodo === "inicio" ? partes.reverse() : partes).join(" · ");
};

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
