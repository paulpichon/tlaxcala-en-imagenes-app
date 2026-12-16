// Datos inventados para los escenarios. Las formas siguen `src/types/types.ts` y `docs/api/`.
const NOMBRES = [
  ["Ana", "López"],
  ["María Guadalupe de los Ángeles", "Hernández Cuahutencos"], // nombre largo a propósito
  ["Luis", "Pérez"],
];

export const usuario = (i = 0, cambios = {}) => {
  const [nombre, apellido] = NOMBRES[i % NOMBRES.length];
  return {
    _id: `u${i}`,
    uid: `u${i}`,
    correo: `usuario${i}@example.com`,
    url: i % 3 === 1 ? `maria-guadalupe-de-los-angeles-${i}` : `usuario-${i}`,
    nombre_completo: { nombre, apellido },
    nombre_completo_changed_at: null,
    imagen_perfil: { public_id: `avatar${i}` },
    insignias: [],
    isFollowing: i % 2 === 0,
    ...cambios,
  };
};
// Empiezan en 1: el 0 suele ser quien tiene la sesión
export const usuarios = (n) => Array.from({ length: n }, (_, i) => usuario(i + 1));

export const posteo = (i = 0, cambios = {}) => ({
  _id: `p${i}`,
  _idUsuario: usuario(0),
  public_id: `foto${i}`,
  texto: `Foto de prueba ${i}`,
  visibilidad: "publico",
  fecha_creacion: "2026-12-01T18:00:00Z",
  isFollowing: false,
  isFavorito: false,
  hasLiked: false,
  likesCount: 3,
  comentariosCount: 0,
  totalComentarios: 0,
  comentariosActivos: true,
  ...cambios,
});

/** Respuesta paginada por `?page=`, con el enlace `next` completo como lo manda el backend. */
export const posteosPaginados = (total, porPagina = 12) => ({ url, query }) => {
  const pagina = Number(query.get("page") ?? 1);
  const inicio = (pagina - 1) * porPagina;
  const datos = Array.from({ length: Math.max(0, Math.min(porPagina, total - inicio)) }, (_, i) => posteo(inicio + i));
  const next = inicio + porPagina < total ? `${url.origin}${url.pathname}?page=${pagina + 1}` : null;
  return { datos, paginacion: { total, next } };
};
