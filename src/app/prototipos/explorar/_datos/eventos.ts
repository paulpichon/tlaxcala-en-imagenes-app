// DATOS FALSOS del prototipo: ningún evento es real. Las fechas se calculan a
// partir de hoy para que siempre haya algo que ver.

export type Cuando = "hoy" | "fin" | "30d";

export const CUANDO: { valor: Cuando; etiqueta: string }[] = [
  { valor: "hoy", etiqueta: "Hoy" },
  { valor: "fin", etiqueta: "Este fin" },
  { valor: "30d", etiqueta: "30 días" },
];
export const cuandoDesde = (valor: string | null | undefined): Cuando =>
  CUANDO.find((c) => c.valor === valor)?.valor ?? "fin";

/** Al inicio solo publica TlaxApp. Negocios y usuarios se abren después, con aprobación. */
export type TipoPublicador = "tlaxapp" | "negocio" | "usuario";
export type EstadoEvento = "programado" | "modificado" | "cancelado";

export interface Evento {
  id: string;
  /** Une los días de una misma feria: cada día es un evento, con su asistencia y su recordatorio. */
  serie?: string;
  titulo: string;
  descripcion: string;
  /** ISO en UTC. Se muestran en hora de Tlaxcala. */
  inicio: string;
  fin: string;
  lugar: string;
  localidad: string;
  /** municipio-localidad, igual que en Movimiento */
  claveLugar: string;
  coordenadas: [number, number];
  costo: string;
  asistentes: number;
  estado: EstadoEvento;
  /** Qué cambió o por qué se canceló */
  aviso?: string;
  publicador: { tipo: TipoPublicador; nombre: string };
}

const HORA = 3_600_000;
const DIA = 24 * HORA;
const DESFASE = 6 * HORA; // Tlaxcala es UTC-6 todo el año

/** Los campos getUTC* de esta fecha dan la hora de Tlaxcala. */
const enTlaxcala = (ms: number) => new Date(ms - DESFASE);
const inicioDelDia = (ms: number) => Math.floor((ms - DESFASE) / DIA) * DIA + DESFASE;
const mismoDia = (a: number, b: number) => inicioDelDia(a) === inicioDelDia(b);

/** El fin de semana en curso o el siguiente: viernes 18:00 a domingo 24:00. */
function rangoFin(ahora: number): [number, number] {
  const hoy = inicioDelDia(ahora);
  const semana = enTlaxcala(ahora).getUTCDay(); // 0 = domingo
  const viernes = hoy + (semana === 0 ? -2 : 5 - semana) * DIA;
  return [viernes + 18 * HORA, viernes + 3 * DIA];
}

const LUGARES = {
  tlaxcala: ["033-0001", "Tlaxcala", [-98.23764, 19.316553]],
  huamantla: ["013-0001", "Huamantla", [-97.923102, 19.31266]],
  apizaco: ["005-0001", "Apizaco", [-98.140611, 19.416335]],
  tlaxco: ["034-0001", "Tlaxco", [-98.1192, 19.614889]],
  zacatelco: ["044-0001", "Zacatelco", [-98.240226, 19.21615]],
  valquirico: ["032-0033", "Val'Quirico", [-98.291065, 19.190613]],
  chiautempan: ["010-0001", "Chiautempan", [-98.192961, 19.31398]],
} as const;

type Base = Pick<Evento, "id" | "titulo" | "lugar" | "costo" | "asistentes"> &
  Partial<Pick<Evento, "serie" | "estado" | "aviso" | "publicador" | "descripcion">> & {
    en: keyof typeof LUGARES;
    /** Días desde hoy, o desde el viernes del fin de semana */
    desde: "hoy" | "viernes";
    dia: number;
    hora: number;
    duracion: number;
  };

