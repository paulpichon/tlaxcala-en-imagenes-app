import { buscarGiro, normalizar, type Giro, type Intencion } from "./giros";
import type { Punto } from "./lugares";
import { estadoHorario, type Horario, type Turno } from "./horarios";

/* Negocios inventados: ni los nombres ni los datos de contacto son reales. */

export interface Negocio {
  slug: string;
  nombre: string;
  giro: string;
  descripcion: string;
  municipio: string;
  localidad: string;
  /** Sin local no hay dirección: la API real tampoco la devolverá */
  direccion: string | null;
  /** Sin punto no hay «Cómo llegar» */
  punto: Punto | null;
  sinLocal: boolean;
  telefono: string | null;
  whatsapp: string | null;
  correo: string | null;
  redes: { red: string; usuario: string }[];
  horario: Horario;
  formasPago: string[];
  servicios: string[];
  profesional?: { cedula: string; institucion: string };
  /** Cuántas fotos subió el dueño y cuántas etiquetó la gente */
  galeria: number;
  comunidad: { usuario: string; texto: string }[];
}

const t = (abre: string, cierra: string): Turno => ({ abre, cierra });
/** Lunes a viernes, sábado y domingo */
const semana = (lv: Turno[], s: Turno[], d: Turno[]): Horario => [d, lv, lv, lv, lv, lv, s];

const fotos = (...textos: string[]) => {
  const usuarios = ["mariana.tlx", "beto_apizaco", "lupita.flores", "eduardo.mx", "xochitl.h", "dany.rmz"];
  return textos.map((texto, i) => ({ usuario: usuarios[i % usuarios.length], texto }));
};

const base = {
  sinLocal: false, punto: null, telefono: "246 000 0000", whatsapp: "246 000 0000", correo: null,
  redes: [] as Negocio["redes"], formasPago: ["Efectivo", "Transferencia"], servicios: [] as string[],
};

