// Tarjetas de publicación (PosteoCard) en /inicio y en el detalle: autor, «Me gusta», comentarios y opciones.
import { posteo, usuario, usuarios } from "./datos.mjs";

const ubicacion = { ciudad: "Apizaco", estado: "Tlaxcala", pais: "México", localidadNombre: "Santa María Texcalac" };
const conColonia = { ...ubicacion, asentamiento: "a1", asentamientoNombre: "Quinta Sección Colonia Agrícola de Dolores" };
const fundador = { insignias: [{ tipo: "fundador", otorgadaAt: "2026-12-14T06:00:00Z" }] };
const FEED = [
  posteo(0, { _idUsuario: usuario(4, fundador), ubicacion, totalComentarios: 1234, likesCount: 1234 }), // nombre largo, con insignia y «Seguir»
  posteo(1, { _idUsuario: usuario(3), ubicacion: conColonia, hasLiked: true, isFollowing: true, likesCount: 1, totalComentarios: 1 }),
  posteo(2, { _idUsuario: usuario(2), likesCount: 0, comentariosActivos: false }),
  posteo(3, { _idUsuario: usuario(5), texto: "" }),
];
const comentario = (i) => ({ _id: `c${i}`, texto: `Comentario ${i}`, createdAt: "2026-12-10T18:00:00Z", autorId: usuario(i) });

let likes = 0;

const tarjeta = (p, n) =>
  p.evaluar((i) => {
    const c = document.querySelectorAll(".card")[i];
    const caja = (e) => {
      const r = e.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top + r.height / 2), izq: Math.round(r.left), der: Math.round(r.right) };
    };
    const [autor, url] = [...c.querySelectorAll(".card-header a")].slice(1);
    const [corazon, cuenta, comentarios] = c.querySelectorAll(".card-body button");
    return {
      autor: autor.innerText,
      url: url.innerText,
      debajo: url.getBoundingClientRect().top >= autor.getBoundingClientRect().bottom - 2,
      peso: getComputedStyle(autor).fontWeight,
      ajuste: getComputedStyle(c.querySelector(".card-header img")).objectFit,
      fondos: [".card-header", ".card-body"].map((s) => getComputedStyle(c.querySelector(s)).backgroundColor).map((f) => (f === "rgba(0, 0, 0, 0)" ? getComputedStyle(c).backgroundColor : f)),
      opciones: caja(c.querySelector("[aria-label='Opciones de la publicación']")),
      controles: [corazon, cuenta, comentarios].map(caja),
      color: getComputedStyle(corazon).color,
      relleno: getComputedStyle(corazon.querySelector("svg") ?? corazon).fill,
      pulsado: corazon.getAttribute("aria-pressed"),
      textos: [cuenta.innerText, comentarios.innerText],
      desactivados: [corazon.disabled, cuenta.disabled, comentarios.disabled],
      parrafos: c.querySelectorAll(".card-body p").length,
      ancho: caja(c),
    };
  }, n);

async function comprobarTarjeta(p, t) {
  p.comprobar(t.url.startsWith("@") && t.debajo && Number(t.peso) >= 600, `autor: ${t.autor} / ${t.url}`);
  p.comprobar(t.ajuste === "cover", "el avatar se deforma");
  p.comprobar(t.fondos.every((f) => f === "rgb(255, 255, 255)"), `fondos ${t.fondos}`);
  p.comprobar(t.opciones.w === 44 && t.opciones.h === 44, `opciones de ${t.opciones.w}×${t.opciones.h}`);
  p.comprobar(t.controles.every((c) => c.h >= 44) && new Set(t.controles.map((c) => c.y)).size === 1, `controles ${JSON.stringify(t.controles)}`);
  p.comprobar(t.controles.at(-1).der <= t.ancho.der, "los controles se salen de la tarjeta");
}

