// Comentarios (ComentariosModal, ComentariosSection e ImageModal) y selector de emojis.
import { posteo, posteosPaginados, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const mio = posteo(0, { _idUsuario: yo, totalComentarios: 14 });
const comentario = (i) => ({
  _id: `c${i}`,
  texto: i % 3 ? `Comentario ${i}` : `Comentario ${i}: qué bonita foto de Tlaxcala, me recuerda a cuando íbamos de niños con mis abuelos`,
  createdAt: "2026-12-10T18:00:00Z",
  autorId: usuario(i),
});
const lista = (n) => ({ datos: Array.from({ length: n }, (_, i) => comentario(i + 1)), paginacion: { total: n, next: null } });

const EMOJI = "[data-abre-emojis]";
const SELECTOR = "[aria-label='Selector de emojis']";
const hay = (p, s) => p.evaluar((x) => Boolean(document.querySelector(x)), s);
/** Clic completo: el selector escucha «mousedown», que element.click() no emite. */
const tocar = (p, s) =>
  p.evaluar((x) => {
    const e = document.querySelector(x);
    for (const t of ["mousedown", "mouseup"]) e.dispatchEvent(new MouseEvent(t, { bubbles: true }));
    e.click();
  }, s);
const recientes = (p, n) => p.evaluar((k) => localStorage.setItem("tlaxapp_emoji_recientes", JSON.stringify(["😍", "😂", "🥰", "👍", "🙌", "❤️", "💛", "🌮", "🌵", "🌈"].slice(0, k))), n);
const pestana = (p) => p.evaluar(() => document.querySelector("[aria-label='Selector de emojis'] [aria-pressed=true]").getAttribute("aria-label"));
const abrirModal = (p) => p.evaluar(() => document.querySelectorAll(".card-body button")[2].click());
const modal = (p) => p.evaluar(() => Boolean(document.querySelector("[role=dialog][aria-modal=true]")));

/** El selector abre, cierra con su botón y con Escape, y cabe entero en la pantalla. */
async function comprobarSelector(p) {
  await recientes(p, 3);
  await tocar(p, EMOJI);
  await p.espera(200);
  p.comprobar((await hay(p, SELECTOR)) && (await pestana(p)) === "Frecuentes", "con 3 recientes debe abrir en «Frecuentes»");
  p.comprobar(await p.evaluar(() => Boolean(document.querySelector("[aria-label='Recientes'] svg"))), "«Recientes» sin icono de reloj");
  const visible = await p.evaluar((s) => {
    const caja = document.querySelector(s).getBoundingClientRect();
    const e = document.elementFromPoint(caja.left + caja.width / 2, caja.bottom - 6);
    const [pestanas, cuadricula] = document.querySelector(s).children;
    return {
      bien: caja.bottom <= innerHeight && caja.height >= 240 && Boolean(e?.closest(s)),
      recorte: cuadricula.scrollWidth > cuadricula.clientWidth || pestanas.scrollHeight > pestanas.clientHeight,
    };
  }, SELECTOR);
  p.comprobar(!visible.recorte, "las pestañas o la cuadrícula de emojis se recortan");
  p.comprobar(visible.bien, "el selector queda cortado o tapado");
  await p.revisar("emojis");
  await tocar(p, EMOJI);
  await p.espera(200);
  p.comprobar(!(await hay(p, SELECTOR)), "el segundo clic en el botón no cierra el selector");
  await recientes(p, 10);
  await tocar(p, EMOJI);
  await p.espera(200);
  p.comprobar((await pestana(p)) === "Recientes", "con 10 recientes debe abrir en «Recientes»");
  await p.tecla("Escape");
  await p.espera(200);
  p.comprobar(!(await hay(p, SELECTOR)), "Escape no cierra el selector");
}

/** 44×44 al tacto, sin pisar a los vecinos ni agrandar la fila. */
async function comprobarEliminar(p) {
  const m = await p.evaluar(() =>
    [...document.querySelectorAll("[aria-label='Eliminar comentario']")].map((b) => {
      const r = b.getBoundingClientRect(), s = getComputedStyle(b, "::after");
      const arriba = r.top + parseFloat(s.top), abajo = r.bottom - parseFloat(s.bottom);
      return { ancho: r.width - parseFloat(s.left) - parseFloat(s.right), alto: abajo - arriba, arriba, abajo, icono: b.querySelector("svg").getBoundingClientRect().width };
    })
  );
  p.comprobar(m.length > 2 && m.every((b) => b.ancho >= 44 && b.alto >= 44 && b.icono === 14), `eliminar ${JSON.stringify(m[0])}`);
  p.comprobar(m.every((b, i) => !i || b.arriba >= m[i - 1].abajo), "las zonas de eliminar se enciman");
}

const ventanas = (p) => p.evaluar(() => document.querySelectorAll("[aria-modal=true]").length);
const pedirBorrar = async (p) => {
  await p.evaluar(() => document.querySelector("[aria-label='Eliminar comentario']").click());
  await p.espera(250);
};

/** Confirmación: se cancela de tres formas sin borrar ni cerrar lo de abajo, y borra una sola vez. */
async function comprobarConfirmacion(p) {
  const base = await ventanas(p);
  borrados = 0;
  const ultima = (s) => p.evaluar((x) => [...document.querySelectorAll("[aria-modal=true]")].at(-1).querySelector(x).click(), s);
  for (const [nombre, cerrar] of [["Escape", () => p.tecla("Escape")], ["el fondo", () => p.evaluar(() => [...document.querySelectorAll("[aria-modal=true]")].at(-1).parentElement.click())], ["la X", () => ultima("[aria-label=Cerrar]")], ["«Cancelar»", () => ultima(".btn-outline-secondary")]]) {
    await pedirBorrar(p);
    p.comprobar((await ventanas(p)) === base + 1, "no pide confirmación");
    await cerrar();
    await p.espera(300);
    p.comprobar((await ventanas(p)) === base && borrados === 0, `cancelar con ${nombre}: ventanas ${await ventanas(p)}, borrados ${borrados}`);
  }
  await pedirBorrar(p);
  await p.revisar("confirmar");
  const antes = await p.evaluar(() => document.querySelectorAll("[aria-label='Eliminar comentario']").length);
  await ultima(".btn-danger");
  await p.espera(100);
  await p.evaluar(() => [...document.querySelectorAll("[aria-modal=true]")].at(-1).parentElement.click());
  p.comprobar((await ventanas(p)) === base + 1, "se puede cerrar mientras elimina");
  await p.espera(1500);
  const despues = await p.evaluar(() => document.querySelectorAll("[aria-label='Eliminar comentario']").length);
  p.comprobar(borrados === 1 && despues === antes - 1 && (await ventanas(p)) === base, `tras confirmar: ${borrados} peticiones, ${antes}→${despues}`);
}

let borrados = 0;
let intentos = 0;

export default {
  ruta: "/inicio",
  sesion: yo,
  api: {
    "GET /api/posteos": { datos: [mio, posteo(2, { _idUsuario: usuario(5) })], paginacion: { total: 2, next: null } },
    "GET /api/posteos/post/:id": { datos: { posteo: mio, isFollowing: false, isFavorito: false } },
    "GET /api/comentarios/:id/comentarios": lista(14),
    "POST /api/comentarios/:id/comentarios": { datos: { comentario: { _id: "nuevo", createdAt: "2026-12-16T18:00:00Z" } } },
    "DELETE /api/comentarios/:id": () => (borrados++, { datos: {}, retraso: 700 }),
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "GET /api/usuarios/:url": { datos: { usuario: { ...yo, totalPosteos: 20, totalSeguidores: 15, totalSeguidos: 0, isFollowing: false } } },
    "GET /api/posteos/usuario/:id": posteosPaginados(20),
  },
  casos: {
    modal: {
      async pasos(p) {
        await abrirModal(p);
        await p.espera(600);
        await p.revisar("lista");
        await comprobarEliminar(p);
        await comprobarSelector(p);
        p.comprobar(await modal(p), "Escape en el selector cerró también los comentarios");
        await tocar(p, EMOJI);
        await p.espera(200);
        await p.evaluar((s) => document.querySelectorAll(`${s} [aria-label^='Emoji']`)[0].click(), SELECTOR);
        await p.espera(200);
        p.comprobar((await p.evaluar(() => document.querySelector("textarea").value)) === "😍", "no inserta el emoji");
        await p.clic("Enviar comentario");
        await p.espera(900);
        p.comprobar(await p.evaluar(() => [...document.querySelectorAll("[role=dialog] p")].at(-1).innerText === "😍"), "el comentario nuevo no queda al final");
        if (await hay(p, SELECTOR)) await p.tecla("Escape");
        await comprobarConfirmacion(p);
        for (const [nombre, cerrar] of [["Escape", () => p.tecla("Escape")], ["el fondo", () => p.evaluar(() => document.querySelector("[aria-modal=true]").parentElement.click())], ["la X", () => p.clic("Cerrar")]]) {
          if (!(await modal(p))) await abrirModal(p);
          await p.espera(300);
          p.comprobar((await modal(p)) && (await p.evaluar(() => document.body.style.overflow)) === "hidden", `antes de ${nombre}: cerrado o con el fondo suelto`);
          await cerrar();
          await p.espera(300);
          p.comprobar(!(await modal(p)) && (await p.evaluar(() => document.body.style.overflow)) !== "hidden", `no cierra bien con ${nombre}`);
        }
      },
    },
    detalle: {
      ruta: "/posteo/p0",
      async pasos(p) {
        await p.evaluar(() => document.querySelector("[data-abre-emojis]").scrollIntoView({ block: "center" }));
        await p.espera(400);
        await comprobarEliminar(p);
        await comprobarSelector(p);
        await comprobarConfirmacion(p);
        p.comprobar((await p.evaluar(() => document.body.style.overflow)) !== "hidden", "la página queda sin desplazamiento");
      },
    },
    foto: {
      ruta: "/ana-lopez",
      async pasos(p) {
        await p.evaluar(() => document.querySelector("button[class*=celda_publicacion]").click());
        await p.espera(900);
        await comprobarEliminar(p);
        await comprobarSelector(p);
        p.comprobar(await hay(p, "[aria-label='Me gusta']"), "Escape en el selector cerró también la foto");
        await comprobarConfirmacion(p);
        p.comprobar(await hay(p, "[aria-label='Me gusta']"), "la confirmación cerró también la foto");
      },
    },
    vacio: {
      anchos: [360],
      api: { "GET /api/comentarios/:id/comentarios": lista(0) },
      async pasos(p) {
        await abrirModal(p);
        await p.espera(500);
        p.comprobar(await p.hayTexto("No hay comentarios aún"), "sin estado vacío");
        await p.revisar("vacio");
      },
    },
    error: {
      anchos: [360],
      api: { "GET /api/comentarios/:id/comentarios": () => (intentos++ ? lista(3) : { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } }) },
      async pasos(p) {
        intentos = 0;
        await abrirModal(p);
        await p.espera(600);
        p.comprobar((await p.hayTexto("Reintentar")) && !(await p.hayTexto("No hay comentarios aún")), "el error se ve como lista vacía");
        await p.revisar("error");
        await p.clic("Reintentar");
        await p.espera(500);
        p.comprobar(await p.hayTexto("Comentario 1"), "«Reintentar» no carga la lista");
      },
    },
  },
};