const NEGOCIOS: Negocio[] = [
  {
    ...base, slug: "flores-del-portal", punto: [-98.2388, 19.3179], nombre: "Flores del Portal", giro: "floreria",
    descripcion: "Arreglos hechos el mismo día con flor de la región. Ramos, coronas y decoración para eventos.\n\nHaz tu pedido con dos horas de anticipación y lo llevamos hasta tu puerta.",
    municipio: "Tlaxcala", localidad: "Tlaxcala de Xicohténcatl", direccion: "Calle de ejemplo 12, Centro",
    correo: "hola@ejemplo.com", redes: [{ red: "Facebook", usuario: "Flores del Portal" }, { red: "Instagram", usuario: "@floresdelportal" }],
    horario: semana([t("09:00", "20:00")], [t("09:00", "20:00")], [t("10:00", "15:00")]),
    formasPago: ["Efectivo", "Transferencia", "Tarjeta"], servicios: ["Entrega a domicilio", "Pedidos por encargo"],
    galeria: 8, comunidad: fotos("El ramo de mi mamá", "Girasoles para empezar la semana", "Así quedó la mesa", "Rosas de aniversario", "Altar de muertos"),
  },
  {
    ...base, slug: "antojitos-la-malintzi", punto: [-97.9252, 19.3141], nombre: "Antojitos La Malintzi", giro: "antojitos",
    descripcion: "Tlacoyos, quesadillas de huitlacoche y sopes en comal de leña. Masa de maíz azul de Ixtenco.",
    municipio: "Huamantla", localidad: "Huamantla", direccion: "Avenida de ejemplo 45, San Miguel", whatsapp: null,
    horario: semana([t("08:30", "13:30"), t("18:00", "22:30")], [t("08:30", "22:30")], [t("08:30", "15:00")]),
    formasPago: ["Efectivo"], servicios: ["Para llevar"], galeria: 5,
    comunidad: fotos("Tlacoyo de haba", "Domingo de antojitos", "Los de huitlacoche, siempre", "Salsa de molcajete", "Comal de leña", "Con toda la familia"),
  },
  {
    ...base, slug: "la-nube-pulqueria", punto: [-98.5349, 19.4941], nombre: "La Nube Pulquería", giro: "bar",
    descripcion: "Pulque natural y curados de temporada, con música en vivo los viernes.",
    municipio: "Nanacamilpa", localidad: "Ciudad de Nanacamilpa", direccion: "Calle de ejemplo 8, Centro",
    redes: [{ red: "Instagram", usuario: "@lanubepulqueria" }],
    horario: [[t("13:00", "20:00")], [], [], [t("16:00", "23:00")], [t("16:00", "23:00")], [t("16:00", "02:00")], [t("14:00", "02:00")]],
    formasPago: ["Efectivo", "Tarjeta"], servicios: ["Música en vivo", "Se puede reservar"], galeria: 6,
    comunidad: fotos("Curado de piñón", "Viernes de son", "Con los amigos"),
  },
  {
    ...base, slug: "talavera-san-pablo", punto: [-98.1688, 19.1201], nombre: "Talavera San Pablo", giro: "artesania",
    descripcion: "Piezas de barro pintadas a mano en el taller de la familia. Vajillas, macetas y azulejos por encargo.",
    municipio: "San Pablo del Monte", localidad: "Villa Vicente Guerrero", direccion: "Privada de ejemplo 3",
    correo: "taller@ejemplo.com", horario: semana([t("10:00", "18:00")], [t("10:00", "16:00")], []),
    formasPago: ["Efectivo", "Transferencia"], servicios: ["Envíos", "Pedidos por encargo"], galeria: 10,
    comunidad: fotos("Mi vajilla nueva", "Pintando a mano", "Macetas para el patio", "El taller"),
  },
  {
    ...base, slug: "plomeria-ramos", nombre: "Plomería Ramos", giro: "plomeria",
    descripcion: "Fugas, tinacos, calentadores e instalaciones. Vamos a Apizaco y municipios cercanos, también en fin de semana.",
    municipio: "Apizaco", localidad: "Ciudad de Apizaco", direccion: null, sinLocal: true,
    horario: semana([t("07:00", "21:00")], [t("07:00", "21:00")], [t("08:00", "14:00")]),
    servicios: ["Servicio a domicilio", "Urgencias"], galeria: 4, comunidad: [],
  },
  {
    ...base, slug: "consultorio-dental-sonrie", punto: [-98.1914, 19.3152], nombre: "Consultorio Dental Sonríe", giro: "consultorio",
    descripcion: "Odontología general, limpiezas y atención a niños. Con cita.",
    municipio: "Chiautempan", localidad: "Santa Ana Chiautempan", direccion: "Calle de ejemplo 20, piso 1",
    horario: semana([t("10:00", "14:00"), t("16:00", "19:00")], [t("10:00", "14:00")], []),
    formasPago: ["Efectivo", "Tarjeta"], servicios: ["Con cita", "Estacionamiento"],
    profesional: { cedula: "00000000", institucion: "Universidad de ejemplo" }, galeria: 3, comunidad: [],
  },
  {
    ...base, slug: "cafe-la-estacion", punto: [-98.1422, 19.4149], nombre: "Café La Estación", giro: "cafeteria",
    descripcion: "Café de altura, pan recién horneado y mesas en el jardín. Puedes venir con tu mascota.",
    municipio: "Apizaco", localidad: "Ciudad de Apizaco", direccion: "Bulevar de ejemplo 101",
    redes: [{ red: "Instagram", usuario: "@cafelaestacion" }, { red: "TikTok", usuario: "@cafelaestacion" }],
    horario: semana([t("08:00", "21:00")], [t("09:00", "22:00")], [t("09:00", "18:00")]),
    formasPago: ["Efectivo", "Tarjeta"], servicios: ["Acepta mascotas", "Wifi", "Para llevar"], galeria: 7,
    comunidad: fotos("Capuchino de la tarde", "Lluvia y café", "Mi rincón para trabajar", "Pan de nata", "Con Toby en el jardín", "Latte de cajeta"),
  },
  {
    ...base, slug: "pan-de-fiesta-dona-chela", punto: [-98.2501, 19.3348], nombre: "Pan de Fiesta Doña Chela", giro: "panaderia",
    descripcion: "Pan de fiesta horneado en leña. Vendemos por pieza y surtimos ferias.",
    municipio: "Totolac", localidad: "San Juan Totolac", direccion: "Calle de ejemplo 5",
    horario: semana([t("07:00", "14:00")], [t("07:00", "18:00")], [t("07:00", "18:00")]), formasPago: ["Efectivo"],
    servicios: ["Pedidos por encargo"], galeria: 5, comunidad: fotos("Recién salido del horno", "Para la feria"),
  },
  {
    ...base, slug: "rutas-luciernaga", nombre: "Rutas Luciérnaga", giro: "tours",
    descripcion: "Recorridos con guías locales por el bosque y las haciendas. Grupos pequeños.",
    municipio: "Tlaxco", localidad: "Tlaxco", direccion: null, sinLocal: true, correo: "rutas@ejemplo.com",
    horario: semana([], [t("09:00", "21:00")], [t("09:00", "17:00")]), servicios: ["Con reservación"], galeria: 9,
    comunidad: fotos("Amanecer en el bosque", "Hacienda abandonada", "Caminata del sábado"),
  },
  {
    ...base, slug: "barberia-don-cuco", punto: [-98.2391, 19.2173], nombre: "Barbería Don Cuco", giro: "estetica",
    descripcion: "Corte clásico, barba y afeitado con navaja.",
    municipio: "Zacatelco", localidad: "Zacatelco", direccion: "Avenida de ejemplo 77",
    horario: [[t("10:00", "15:00")], [], [t("11:00", "20:00")], [t("11:00", "20:00")], [t("11:00", "20:00")], [t("11:00", "20:00")], [t("10:00", "20:00")]],
    servicios: ["Con cita", "Sin cita"], galeria: 4, comunidad: fotos("Nuevo corte"),
  },
  {
    ...base, slug: "ferreteria-el-tornillo", nombre: "Ferretería El Tornillo", giro: "ferreteria",
    descripcion: "Material eléctrico, plomería y pintura. Hacemos copias de llaves.",
    municipio: "Tlaxcala", localidad: "Ocotlán", direccion: "Calzada de ejemplo 30", whatsapp: null,
    horario: semana([t("08:00", "19:00")], [t("08:00", "17:00")], []), formasPago: ["Efectivo", "Tarjeta"], galeria: 2, comunidad: [],
  },
  {
    ...base, slug: "farmacia-del-centro", punto: [-98.5691, 19.5894], nombre: "Farmacia del Centro", giro: "farmacia",
    descripcion: "Medicamentos, artículos de higiene y toma de presión.",
    municipio: "Calpulalpan", localidad: "Calpulalpan", direccion: "Plaza de ejemplo 1",
    horario: semana([t("08:00", "00:00")], [t("08:00", "00:00")], [t("08:00", "00:00")]),
    formasPago: ["Efectivo", "Tarjeta"], servicios: ["Entrega a domicilio"], galeria: 2, comunidad: [],
  },
];

