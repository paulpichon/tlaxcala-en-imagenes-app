// Categoría «No es una imagen de Tlaxcala», nota del equipo de moderación en
// `posteo_eliminado_moderacion` y anclas de Términos que enlaza el correo.
import { posteo, usuario, usuarios } from "./datos.mjs";

const HORA = 3_600_000;
const BASE = "Tu publicacion fue eliminada por infringir nuestras normas de contenido";
// Nota de 500 caracteres con saltos de línea propios y una palabra muy larga
const NOTA = (
  "La foto muestra un paisaje de otro estado.\nEn TlaxApp solo se publican lugares de Tlaxcala.\n\n" +
  "Puedes volver a publicar una imagen tomada en el estado. " +
  "Supercalifragilisticoespialidosamente ".repeat(2) +
  "Gracias por entenderlo. ".repeat(40)
).slice(0, 500);

const sistema = (i, mensaje, leida) => ({
  _id: `n${i}`,
  tipo: "posteo_eliminado_moderacion",
  mensaje,
  createdAt: new Date(Date.now() - i * HORA).toISOString(),
  notificacion_leida: leida,
  emisor: undefined,
  referencia: null,
});
const LISTA = [
  sistema(0, `${BASE}: No es una imagen de Tlaxcala.\n\nDetalle del equipo de moderación: ${NOTA}`, false),
  sistema(1, `${BASE}.\n\nMotivo, según el equipo de moderación: ${NOTA}`, true),
  sistema(2, `${BASE}: Spam o publicidad no autorizada`, false),
  {
    _id: "n3", tipo: "follow", mensaje: "comenzó a seguirte", createdAt: new Date(Date.now() - 4 * HORA).toISOString(),
    notificacion_leida: false, emisor: usuario(1),
  },
];

let reportado = null;

export default {
  ruta: "/notificaciones",
  sesion: usuario(0),
  api: {
    "GET /api/notificaciones": { datos: LISTA, paginacion: { total: LISTA.length, page: 1, totalPages: 1 } },
    "GET /api/notificaciones/nuevas-notificaciones": { datos: { totalNoLeidas: 3 } },
    "GET /api/posteos": { datos: [posteo(1, { _idUsuario: usuario(3) }), posteo(2, { _idUsuario: usuario(5) })], paginacion: { total: 2, next: null } },
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "POST /api/reportes/:id": ({ body }) => ((reportado = body), { datos: { reporteId: "r1" } }),
  },
  casos: {
    notificaciones: {
      async pasos(p) {
        const m = await p.evaluar(() => {
          const items = [...document.querySelectorAll(".list-group-item")];
          const texto = (i) => items[i].querySelector(".text-break");
          return {
            ws: items.map((_, i) => getComputedStyle(texto(i)).whiteSpace),
            lineas: texto(0).innerText.split("\n").length,
            otro: texto(1).innerText,
            desborde: items.some((it) => it.scrollWidth > it.clientWidth + 1),
          };
        });
        p.comprobar(m.ws[0] === "pre-line" && m.ws[1] === "pre-line", `sistema sin pre-line: ${m.ws}`);
        p.comprobar(m.ws[3] !== "pre-line", "pre-line también en un follow");
        p.comprobar(m.lineas >= 5, `los saltos de línea no se respetan (${m.lineas} líneas)`);
        p.comprobar(m.otro.includes("Motivo, según el equipo de moderación") && !/: Otro\b/.test(m.otro), "forma «Otro» incorrecta");
        p.comprobar(!m.desborde, "una tarjeta se desborda");
        await p.bajar();
        await p.revisar("final");
      },
    },
    reporte: {
      ruta: "/inicio",
      anchos: [360, 1280],
      async pasos(p) {
        reportado = null;
        await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
        await p.clic("Reportar publicación");
        await p.espera(400);
        const o = await p.evaluar(() => {
          const radios = [...document.querySelectorAll("input[name=categoria]")];
          return {
            n: radios.length,
            valores: radios.map((r) => r.value),
            foco: document.activeElement === radios[0],
            textarea: Boolean(document.querySelector("[role=dialog] textarea")),
          };
        });
        p.comprobar(o.n === 8, `hay ${o.n} opciones`);
        p.comprobar(o.valores.at(-2) === "no_es_tlaxcala" && o.valores.at(-1) === "otro", `orden: ${o.valores}`);
        p.comprobar(o.foco, "el foco no está en la primera opción");
        p.comprobar(!o.textarea, "descripción visible sin elegir «Otro»");
        p.comprobar(await p.hayTexto("No es una imagen de Tlaxcala"), "falta la etiqueta nueva");
        await p.evaluar(() => document.querySelector("input[value=no_es_tlaxcala]").click());
        await p.espera(200);
        p.comprobar(!(await p.evaluar(() => Boolean(document.querySelector("[role=dialog] textarea")))), "pide descripción con la opción nueva");
        await p.revisar("opcion-nueva");
        await p.evaluar(() => document.querySelector("input[value=otro]").click());
        await p.espera(200);
        p.comprobar(await p.evaluar(() => Boolean(document.querySelector("[role=dialog] textarea"))), "«Otro» no muestra la descripción");
        await p.revisar("otro");
        await p.evaluar(() => document.querySelector("input[value=no_es_tlaxcala]").click());
        await p.evaluar(() => document.querySelector("[role=dialog] button[type=submit]").click());
        await p.espera(1200);
        const enviado = typeof reportado === "string" ? JSON.parse(reportado) : reportado;
        p.comprobar(enviado?.categoria === "no_es_tlaxcala", `envió ${JSON.stringify(enviado)}`);
        p.comprobar(await p.hayTexto("Reporte recibido"), "no confirma el reporte");
      },
    },
    apelaciones: {
      ruta: "/legal/terminos-y-condiciones#apelaciones",
      sesion: null,
      async pasos(p) {
        await p.espera(600);
        const t = await p.evaluar(() => document.getElementById("apelaciones")?.getBoundingClientRect().top);
        p.comprobar(t !== undefined && t >= 0 && t < 200, `#apelaciones queda en top=${t}`);
      },
    },
    contenido: {
      ruta: "/legal/terminos-y-condiciones#contenido-del-usuario",
      sesion: null,
      anchos: [360, 1280],
      async pasos(p) {
        await p.espera(600);
        const r = await p.evaluar(() =>
          ["enfoque-de-contenido", "conducta-del-usuario", "contenido-del-usuario", "monitoreo-y-moderacion", "medidas-de-cumplimiento", "apelaciones"]
            .filter((id) => !document.getElementById(id)));
        p.comprobar(r.length === 0, `faltan id: ${r}`);
        const t = await p.evaluar(() => document.getElementById("contenido-del-usuario").getBoundingClientRect().top);
        p.comprobar(t >= 0 && t < 200, `#contenido-del-usuario queda en top=${t}`);
      },
    },
  },
};
