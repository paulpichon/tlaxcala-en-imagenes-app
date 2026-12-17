// Perfil de usuario: /(perfil)/[url]. Sirve también de ejemplo para escribir otros escenarios.
import { posteo, posteosPaginados, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const perfil = (total, cambios = {}) => ({
  datos: { usuario: { ...yo, totalPosteos: total, totalSeguidores: 15, totalSeguidos: 0, isFollowing: false, insignias: [], ...cambios } },
});
const fundador = [{ tipo: "fundador", otorgadaAt: "2026-12-14T06:00:00Z" }];

export default {
  ruta: "/ana-lopez",
  sesion: yo,
  api: {
    "GET /api/usuarios/:url": perfil(20),
    "GET /api/posteos/usuario/:id": posteosPaginados(20),
    "GET /api/posteos/post/:id": ({ params }) => ({ datos: { posteo: posteo(Number(params.id.slice(1))), isFollowing: false, isFavorito: false }, retraso: 300 }),
    "GET /api/followers/usuario/lista-followers/:id": {
      datos: { seguidores: usuarios(15).map((u) => ({ _id: `r${u._id}`, follower: u, isFollowing: u.isFollowing })) },
    },
    "GET /api/followers/usuario/lista-followings/:id": { datos: { siguiendo: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
  },
  casos: {
    propio: {
      async pasos(p) {
        await p.clic("Seguidores");
        await p.revisar("seguidores");
        await p.tecla("Escape");
        p.comprobar(!(await p.evaluar(() => document.querySelector("[role=dialog]"))), "Escape no cerró el modal de seguidores");
        await p.clic("Cambiar foto de perfil");
        await p.revisar("cambiar-foto");
        await p.clic("Cerrar");
        await p.bajar();
        p.comprobar(await p.hayTexto("No hay más publicaciones"), "no se cargaron todas las páginas");
        await p.revisar("final");
      },
    },
    foto: {
      api: { "GET /api/comentarios/:id/comentarios": { datos: [], paginacion: { total: 0 } } },
      async pasos(p) {
        await p.evaluar(() => document.querySelector("button[class*=celda_publicacion]").click());
        await p.espera(900);
        const c = await p.evaluar(() => {
          const corazon = document.querySelector("[aria-label='Me gusta']");
          return corazon && [corazon, corazon.nextElementSibling].map((b) => Math.round(b.getBoundingClientRect().height));
        });
        p.comprobar(c?.every((h) => h === 44), `«Me gusta» en la foto abierta: ${c}`);
        await p.revisar("abierta");
      },
    },
    menu: {
      anchos: [360, 390, 600, 768, 1280], // 600: el menú cambia de medidas desde 576
      api: { "GET /api/notificaciones/nuevas-notificaciones": { datos: { totalNoLeidas: 12 } } },
      async pasos(p) {
        await p.clic("Más opciones");
        p.comprobar(await p.hayTexto("Favoritos"), "no se abrió el menú de cuenta");
        await p.revisar("abierto");
      },
    },
    "sin-fotos": {
      api: { "GET /api/usuarios/:url": perfil(0), "GET /api/posteos/usuario/:id": posteosPaginados(0) },
    },
    "nombre-largo": {
      anchos: [360, 1280],
      api: {
        "GET /api/usuarios/:url": perfil(20, {
          nombre_completo: { nombre: "María Guadalupe de los Ángeles", apellido: "Hernández Cuahutencos" },
          lugar_radicacion: { nombreMunicipio: "San Pablo del Monte" },
          insignias: fundador,
        }),
      },
    },
    ajeno: {
      sesion: usuario(9),
      api: { "GET /api/usuarios/:url": perfil(20, { isFollowing: true, insignias: fundador }) },
    },
    "error-seguidores": {
      anchos: [360],
      api: { "GET /api/followers/usuario/lista-followers/:id": { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } } },
      async pasos(p) {
        await p.clic("Seguidores");
        p.comprobar(await p.hayTexto("Reintentar"), "el error no ofrece «Reintentar»");
        await p.revisar("error");
      },
    },
  },
};
