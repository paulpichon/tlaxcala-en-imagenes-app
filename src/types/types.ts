// Usuario schema
import { UsuarioSchema } from "@/lib/validaciones";

// Tipo para los errores de validación del formulario
export type FormErrors = {
  [key in keyof UsuarioSchema]?: string;
};
// Interface para definir los tipos de datos del formulario de registro
export interface IUsuarioData {
	nombre: string;
	apellido: string;
	correo: string;
	password: string;
}
// Interfaz para errores de campo devueltos por la API y mostrados en formularios
export interface FormFieldError {
  message: string;
  field?: keyof UsuarioSchema; // Campo opcional que indica qué campo específico tiene el error
}
// Visibilidad de un posteo: 'publico' aparece en el feed y es accesible por link directo; 'perfil' solo se muestra en el perfil del autor y exige sesión por link directo.
export type Visibilidad = 'publico' | 'perfil';

// Interface para el posteo 
export interface Posteo {
  _idUsuario: UsuarioLogueado;
  public_id: string;
  texto: string;
  ubicacion?: { // ubicacion opcional
    municipio?: string | { _id: string } | null; // ObjectId (GETs: string; escrituras pueden poblarlo como objeto → normalizar a string antes de usar)
    ciudad?: string;
    estado?: string;
    pais?: string;
    localidadClave?: string | null; // clave INEGI de 4 dígitos, ej. "0024" (posts antiguos: null)
    localidadNombre?: string | null; // resuelto por el backend, solo lectura
    // Colonia o barrio que eligió la persona. En publicaciones anteriores es null o no viene
    asentamiento?: string | null; // id
    asentamientoNombre?: string | null; // resuelto por el backend, solo lectura
    esExacta?: boolean; // true solo si la ubicación provino de GPS (coordenadas redondeadas a 3 decimales)
    // Solo las recibe el autor; a los demás les llega null
    coordinates?: {
      type: "Point",
      coordinates: [number, number] //[lng, lat]
    } | null
  }
  visibilidad: Visibilidad;
  fecha_creacion: string;
  fecha_actualizacion?: string;
  idPost: string;
  _id: string;
  isFollowing: boolean;
  isFavorito: boolean;
  likesCount?: number;
  comentariosCount?: number;
  totalComentarios?: number; // total autoritativo del backend (feed y perfil); elimina el count por tarjeta
  hasLiked?: boolean;
  comentariosActivos?: boolean;
  ocultoPorModeracion?: boolean; // true: oculto globalmente por moderación; solo el backend lo expone al propio autor
}
// Interface para crear Posteo Modal
export interface CrearPosteoModalProps {
  show: boolean;
  onClose: () => void;
  onPostCreated?: (newPost?: Posteo) => void;
  /** Lugar ya elegido para cada foto; la persona lo puede cambiar o quitar. */
  ubicacionInicial?: UbicacionInicial;
}
/** Municipio y localidad sin coordenadas, como una selección manual. */
export interface UbicacionInicial {
  municipioId: string;
  municipioNombre: string;
  localidad: SeleccionLocalidad | null;
}
//  interface para las props del componente PosteoCard
export interface PosteoCardProps {
  post: Posteo;
  isDetail?: boolean;
  onPostUpdated?: (posteo: Posteo) => void; // Propaga la edición a la lista contenedora
  onPostDeleted?: (postId: string) => void; // Propaga la eliminación a la lista contenedora
  onPostReported?: (postId: string) => void; // Propaga el ocultamiento por reporte a la lista contenedora
}

// ======================================
// 📦 Wrappers genericos de respuesta API
// ======================================
// Estructura de paginacion unificada (HIGH-01)
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** Orden aplicado (solo comentarios). */
  orden?: 'asc' | 'desc';
  next: string | null;
  prev: string | null;
}

// Patron B: respuesta con datos (un recurso o varios campos)
export interface ApiResponse<T> {
  success: boolean;
  msg?: string;
  data: T;
}

// Patron C: respuesta paginada (listas)
export interface ApiResponsePaginado<T> {
  success: boolean;
  data: T[];
  pagination: Pagination;
}

// Interface para ModalOpcionesPublicacion
export interface PropsModalOpcionesPublicacion {
  isOpen: boolean;
  selectedImage: Posteo | null;
  onClose: () => void;
};