export default {
  ruta: "/inicio",
  sesion: usuario(0),
  api: {
    "GET /api/posteos": { datos: FEED, paginacion: { total: FEED.length, next: null } },
    "GET /api/posteos/post/:id": { datos: { posteo: FEED[0], isFollowing: false, isFavorito: false } },
    "GET /api/comentarios/:id/comentarios": { datos: [1, 2, 3].map(comentario), paginacion: { total: 3 } },
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "GET /api/likes/:id/likes/usuarios": { datos: { likes_usuarios_posteo: [{ _id: "l1", _idUsuario: usuario(3) }] } },
    "POST /api/likes/:id/like": () => (likes++, { datos: {}, retraso: 400 }),
  },
  casos: {
    feed: {
      async pasos(p) {
        for (let i = 0; i < FEED.length; i++) await comprobarTarjeta(p, await tarjeta(p, i));
        const [larga, gustada, sinNada, sinTexto] = await Promise.all([0, 1, 2, 3].map((i) => tarjeta(p, i)));
        p.comprobar(larga.autor.includes("María Guadalupe"), `nombre ${larga.autor}`);
        p.comprobar(gustada.color === "rgb(220, 53, 69)" && gustada.relleno === gustada.color && gustada.pulsado === "true", `corazón activo ${gustada.color}`);
        p.comprobar(gustada.textos[1] === "1 comentario", gustada.textos[1]);
        p.comprobar(larga.color !== gustada.color, "el corazón sin like se ve activo");
        p.comprobar(sinNada.desactivados.join() === "false,true,true", `con 0 likes y sin comentarios: ${sinNada.desactivados}`);
        p.comprobar(sinTexto.parrafos === 1, "sin texto deja el autor suelto");
        for (const i of [0, 1, 2]) {
          await p.evaluar((n) => document.querySelectorAll(".card-body")[n].scrollIntoView({ block: "center", behavior: "instant" }), i);
          await p.espera(300);
          await p.revisar(`tarjeta-${i + 1}`);
        }
      },
    },
    acciones: {
      anchos: [360, 1280],
      async pasos(p) {
        likes = 0;
        const pulsar = (n, b) => p.evaluar((i, j) => document.querySelectorAll(".card-body")[i].querySelectorAll("button")[j].click(), n, b);
        await pulsar(2, 0);
        await p.espera(100);
        p.comprobar((await tarjeta(p, 2)).desactivados[0], "admite un segundo toque mientras guarda");
        p.comprobar((await tarjeta(p, 2)).textos[0] === "0 Me gusta", "el contador desaparece mientras guarda");
        await p.espera(700);
        const t = await tarjeta(p, 2);
        p.comprobar(likes === 1 && t.pulsado === "true" && t.textos[0] === "1 Me gusta" && !t.desactivados[1], `tras dar like: ${JSON.stringify(t.textos)}`);
        await pulsar(0, 1);
        await p.espera(400);
        p.comprobar(await p.hayTexto("Personas a las que les gustó"), "el contador no abre la lista");
        await p.tecla("Escape");
        await p.espera(200);
        await pulsar(0, 2);
        await p.espera(500);
        p.comprobar(await p.hayTexto("Comentario 1"), "no abre los comentarios");
      },
    },
    detalle: {
      ruta: "/posteo/p0",
      async pasos(p) {
        await comprobarTarjeta(p, await tarjeta(p, 0));
        await p.evaluar(() => document.querySelectorAll(".card-body button")[2].click());
        await p.espera(1000);
        p.comprobar((await p.evaluar(() => scrollY)) > 100, "«comentarios» no baja hasta ellos");
        await p.revisar("comentarios");
      },
    },
    "detalle-publico": {
      ruta: "/posteo/p0",
      sesion: null,
      anchos: [360, 1280],
      async pasos(p) {
        const t = await tarjeta(p, 0);
        await comprobarTarjeta(p, t);
        p.comprobar(t.desactivados.every(Boolean), "sin sesión deja interactuar");
        await p.bajar();
        const tapado = await p.evaluar(() => {
          const r = [...document.querySelectorAll(".card-body p")].at(-1).getBoundingClientRect();
          return !document.elementFromPoint(r.left + 5, r.bottom - 4)?.closest(".card-body");
        });
        p.comprobar(!tapado, "la invitación a iniciar sesión tapa el final de la tarjeta");
        await p.revisar("pie");
      },
    },
  },
};
