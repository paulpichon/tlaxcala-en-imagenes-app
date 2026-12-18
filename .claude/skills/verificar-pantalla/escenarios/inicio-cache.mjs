// /inicio: volver de una publicación (o de la otra pestaña) al mismo punto del scroll (`src/lib/cacheFeed.ts`).
import { posteo, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });

// Peticiones del feed recibidas: al restaurar no debe haber ninguna
let pedidas = [];

const feed = ({ total = 20, porPagina = 12 } = {}) => ({ url, query }) => {
  pedidas.push(url.search);
  const siguiendo = query.get("siguiendo") === "true";
  const pagina = Number(query.get("page") ?? 1);
  const inicio = (pagina - 1) * porPagina;
  const datos = Array.from({ length: Math.max(0, Math.min(porPagina, total - inicio)) }, (_, i) =>
    posteo(inicio + i, {
      _id: `${siguiendo ? "s" : "t"}${inicio + i}`,
      _idUsuario: usuario(((inicio + i) % 3) + 1),
      isFollowing: siguiendo,
      texto: `${siguiendo ? "Seguida" : "Todos"} ${inicio + i}`,
    })
  );
  const next =
    inicio + porPagina < total
      ? `${url.origin}${url.pathname}?page=${pagina + 1}&limite=${porPagina}${siguiendo ? "&siguiendo=true" : ""}`
      : null;
  return { datos, paginacion: { total, next } };
};

const llevarATarjeta = async (p, i) => {
  await p.evaluar((n) => document.querySelectorAll(".card")[n].scrollIntoView({ block: "start", behavior: "instant" }), i);
  await p.espera(400);
  return p.evaluar(() => Math.round(scrollY));
};

const abrirPosteo = async (p, id) => {
  await p.evaluar((x) => document.querySelector(`a[href="/posteo/${x}"]`).click(), id);
  await p.espera(1500);
  p.comprobar((await p.evaluar(() => location.pathname)) === `/posteo/${id}`, `no abrió /posteo/${id}`);
};

const atras = async (p) => {
  await p.evaluar(() => history.back());
  await p.espera(1500);
};

const pulsarPestana = (p, texto) =>
  p.evaluar((t) => [...document.querySelectorAll("[role=tab]")].find((b) => b.innerText.trim() === t).click(), texto);

const tarjeta = (p, id) =>
  p.evaluar((x) => {
    const enlace = document.querySelector(`a[href="/posteo/${x}"]`);
    const corazon = enlace?.closest(".card")?.querySelector(".card-body button");
    return corazon && { pulsado: corazon.getAttribute("aria-pressed"), texto: corazon.parentElement.innerText };
  }, id);

export default {
  ruta: "/inicio",
  sesion: yo,
  anchos: [390, 1280],
  api: {
    "GET /api/posteos": feed(),
    "GET /api/posteos/post/:id": ({ params }) => ({
      datos: { posteo: posteo(1, { _id: params.id, _idUsuario: usuario(2), texto: `Detalle ${params.id}` }), isFollowing: false, isFavorito: false },
    }),
    "POST /api/likes/:id/like": { datos: {}, retraso: 200 },
    "GET /api/comentarios/:id/comentarios": { datos: [], paginacion: { total: 0 } },
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
  },
  casos: {
    volver: {
      async pasos(p) {
        await p.bajar();
        const y = await llevarATarjeta(p, 14);
        p.comprobar(y > 1000, `no se pudo bajar hasta la tarjeta 15 (${y})`);
        pedidas = [];
        await abrirPosteo(p, "t14");

        // «Me gusta» en el detalle: debe verse al volver
        await p.evaluar(() => document.querySelector(".card-body button").click());
        await p.espera(800);

        await atras(p);
        const y2 = await p.evaluar(() => Math.round(scrollY));
        p.comprobar(Math.abs(y2 - y) <= 4, `no volvió al mismo punto: antes ${y}, después ${y2}`);
        p.comprobar(pedidas.length === 0, `volvió a pedir el feed: ${pedidas}`);
        p.comprobar((await p.evaluar(() => document.querySelectorAll(".card").length)) === 20, "no restauró los 20 posteos");
        const t = await tarjeta(p, "t14");
        p.comprobar(t?.pulsado === "true" && t.texto.includes("4 Me gusta"), `el like del detalle no llegó al feed: ${JSON.stringify(t)}`);
        await p.revisar("tras-volver");
      },
    },
    pestanas: {
      async pasos(p) {
        await p.bajar();
        const y = await llevarATarjeta(p, 10);
        pedidas = [];
        await pulsarPestana(p, "Siguiendo");
        await p.espera(1000);
        p.comprobar((await p.evaluar(() => Math.round(scrollY))) === 0, "«Siguiendo» no empieza arriba");
        await llevarATarjeta(p, 3);
        await pulsarPestana(p, "Todos");
        await p.espera(1000);
        const y2 = await p.evaluar(() => Math.round(scrollY));
        p.comprobar(Math.abs(y2 - y) <= 4, `«Todos» no volvió a su punto: antes ${y}, después ${y2}`);
        p.comprobar(pedidas.every((q) => q.includes("siguiendo=true")), `«Todos» se volvió a pedir: ${pedidas}`);
      },
    },
    "enlace-inicio": {
      anchos: [390],
      async pasos(p) {
        await p.bajar();
        await llevarATarjeta(p, 14);
        await abrirPosteo(p, "t14");
        pedidas = [];
        // El menú lleva a /inicio con un enlace: se empieza de cero
        await p.evaluar(() => document.querySelector('a[href="/inicio"]').click());
        await p.espera(1500);
        p.comprobar((await p.evaluar(() => Math.round(scrollY))) === 0, "el enlace a /inicio no empieza arriba");
        p.comprobar(pedidas.length > 0, "el enlace a /inicio no volvió a pedir el feed");
      },
    },
    tope: {
      anchos: [390],
      api: { "GET /api/posteos": feed({ total: 130, porPagina: 15 }) },
      async pasos(p) {
        await p.bajar();
        await p.bajar();
        const n = await p.evaluar(() => document.querySelectorAll(".card").length);
        p.comprobar(n > 100, `solo cargó ${n} posteos`);
        await p.evaluar((i) => document.querySelectorAll('a[href^="/posteo/"]')[i].click(), n - 1);
        await p.espera(1500);
        pedidas = [];
        await atras(p);
        p.comprobar(pedidas.length > 0, "con más de 100 posteos restauró en lugar de empezar de cero");
        p.comprobar((await p.evaluar(() => document.querySelectorAll(".card").length)) <= 15, "quedaron más de una página");
      },
    },
  },
};