// Interface props para el reenvio de correo electronico
export interface ModalReenviarCorreoProps {
  show: boolean;
  onClose: () => void;
  onReenviar: () => void;
  estilos: { [key: string]: string };
  mensaje?: string | null;
  esExito?: boolean | null;
  bloqueado?: boolean;
  cuentaVerificada?: boolean;
  tiempoRestante?: number | null;
}
// Interface para ReenviarCorreoResponse
export interface ReenviarCorreoResponse {
  mensaje?: string; //El mensaje de la respuesta, es unicamente opcional en el return de (!response.ok)
  esExito: boolean;
  cuentaVerificada: boolean;
}
// Tipos de dato para el usuario que esta logueado
// Se puede modificar los atributos que se pueden traer desde la API: quitar o agregar atributos, dependiendo de lo que queremos mostrar en el FRONTEND
export interface UsuarioLogueado { 
  nombre_completo: {
    nombre: string;
    apellido: string;
  };
  lugar_radicacion?: {
    claveEntidad: number;
    nombreEntidad: string;
    claveMunicipio: number;
    nombreMunicipio: string;
    codigoPostal: string;
  };
  correo: string;
  imagen_perfil?: {
    public_id?: string;
  };
  genero?: string;
  fecha_nacimiento?: string;
  nombre_completo_changed_at: string | null;
  url: string; // slug del perfil
  uid: string;
  _id: string;
  /** Solo en `GET /api/auth/me` (y desde la Fase 5 en perfil ajeno y autor de posteos). Ausente = `[]`. */
  insignias?: Insignia[];
  /** Solo en `GET /api/auth/me`. `null` si el backend no pudo contar los posteos: no mostrar nada. */
  fundador?: ProgresoFundador | null;
}
/**
 * Insignia de un usuario. `tipo` es un enum extensible del backend: los tipos
 * que el frontend no conozca se ignoran (`string` para no romper con valores nuevos).
 */
export interface Insignia {
  tipo: 'fundador' | (string & {});
  otorgadaAt: string; // ISO-8601
}
/**
 * Progreso hacia «Usuario Fundador» (`GET /api/auth/me` → `data.usuario.fundador`).
 * Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-USUARIOS-FUNDADORES.md`.
 * - `esFundador` sale de la insignia, **no** de `posteos >= meta`.
 * - `abierto` es la fuente de verdad (reloj del servidor), no `cierre` contra el reloj local.
 */
export interface ProgresoFundador {
  meta: number;
  posteos: number;
  faltan: number;
  cierre: string; // ISO-8601 UTC
  abierto: boolean;
  esFundador: boolean;
}
// Tipo de datos para el perfil de usuario
// Extiende de UsuarioLogueado y agrega estadísticas adicionales 
export interface UsuarioPerfil extends UsuarioLogueado {
  totalPosteos: number;
  totalSeguidores: number;
  totalSeguidos: number;
  isFollowing: boolean; // Si el usuario actual sigue a este usuario
}
/**
 * Sesión activa del usuario (`GET /api/auth/sesiones`, E6).
 * - `deviceName`: p. ej. «Chrome en Windows»; puede faltar.
 * - `paisUltimo`: siempre `null` en v1 (país diferido); no se muestra.
 * - `ipUltima`: ya enmascarada por el backend (`a.b.x.x`) o `null`.
 * - `lastUsed`: fecha ISO (si falta, el backend manda la de creación).
 * - `esActual`: la sesión de este navegador.
 */
export interface SesionActiva {
  sessionId: string;
  deviceName: string | null;
  paisUltimo: string | null;
  ipUltima: string | null;
  lastUsed: string | null;
  esActual: boolean;
}
/**
 * Dispositivo con push registrado (`GET /api/notificaciones/estado`, Fase 7).
 * El backend no envía `endpoint` ni claves: solo `endpointHash` (SHA-256 hex del
 * endpoint) para reconocer el dispositivo actual. `esEste` lo calcula el frontend.
 */
export interface DispositivoPush {
  id: string;
  userAgent: string | null;
  creadoAt: string | null;
  ultimoUso: string | null;
  endpointHash: string;
  esEste: boolean;
}
// Preferencias de notificaciones por canal y tipo (Fase 4 del backend).
// Solo afectan al push y al correo; `/notificaciones` siempre muestra todo.
// No existen `correo.like` ni `correo.nueva_publicacion` (esos tipos nunca
// envían correo) y la moderación no tiene clave: no se puede silenciar.
// Tampoco `evento_cambio` (enviarla da `400`).
export interface PreferenciasNotificaciones {
  push: {
    follow: boolean;
    comentario: boolean;
    like: boolean;
    nueva_publicacion: boolean;
    sistema: boolean;
    /** Desde V4 de Explorar. Un backend anterior no la manda: no mostrar su interruptor. */
    evento_recordatorio?: boolean;
    /** Desde V4c de Explorar. Igual que la anterior. */
    resumen_semanal?: boolean;
  };
  correo: {
    follow: boolean;
    comentario: boolean;
    sistema: boolean;
  };
}
export type CanalNotificacion = keyof PreferenciasNotificaciones;
// Password
export interface PasswordConfirm extends UsuarioLogueado {
  confirmPassword: string;
}
/**
 * Motivo por el que el backend cerró la sesión (se decide por `code`):
 * - `sesion_revocada`: `401 SESSION_REVOKED` (cambio de contraseña, cierre desde
 *   otro dispositivo, sesión vencida o anterior al rediseño).
 * - `cuenta_restringida`: `403 ACCOUNT_RESTRICTED` (estatus 2 o 3).
 */