export const MUNICIPIOS = [...new Set(NEGOCIOS.map((n) => n.municipio))].sort((a, b) => a.localeCompare(b, "es"));

export const giroDe = (n: Negocio): Giro => buscarGiro(n.giro)!;
export const buscarNegocio = (slug: string) => NEGOCIOS.find((n) => n.slug === slug);

/** Orden del día: distinto cada fecha e igual para todas las personas */
function semilla(texto: string) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  // Mezcla final: sin ella, dos fechas seguidas dan casi el mismo orden
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
export function ordenDelDia(ahora: number) {
  const fecha = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(ahora);
  return [...NEGOCIOS].sort((a, b) => semilla(fecha + a.slug) - semilla(fecha + b.slug));
}

export interface Filtros { texto: string; intencion: Intencion | null; municipio: string; abierto: boolean }

export function filtrarNegocios({ texto, intencion, municipio, abierto }: Filtros, ahora: number) {
  const buscado = normalizar(texto);
  return ordenDelDia(ahora).filter((n) => {
    const giro = giroDe(n);
    return (
      (!municipio || n.municipio === municipio) &&
      (!intencion || giro.intenciones.includes(intencion)) &&
      (!abierto || !!estadoHorario(n.horario, ahora)?.abierto) &&
      (!buscado || normalizar(`${n.nombre} ${giro.nombre} ${giro.palabras ?? ""} ${n.descripcion}`).includes(buscado))
    );
  });
}

export const textoFotos = (total: number) => `${total} ${total === 1 ? "foto" : "fotos"} de la comunidad`;
