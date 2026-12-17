// Marco común de las pantallas con menú: columna central, menú principal y foco.
import { posteo, posteosPaginados, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0);
const notificacion = (i, cambios = {}) => ({
  _id: `n${i}`,
  tipo: "follow",
  mensaje: "comenzó a seguirte",
  createdAt: new Date(Date.now() - i * 3_600_000).toISOString(),
  notificacion_leida: i % 2 === 1,
  emisor: usuario(i + 1),
  ...cambios,
});
const notificaciones = (n) => ({
  datos: Array.from({ length: n }, (_, i) => notificacion(i)),
  paginacion: { total: n, page: 1, totalPages: 1 },
});
const favoritos = (n, next = null) => ({
  datos: Array.from({ length: n }, (_, i) => ({ _id: `f${i}`, usuarioId: "u0", posteoId: posteo(i), autorId: usuario(i + 1) })),
  paginacion: { total: n, next },
});

const FALLO = { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } };
let respuestaQuitar = FALLO;
let falla = true; // «favoritos-error»: si la API de favoritos responde con error

/** La columna llega al final de la ventana, sin canaletas a los lados ni scroll sobrante. */
async function comprobarMarco(p, { corta = false } = {}) {
  const m = await p.evaluar(() => {
    const col = document.querySelector(".contenedor_central_contenido");
    const c = col.getBoundingClientRect();
    const h = document.querySelector(".contenedor_contenido_principal").getBoundingClientRect();
    return {
      falta: innerHeight - c.bottom,
      canaleta: h.left - c.left - parseFloat(getComputedStyle(col).borderLeftWidth),
      scroll: document.documentElement.scrollHeight - innerHeight,
    };
  });
  p.comprobar(m.falta <= 1, `la columna central termina ${Math.round(m.falta)}px antes del final`);
  p.comprobar(Math.abs(m.canaleta) <= 1, `canaleta lateral de ${m.canaleta}px`);
  if (corta) p.comprobar(m.scroll <= 1, `scroll de ${m.scroll}px con contenido corto`);
}