export type MotivoCierreSesion = 'sesion_revocada' | 'cuenta_restringida';
// Tipo de datos para el contexto de autenticación
export interface IAuthContext {
  user: UsuarioLogueado | null;
  loading: boolean;
  /**
   * Error transitorio de sesión (p. ej. no se pudo renovar por falta de red).
   * No implica que la sesión esté cerrada.
   */
  error: string | null;
  clearError: () => void;
  /** Motivo del último cierre de sesión forzado por el backend, para el login. */
  motivoCierreSesion: MotivoCierreSesion | null;
  clearMotivoCierreSesion: () => void;
  login: (user: UsuarioLogueado) => void;
  logout: () => void;
  fetchWithAuth: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
  /** 🔄 Actualiza parcialmente los datos del usuario en memoria */
  updateUser: (newData: Partial<UsuarioLogueado>) => void;
  /**
   * Vuelve a pedir `GET /api/auth/me` y fusiona el resultado con el usuario en
   * memoria (p. ej. para mover la barra de «Usuario Fundador» tras publicar o
   * borrar). Best-effort: nunca lanza.
   */
  refrescarUsuario: () => Promise<void>;
}
// Interface para el usuario que da like a un posteo
// Esta interface representa a un usuario que ha dado like a un posteo
// Contiene el ID del usuario, el nombre completo, la imagen de perfil y el ID del posteo al que le dio like
export interface LikeUsuario {
  _id: string;
  _idUsuario: UsuarioLogueado;
  posteoId: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}
// Interface Props LikeButton.tsx
export interface LikeButtonProps {
  postId: string;
  likesCount?: number;
  hasLiked?: boolean;
  onOpenLikesModal?: () => void;
  readOnly?: boolean;
}
// Interface para las props del componente FollowButton
export interface FavoritoButtonProps {
  posteoId: string;
  autorId: string;
  initialFavorito: boolean;
  className?: string;
  onRemoved?: (posteoId: string) => void;
  iconOnly?: boolean; // 👈 nuevo: solo muestra el icono si es true
}

// Interface para las props del componente FollowButton
export interface FollowButtonProps {
  userId: string;
  initialFollowing: boolean;
  className?: string; // solo estilos base, no color
  onToggle?: (newState: boolean) => void;
  compacto?: boolean; // píldora pequeña («Seguir» / «Siguiendo») para el feed y las sugerencias
  nombreUsuario?: string; // url del usuario, para el aria-label de la variante compacta
}
// Cuenta sugerida (GET /api/followers/sugerencias)
export interface SugerenciaSeguir {
  _id: string;
  nombre_completo: { nombre: string; apellido: string };
  imagen_perfil?: { public_id?: string };
  url: string;
  teSigue: boolean;
  enComun: number; // cuántas cuentas que sigo siguen a esta
  isFollowing: boolean;
}
// Interface para todo lo que tenga que ver con publicaciones de usuario props 
export interface PublicacionesUsuarioProps {
  usuarioId?: string;
  refreshTrigger?: number;
  onPostCountChange?: (count: number) => void; // ✅ nuevo
  /** Se quitó un posteo del grid (eliminado o reportado): restar 1 al total. */
  onPostRemoved?: () => void;
  /**
   * Insignias del dueño del perfil (`GET /api/usuarios/:url`). La grilla no
   * trae `insignias` del autor, así que `ImageModal` las toma de aquí (F2).
   */
  insigniasAutor?: Insignia[];
}
// Interface props de TOAST
export interface ToastGlobalProps {
  message: string;
  type?: "success" | "danger" | "warning" | "creacion";
  onClose?: () => void;
  duration?: number;
  actions?: Array<{ label: string; onClick: () => void; variant?: 'primary' | 'outline' }>;
}
// Predefinidos de Cloudinary
export type CloudinaryPreset =
  | "feed"
  | "detalle"
  | "perfil"
  | "grid"
  | "mini"
  | "custom";
