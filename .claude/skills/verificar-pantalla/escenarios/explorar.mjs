// Explorar: lista, ficha, «Voy a ir», publicar foto, menú y quién lo ve.
import { posteo, usuario } from "./datos.mjs";

const HORA = 3_600_000;
const DIA = 24 * HORA;
const enHoras = (h) => new Date(Date.now() + h * HORA).toISOString();
/** Medianoche de hoy en Tlaxcala (UTC-6) más unos días y horas. */
const enTlaxcala = (dias, hora) => new Date(Math.floor((Date.now() - 6 * HORA) / DIA) * DIA + 6 * HORA + dias * DIA + hora * HORA).toISOString();

const fundador = usuario(0, { url: "ana-lopez", insignias: [{ tipo: "fundador", otorgadaAt: "2026-12-14T18:00:00Z" }] });
const LUGARES = {
  tlaxcala: [{ municipio: "m33", municipioNombre: "Tlaxcala", clave: "0001", nombre: "Tlaxcala" }, [-98.23764, 19.316553]],
  apizaco: [{ municipio: "m5", municipioNombre: "Apizaco", clave: "0001", nombre: "Apizaco" }, [-98.140611, 19.416335]],
  huamantla: [{ municipio: "m13", municipioNombre: "Huamantla", clave: "0001", nombre: "Huamantla" }, [-97.923102, 19.31266]],
  sinDatos: [{ municipio: "m9", municipioNombre: null, clave: "0009", nombre: null }, null],
};
const evento = (id, en, inicio, fin, cambios = {}) => ({
  id, titulo: `Evento ${id}`, inicio, fin, serie: null, lugar: "Explanada municipal",
  localidad: LUGARES[en][0], coordenadas: LUGARES[en][1], costo: "Entrada libre", cartel: null,
  estado: "programado", aviso: null, publicador: { tipo: "tlaxapp", nombre: "TlaxApp" },
  asistentes: null, voyAIr: false, recordatorioAt: null, ...cambios,
});
const EVENTOS = [
  evento("curso", "tlaxcala", enHoras(-1), enHoras(2), { titulo: "Noche de música en curso" }),
  evento("feria1", "apizaco", enTlaxcala(1, 10), enTlaxcala(1, 20), { titulo: "Feria del pan", serie: "s1", asistentes: 34, voyAIr: true, recordatorioAt: enHoras(3) }),
  evento("cambio", "huamantla", enTlaxcala(1, 20), enTlaxcala(1, 22), { titulo: "Recorrido nocturno por las haciendas pulqueras con un nombre bastante largo para una sola fila de la lista", estado: "modificado", aviso: "Cambió la hora: ahora empieza a las 8:00 p. m." }),
  evento("feria2", "apizaco", enTlaxcala(2, 10), enTlaxcala(2, 20), { titulo: "Feria del pan", serie: "s1" }),
  evento("cancelado", "tlaxcala", enTlaxcala(2, 18), enTlaxcala(2, 20), { titulo: "Obra de teatro", estado: "cancelado", aviso: "El organizador canceló la función.", voyAIr: true }),
  evento("sindatos", "sinDatos", enTlaxcala(3, 9), enTlaxcala(3, 12), { titulo: "Carrera sin lugar en el catálogo", costo: "" }),
];
const detalle = (e, cambios = {}) => ({
  ...e,
  descripcion: "Programa:\n10:00 Inauguración\n12:00 Baile\nhttps://maps.app.goo.gl/abc123\nhttps://otro-sitio.com",
  otrosDias: e.serie ? [{ id: "feria2", inicio: enTlaxcala(2, 10), estado: "programado" }, { id: "feria3", inicio: enTlaxcala(3, 10), estado: "cancelado" }] : [],
  ...cambios,
});
const fallo = (estado, code) => ({ estado, error: { code, status: estado, detail: "texto del servidor" } });

let pedidas = [];
let asistencias = [];
const lista = ({ query }) => {
  pedidas.push(`${query.get("cuando")}/${query.get("origen")}`);
  return { datos: query.get("cuando") === "hoy" ? [] : EVENTOS };
};
const ficha = (cambios) => ({ params }) => {
  const e = EVENTOS.find((x) => x.id === params.id);
  return e ? { datos: detalle(e, cambios) } : fallo(404, "NOT_FOUND");
};
const asistir = (voy) => ({ params }) => {
  asistencias.push(`${voy ? "PUT" : "DELETE"} ${params.id}`);
  return { datos: { id: params.id, voyAIr: voy, recordatorioAt: voy ? enTlaxcala(1, 9) : null, asistentes: voy ? 5 : null }, retraso: 500 };
};