export default {
  ruta: "/inicio",
  sesion: yo,
  api: {
    "GET /api/posteos": posteosPaginados(4),
    "GET /api/posteos/post/:id": { datos: { posteo: posteo(1, { _idUsuario: usuario(3) }), isFollowing: false, isFavorito: false } },
    "GET /api/comentarios/:id/comentarios": { datos: [], paginacion: { total: 0 } },
    "GET /api/followers/sugerencias": { datos: { sugerencias: usuarios(4).map((u) => ({ ...u, teSigue: false, enComun: 1 })) } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "GET /api/notificaciones": notificaciones(3),
    "GET /api/favoritos": favoritos(3),
  },
  casos: {
    inicio: {
      async pasos(p) {
        await comprobarMarco(p);
        await p.clic("Postear");
        const bloqueado = await p.evaluar(() => getComputedStyle(document.body).overflow);
        p.comprobar(bloqueado === "hidden", "el fondo se desplaza con «Crear publicación» abierto");
        const foco = await p.evaluar(() => {
          const e = document.activeElement;
          const cafe = document.body.appendChild(document.createElement("i"));
          cafe.style.color = "var(--tlx-cafe-enlace)";
          const s = getComputedStyle(e);
          const r = { en: e.getAttribute("aria-label"), estilo: s.outlineStyle, deMarca: s.outlineColor === getComputedStyle(cafe).color };
          cafe.remove();
          return r;
        });
        p.comprobar(foco.en === "Cerrar" && foco.estilo !== "none" && foco.deMarca, `foco de «Cerrar»: ${JSON.stringify(foco)}`);
        await p.espera(300);
        await p.revisar("crear");
        await p.evaluar(() => document.querySelector("[role=dialog] [aria-label=Cerrar]").click());
        await p.espera(300);
        const libre = await p.evaluar(() => document.body.style.overflow);
        p.comprobar(libre !== "hidden", "el fondo sigue bloqueado al cerrar «Crear publicación»");
      },
    },
    notificaciones: { ruta: "/notificaciones", pasos: (p) => comprobarMarco(p, { corta: !p.movil }) },
    "notificaciones-vacia": { ruta: "/notificaciones", api: { "GET /api/notificaciones": notificaciones(0) }, pasos: (p) => comprobarMarco(p, { corta: true }) },
    favoritos: { ruta: "/favoritos", pasos: (p) => comprobarMarco(p, { corta: !p.movil }) },
    "favoritos-vacia": { ruta: "/favoritos", api: { "GET /api/favoritos": favoritos(0) }, pasos: (p) => comprobarMarco(p, { corta: true }) },
    "favoritos-muchos": {
      ruta: "/favoritos",
      api: { "GET /api/favoritos": favoritos(14, "/api/favoritos?page=2") },
      async pasos(p) {
        await p.bajar();
        await p.revisar("final");
      },
    },
    "favoritos-error": {
      ruta: "/favoritos",
      api: {
        "GET /api/favoritos": ({ query }) => {
          if (query.get("page") !== "2") return falla ? FALLO : favoritos(6, "/api/favoritos?page=2");
          return falla ? FALLO : { datos: [{ _id: "f9", usuarioId: "u0", posteoId: posteo(9), autorId: usuario(2) }], paginacion: { total: 7, next: null } };
        },
      },
      async pasos(p) {
        const fotos = () => p.evaluar(() => document.querySelectorAll("main a[href^='/posteo/']").length);
        p.comprobar((await p.hayTexto("No se pudieron cargar tus favoritos")) && !(await p.hayTexto("Aún no tienes")), "el fallo no se muestra como error");
        await comprobarMarco(p, { corta: true });
        await p.revisar("inicial");
        falla = false;
        await p.clic("Reintentar");
        await p.espera(500);
        p.comprobar((await fotos()) === 6 && !(await p.hayTexto("Reintentar")), "«Reintentar» no recupera la lista");
        falla = true;
        await p.clic("Cargar más");
        await p.espera(500);
        p.comprobar((await fotos()) === 6 && (await p.hayTexto("Reintentar")), "el fallo de «Cargar más» no se avisa o borra la lista");
        await p.bajar();
        await p.revisar("cargar-mas");
        falla = false;
        await p.clic("Reintentar");
        await p.espera(500);
        p.comprobar((await fotos()) === 7, "no carga la página que falló");
        falla = true; // para el siguiente ancho
      },
    },
    "favoritos-quitar": {
      ruta: "/favoritos",
      api: { "DELETE /api/favoritos/:id": () => respuestaQuitar },
      async pasos(p) {
        const fotos = () => p.evaluar(() => document.querySelectorAll("main a[href^='/posteo/']").length);
        const quitar = async (respuesta) => {
          respuestaQuitar = respuesta;
          await p.evaluar(() => document.querySelector("[title='Quitar de favoritos']").click());
          await p.espera(500);
        };
        await quitar(FALLO);
        p.comprobar((await fotos()) === 3 && (await p.hayTexto("No se pudieron actualizar tus favoritos")), `si falla, quedan ${await fotos()} de 3 fotos o no avisa`);
        await p.revisar("fallo");
        await quitar({ datos: {} });
        p.comprobar((await fotos()) === 2, "no quita el favorito");
        await quitar({ estado: 404, error: { code: "NOT_FOUND", status: 404 } });
        p.comprobar((await fotos()) === 1, "un favorito que ya no existe debe salir de la lista");
      },
    },
    detalle: { ruta: "/posteo/p1", pasos: (p) => comprobarMarco(p) },
    configuracion: {
      ruta: "/configuracion/cambiar-password",
      async pasos(p) {
        const activo = await p.evaluar(() => document.querySelector('a[aria-label="Configuraciones"]').classList.contains("link-activo"));
        p.comprobar(activo, "«Configuraciones» no queda activo en sus subpáginas");
        await p.clic("Más opciones");
        // El color de «presionado» no se ve en una captura: se aplica la clase que comparte su regla
        const presionado = await p.evaluar(() => {
          const e = document.querySelector(".dropdown-item");
          e.style.transition = "none";
          e.classList.add("active");
          const s = getComputedStyle(e);
          const r = `${s.backgroundColor} / ${s.color}`;
          e.classList.remove("active");
          return r;
        });
        p.comprobar(!/13, 110, 253|255, 255, 255/.test(presionado), `opción presionada con los colores de Bootstrap: ${presionado}`);
        await p.revisar("menu");
      },
    },
  },
};