// Interface para las opciones custom de Cloudinary
export interface CloudinaryCustomOptions {
  width?: number;
  height?: number;
  crop?: "fill" | "limit" | "fit" | "scale" | "thumb" | "pad";
  gravity?: "auto" | "face" | "center" | string;
  background?: string;
  quality?: "auto" | number | null;
  format?: "auto" | "jpg" | "webp" | "avif" | "png" | null;
  useAutoTransforms?: boolean;
  dpr?: "auto" | number;
}
// ======================================
// 📦 Comentarios
// ======================================

export interface Comentario {
  _id: string;
  texto: string;
  createdAt: string;
  autorId: {
    _id: string;
    nombre_completo: {
      nombre: string;
      apellido: string;
    };
    imagen_perfil?: {
      public_id?: string;
    };
    url: string;
  };
}

export interface ComentariosCountResponse {
  count: number;
}

// Props para cambio de imagen de perfil modal
export interface CambiarImagenModalProps {
  usuario: UsuarioLogueado;
  show: boolean;
  onClose: () => void;
  onSuccess: (newUrl: string) => void;
}
// Municipios
export interface Municipio {
  _id: string;
  claveEntidad: number;
  nombreEntidad: string;
  claveMunicipio: number;
  nombreMunicipio: string;
  codigoPostal: string;
}
// Datos de ubicación cuando se selecciona un municipio manualmente
export interface DatosUbicacion {
  ciudad: string | null; // nombre de la ciudad o municipio
  estado: string | null; // nombre de la entidad federativa
  pais: string | null; // nombre del país
}

// ======================================
// 🗺️ Catálogo INEGI (localidades embebidas por municipio)
// ======================================
export interface Localidad {
  clave: string; // 4 dígitos con ceros a la izquierda, ej. "0024". Única solo dentro del municipio
  nombre: string;
  altitud?: number;
  location?: {
    type: "Point";
    coordinates: [number, number]; // [lng, lat] — orden GeoJSON
  };
  /** Colonias, barrios, etc. Un backend anterior no lo manda: tratar `undefined` como `[]`. */
  asentamientos?: Asentamiento[];
}

/** Colonia, barrio o similar dentro de una localidad. Puede haber dos con el mismo nombre y distinto `tipo`. */
export interface Asentamiento {
  id: string;
  nombre: string;
  tipo: string;
}

/** Colonia elegida: el id se envía y el nombre se muestra. */
export type SeleccionColonia = Pick<Asentamiento, "id" | "nombre">;

// Selección mínima que propaga el selector en cascada (clave para enviar + nombre para UI/optimista)
export interface SeleccionLocalidad {
  clave: string;
  nombre: string;
}

// Localidad sugerida por el reverse geocoding (POST /api/ubicacion/reverse)
export interface LocalidadCercana {
  clave: string;
  nombre: string;
  distancia_metros: number;
}

// FormData para Editar Perfil
export interface FormDataEditarPerfil {
  nombre: string;
  apellido: string;
  correo: string;
  claveMunicipio: string;
  nombreMunicipio: string;
  genero: string;
  url: string;
  fecha_nacimiento: string;
  nombreEntidad: string;
  claveEntidad: number;
}
export type TipoNotificacion =
  | "follow"
  | "like"
  | "comentario"
  | "nueva_publicacion"
  | "posteo_eliminado_moderacion"
  // Fase 6: avisos de sistema (sin `emisor`, `referencia` null, `mensaje` completo).
  | "reporte_resuelto"
  | "reporte_descartado"
  | "seguridad"
  | "sistema"
  // Explorar: también de sistema; se abren con `enlace` (`/explorar/evento/<id>`).
  | "evento_recordatorio"
  | "evento_cambio"
  | "resumen_semanal";
