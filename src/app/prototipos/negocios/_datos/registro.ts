import type { Horario } from "./horarios";
import type { Giro } from "./giros";
import type { Punto } from "./lugares";
import type { Negocio } from "./negocios";

/* Datos y validación del formulario. El backend repite estas reglas: aquí solo ayudan a corregir a tiempo. */

export interface Datos {
  giro: string | null;
  nombre: string;
  descripcion: string;
  cedula: string;
  institucion: string;
  permiso: string;
  telefono: string;
  whatsapp: string;
  correo: string;
  facebook: string;
  instagram: string;
  tiktok: string;
  sitioWeb: string;
  municipio: string;
  localidad: string;
  sinLocal: boolean;
  direccion: string;
  punto: Punto | null;
  /** Solo se guarda el punto que el dueño confirmó */
  puntoConfirmado: boolean;
  horario: Horario;
  declaracion: boolean;
}

const laboral = () => [{ abre: "09:00", cierra: "18:00" }];
export const DATOS_INICIALES: Datos = {
  giro: null, nombre: "", descripcion: "", cedula: "", institucion: "", permiso: "",
  telefono: "", whatsapp: "", correo: "", facebook: "", instagram: "", tiktok: "", sitioWeb: "",
  municipio: "", localidad: "", sinLocal: false, direccion: "", punto: null, puntoConfirmado: false,
  horario: [[], laboral(), laboral(), laboral(), laboral(), laboral(), []],
  declaracion: false,
};

export type Errores = Partial<Record<keyof Datos, string>>;

export const MAX_DESCRIPCION = 500;
export const MAX_FOTOS = 10;

const HOSTS = {
  facebook: ["facebook.com", "www.facebook.com", "m.facebook.com"],
  instagram: ["instagram.com", "www.instagram.com"],
  tiktok: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com"],
};
/** Compara el host completo: «facebook.com.otro.com» no pasa */
function esEnlace(valor: string, hosts?: string[]) {
  try {
    const url = new URL(valor.trim());
    return url.protocol === "https:" && url.hostname.includes(".") && (!hosts || hosts.includes(url.hostname));
  } catch {
    return false;
  }
}
const digitos = (valor: string) => valor.replace(/\D/g, "");

export function validarPaso(paso: number, d: Datos, giro: Giro | undefined): Errores {
  const e: Errores = {};
  if (paso === 1 && !giro) e.giro = "Elige el giro de tu negocio.";

  if (paso === 2) {
    if (d.nombre.trim().length < 2) e.nombre = "Escribe el nombre de tu negocio.";
    if (!d.descripcion.trim()) e.descripcion = "Cuenta en pocas palabras qué ofreces.";
    if (giro?.requiereCedula) {
      if (!/^\d{7,8}$/.test(d.cedula.trim())) e.cedula = "La cédula tiene 7 u 8 números.";
      if (!d.institucion.trim()) e.institucion = "Escribe la institución que expidió el título.";
    }
    if (giro?.pide && !d.permiso.trim()) e.permiso = "Lo necesitamos para revisar tu negocio.";
    if (!d.telefono.trim() && !d.whatsapp.trim() && !d.correo.trim()) e.telefono = "Agrega al menos un teléfono, WhatsApp o correo.";
    else if (d.telefono.trim() && digitos(d.telefono).length !== 10) e.telefono = "El teléfono lleva 10 números.";
    if (d.whatsapp.trim() && digitos(d.whatsapp).length !== 10) e.whatsapp = "El WhatsApp lleva 10 números.";
    if (d.correo.trim() && !/^\S+@\S+\.\S+$/.test(d.correo.trim())) e.correo = "Revisa el correo.";
    if (d.facebook.trim() && !esEnlace(d.facebook, HOSTS.facebook)) e.facebook = "Pega el enlace completo de Facebook, con https://";
    if (d.instagram.trim() && !esEnlace(d.instagram, HOSTS.instagram)) e.instagram = "Pega el enlace completo de Instagram, con https://";
    if (d.tiktok.trim() && !esEnlace(d.tiktok, HOSTS.tiktok)) e.tiktok = "Pega el enlace completo de TikTok, con https://";
    if (d.sitioWeb.trim() && !esEnlace(d.sitioWeb)) e.sitioWeb = "El enlace debe empezar con https://";
  }

  if (paso === 3) {
    if (!d.sinLocal && d.punto && !d.puntoConfirmado) e.punto = "Confirma el punto o quítalo.";
    if (!d.municipio) e.municipio = "Elige el municipio.";
    if (!d.localidad.trim()) e.localidad = "Escribe la localidad.";
    if (!d.sinLocal && !d.direccion.trim()) e.direccion = "Escribe la dirección o marca que no tienes local.";
    if (d.horario.some((turnos) => turnos.some((t) => !t.abre || !t.cierra))) e.horario = "Completa las horas que faltan.";
  }

  if (paso === 4 && !d.declaracion) e.declaracion = "Marca la casilla para continuar.";
  return e;
}

/** Formulario ya lleno, para editar */
export function datosDe(n: Negocio): Datos {
  const enlace = (red: string, host: string) => (n.redes.some((r) => r.red === red) ? `https://${host}/ejemplo` : "");
  return {
    ...DATOS_INICIALES,
    giro: n.giro, nombre: n.nombre, descripcion: n.descripcion, cedula: n.profesional?.cedula ?? "", institucion: n.profesional?.institucion ?? "",
    telefono: n.telefono ?? "", whatsapp: n.whatsapp ?? "", correo: n.correo ?? "",
    facebook: enlace("Facebook", "facebook.com"), instagram: enlace("Instagram", "instagram.com"), tiktok: enlace("TikTok", "tiktok.com"),
    municipio: n.municipio, localidad: n.localidad, sinLocal: n.sinLocal, direccion: n.direccion ?? "",
    punto: n.punto, puntoConfirmado: !!n.punto, horario: n.horario, declaracion: true,
  };
}

/** Quita los errores de lo que se acaba de cambiar */
export function limpiarErrores(errores: Errores, cambios: Partial<Datos>): Errores {
  const quedan = { ...errores };
  for (const clave of Object.keys(cambios) as (keyof Datos)[]) delete quedan[clave];
  // «Al menos un contacto» se muestra en Teléfono, pero cualquiera de los tres lo resuelve
  if ("whatsapp" in cambios || "correo" in cambios) delete quedan.telefono;
  if ("sinLocal" in cambios) delete quedan.direccion;
  if ("puntoConfirmado" in cambios || "punto" in cambios) delete quedan.punto;
  return quedan;
}

/** Lleva al primer campo con error. Devuelve si había alguno. */
export function enfocarError(errores: Errores) {
  const [primero] = Object.keys(errores);
  if (!primero) return false;
  // Tras pintar: «Redes sociales» puede estar cerrado hasta que hay un error
  requestAnimationFrame(() => {
    const campo = document.getElementById(primero);
    campo?.focus({ preventScroll: true });
    // Centrado: `focus()` lo dejaría tapado por los encabezados fijos
    campo?.scrollIntoView({ block: "center" });
  });
  return true;
}
