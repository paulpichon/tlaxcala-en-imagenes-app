// Menú «•••» de una publicación (ModalOpcionesPublicacion) y lista de «Me gusta», en el feed, el detalle y la foto del perfil.
import { posteo, posteosPaginados, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const ajeno = posteo(1, { _idUsuario: usuario(3), likesCount: 15 });
const propio = posteo(0, { _idUsuario: yo });
const feed = (p) => ({ datos: [p, posteo(2, { _idUsuario: usuario(5) })], paginacion: { total: 2, next: null } });
const detalle = (p) => ({ datos: { posteo: p, isFollowing: false, isFavorito: false } });
const LIKES = usuarios(15).map((u, i) => ({ _id: `l${i}`, _idUsuario: u }));

const dialogos = (p) => p.evaluar(() => document.querySelectorAll("[role=dialog]").length);
const scrollLibre = (p) => p.evaluar(() => document.body.style.overflow !== "hidden");
const tocarFondo = (p) => p.evaluar(() => [...document.querySelectorAll("[role=dialog]")].at(-1).parentElement.click());
// No p.clic("Cerrar"): pulsaría la X del aviso flotante si está visible
const cerrarDialogo = (p) =>
  p.evaluar(() => [...[...document.querySelectorAll("[role=dialog]")].at(-1).querySelectorAll("button")].find((b) => b.innerText === "Cerrar" || b.getAttribute("aria-label") === "Cerrar").click());
const abrirMenu = (p) => p.clic("Opciones de la publicación");

/** Todas las filas miden lo mismo, van de lado a lado y solo la última no lleva separador. */
async function comprobarFilas(p, textos) {
  const m = await p.evaluar(() => {
    const caja = document.querySelector("[aria-label='Opciones de la publicación'][role=dialog]");
    const c = caja.getBoundingClientRect();
    return [...caja.querySelectorAll("button, a")].map((e) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return { texto: e.innerText.trim(), h: Math.round(r.height), lado: Math.abs(r.left - c.left) < 1 && Math.abs(r.right - c.right) < 1, raya: parseFloat(s.borderBottomWidth) > 0, color: s.color, letra: s.fontSize };
    });
  });
  p.comprobar(m.map((f) => f.texto).join("|") === textos.join("|"), `opciones: ${m.map((f) => f.texto)}`);
  p.comprobar(m.every((f) => f.lado && f.letra === "16px") && m.every((f) => f.h >= 48 && Math.abs(f.h - m[0].h) <= 1), `filas desiguales ${JSON.stringify(m)}`);
  p.comprobar(m.every((f, i) => f.raya === (i < m.length - 1)), "separadores: solo «Cerrar» va sin raya");
}

async function comprobarCierres(p, abrir, base = 0) {
  for (const [nombre, cerrar] of [["Escape", () => p.tecla("Escape")], ["el fondo", () => tocarFondo(p)], ["«Cerrar»", () => cerrarDialogo(p)]]) {
    await abrir();
    await p.espera(300);
    p.comprobar((await dialogos(p)) === base + 1, `no abre antes de probar ${nombre}`);
    p.comprobar(!(await scrollLibre(p)), "el fondo se desplaza con el modal abierto");
    await cerrar();
    await p.espera(400);
    p.comprobar((await dialogos(p)) === base, `no cierra con ${nombre}`);
  }
}

// Navegador sin menú nativo para compartir; guarda lo que se copia
const sinCompartir = (p) =>
  p.evaluar(() => {
    delete Navigator.prototype.share;
    delete Navigator.prototype.canShare;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => { window.__copiado = t; } } });
  });

let borrados = 0;
let guardados = 0;