// Iterface para las notificaciones
export interface Notificacion {
  _id: string;
  tipo: TipoNotificacion;
  mensaje: string;
  createdAt: string;
  notificacion_leida: boolean;
  // Notificación de sistema (ej. 'posteo_eliminado_moderacion'): el backend OMITE
  // `emisor` cuando es null (el $lookup de GET /api/notificaciones no lo resuelve).
  // Por eso es opcional: el render debe usar optional chaining.
  emisor?: {
    _id: UsuarioLogueado["_id"];
    nombre_completo: UsuarioLogueado["nombre_completo"];
    url: UsuarioLogueado["url"];
    imagen_perfil?: UsuarioLogueado["imagen_perfil"];
  };
  // Posteo referenciado (Fase 2). El cron de hard-delete borra físicamente el
  // posteo pasado el plazo, así que el $lookup del backend devuelve null/ausente.
  // El render NUNCA debe asumir su presencia ni mostrar "undefined".
  // `_id` es el id del posteo (lo usa el tipo 'comentario' para abrir /posteo/:id).
  referencia?: { _id?: string; public_id?: string; texto?: string } | null;
  // Solo en `like` (Fase 3): personas distintas que dieron like al posteo. Una
  // sola notificación por posteo; `emisor` es la última persona y `mensaje` ya
  // viene redactado con el total. No baja al quitar un like.
  contador?: number;
  // Ruta interna a la que lleva la notificación al tocarla (2026-12-01), p. ej.
  // `/inicio`, `/configuracion/sesiones` o el perfil propio. Opcional: las
  // anteriores al cambio no la traen. Tiene prioridad sobre la navegación por
  // tipo. Usar solo con el router interno y tras `enlaceInternoSeguro`.
  enlace?: string;
};
// ======================================
// 📅 Explorar: eventos
// ======================================
// Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-APP-EVENTOS.md`.

/** Rango de la lista, en hora de Tlaxcala. */
export type CuandoEventos = 'hoy' | 'fin' | '30d';
/** Por dónde llegó la persona a Explorar. Solo sirve para medir. */
export type OrigenExplorar = 'menu' | 'resumen' | 'aviso';
export type EstadoEvento = 'programado' | 'modificado' | 'cancelado';

/** Lo propio de quien consulta, más el conteo. Lo devuelven `PUT` y `DELETE /:id/asistencia`. */
export interface AsistenciaEvento {
  id: string;
  voyAIr: boolean;
  /** `null`: no habrá recordatorio, así que no se promete. */
  recordatorioAt: string | null;
  /** `null` con menos de 5 personas: no se muestra ni se calcula aquí. */
  asistentes: number | null;
}
export interface Evento extends AsistenciaEvento {
  titulo: string;
  /** ISO en UTC. Se muestran siempre en hora de Tlaxcala (`fechasTlaxcala.ts`). */
  inicio: string;
  /** Viene siempre. Con `finEstimado` sirve para calcular, pero no se muestra. */
  fin: string;
  /** El evento no anunció a qué hora termina: `fin` es un cálculo del backend. */
  finEstimado: boolean;
  /** Igual en todos los días de una feria. En el mapa, una serie cuenta como un evento. */
  serie: string | null;
  lugar: string;
  localidad: {
    municipio: string;
    municipioNombre: string | null;
    clave: string;
    nombre: string | null;
    /** Barrio o colonia. Un backend anterior no lo manda: tratar `undefined` como `null`. */
    asentamiento: string | null;
  };
  /** [lng, lat]. Sin coordenadas, el evento sale en la lista y no en el mapa. */
  coordenadas: [number, number] | null;
  /** Puede venir `""`. */
  costo: string;
  /** `public_id` de Cloudinary. */
  cartel: string | null;
  estado: EstadoEvento;
  /** Qué cambió o por qué se canceló. */
  aviso: string | null;
  publicador: { tipo: string; nombre: string | null };
}
export interface EventoDetalle extends Evento {
  /** Puede venir `""` y tener varias líneas. */
  descripcion: string;
  otrosDias: { id: string; inicio: string; estado: EstadoEvento }[];
}

// ======================================
// 📦 Favoritos
// ======================================

// Tipo para cada elemento de la lista de favoritos
export interface Favorito {
  _id: string;
  usuarioId: string; // usuario que guardó el favorito
  posteoId: Posteo;
  autorId: UsuarioLogueado;
  createdAt: string;
  __v: number;
}

// ======================================
// 📦 Interface para mostrar Followers del usuario logueado
// ======================================
export interface FollowerUserItemProps {
  follower: {
    _id: string;
    url: string;
    nombre_completo: {
      nombre: string;
      apellido: string;
    };
    imagen_perfil?: {
      public_id?: string;
    };
  };
  following: string;
  createdAt: string;
  uid: string;
  isFollowing?: boolean; // Para verificar si el usuario logueado sigue a este follower
}
// ======================================
// 📦 Interface para mostrar Followings en el modal
// ======================================
export interface FollowingUserItemProps {
  _id: string; // ID del registro Follow
  following: {
    _id: string;
    url: string;
    nombre_completo: {
      nombre: string;
      apellido: string;
    };
    imagen_perfil?: {
      public_id?: string;
    };
  };
  isFollowing: boolean; // si el usuario logueado sigue a este usuario
}

// ======================================
// 📦 Reportes de publicación
// ======================================

// Respuesta de POST /api/reportes/:posteoId
export interface ReporteResponse {
  success: boolean;
  msg: string;
  data: { reporteId: string };
}