const texto = (p, selector) => p.evaluar((s) => document.querySelector(s)?.innerText ?? "", selector);
const ruta = (p) => p.evaluar(() => location.pathname + location.search);
const hayBoton = (p, t) => p.evaluar((x) => [...document.querySelectorAll("main button, main a")].some((b) => b.innerText.trim() === x), t);
const pulsar = (p, t) => p.evaluar((x) => [...document.querySelectorAll("main button")].find((b) => b.innerText.trim() === x).click(), t);
const ultimoLibre = (p) =>
  p.evaluar(() => {
    const filas = [...document.querySelectorAll("main li a, main article p")];
    const menu = document.querySelector(".contenedor_menu_lateral_inferior").getBoundingClientRect();
    return innerWidth >= 768 || filas.at(-1).getBoundingClientRect().bottom <= menu.top;
  });

export default {
  ruta: "/explorar",
  sesion: fundador,
  api: {
    "GET /api/eventos": lista,
    "GET /api/eventos/:id": ficha(),
    "PUT /api/eventos/:id/asistencia": asistir(true),
    "DELETE /api/eventos/:id/asistencia": asistir(false),
    "GET /api/posteos": { datos: [posteo(1)], paginacion: { total: 1, next: null } },
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/municipios": { datos: { municipios: [["Apizaco", 5], ["Tlaxcala", 33]].map(([nombreMunicipio, claveMunicipio]) => ({ _id: `m${claveMunicipio}`, claveEntidad: 29, nombreEntidad: "Tlaxcala", claveMunicipio, nombreMunicipio, codigoPostal: "90300" })) } },
    "GET /api/municipios/:clave/localidades": { datos: { municipio: "Tlaxcala", localidades: [{ clave: "0001", nombre: "Tlaxcala de Xicohténcatl" }, { clave: "0002", nombre: "Ocotlán" }] } },
    "GET /api/notificaciones/vapidPublicKey": { datos: { key: "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U" } },
    "GET /api/notificaciones/estado": { datos: { activadas: false, dispositivos: [] } },
  },
  casos: {
    lista: {
      async pasos(p) {
        const e = await p.evaluar(() => ({
          grupos: [...document.querySelectorAll("main section section h2")].map((h) => h.innerText),
          filas: document.querySelectorAll("main li a").length,
          activa: document.querySelector("[aria-label=Cuándo] [aria-pressed=true]").innerText,
        }));
        p.comprobar(e.activa === "Este fin", `abre en «${e.activa}»`);
        p.comprobar(e.filas === 6 && e.grupos[0] === "En curso" && e.grupos[1].startsWith("Mañana, ") && e.grupos.length === 4, `grupos ${JSON.stringify(e)}`);
        const main = await texto(p, "main");
        p.comprobar(main.includes("10:00 a. m. · Apizaco"), "la hora no es la de Tlaxcala");
        p.comprobar(main.includes("34 personas van a ir") && main.split("personas").length === 2, "muestra un conteo que no debe");
        p.comprobar(!main.includes("Movimiento"), "muestra el selector de capas");
        await p.bajar();
        p.comprobar(await ultimoLibre(p), "el menú tapa la última fila");
        await p.revisar("final");
      },
    },
    fechas: {
      anchos: [360],
      ruta: "/explorar?origen=resumen",
      async pasos(p) {
        p.comprobar(pedidas.at(-1) === "fin/resumen", `pidió ${pedidas.at(-1)}`);
        const antes = pedidas.length;
        await p.clic("Hoy");
        p.comprobar(pedidas.length === antes + 1 && pedidas.at(-1) === "hoy/resumen", `al cambiar de fechas pidió ${pedidas.slice(antes)}`);
        p.comprobar(await p.hayTexto("No hay eventos en estas fechas."), "falta el estado vacío");
        await p.revisar("vacio");
        await p.clic("Ver 30 días");
        p.comprobar(pedidas.at(-1).startsWith("30d/") && !(await p.hayTexto("No hay eventos")), "«Ver 30 días» no cambia");
        await p.espera(3000);
        p.comprobar(pedidas.length === antes + 2, "se refresca sola");
      },
    },
    // Volver de la ficha a la misma lista, con el historial y con la flecha
    volver: {
      anchos: [360],
      ruta: "/explorar?cuando=30d",
      async pasos(p) {
        await p.evaluar(() => scrollTo({ top: 260, behavior: "instant" }));
        await p.espera(200);
        const y = await p.evaluar(() => scrollY);
        const antes = pedidas.length;
        await p.clic("Carrera sin lugar");
        p.comprobar((await ruta(p)) === "/explorar/evento/sindatos?cuando=30d", `abrió ${await ruta(p)}`);
        p.comprobar((await p.evaluar(() => scrollY)) === 0, "la ficha no abre arriba");
        await p.clic("Voy a ir");
        await p.evaluar(() => history.back());
        await p.espera(900);
        const m = await p.evaluar(() => ({ y: scrollY, ruta: location.search, vas: document.querySelector("main").innerText.split("Vas a ir").length - 1, conteo: document.querySelector("main").innerText.includes("5 personas van a ir") }));
        p.comprobar(m.ruta === "?cuando=30d" && Math.abs(m.y - y) <= 2, `volvió a ${JSON.stringify(m)}, estaba en ${y}`);
        p.comprobar(m.vas === 2 && m.conteo, `la lista no refleja «Voy a ir»: ${JSON.stringify(m)}`);
        await p.clic("Carrera sin lugar");
        await p.clic("Volver a los eventos");
        await p.espera(500);
        p.comprobar(Math.abs((await p.evaluar(() => scrollY)) - y) <= 2, "la flecha no vuelve al mismo punto");
        p.comprobar(pedidas.length === antes, "volvió a pedir la lista");
      },
    },
    errores: {
      anchos: [360],
      api: { "GET /api/eventos": () => fallo(500, "INTERNAL_ERROR") },
      async pasos(p) {
        p.comprobar((await p.hayTexto("Reintentar")) && !(await p.hayTexto("No hay eventos")), "el error parece una lista vacía");
      },
    },
    limite: {
      anchos: [360],
      api: { "GET /api/eventos": fallo(429, "READ_BLOCKED"), "GET /api/eventos/:id": fallo(429, "FLOOD_BLOCKED") },
      async pasos(p) {
        p.comprobar(await p.hayTexto("Has hecho demasiadas solicitudes"), "no explica el límite");
      },
    },
    "sin-insignia": {
      sesion: usuario(0, { url: "ana-lopez" }),
      async pasos(p) {
        p.comprobar(await p.hayTexto("solo para Usuarios Fundadores"), "no explica quién puede entrar");
        p.comprobar((await p.evaluar(() => document.querySelectorAll("main li a").length)) === 0, "muestra eventos");
      },
    },
    "insignia-retirada": {
      anchos: [360],
      api: { "GET /api/eventos": fallo(403, "INSIGNIA_REQUIRED") },
      async pasos(p) {
        p.comprobar((await p.hayTexto("solo para Usuarios Fundadores")) && (await ruta(p)) === "/explorar", "el 403 no muestra el aviso");
      },
    },
    ficha: {
      ruta: "/explorar/evento/feria1?cuando=fin",
      api: { "GET /api/eventos/:id": ficha({ voyAIr: false, recordatorioAt: null, asistentes: null, cartel: "cartel1" }) },
      async pasos(p) {
        asistencias = [];
        const main = await texto(p, "main");
        p.comprobar(main.includes("10:00 a. m. a 8:00 p. m."), "el horario no es el de Tlaxcala");
        p.comprobar(!main.includes("personas") && !main.includes("Te lo recordaremos"), "promete o cuenta sin datos");
        p.comprobar(main.includes("Ver en Google Maps") && main.includes("https://otro-sitio.com"), "la descripción no trata bien los enlaces");
        p.comprobar(!main.includes("Compartir") && !(await hayBoton(p, "Publicar mi foto")), "muestra «Compartir» o «Publicar» antes de tiempo");
        // Dos toques seguidos mandan una sola petición
        await p.evaluar(() => { const b = [...document.querySelectorAll("main button")].find((x) => x.innerText.trim() === "Voy a ir"); b.click(); b.click(); });
        await p.espera(150);
        p.comprobar(await hayBoton(p, "Guardando…"), "no avisa que está guardando");
        await p.reposo();
        p.comprobar(asistencias.join() === "PUT feria1", `peticiones ${asistencias}`);
        p.comprobar((await p.hayTexto("5 personas van a ir. Te lo recordaremos el ")) && (await p.hayTexto("a las 9:00 a. m.")), "no usa los datos de la respuesta");
        await p.espera(400);
        p.comprobar(await p.hayTexto("Activa las notificaciones"), "no ofrece el push");
        await p.evaluar(() => [...document.querySelectorAll("main button")].find((b) => b.innerText.trim() === "Activar").scrollIntoView({ block: "center", behavior: "instant" }));
        await p.revisar("voy");
        await pulsar(p, "Ahora no");
        await pulsar(p, "Vas a ir");
        await p.reposo();
        p.comprobar(asistencias.at(-1) === "DELETE feria1" && (await hayBoton(p, "Voy a ir")), "no quita «Voy a ir»");
        await pulsar(p, "Voy a ir");
        await p.reposo();
        await p.espera(400);
        p.comprobar(!(await p.hayTexto("Activa las notificaciones")), "insiste con el push tras rechazarlo");
        await p.evaluar(() => localStorage.clear());
        await p.bajar();
        p.comprobar(await ultimoLibre(p), "el menú tapa el final");
        await p.revisar("final");
        await p.evaluar(() => [...document.querySelectorAll("main a")].find((a) => a.href.includes("feria2")).click());
        await p.espera(900);
        p.comprobar((await ruta(p)) === "/explorar/evento/feria2?cuando=fin", "«Otros días» no abre el otro día");
      },
    },
    "sin-datos": {
      anchos: [360],
      ruta: "/explorar/evento/sindatos",
      api: { "GET /api/eventos/:id": ficha({ descripcion: "" }) },
      async pasos(p) {
        const main = await texto(p, "main");
        p.comprobar(!main.includes("Acerca del evento") && !main.includes("Otros días") && !main.includes("null"), "deja huecos de datos que faltan");
        p.comprobar((await p.evaluar(() => document.querySelectorAll("main article ul li").length)) === 3, "muestra el renglón del costo");
        await p.clic("Volver a los eventos");
        p.comprobar(pedidas.at(-1) === "fin/aviso", `origen ${pedidas.at(-1)}`);
      },
    },
    calendario: {
      anchos: [360],
      ruta: "/explorar/evento/cambio",
      async pasos(p) {
        p.comprobar(await p.hayTexto("Hubo un cambio. Cambió la hora"), "no muestra el aviso");
        const ics = await p.evaluar(async () => {
          let blob;
          const crear = URL.createObjectURL;
          URL.createObjectURL = (b) => ((blob = b), crear.call(URL, b));
          HTMLAnchorElement.prototype.click = () => {};
          [...document.querySelectorAll("main button")].find((b) => b.innerText.includes("calendario")).click();
          return blob.text();
        });
        const renglones = ics.split("\r\n");
        p.comprobar(renglones[0] === "BEGIN:VCALENDAR" && /DTSTART:\d{8}T\d{6}Z/.test(ics) && renglones.every((r) => new TextEncoder().encode(r).length <= 75), `calendario mal formado: ${ics}`);
      },
    },
    cancelado: {
      ruta: "/explorar/evento/cancelado",
      async pasos(p) {
        p.comprobar((await p.hayTexto("Cancelado. El organizador")) && !(await hayBoton(p, "Voy a ir")) && !(await p.hayTexto("calendario")), "ofrece ir a un evento cancelado");
        await pulsar(p, "Quitar «Voy a ir»");
        await p.reposo();
        p.comprobar(!(await p.hayTexto("«Voy a ir»")), "no se quitó");
      },
    },
    terminado: {
      anchos: [360],
      ruta: "/explorar/evento/curso",
      api: { "GET /api/eventos/:id": ficha({ inicio: enHoras(-30), fin: enHoras(-24) }) },
      async pasos(p) {
        p.comprobar((await p.hayTexto("Este evento ya terminó.")) && !(await hayBoton(p, "Voy a ir")) && (await hayBoton(p, "Publicar mi foto")), "estado de terminado incorrecto");
      },
    },
    // El evento se canceló mientras la ficha estaba abierta
    conflicto: {
      anchos: [360],
      ruta: "/explorar/evento/feria2",
      api: {
        "GET /api/eventos/:id": (() => { let n = 0; return ({ params }) => ({ datos: detalle(EVENTOS.find((e) => e.id === params.id), n++ ? { estado: "cancelado", aviso: "Por lluvia" } : {}) }); })(),
        "PUT /api/eventos/:id/asistencia": fallo(409, "EVENTO_CANCELADO"),
      },
      async pasos(p) {
        await pulsar(p, "Voy a ir");
        await p.reposo();
        p.comprobar((await p.hayTexto("Este evento se canceló.")) && (await p.hayTexto("Cancelado. Por lluvia")) && !(await hayBoton(p, "Voy a ir")), "no recarga tras el 409");
      },
    },
    "limite-asistencia": {
      anchos: [360],
      ruta: "/explorar/evento/feria2",
      api: { "PUT /api/eventos/:id/asistencia": fallo(429, "EVENTO_BLOCKED") },
      async pasos(p) {
        await pulsar(p, "Voy a ir");
        await p.reposo();
        p.comprobar((await p.hayTexto("Has hecho demasiadas solicitudes")) && (await hayBoton(p, "Voy a ir")), "el 429 no se explica o deja marcado «Voy a ir»");
      },
    },
    "no-disponible": {
      anchos: [360],
      ruta: "/explorar/evento/otro",
      async pasos(p) {
        p.comprobar(await p.hayTexto("Este evento no está disponible."), "el 404 no se explica");
      },
    },
    publicar: {
      ruta: "/explorar/evento/curso",
      api: { "POST /api/posteos": { datos: { posteo: posteo(9) }, retraso: 300 } },
      async pasos(p) {
        await p.evaluar(() => {
          window.__envios = [];
          const original = window.fetch;
          window.fetch = (u, o) => {
            if (o?.body instanceof FormData) window.__envios.push(Object.fromEntries([...o.body].filter(([, v]) => typeof v === "string")));
            return original(u, o);
          };
        });
        const elegirFoto = () =>
          p.evaluar(async () => {
            const lienzo = Object.assign(document.createElement("canvas"), { width: 60, height: 60 });
            lienzo.getContext("2d").fillRect(0, 0, 60, 60);
            const datos = new DataTransfer();
            datos.items.add(new File([await new Promise((r) => lienzo.toBlob(r, "image/jpeg"))], "foto.jpg", { type: "image/jpeg" }));
            const campo = document.querySelector("#imageInput");
            campo.files = datos.files;
            campo.dispatchEvent(new Event("change", { bubbles: true }));
          });
        const selects = () => p.evaluar(() => [...document.querySelectorAll("[role=dialog] select")].map((s) => s.value).join());
        await pulsar(p, "Publicar mi foto");
        await p.espera(300);
        await elegirFoto();
        await p.reposo();
        p.comprobar((await selects()) === "m33,0001", `lugar propuesto: ${await selects()}`);
        await p.evaluar(() => document.querySelector("[role=dialog] select").scrollIntoView({ block: "end", behavior: "instant" }));
        await p.revisar("lugar");
        // Se puede cambiar, y otra foto vuelve al lugar del evento
        await p.evaluar(() => { const s = document.querySelector("[role=dialog] select"); s.value = "m5"; s.dispatchEvent(new Event("change", { bubbles: true })); });
        await p.reposo();
        p.comprobar((await selects()) === "m5,", `no se puede cambiar: ${await selects()}`);
        await p.clic("Quitar imagen");
        await elegirFoto();
        await p.reposo();
        await p.evaluar(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.innerText.trim() === "Publicar").click());
        await p.espera(900);
        const [envio] = await p.evaluar(() => window.__envios);
        p.comprobar(envio?.municipio === "m33" && envio.localidadClave === "0001" && !("lat" in envio), `envío ${JSON.stringify(envio)}`);
        p.comprobar(await p.hayTexto("se creó con éxito"), "no confirma la publicación");
      },
    },
  },
};