const BASE: Base[] = [
  ...Array.from({ length: 6 }, (_, i): Base => ({
    id: `feria-${i + 1}`, serie: "feria", titulo: "Feria de ejemplo", en: "zacatelco", lugar: "Explanada municipal",
    desde: "hoy", dia: i, hora: 10, duracion: 13, costo: "Entrada libre", asistentes: 34 - i * 6,
  })),
  { id: "noche", titulo: "Noche de música de ejemplo", en: "tlaxcala", lugar: "Plaza de ejemplo", desde: "hoy", dia: 0, hora: 19, duracion: 4.98, costo: "Entrada libre", asistentes: 18 },
  { id: "camadas", titulo: "Encuentro de camadas de ejemplo", en: "tlaxcala", lugar: "Recinto de ejemplo", desde: "viernes", dia: 1, hora: 11, duracion: 7, costo: "Entrada libre", asistentes: 52 },
  { id: "mercado", titulo: "Mercado artesanal de ejemplo", en: "chiautempan", lugar: "Calle de ejemplo", desde: "viernes", dia: 1, hora: 9, duracion: 9, costo: "Entrada libre", asistentes: 9 },
  { id: "recorrido", titulo: "Recorrido nocturno de ejemplo con un nombre bastante largo", en: "huamantla", lugar: "Punto de reunión de ejemplo", desde: "viernes", dia: 0, hora: 20, duracion: 2, costo: "$80 por persona", asistentes: 15, estado: "modificado", aviso: "Cambió la hora: ahora empieza a las 8:00 p. m." },
  { id: "carrera", titulo: "Carrera de ejemplo", en: "apizaco", lugar: "Parque de ejemplo", desde: "viernes", dia: 2, hora: 7, duracion: 4, costo: "$150 por persona", asistentes: 27 },
  { id: "teatro", titulo: "Obra de teatro de ejemplo", en: "tlaxcala", lugar: "Teatro de ejemplo", desde: "viernes", dia: 2, hora: 18, duracion: 2, costo: "$100 por persona", asistentes: 0, estado: "cancelado", aviso: "El organizador canceló la función." },
  { id: "queso", titulo: "Muestra de quesos de ejemplo", en: "tlaxco", lugar: "Jardín de ejemplo", desde: "viernes", dia: 8, hora: 10, duracion: 8, costo: "Entrada libre", asistentes: 3 },
  { id: "desfile", titulo: "Desfile de ejemplo", en: "huamantla", lugar: "Centro de ejemplo", desde: "viernes", dia: 16, hora: 12, duracion: 4, costo: "Entrada libre", asistentes: 41 },
];

/** Cómo se verían cuando negocios y usuarios puedan publicar. */
const BASE_FUTURO: Base[] = [
  { id: "cata", titulo: "Cata de ejemplo", en: "valquirico", lugar: "Local de ejemplo", desde: "viernes", dia: 1, hora: 17, duracion: 3, costo: "$250 por persona", asistentes: 11, publicador: { tipo: "negocio", nombre: "Negocio de ejemplo" } },
  { id: "rodada", titulo: "Rodada en bici de ejemplo", en: "apizaco", lugar: "Punto de reunión de ejemplo", desde: "viernes", dia: 2, hora: 8, duracion: 3, costo: "Entrada libre", asistentes: 7, publicador: { tipo: "usuario", nombre: "Persona de ejemplo" } },
];

const DESCRIPCION =
  "Texto de ejemplo. Aquí iría el programa, qué llevar, si hay estacionamiento y cualquier dato útil para quien quiera asistir.";

function crear(b: Base, ahora: number): Evento {
  const dia0 = b.desde === "hoy" ? inicioDelDia(ahora) : inicioDelDia(rangoFin(ahora)[0]);
  const inicio = dia0 + b.dia * DIA + b.hora * HORA;
  const [claveLugar, localidad, punto] = LUGARES[b.en];
  return {
    id: b.id,
    serie: b.serie,
    titulo: b.titulo,
    descripcion: b.descripcion ?? DESCRIPCION,
    inicio: new Date(inicio).toISOString(),
    fin: new Date(inicio + b.duracion * HORA).toISOString(),
    lugar: b.lugar,
    localidad,
    claveLugar,
    coordenadas: [punto[0], punto[1]],
    costo: b.costo,
    asistentes: b.asistentes,
    estado: b.estado ?? "programado",
    aviso: b.aviso,
    publicador: b.publicador ?? { tipo: "tlaxapp", nombre: "TlaxApp" },
  };
}

