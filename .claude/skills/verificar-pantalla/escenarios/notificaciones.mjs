// /notificaciones: filtros, leídas y no leídas, menú ⋮, acciones masivas, errores y vacío.
import { usuario } from "./datos.mjs";

const HORA = 3_600_000;
const notificacion = (i, cambios = {}) => ({
  _id: `n${i}`,
  tipo: "follow",
  mensaje: "comenzó a seguirte",
  createdAt: new Date(Date.now() - i * 20 * HORA).toISOString(),
  notificacion_leida: i % 2 === 1,
  emisor: usuario(i + 1),
  ...cambios,
});
const sistema = (tipo, mensaje) => ({ tipo, mensaje, emisor: undefined, referencia: null });
const LISTA = [
  notificacion(0, { tipo: "like", mensaje: "y 4 personas más dieron me gusta a tu publicación", referencia: { _id: "p1" } }),
  notificacion(1),
  notificacion(2, sistema("seguridad", "Nuevo inicio de sesión en Chrome en Windows.")),
  notificacion(3, { tipo: "comentario", mensaje: "comentó tu publicación", referencia: null }),
  notificacion(4, sistema("posteo_eliminado_moderacion", "Tu publicación fue eliminada por incumplir las normas de la comunidad.")),
  notificacion(5),
  notificacion(6),
];
const pagina = (datos) => ({ datos, paginacion: { total: datos.length, page: 1, totalPages: 1 } });
const FALLO = { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } };

const tarjetas = (p) => p.evaluar(() => document.querySelectorAll(".list-group-item").length);
const menuAbierto = (p) => p.evaluar(() => Boolean(document.querySelector("[aria-label='Opciones de notificación'][aria-expanded=true]")));
/** Abre el menú ⋮ de la tarjeta n. */
const abrirMenu = async (p, n) => {
  await p.evaluar((i) => document.querySelectorAll("[aria-label='Opciones de notificación']")[i].click(), n);
  await p.espera(200);
};

let intentos = 0;
let eventosPedidos = [];
const RESUMEN = "Este fin en Tlaxcala: 8 eventos\n• Feria del pan, en Apizaco: viernes 7:00 p. m. y otro día\n• Recorrido nocturno por las haciendas pulqueras, en Huamantla: sábado 8:30 p. m.\nY 6 más";