export default {
  ruta: "/inicio",
  sesion: yo,
  api: {
    "GET /api/posteos": feed(ajeno),
    "GET /api/posteos/post/:id": detalle(ajeno),
    "GET /api/usuarios/:url": { datos: { usuario: { ...yo, totalPosteos: 20, totalSeguidores: 15, totalSeguidos: 0, isFollowing: false } } },
    "GET /api/posteos/usuario/:id": posteosPaginados(20),
    "GET /api/comentarios/:id/comentarios": { datos: [], paginacion: { total: 0 } },
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "GET /api/likes/:id/likes/usuarios": { datos: { likes_usuarios_posteo: [...LIKES, { _id: "borrado", _idUsuario: null }] }, retraso: 300 },
    "PUT /api/comentarios/:id/comentarios/toggle": { datos: { comentariosActivos: false }, retraso: 500 },
    "DELETE /api/posteos/:id": () => (borrados++, { datos: {}, retraso: 2500 }),
    "POST /api/reportes/:id": { datos: { reporteId: "r1" } },
  },
  casos: {
    ajeno: {
      async pasos(p) {
        const abrir = () => p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await abrir();
        await p.espera(300);
        await comprobarFilas(p, ["Seguir", "Añadir a favoritos", "Reportar publicación", "Ir a la publicación", "Cerrar"]);
        await p.revisar("menu");
        await p.tecla("Escape");
        await comprobarCierres(p, abrir);
        p.comprobar(await scrollLibre(p), "el fondo se queda bloqueado");
      },
    },
    favorito: {
      anchos: [360],
      api: { "POST /api/favoritos/:id": () => (guardados++ ? { estado: 409, error: { code: "CONFLICT", status: 409 } } : { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } }) },
      async pasos(p) {
        guardados = 0;
        await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await p.clic("Añadir a favoritos");
        await p.espera(400);
        p.comprobar((await p.hayTexto("No se pudieron actualizar tus favoritos")) && (await p.hayTexto("Añadir a favoritos")), "no avisa que falló");
        await p.revisar("fallo");
        await p.clic("Añadir a favoritos");
        await p.espera(400);
        p.comprobar(await p.hayTexto("Quitar de favoritos"), "409: ya era favorito y no se marca");
      },
    },
    reportar: {
      anchos: [360],
      async pasos(p) {
        await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await p.clic("Reportar publicación");
        await p.espera(300);
        p.comprobar((await dialogos(p)) === 2, "no abre el reporte");
        await p.tecla("Escape");
        await p.espera(400);
        p.comprobar((await dialogos(p)) === 1 && !(await scrollLibre(p)), "Escape debe cerrar solo el reporte");
        await p.clic("Reportar publicación");
        await p.espera(300);
        await p.evaluar(() => document.querySelector("input[name=categoria]").click());
        await p.evaluar(() => document.querySelector("[role=dialog] button[type=submit]").click());
        await p.espera(1200);
        p.comprobar((await p.evaluar(() => document.querySelectorAll(".card").length)) === 1, "el posteo reportado sigue en el feed");
        p.comprobar(await scrollLibre(p), "tras reportar, el feed no se puede desplazar");
      },
    },
    propio: {
      api: { "GET /api/posteos": feed(propio) },
      async pasos(p) {
        borrados = 0;
        const abrir = () => p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await abrir();
        await p.espera(300);
        await comprobarFilas(p, ["Eliminar", "Editar", "Desactivar comentarios", "Ir a la publicación", "Cerrar"]);
        await p.revisar("menu");
        await p.evaluar(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.innerText === "Desactivar comentarios").click());
        await p.espera(1100);
        p.comprobar(await p.hayTexto("Activar comentarios"), "no cambia a «Activar comentarios»");
        await comprobarCierres(p, () => p.evaluar(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.innerText === "Eliminar").click()), 1);
        await p.evaluar(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.innerText === "Eliminar").click());
        await p.espera(300);
        await p.revisar("confirmar");
        await p.evaluar(() => document.querySelector("[role=dialog] .btn-danger").click());
        await p.espera(100);
        await p.tecla("Escape");
        p.comprobar((await dialogos(p)) === 2, "se puede cerrar mientras elimina");
        await p.espera(3500);
        p.comprobar(borrados === 1 && (await dialogos(p)) === 0 && (await scrollLibre(p)), `tras eliminar: ${borrados} peticiones`);
      },
    },
    copiar: {
      ruta: "/posteo/p1",
      anchos: [360, 1280],
      async pasos(p) {
        await sinCompartir(p);
        await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await p.espera(300);
        await comprobarFilas(p, ["Seguir", "Añadir a favoritos", "Reportar publicación", "Copiar enlace de la publicación", "Cerrar"]);
        await p.clic("Copiar enlace");
        await p.espera(400);
        const copiado = await p.evaluar(() => window.__copiado);
        p.comprobar(copiado?.endsWith("/posteo/p1"), `copió ${copiado}`);
        p.comprobar((await p.hayTexto("Enlace copiado al portapapeles")) && (await dialogos(p)) === 0, "no avisa que se copió");
        await p.revisar("copiado");
      },
    },
    "solo-perfil": {
      ruta: "/posteo/p0",
      anchos: [360],
      api: { "GET /api/posteos/post/:id": detalle({ ...propio, visibilidad: "perfil" }) },
      async pasos(p) {
        await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await p.evaluar(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => /Compartir|Copiar/.test(b.innerText)).click());
        await p.espera(300);
        p.comprobar(await p.hayTexto("Solo perfil"), "no explica por qué no se comparte");
        await p.revisar("aviso");
      },
    },
    publico: {
      ruta: "/posteo/p1",
      sesion: null,
      anchos: [360, 1280],
      async pasos(p) {
        await sinCompartir(p);
        await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await p.espera(300);
        await comprobarFilas(p, ["Copiar enlace de la publicación", "Cerrar"]);
        await p.revisar("menu");
      },
    },
    likes: {
      async pasos(p) {
        const abrir = () => p.evaluar(() => document.querySelectorAll(".card-body button")[1].click());
        await abrir();
        await p.espera(900);
        const l = await p.evaluar(() => {
          const d = document.querySelector("[role=dialog]");
          return { filas: d.querySelectorAll("li").length, seguir: d.querySelectorAll("li button").length, texto: d.querySelector("li").innerText, ancho: d.getBoundingClientRect().width };
        });
        p.comprobar(l.filas === 15 && l.seguir === 0 && l.texto.includes("@") && l.ancho <= 420, JSON.stringify(l));
        await p.revisar("lista");
        await p.tecla("Escape");
        await p.espera(300);
        await comprobarCierres(p, abrir);
      },
    },
    "error-likes": {
      anchos: [360],
      api: { "GET /api/likes/:id/likes/usuarios": { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } } },
      async pasos(p) {
        await p.evaluar(() => document.querySelectorAll(".card-body button")[1].click());
        await p.espera(700);
        p.comprobar(await p.hayTexto("Reintentar"), "el error no se muestra");
        await p.revisar("error");
      },
    },
    foto: {
      ruta: "/ana-lopez",
      api: {
        "GET /api/posteos/post/:id": detalle(posteo(0, { _idUsuario: usuario(4, { insignias: [{ tipo: "fundador", otorgadaAt: "2026-12-14T06:00:00Z" }] }), likesCount: 15, ubicacion: { ciudad: "Apizaco", estado: "Tlaxcala", pais: "México", localidadNombre: "Santa María Texcalac" } })),
      },
      async pasos(p) {
        await p.evaluar(() => document.querySelector("button[class*=celda_publicacion]").click());
        await p.espera(900);
        p.comprobar((await p.hayTexto("María Guadalupe")) && (await p.hayTexto("@maria-guadalupe-de-los-angeles-4")), "falta el nombre o la @url");
        await p.revisar("abierta");
        const abierta = () => p.evaluar(() => Boolean(document.querySelector("[aria-label='Me gusta']")));
        await comprobarCierres(p, () => abrirMenu(p));
        p.comprobar(await abierta(), "cerrar el menú cerró también la foto");
        await comprobarCierres(p, () => p.evaluar(() => document.querySelector("[aria-label='Me gusta']").nextElementSibling.click()));
        p.comprobar(await abierta(), "cerrar los «Me gusta» cerró también la foto");
        await abrirMenu(p);
        await p.espera(300);
        await p.revisar("menu");
        await p.clic("Reportar publicación");
        await p.espera(300);
        await p.evaluar(() => document.querySelector("input[name=categoria]").click());
        await p.evaluar(() => document.querySelector("[role=dialog] button[type=submit]").click());
        await p.espera(1500);
        p.comprobar(!(await abierta()) && (await scrollLibre(p)), "tras reportar, el perfil no se puede desplazar");
      },
    },
  },
};