/** Eventos que coinciden con el rango y no han terminado, por fecha de inicio. */
export function obtenerEventos(cuando: Cuando, conTerceros = false, ahora = Date.now()): Evento[] {
  const hoy = inicioDelDia(ahora);
  const [desde, hasta] =
    cuando === "hoy" ? [ahora, hoy + DIA] : cuando === "fin" ? rangoFin(ahora) : [ahora, hoy + 30 * DIA];
  return [...BASE, ...(conTerceros ? BASE_FUTURO : [])]
    .map((b) => crear(b, ahora))
    .filter((e) => Date.parse(e.inicio) < hasta && Date.parse(e.fin) > Math.max(desde, ahora))
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export const buscarEvento = (id: string, ahora = Date.now()) => {
  const base = [...BASE, ...BASE_FUTURO].find((b) => b.id === id);
  return base ? crear(base, ahora) : null;
};

/** Los demás días de la misma serie que no han terminado. */
export const otrosDias = (evento: Evento, ahora = Date.now()) =>
  evento.serie
    ? BASE.filter((b) => b.serie === evento.serie && b.id !== evento.id)
        .map((b) => crear(b, ahora))
        .filter((e) => Date.parse(e.fin) > ahora)
    : [];

// Textos de fecha. Escritos a mano: `Intl` puede dar espacios distintos en Node y en el navegador.
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function textoHora(iso: string) {
  const d = enTlaxcala(Date.parse(iso));
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}
export function textoDia(iso: string) {
  const d = enTlaxcala(Date.parse(iso));
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}
export function textoDiaCorto(iso: string) {
  const d = enTlaxcala(Date.parse(iso));
  return `${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`;
}
const mayuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);

export const yaEmpezo = (e: Evento, ahora = Date.now()) => Date.parse(e.inicio) <= ahora;

/** Encabezado de la lista: «En curso», «Hoy, …», «Mañana, …» o el día. */
export function grupoDe(e: Evento, ahora = Date.now()) {
  if (yaEmpezo(e, ahora)) return "En curso";
  const inicio = Date.parse(e.inicio);
  if (mismoDia(inicio, ahora)) return `Hoy, ${textoDia(e.inicio)}`;
  if (mismoDia(inicio, ahora + DIA)) return `Mañana, ${textoDia(e.inicio)}`;
  return mayuscula(textoDia(e.inicio));
}

export const fechaCompleta = (e: Evento) => mayuscula(textoDia(e.inicio));

/** Con menos de 5 no se muestra: «2 personas van a ir» desanima. En la versión real lo decide el backend. */
const MINIMO_ASISTENTES = 5;
export const textoAsistentes = (n: number) => (n < MINIMO_ASISTENTES ? "" : `${n} personas van a ir`);

/**
 * Cuándo recordar un evento a quien se apunta en `ahora`: un día antes; si ya no
 * alcanza, 2 horas antes. Nunca de madrugada. `null` si ya no da tiempo.
 */
export function calcularRecordatorio(inicio: number, ahora = Date.now()): number | null {
  const horaDe = (ms: number) => enTlaxcala(ms).getUTCHours();
  let diaAntes = inicio - DIA;
  if (horaDe(diaAntes) < 9) diaAntes = inicioDelDia(diaAntes) + 9 * HORA;
  else if (horaDe(diaAntes) >= 20) diaAntes = inicioDelDia(diaAntes) + 20 * HORA;
  if (diaAntes - ahora >= HORA) return diaAntes;

  let dosHoras = inicio - 2 * HORA;
  if (horaDe(dosHoras) < 8) dosHoras = inicioDelDia(dosHoras) - 4 * HORA; // 20:00 de la víspera
  return dosHoras > ahora ? dosHoras : null;
}
export const textoEventos = (n: number) => (n === 1 ? "1 evento" : `${n} eventos`);

export const ETIQUETA_PUBLICADOR: Record<TipoPublicador, string> = {
  tlaxapp: "",
  negocio: "Negocio",
  usuario: "Comunidad",
};

/** «Voy a ir» del prototipo: solo dura mientras no se recargue la página. */
export const misEventos = new Set<string>();

/** Resumen «Este fin en Tlaxcala» por correo. También vive solo en memoria. */
export const resumen = { activo: false };