export default {
  ruta: "/notificaciones",
  sesion: usuario(0),
  api: {
    "GET /api/notificaciones": ({ query }) => {
      const tipo = query.get("tipo");
      return { ...pagina(tipo ? LISTA.filter((n) => n.tipo === tipo) : LISTA), retraso: 200 };
    },
    "GET /api/notificaciones/nuevas-notificaciones": { datos: { totalNoLeidas: 4 } },
    "PATCH /api/notificaciones/marcar-todas-leidas": { datos: {} },
    "DELETE /api/notificaciones/eliminar-notificacion/:id": { datos: {}, retraso: 300 },
    "DELETE /api/notificaciones": { datos: {} },
  },
  casos: {
    lista: {
      async pasos(p) {
        const e = await p.evaluar(() => {
          const fondo = (x) => getComputedStyle(x).backgroundColor;
          const items = [...document.querySelectorAll(".list-group-item")];
          const ojo = document.querySelector("[aria-label='Opciones de notificación']").getBoundingClientRect();
          return {
            activo: fondo(document.querySelector("[aria-pressed=true]")),
            fondos: items.map(fondo),
            rojos: document.querySelectorAll("main :is(.badge, .btn-outline-danger, .btn-dark)").length,
            avatar: getComputedStyle(document.querySelector(".list-group-item img")).objectFit,
            opciones: [ojo.width, ojo.height].join(),
            alto: document.querySelector("main > header").getBoundingClientRect().height,
          };
        });
        p.comprobar(e.activo === "rgb(235, 202, 154)", `filtro activo ${e.activo}`);
        p.comprobar(e.fondos[0] !== e.fondos[1] && e.fondos[1] === "rgb(255, 255, 255)", `fondos ${e.fondos.slice(0, 2)}`);
        p.comprobar(e.rojos === 0, `quedan ${e.rojos} elementos en rojo o negro`);
        p.comprobar(e.avatar === "cover", "el avatar se deforma");
        p.comprobar(e.opciones === "44,44", `botón de opciones ${e.opciones}`);
        p.comprobar(await p.hayTexto("Hernández Cuahutencos"), "falta el apellido");

        await abrirMenu(p, 0);
        p.comprobar(await menuAbierto(p), "no abre el menú");
        await p.revisar("menu");
        await p.tecla("Escape");
        p.comprobar(!(await menuAbierto(p)), "Escape no cierra el menú");
        await abrirMenu(p, 1);
        await p.evaluar(() => document.querySelector("h1").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
        await p.espera(200);
        p.comprobar(!(await menuAbierto(p)), "tocar fuera no cierra el menú");

        await p.bajar();
        await abrirMenu(p, 6);
        const libre = await p.evaluar(() => {
          const r = [...document.querySelectorAll(".list-group-item button")].find((b) => b.innerText.trim() === "Eliminar").getBoundingClientRect();
          return document.elementFromPoint(r.left + r.width / 2, r.bottom - 4)?.closest("button")?.innerText.trim() === "Eliminar";
        });
        p.comprobar(libre, "el menú principal tapa «Eliminar» de la última");
        await p.revisar("final");
        await p.evaluar(() => [...document.querySelectorAll(".list-group-item button")].find((b) => b.innerText.trim() === "Eliminar").click());
        await p.espera(700);
        p.comprobar((await tarjetas(p)) === 6, "no quitó la tarjeta");
        p.comprobar(await p.hayTexto("Notificación eliminada"), "no confirma que se eliminó");
      },
    },
    acciones: {
      anchos: [360, 1280],
      async pasos(p) {
        await p.clic("Marcar todas como leídas");
        const bloqueado = await p.evaluar(() => [...document.querySelectorAll("button")].find((b) => b.innerText.includes("Marcar todas")).disabled);
        p.comprobar(bloqueado, "«Marcar todas» sigue activo");
        p.comprobar(!(await p.evaluar(() => document.querySelector("main").innerText.includes("No leída"))), "quedan puntos de no leída");
        await p.clic("Eliminar todas");
        p.comprobar((await tarjetas(p)) === 7, "eliminó sin confirmar");
        await p.revisar("confirmar");
        await p.clic("Sí, eliminar");
        p.comprobar(await p.hayTexto("Aún no tienes notificaciones."), "no muestra el vacío");
        p.comprobar(!(await p.hayTexto("Eliminar todas")), "la barra sigue visible sin notificaciones");
        await p.revisar("vacia");
      },
    },
    // Marcar como leída una que ya no existe (404): se quita sin mostrar error
    leidaInexistente: {
      anchos: [360],
      api: { "PATCH /api/notificaciones/marcar-notificacion-leida/:id": { estado: 404, error: { code: "NOT_FOUND", status: 404 } } },
      async pasos(p) {
        await p.evaluar(() =>
          [...document.querySelectorAll(".list-group-item")].find((x) => x.innerText.includes("fue eliminada por incumplir")).querySelector("button, [role=button]")?.click()
          ?? [...document.querySelectorAll(".list-group-item")].find((x) => x.innerText.includes("fue eliminada por incumplir")).click());
        await p.espera(600);
        p.comprobar((await tarjetas(p)) === 6, "la notificación inexistente sigue en la lista");
        p.comprobar(!(await p.hayTexto("fue eliminada por incumplir")), "sigue visible la notificación inexistente");
        p.comprobar(!(await p.evaluar(() => Boolean(document.querySelector(".alert-danger, [role=alert]")))), "muestra un error por un 404");
        await p.revisar("tras-404");
      },
    },
    filtros: {
      anchos: [360, 1280],
      async pasos(p) {
        await p.clic("Comentarios");
        await p.espera(400);
        p.comprobar((await tarjetas(p)) === 1, "el filtro no se aplicó");
        // Al volver a «Todas» el encabezado no debe desaparecer mientras carga
        await p.evaluar(() => [...document.querySelectorAll("[aria-pressed]")][0].click());
        await p.espera(60);
        p.comprobar(await p.evaluar(() => Boolean(document.querySelector("main h1"))), "el encabezado desaparece al volver a «Todas»");
        await p.espera(600);
        p.comprobar((await tarjetas(p)) === 7, "no volvieron todas");
      },
    },
    "error-carga": {
      anchos: [360],
      api: { "GET /api/notificaciones": () => (intentos++ ? pagina(LISTA) : FALLO) },
      async pasos(p) {
        p.comprobar(!(await p.hayTexto("Aún no tienes notificaciones")), "el error parece una lista vacía");
        await p.clic("Reintentar");
        await p.espera(400);
        p.comprobar((await tarjetas(p)) === 7, "«Reintentar» no cargó la lista");
      },
    },
    // El resumen trae un renglón por evento, y al abrirlo la lista sabe de dónde viene
    resumen: {
      sesion: { ...usuario(0), insignias: [{ tipo: "fundador", otorgadaAt: "2026-12-14T18:00:00Z" }] },
      api: {
        "GET /api/notificaciones": pagina([
          notificacion(0, { ...sistema("resumen_semanal", RESUMEN), referencia: undefined, enlace: "/explorar?cuando=fin&origen=resumen" }),
        ]),
        "PATCH /api/notificaciones/marcar-notificacion-leida/:id": { datos: {} },
        "GET /api/eventos": ({ query }) => {
          eventosPedidos.push(`${query.get("cuando")}/${query.get("origen")}`);
          return { datos: [] };
        },
      },
      async pasos(p) {
        eventosPedidos = [];
        const visible = await p.evaluar(() => document.querySelector(".list-group-item > button").innerText);
        p.comprobar(visible.includes(RESUMEN), `el resumen perdió sus renglones: ${JSON.stringify(visible)}`);
        await p.evaluar(() => document.querySelector(".list-group-item > button").click());
        await p.espera(900);
        p.comprobar(eventosPedidos.join() === "fin/resumen", `no manda el origen: ${eventosPedidos}`);
      },
    },
    // Avisos de Explorar: de sistema, sin emisor ni referencia, y se abren con `enlace`
    explorar: {
      api: {
        "GET /api/notificaciones": pagina([
          notificacion(0, { ...sistema("evento_recordatorio", "Mañana a las 11:00 a. m.: «Feria del pan», en Explanada."), referencia: undefined, enlace: "/explorar/evento/66a1f0c2b3d4e5f601234567" }),
          notificacion(1, { ...sistema("evento_cambio", "Se canceló «Feria del pan»: Por lluvia"), referencia: undefined, enlace: "https://evil.example/explorar" }),
          notificacion(2, { ...sistema("resumen_semanal", RESUMEN), referencia: undefined, enlace: "/explorar?cuando=fin&origen=resumen" }),
        ]),
        "PATCH /api/notificaciones/marcar-notificacion-leida/:id": { datos: {} },
      },
      async pasos(p) {
        p.comprobar((await p.evaluar(() => document.querySelectorAll(".list-group-item img").length)) === 0, "un aviso de sistema muestra avatar");
        const abrir = (n) => p.evaluar((i) => document.querySelectorAll(".list-group-item > button")[i].click(), n);
        await abrir(1);
        await p.espera(400);
        p.comprobar((await p.evaluar(() => location.pathname)) === "/notificaciones", "navega con un enlace externo");
        await abrir(0);
        await p.espera(900);
        const ruta = await p.evaluar(() => location.pathname);
        p.comprobar(ruta === "/explorar/evento/66a1f0c2b3d4e5f601234567", `no abre el evento: ${ruta}`);
      },
    },
    "error-eliminar": {
      anchos: [360],
      api: { "DELETE /api/notificaciones/eliminar-notificacion/:id": FALLO },
      async pasos(p) {
        await abrirMenu(p, 0);
        await p.evaluar(() => [...document.querySelectorAll(".list-group-item button")].find((b) => b.innerText.trim() === "Eliminar").click());
        await p.espera(700);
        p.comprobar((await tarjetas(p)) === 7, "quitó la tarjeta aunque falló");
        p.comprobar(!(await p.hayTexto("Notificación eliminada")), "dice que se eliminó aunque falló");
        await p.revisar("aviso");
      },
    },
  },
};
