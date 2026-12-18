// /inicio con las pestañas «Todos / Siguiendo» (Fase 2 del feed «Siguiendo»).
import { posteo, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const sugerencias = usuarios(4).map((u, i) => ({ ...u, isFollowing: false, teSigue: i === 0, enComun: i }));

// Peticiones del feed recibidas, para comprobar que «Siguiendo» conserva el filtro
let pedidas = [];

/** Feed paginado como el backend: `next` conserva `siguiendo`. */
const feed = ({ total = 20, totalSiguiendo = 20, porPagina = 12 } = {}) => ({ url, query }) => {
  pedidas.push(url.search);
  const siguiendo = query.get("siguiendo") === "true";
  const n = siguiendo ? totalSiguiendo : total;
  const pagina = Number(query.get("page") ?? 1);
  const inicio = (pagina - 1) * porPagina;
  const datos = Array.from({ length: Math.max(0, Math.min(porPagina, n - inicio)) }, (_, i) =>
    posteo(inicio + i, {
      _id: `${siguiendo ? "s" : "t"}${inicio + i}`,
      _idUsuario: usuario(((inicio + i) % 3) + 1),
      isFollowing: siguiendo,
      texto: `${siguiendo ? "Seguida" : "Todos"} ${inicio + i}`,
    })
  );
  const next =
    inicio + porPagina < n
      ? `${url.origin}${url.pathname}?page=${pagina + 1}&limite=${porPagina}${siguiendo ? "&siguiendo=true" : ""}`
      : null;
  return { datos, paginacion: { total: n, next } };
};

const perfil = (totalSeguidos) => ({
  datos: { usuario: { ...yo, totalPosteos: 0, totalSeguidores: 0, totalSeguidos, isFollowing: false } },
});

// Por `role`: «Siguiendo» también es el texto de los FollowButton de la barra lateral
const pulsarPestana = (p, texto) =>
  p.evaluar((t) => [...document.querySelectorAll("[role=tab]")].find((b) => b.innerText.trim() === t).click(), texto);

const pestanas = (p) =>
  p.evaluar(() =>
    [...document.querySelectorAll("[role=tab]")].map((t) => ({
      texto: t.innerText,
      sel: t.getAttribute("aria-selected"),
      h: Math.round(t.getBoundingClientRect().height),
    }))
  );

export default {
  ruta: "/inicio",
  sesion: yo,
  api: {
    "GET /api/posteos": feed(),
    "GET /api/usuarios/:url": perfil(3),
    "GET /api/followers/sugerencias": { datos: { sugerencias } },
    "POST /api/followers/follow/:id": { datos: {}, retraso: 200 },
    "DELETE /api/followers/unfollow/:id": { datos: {}, retraso: 200 },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
  },
  casos: {
    pestanas: {
      async pasos(p) {
        const t = await pestanas(p);
        p.comprobar(t.length === 2 && t[0].sel === "true" && t[1].sel === "false", `pestañas al entrar: ${JSON.stringify(t)}`);
        p.comprobar(t.every((x) => x.h >= 44), `alto de las pestañas: ${t.map((x) => x.h)}`);
        p.comprobar(await p.hayTexto("A quién seguir"), "«Todos» perdió «A quién seguir»");
        p.comprobar(await p.hayTexto("Todos 0"), "«Todos» no muestra el feed general");
        await p.revisar("todos");

        pedidas = [];
        await pulsarPestana(p, "Siguiendo");
        await p.espera(800);
        const t2 = await pestanas(p);
        p.comprobar(t2[1].sel === "true", "«Siguiendo» no quedó seleccionada");
        p.comprobar((await p.evaluar(() => location.search)) === "?vista=siguiendo", "la URL no lleva ?vista=siguiendo");
        p.comprobar(pedidas[0]?.includes("siguiendo=true"), `primera petición: ${pedidas[0]}`);
        p.comprobar(await p.hayTexto("Seguida 0"), "no se muestra el feed de seguidos");
        p.comprobar(!(await p.hayTexto("A quién seguir")), "«A quién seguir» sale a mitad de «Siguiendo»");
        p.comprobar(!(await p.hayTexto("Todos 0")), "quedaron posteos de «Todos»");
        await p.revisar("siguiendo");

        await p.bajar();
        p.comprobar(await p.hayTexto("No hay más publicaciones"), "no se cargaron las dos páginas");
        p.comprobar(pedidas.length === 2 && pedidas[1].includes("page=2") && pedidas[1].includes("siguiendo=true"), `páginas: ${pedidas}`);
        // La barra queda pegada bajo el encabezado al bajar
        const barra = await p.evaluar(() => Math.round(document.querySelector("[role=tablist]").getBoundingClientRect().top));
        p.comprobar(barra === 56, `la barra de pestañas no queda fija bajo el encabezado (top ${barra})`);
        await p.revisar("siguiendo-final");

        await pulsarPestana(p, "Todos");
        await p.espera(800);
        p.comprobar((await p.evaluar(() => location.search)) === "", "«Todos» no limpió la URL");
        p.comprobar(await p.hayTexto("Todos 0"), "al volver a «Todos» no recarga el feed general");
      },
    },
    "siguiendo-directo": {
      ruta: "/inicio?vista=siguiendo",
      anchos: [360, 1280],
      async pasos(p) {
        const t = await pestanas(p);
        p.comprobar(t[1].sel === "true", "?vista=siguiendo no abre la pestaña");
        p.comprobar(await p.hayTexto("Seguida 0"), "no carga el feed de seguidos");
        // Dejar de seguir desde aquí no quita la tarjeta (se queda hasta recargar)
        await p.evaluar(() => document.querySelector("[aria-label='Opciones de la publicación']").click());
        await p.espera(400);
        await p.revisar("opciones");
      },
    },
    "vacio-sin-seguidos": {
      ruta: "/inicio?vista=siguiendo",
      api: { "GET /api/posteos": feed({ totalSiguiendo: 0 }), "GET /api/usuarios/:url": perfil(0) },
      async pasos(p) {
        p.comprobar(await p.hayTexto("Aún no sigues a nadie"), "no explica que no sigue a nadie");
        p.comprobar(await p.hayTexto("A quién seguir"), "faltan las sugerencias en el estado vacío");
        p.comprobar(!(await p.hayTexto("Ver sus publicaciones")), "ofrece recargar sin haber seguido a nadie");
        await p.revisar("vacio");
        pedidas = [];
        await p.evaluar(() => [...document.querySelectorAll("section button")].find((b) => b.innerText.trim() === "Seguir").click());
        await p.espera(600);
        p.comprobar(await p.hayTexto("Ver sus publicaciones"), "tras seguir a alguien no ofrece ver sus publicaciones");
        await p.revisar("tras-seguir");
        await p.clic("Ver sus publicaciones");
        await p.espera(800);
        p.comprobar(pedidas.some((q) => q.includes("siguiendo=true")), "«Ver sus publicaciones» no recarga el feed");
      },
    },
    "vacio-con-seguidos": {
      ruta: "/inicio?vista=siguiendo",
      anchos: [360, 1280],
      api: { "GET /api/posteos": feed({ totalSiguiendo: 0 }), "GET /api/usuarios/:url": perfil(4) },
      async pasos(p) {
        p.comprobar(await p.hayTexto("Todavía no hay publicaciones"), "no distingue «sigue a alguien sin posteos»");
        p.comprobar(!(await p.hayTexto("Aún no sigues a nadie")), "dice que no sigue a nadie");
      },
    },
    "vacio-perfil-falla": {
      ruta: "/inicio?vista=siguiendo",
      anchos: [360],
      api: {
        "GET /api/posteos": feed({ totalSiguiendo: 0 }),
        "GET /api/usuarios/:url": { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } },
      },
      async pasos(p) {
        p.comprobar(await p.hayTexto("No hay publicaciones para mostrar"), "sin el perfil no muestra el texto neutro");
      },
    },
  },
};
