import type { IconType } from "react-icons";
import {
  FiBookOpen, FiBriefcase, FiCoffee, FiFeather, FiGift, FiHeart, FiMap, FiMoon, FiMusic,
  FiPackage, FiScissors, FiShoppingBag, FiSlash, FiTool,
} from "react-icons/fi";

/*
  Giros según la Política de admisión de giros comerciales.
  En la versión real salen de `GET /api/negocios/giros`, y el semáforo lo decide el servidor.
*/

export type Semaforo = "verde" | "amarillo" | "rojo";
export type Intencion = "antojo" | "regalo" | "urge";

export interface Giro {
  clave: string;
  nombre: string;
  categoria: string;
  Icono: IconType;
  semaforo: Semaforo;
  intenciones: Intencion[];
  /** Otras palabras con las que alguien buscaría el giro */
  palabras?: string;
  requiereCedula?: boolean;
  soloAdultos?: boolean;
  /** Qué número se pide a un giro amarillo */
  pide?: string;
}

const verde = (
  clave: string, nombre: string, categoria: string, Icono: IconType, intenciones: Intencion[] = [], extra: Partial<Giro> = {}
): Giro => ({ clave, nombre, categoria, Icono, semaforo: "verde", intenciones, ...extra });

const amarillo = (clave: string, nombre: string, categoria: string, Icono: IconType, pide: string, palabras: string): Giro =>
  ({ clave, nombre, categoria, Icono, semaforo: "amarillo", intenciones: [], pide, palabras });

const rojo = (clave: string, nombre: string, palabras: string): Giro =>
  ({ clave, nombre, categoria: "No se admite", Icono: FiSlash, semaforo: "rojo", intenciones: [], palabras });

export const GIROS: Giro[] = [
  verde("restaurante", "Restaurante o fonda", "Comida y bebida", FiCoffee, ["antojo"], { palabras: "comida cocina económica marisquería pizzería" }),
  verde("antojitos", "Antojitos", "Comida y bebida", FiCoffee, ["antojo"], { palabras: "tacos tlacoyos quesadillas tamales" }),
  verde("cafeteria", "Cafetería", "Comida y bebida", FiCoffee, ["antojo"], { palabras: "café postres" }),
  verde("panaderia", "Panadería o pastelería", "Comida y bebida", FiCoffee, ["antojo", "regalo"], { palabras: "pan de fiesta pasteles repostería" }),
  verde("bar", "Bar, cantina o pulquería", "Bares y bebidas", FiMoon, ["antojo"], { soloAdultos: true, palabras: "pulque cerveza mezcal antro" }),
  verde("floreria", "Florería", "Regalos y detalles", FiGift, ["regalo"], { palabras: "flores arreglos ramos" }),
  verde("regalos", "Regalos y dulcería", "Regalos y detalles", FiGift, ["regalo"], { palabras: "globos papelería dulces" }),
  verde("artesania", "Artesanía", "Productos locales", FiFeather, ["regalo"], { palabras: "talavera textiles bordado sarapes madera" }),
  verde("ropa", "Ropa y calzado", "Tiendas", FiShoppingBag, ["regalo"], { palabras: "boutique zapatos" }),
  verde("abarrotes", "Abarrotes", "Tiendas", FiShoppingBag, ["urge"], { palabras: "tienda miscelánea" }),
  verde("ferreteria", "Ferretería", "Tiendas", FiPackage, ["urge"], { palabras: "tlapalería pintura material" }),
  verde("estetica", "Estética o barbería", "Belleza y bienestar", FiScissors, [], { palabras: "peluquería uñas maquillaje corte" }),
  verde("consultorio", "Médico, dentista o psicólogo", "Salud", FiHeart, ["urge"], { requiereCedula: true, palabras: "consultorio doctor nutriólogo salud" }),
  verde("farmacia", "Farmacia", "Salud", FiHeart, ["urge"], { palabras: "medicinas" }),
  verde("plomeria", "Plomería y electricidad", "Servicios y oficios", FiTool, ["urge"], { palabras: "plomero electricista fugas instalaciones" }),
  verde("taller", "Taller mecánico", "Servicios y oficios", FiTool, ["urge"], { palabras: "coche llantera moto hojalatería" }),
  verde("profesional", "Servicios profesionales", "Profesionales", FiBriefcase, [], { palabras: "contador abogado arquitecto diseño fotografía inmobiliaria web" }),
  verde("hospedaje", "Hotel o cabañas", "Turismo", FiMap, [], { palabras: "hospedaje posada camping" }),
  verde("tours", "Guías y recorridos", "Turismo", FiMap, ["regalo"], { palabras: "tours luciérnagas malinche viajes" }),
  verde("eventos", "Salones y banquetes", "Eventos", FiMusic, [], { palabras: "fiestas música decoración jardín" }),
  verde("cursos", "Cursos y academias", "Educación, deporte y cultura", FiBookOpen, [], { palabras: "escuela gimnasio clases librería" }),
  verde("mascotas", "Estética canina y accesorios", "Mascotas", FiHeart, [], { palabras: "perros gatos alimento veterinaria" }),
  verde("otro", "Otro giro", "Otros", FiPackage),
  amarillo("criadero", "Venta de mascotas", "Mascotas", FiHeart, "Número de permiso municipal", "criadero cachorros perros gatos"),
  amarillo("financiera", "Caja de ahorro, financiera o casa de empeño", "Servicios financieros", FiBriefcase, "Número de registro ante la autoridad", "préstamos crédito empeño ahorro"),
  amarillo("guarderia", "Guardería o cuidado de personas", "Cuidado de personas", FiHeart, "Número de permiso de operación", "niños adultos mayores estancia asilo"),
  rojo("vapeadores", "Vapeadores y tabaco", "vape cigarros electrónicos tabaquería"),
  rojo("apuestas", "Apuestas, casinos y rifas", "sorteos juegos"),
  rojo("pirotecnia", "Pirotecnia y armas", "cohetes fuegos artificiales explosivos municiones"),
  rojo("tarot", "Tarot y lectura de cartas", "amarres brujería limpias curas"),
  rojo("prestamos", "Préstamos informales e inversiones garantizadas", "gota a gota pirámide"),
  rojo("politica", "Partidos y propaganda política", "candidatos campaña"),
];

export const buscarGiro = (clave: string | null) => GIROS.find((g) => g.clave === clave);

/** Minúsculas y sin acentos, para que «cafe» encuentre «Café» */
export const normalizar = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function filtrarGiros(busqueda: string) {
  const texto = normalizar(busqueda);
  // Sin búsqueda no se listan los rojos: solo aparecen si alguien los busca
  if (!texto) return GIROS.filter((g) => g.semaforo !== "rojo");
  return GIROS.filter((g) => normalizar(`${g.nombre} ${g.categoria} ${g.palabras ?? ""}`).includes(texto));
}
