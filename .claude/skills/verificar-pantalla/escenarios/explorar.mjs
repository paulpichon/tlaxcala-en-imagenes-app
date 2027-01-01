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
  id, titulo: `Evento ${id}`, inicio, fin, finEstimado: false, serie: null, lugar: "Explanada municipal",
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
/** Sin hora de fin anunciada: `fin` es el inicio más 4 horas y no debe verse. */
const SIN_FIN = [
  EVENTOS[0],
  evento("sinfin-curso", "apizaco", enHoras(-1), enHoras(3), { titulo: "Baile popular", finEstimado: true }),
  evento("sinfin", "huamantla", enTlaxcala(1, 19), enTlaxcala(1, 23), { titulo: "Concierto en la plaza", finEstimado: true }),
];
/** Dos colonias y el centro de una ciudad, un nombre largo y un evento de un backend que no manda el campo. */
const enColonia = (id, asentamiento, coordenadas, cambios) =>
  evento(id, "huamantla", enTlaxcala(1, 19), enTlaxcala(1, 23), { localidad: { ...LUGARES.huamantla[0], asentamiento }, coordenadas, ...cambios });
const COLONIA_LARGA = "Fraccionamiento Residencial Hacienda de San Francisco Soltepec Segunda Sección";
const COLONIAS = [
  enColonia("mm1", "Mariano Matamoros", [-97.94, 19.33], { titulo: "Baile en la colonia" }),
  enColonia("mm2", "Mariano Matamoros", [-97.94, 19.33], { titulo: "Torneo en la colonia" }),
  enColonia("centro", null, LUGARES.huamantla[1], { titulo: "Concierto en el centro" }),
  enColonia("larga", COLONIA_LARGA, [-97.85, 19.42], { titulo: "Convivio vecinal", inicio: enHoras(-1), fin: enHoras(2), lugar: "Salón de usos múltiples" }),
  evento("anterior", "huamantla", enTlaxcala(1, 19), enTlaxcala(1, 23), { titulo: "Evento sin el campo" }),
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
const filas = (p) => p.evaluar(() => [...document.querySelectorAll("main li a")].map((a) => a.innerText.replace(/\s+/g, " ")));
const marcadores = (p) => p.evaluar(() => [...document.querySelectorAll(".maplibregl-marker")].map((m) => `${m.getAttribute("aria-label")}${m.getAttribute("aria-pressed") === "true" ? "*" : ""}`));
/** Sustituye el GPS y cuenta las veces que se pide. */
const simularGps = (p, resultado) =>
  p.evaluar((r) => {
    window.__gps = 0;
    navigator.geolocation.getCurrentPosition = (bien, mal) => {
      window.__gps++;
      setTimeout(() => (r.code ? mal({ code: r.code, PERMISSION_DENIED: 1 }) : bien({ coords: r })), 300);
    };
  }, resultado);
/** Llena y envía el formulario de inicio de sesión. */
const entrar = async (p) => {
  await p.evaluar(() => {
    const poner = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    for (const [id, valor] of [["correo", "ana@ejemplo.com"], ["password", "Clave123"]]) {
      const campo = document.getElementById(id);
      poner.call(campo, valor);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await p.espera(100);
  await p.evaluar(() => document.querySelector("form button[type=submit]").click());
  await p.espera(1200);
};
/** Toca «Agregar a mi calendario» y devuelve el `.ics` sin descargarlo. */
const leerIcs = (p) =>
  p.evaluar(async () => {
    let blob;
    const crear = URL.createObjectURL;
    URL.createObjectURL = (b) => ((blob = b), crear.call(URL, b));
    HTMLAnchorElement.prototype.click = () => {};
    [...document.querySelectorAll("main button")].find((b) => b.innerText.includes("calendario")).click();
    return blob.text();
  });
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
        p.comprobar(main.includes("Hasta las ") && !main.includes("Ya empezó"), "no dice hasta qué hora es el evento en curso");
        p.comprobar(main.includes("34 personas van a ir") && main.split("personas").length === 2, "muestra un conteo que no debe");
        p.comprobar(!main.includes("Movimiento"), "muestra el selector de capas");
        // Aquí el servidor del mapa está bloqueado: la lista sigue completa
        p.comprobar(main.includes("El mapa no está disponible"), "no avisa que el mapa falló");
        await p.bajar();
        p.comprobar(await ultimoLibre(p), "el menú tapa la última fila");
        await p.revisar("final");
      },
    },
    // Sin hora de fin anunciada (`finEstimado`), junto a un evento que sí la tiene
    "sin-fin": {
      api: { "GET /api/eventos": { datos: SIN_FIN } },
      async pasos(p) {
        const revisarFilas = async (orden) => {
          const f = await filas(p);
          const de = (titulo) => f.find((x) => x.startsWith(titulo)) ?? "";
          p.comprobar(de("Baile").includes("Ya empezó · Apizaco") && !de("Baile").includes("Hasta las"), `${orden}, en curso sin fin: ${de("Baile")}`);
          p.comprobar(de("Noche").includes("Hasta las ") && !de("Noche").includes("Ya empezó"), `${orden}, en curso con fin: ${de("Noche")}`);
          p.comprobar(de("Concierto").includes("7:00 p. m. · Huamantla") && !de("Concierto").includes("11:00"), `${orden}, por empezar: ${de("Concierto")}`);
        };
        await revisarFilas("por fecha");
        await simularGps(p, { longitude: -98.14, latitude: 19.41 });
        await p.clic("Cerca de mí");
        await p.espera(300);
        p.comprobar(await p.hayTexto("Más cerca de ti"), "no ordenó por cercanía");
        await revisarFilas("por cercanía");
        await p.revisar("cercania");
      },
    },
    "sin-fin-ficha": {
      ruta: "/explorar/evento/sinfin",
      api: { "GET /api/eventos/:id": { datos: detalle(SIN_FIN[2]) } },
      async pasos(p) {
        const horario = await p.evaluar(() => document.querySelectorAll("main article ul li")[1].innerText.trim());
        p.comprobar(horario === "7:00 p. m.", `horario «${horario}»`);
        p.comprobar(!(await texto(p, "main")).includes("11:00"), "muestra el fin estimado");
        const ics = await leerIcs(p);
        p.comprobar(ics.includes("DTSTART:") && ics.includes("END:VEVENT") && !ics.includes("DTEND"), `calendario: ${ics}`);
      },
    },
    // El fin estimado no se ve, pero sigue decidiendo si ya terminó
    "sin-fin-terminado": {
      anchos: [360],
      ruta: "/explorar/evento/sinfin-curso",
      api: { "GET /api/eventos/:id": { datos: detalle(SIN_FIN[1], { inicio: enHoras(-5), fin: enHoras(-1) }) } },
      async pasos(p) {
        p.comprobar((await p.hayTexto("Este evento ya terminó.")) && !(await hayBoton(p, "Voy a ir")) && (await hayBoton(p, "Publicar mi foto")), "no usa el fin estimado para saber si terminó");
      },
    },
    colonias: {
      api: { "GET /api/eventos": { datos: COLONIAS } },
      async pasos(p) {
        const f = await filas(p);
        const de = (titulo) => f.find((x) => x.startsWith(titulo)) ?? "";
        p.comprobar(de("Baile").endsWith("7:00 p. m. · Mariano Matamoros, Huamantla"), `con colonia: ${de("Baile")}`);
        p.comprobar(de("Concierto").endsWith("· Huamantla") && de("Evento sin").endsWith("· Huamantla"), `sin colonia: ${de("Concierto")} / ${de("Evento sin")}`);
        const cortadas = await p.evaluar(() => [...document.querySelectorAll("main li a > span > span")].filter((s) => s.scrollHeight > s.clientHeight + 1).map((s) => s.innerText));
        p.comprobar(!cortadas.some((t) => t.includes("Mariano Matamoros")), `se corta un nombre normal: ${cortadas}`);
      },
    },
    "colonias-mapa": {
      red: ["https://tiles.openfreemap.org"],
      api: { "GET /api/eventos": { datos: COLONIAS } },
      async pasos(p) {
        await p.espera(1500);
        await p.reposo();
        const m = await marcadores(p);
        p.comprobar([...m].sort().join("|") === [`${COLONIA_LARGA}, Huamantla, 1 evento`, "Huamantla, 2 eventos", "Mariano Matamoros, Huamantla, 2 eventos"].sort().join("|"), `marcadores ${m.join("|")}`);
        for (const [lugar, cuantos] of [["Mariano Matamoros", 2], ["Huamantla", 2], [COLONIA_LARGA, 1]]) {
          await p.evaluar((l) => document.querySelector(`[aria-label^="${l}"]`).click(), lugar);
          await p.espera(200);
          p.comprobar((await filas(p)).length === cuantos, `${lugar}: ${(await filas(p)).length} eventos`);
        }
        await p.revisar("elegida-larga");
      },
    },
    "colonia-ficha": {
      ruta: "/explorar/evento/larga",
      api: { "GET /api/eventos/:id": { datos: detalle(COLONIAS[3]) } },
      async pasos(p) {
        const lugar = `Salón de usos múltiples, ${COLONIA_LARGA}, Huamantla`;
        const renglon = await p.evaluar(() => document.querySelectorAll("main article ul li")[2].innerText);
        p.comprobar(renglon.startsWith(`${lugar}\n`), `lugar «${renglon}»`);
        const destino = await p.evaluar(() => [...document.querySelectorAll("main a")].find((a) => a.innerText.trim() === "Cómo llegar").href);
        p.comprobar(destino.endsWith("destination=19.42,-97.85"), `destino ${destino}`);
        const ics = (await leerIcs(p)).replaceAll("\r\n ", "");
        p.comprobar(ics.includes(`LOCATION:${lugar.replaceAll(",", "\\,")}\r\n`), `calendario: ${ics}`);
      },
    },
    // Sin coordenadas, «Cómo llegar» busca el lugar completo por su nombre
    "colonia-sin-coordenadas": {
      anchos: [360],
      ruta: "/explorar/evento/mm1",
      api: { "GET /api/eventos/:id": { datos: detalle(COLONIAS[0], { coordenadas: null }) } },
      async pasos(p) {
        const destino = await p.evaluar(() => new URL([...document.querySelectorAll("main a")].find((a) => a.innerText.trim() === "Cómo llegar").href).searchParams.get("destination"));
        p.comprobar(destino === "Explanada municipal, Mariano Matamoros, Huamantla, Tlaxcala, México", `destino ${destino}`);
      },
    },
    // Con el mapa real de OpenFreeMap: necesita internet
    mapa: {
      red: ["https://tiles.openfreemap.org"],
      async pasos(p) {
        await p.espera(1500);
        await p.reposo();
        const m = await marcadores(p);
        p.comprobar(m.join() === "Tlaxcala, 1 evento,Apizaco, 1 evento,Huamantla, 1 evento", `marcadores ${m}`);
        const mapa = await p.evaluar(() => {
          const c = document.querySelector(".maplibregl-map");
          const r = c.querySelector(".maplibregl-ctrl-attrib").getBoundingClientRect();
          const menu = document.querySelector(".contenedor_menu_lateral_inferior").getBoundingClientRect();
          return { atribucion: c.querySelector(".maplibregl-ctrl-attrib").innerText, visible: innerWidth >= 768 || r.bottom <= menu.top, lienzo: Boolean(c.querySelector("canvas")) };
        });
        p.comprobar(mapa.lienzo && mapa.atribucion.includes("OpenStreetMap") && mapa.visible, `atribución ${JSON.stringify(mapa)}`);
        await p.revisar("cargado");
        const lugar = () => p.evaluar(() => document.querySelector('[aria-label^="Huamantla"]').style.transform);
        const antes = await lugar();
        await p.evaluar(() => { const b = document.querySelector('[aria-label^="Apizaco"]'); b.focus(); b.querySelector("span").click(); });
        await p.espera(300);
        p.comprobar((await filas(p)).length === 2 && (await marcadores(p)).includes("Apizaco, 1 evento*"), "elegir un lugar no filtra la lista");
        p.comprobar(await p.evaluar(() => document.activeElement.getAttribute("aria-label").startsWith("Apizaco")), "elegir un lugar pierde el foco");
        await p.revisar("elegido");
        await p.clic("Ver todos los lugares");
        p.comprobar((await filas(p)).length === 6, "no se quita la selección");
        await p.clic("Acercar");
        await p.espera(600);
        const cerca = await lugar();
        p.comprobar(cerca !== antes, "no se acerca");
        await p.clic("30 días");
        await p.espera(300);
        p.comprobar((await lugar()) === cerca, "cambiar de fechas mueve el mapa");
        await p.clic("Hoy");
        p.comprobar((await marcadores(p)).length === 0 && (await p.evaluar(() => Boolean(document.querySelector(".maplibregl-map canvas")))), "sin eventos, el mapa no queda vacío");
      },
    },
    "sin-webgl": {
      anchos: [360],
      red: ["https://tiles.openfreemap.org"],
      ruta: "/inicio",
      async pasos(p) {
        const cargados = () => p.evaluar(() => performance.getEntriesByType("resource").some((r) => /maplibre|openfreemap/.test(r.name) || (/\.js$/.test(r.name) && r.decodedBodySize > 800_000)));
        await p.espera(1500); // también lo que se precarga por estar «Explorar» en el menú
        p.comprobar(!(await cargados()), "/inicio descarga el mapa");
        await p.evaluar(() => { HTMLCanvasElement.prototype.getContext = () => null; });
        await p.clic("Explorar");
        await p.espera(1000);
        p.comprobar((await p.hayTexto("El mapa no está disponible")) && (await filas(p)).length === 6, "sin WebGL no queda la lista");
        p.comprobar(await cargados(), "la comprobación de /inicio ya no reconoce el mapa");
      },
    },
    // El mapa falla con un lugar ya elegido: la lista no se queda filtrada
    "mapa-falla-elegido": {
      anchos: [360],
      ruta: "/inicio",
      async pasos(p) {
        await p.evaluar(() => {
          const original = window.fetch;
          window.fetch = (u, o) =>
            String(u?.url ?? u).includes("openfreemap")
              ? new Promise((_, mal) => { window.__fallarMapa = () => mal(new TypeError("sin red")); })
              : original(u, o);
        });
        await p.clic("Explorar");
        await p.espera(1500);
        await p.evaluar(() => document.querySelector('[aria-label^="Apizaco"]').click());
        await p.espera(300);
        p.comprobar((await filas(p)).length === 2 && !(await p.hayTexto("El mapa no está disponible")), "la prueba no llegó a elegir un lugar antes del fallo");
        await p.evaluar(() => window.__fallarMapa());
        await p.espera(500);
        p.comprobar((await p.hayTexto("El mapa no está disponible")) && (await filas(p)).length === 6, `sin mapa quedan ${(await filas(p)).length} eventos`);
        await p.revisar("sin-mapa");
      },
    },
    cerca: {
      anchos: [360, 1280],
      async pasos(p) {
        await simularGps(p, { longitude: -98.14, latitude: 19.41 });
        p.comprobar((await p.evaluar(() => window.__gps)) === 0, "pide la ubicación sin tocar el botón");
        const antes = pedidas.length;
        await p.clic("Cerca de mí");
        const f = await filas(p);
        p.comprobar(f[0].startsWith("Feria del pan") && f[0].includes("Está a menos de 1 km") && f.at(-1).includes("Sin ubicación en el mapa"), `orden ${JSON.stringify(f)}`);
        p.comprobar(await p.hayTexto("Más cerca de ti"), "no cambia el título");
        await p.revisar("ordenada");
        const guardado = await p.evaluar(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, document.cookie]));
        p.comprobar(!/19\.41|98\.14/.test(guardado) && pedidas.length === antes, "guarda o envía la ubicación");
        await p.clic("Cerca de mí");
        p.comprobar((await filas(p))[0].startsWith("Noche de música"), "no vuelve al orden por fecha");
        // Tocar otra vez mientras busca lo cancela
        await p.evaluar(() => { const b = [...document.querySelectorAll("main button")].find((x) => x.innerText.includes("Cerca de mí")); b.click(); });
        await p.espera(100);
        await p.evaluar(() => [...document.querySelectorAll("main button")].find((x) => x.innerText.includes("Buscando")).click());
        await p.espera(500);
        p.comprobar(await p.hayTexto("Próximos eventos"), "no se puede cancelar la búsqueda");
      },
    },
    "cerca-negada": {
      anchos: [360],
      async pasos(p) {
        await simularGps(p, { code: 1 });
        await p.clic("Cerca de mí");
        await p.espera(300);
        p.comprobar((await p.hayTexto("No tenemos permiso para ver tu ubicación")) && (await filas(p)).length === 6, "no explica el permiso");
        await p.revisar("aviso");
        await simularGps(p, { code: 3 });
        await p.clic("Cerca de mí");
        await p.espera(300);
        p.comprobar(await p.hayTexto("No pudimos obtener tu ubicación"), "no explica el fallo");
      },
    },
    // «Explorar» en lugar de «Configuraciones», que pasa a «Cuenta»
    menu: {
      ruta: "/inicio",
      async pasos(p) {
        const enlaces = () => p.evaluar(() => [...document.querySelectorAll(".menu_inferior_lateral a")].map((a) => a.getAttribute("href")).join());
        p.comprobar((await enlaces()) === "/inicio,/notificaciones,/explorar,/ana-lopez", `menú ${await enlaces()}`);
        await p.clic("Más opciones");
        p.comprobar((await enlaces()).endsWith("/favoritos,/configuracion"), `cuenta ${await enlaces()}`);
        await p.revisar("cuenta");
        await p.clic("Explorar");
        p.comprobar((await ruta(p)) === "/explorar", "no abre Explorar");
        p.comprobar(await p.evaluar(() => document.querySelector('.menu_inferior_lateral a[href="/explorar"]').className.includes("link-activo")), "no marca Explorar");
      },
    },
    "menu-sin-insignia": {
      anchos: [360],
      ruta: "/inicio",
      sesion: usuario(0, { url: "ana-lopez" }),
      async pasos(p) {
        await p.clic("Más opciones");
        const enlaces = await p.evaluar(() => [...document.querySelectorAll(".menu_inferior_lateral a")].map((a) => a.getAttribute("href")).join());
        p.comprobar(enlaces === "/inicio,/notificaciones,/configuracion,/ana-lopez,/favoritos", `el menú cambió: ${enlaces}`);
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
        const largo = await p.evaluar(() => history.length);
        // Dos toques seguidos retroceden una sola vez
        await p.evaluar(() => { const a = document.querySelector('[aria-label="Volver a los eventos"]'); a.click(); a.click(); });
        await p.espera(900);
        p.comprobar((await ruta(p)) === "/explorar?cuando=30d" && (await p.evaluar(() => history.length)) === largo, `la flecha añade historial o sale de la lista: ${await ruta(p)}`);
        p.comprobar(Math.abs((await p.evaluar(() => scrollY)) - y) <= 2, "la flecha no vuelve al mismo punto");
        p.comprobar(pedidas.length === antes, "volvió a pedir la lista");
        // La flecha no dejó otra entrada: «Atrás» y «Adelante» solo recorren lista y ficha
        await p.evaluar(() => history.forward());
        await p.espera(500);
        p.comprobar((await ruta(p)).startsWith("/explorar/evento/sindatos"), "la flecha apila otra lista");
      },
    },
    // Tras pasar a otro día de la serie, la flecha y «Atrás» vuelven a la lista
    "volver-otro-dia": {
      anchos: [360],
      ruta: "/explorar?cuando=30d",
      async pasos(p) {
        const otroDia = async () => {
          await p.evaluar(() => [...document.querySelectorAll("main li a")].find((a) => a.href.includes("feria1")).click());
          await p.espera(900);
          await p.evaluar(() => [...document.querySelectorAll("main article a")].find((a) => a.href.includes("feria2")).click());
          await p.espera(900);
          p.comprobar((await ruta(p)) === "/explorar/evento/feria2?cuando=30d", `no abrió el otro día: ${await ruta(p)}`);
        };
        await otroDia();
        await p.clic("Volver a los eventos");
        await p.espera(500);
        p.comprobar((await ruta(p)) === "/explorar?cuando=30d", `la flecha llevó a ${await ruta(p)}`);
        await otroDia();
        await p.evaluar(() => history.back());
        await p.espera(900);
        p.comprobar((await ruta(p)) === "/explorar?cuando=30d", `«Atrás» llevó a ${await ruta(p)}`);
      },
    },
    // Un enlace directo con fechas no tiene lista detrás: la flecha no saca de la app
    "volver-directo": {
      anchos: [360],
      ruta: "/explorar/evento/feria1?cuando=30d",
      async pasos(p) {
        await p.clic("Volver a los eventos");
        await p.espera(500);
        p.comprobar((await ruta(p)) === "/explorar?cuando=30d" && (await filas(p)).length === 6, `la flecha llevó a ${await ruta(p)}`);
      },
    },
    // La lista guardada no sobrevive a un cambio de sesión, ni con la misma cuenta
    "otra-sesion": {
      anchos: [360],
      ruta: "/explorar?cuando=30d",
      api: {
        "PUT /api/eventos/:id/asistencia": fallo(401, "SESSION_REVOKED"),
        "POST /api/auth/logout": { datos: {} },
        "POST /api/auth/login": { datos: { usuario: fundador } },
      },
      async pasos(p) {
        await p.clic("Carrera sin lugar");
        await pulsar(p, "Voy a ir");
        await p.espera(1000);
        if (!(await ruta(p)).startsWith("/cuentas/login")) {
          await p.evaluar(() => document.querySelector('a[href="/cuentas/login"]').click());
          await p.espera(900);
        }
        await entrar(p);
        p.comprobar((await ruta(p)) === "/explorar/evento/sindatos?cuando=30d", `no regresó al evento: ${await ruta(p)}`);
        const antes = pedidas.length;
        for (let i = 0; i < 4 && !(await ruta(p)).startsWith("/explorar?"); i++) {
          await p.evaluar(() => history.back());
          await p.espera(900);
        }
        p.comprobar((await ruta(p)) === "/explorar?cuando=30d" && pedidas.length === antes + 1, `${await ruta(p)}: reutilizó la lista de la sesión anterior`);
      },
    },
    // El botón del correo, en un teléfono sin sesión
    "correo-sin-sesion": {
      ruta: "/explorar/evento/feria1",
      sesion: null,
      api: { "POST /api/auth/login": { datos: { usuario: fundador } } },
      async pasos(p) {
        await p.espera(600);
        p.comprobar((await ruta(p)) === "/cuentas/login?volver=%2Fexplorar%2Fevento%2Fferia1", `no pide iniciar sesión: ${await ruta(p)}`);
        await p.revisar("login");
        await entrar(p);
        p.comprobar((await ruta(p)) === "/explorar/evento/feria1", `no regresó al evento: ${await ruta(p)}`);
        p.comprobar(await p.hayTexto("Feria del pan"), "no cargó la ficha");
      },
    },
    // `volver` lo puede armar cualquiera: solo vale Explorar
    ...Object.fromEntries(
      [
        ["externo", "https://evil.example/explorar"],
        ["sin-esquema", "//evil.example/explorar"],
        ["diagonal-invertida", "/\\evil.example"],
        ["script", "javascript:alert(1)"],
        ["puntos", "/explorar/../cuentas/login"],
        ["puntos-codificados", "/explorar/%2e%2e/cuentas/login"],
        ["parecido", "/explorarX"],
        ["login", "/cuentas/login"],
      ].map(([nombre, volver]) => [
        `volver-malo-${nombre}`,
        {
          anchos: [360],
          ruta: `/cuentas/login?volver=${encodeURIComponent(volver)}`,
          sesion: null,
          api: { "POST /api/auth/login": { datos: { usuario: fundador } } },
          async pasos(p) {
            await entrar(p);
            const destino = await p.evaluar(() => location.href.replace(location.origin, ""));
            p.comprobar(destino === "/inicio", `llevó a ${destino}`);
          },
        },
      ])
    ),
    // Con la sesión ya abierta, el login lleva directo
    "volver-con-sesion": {
      anchos: [360],
      ruta: "/cuentas/login?volver=%2Fexplorar%3Fcuando%3Dfin%26origen%3Dresumen",
      async pasos(p) {
        await p.espera(900);
        p.comprobar((await ruta(p)) === "/explorar?cuando=fin&origen=resumen", `llevó a ${await ruta(p)}`);
      },
    },
    // Volver antes de que responda «Voy a ir»
    "volver-antes": {
      anchos: [360],
      api: { "PUT /api/eventos/:id/asistencia": ({ params }) => ({ datos: { id: params.id, voyAIr: true, recordatorioAt: null, asistentes: 7 }, retraso: 1500 }) },
      async pasos(p) {
        await p.clic("Carrera sin lugar");
        await pulsar(p, "Voy a ir");
        await p.espera(100);
        await p.evaluar(() => history.back());
        await p.espera(500);
        p.comprobar(!(await p.hayTexto("7 personas")), "la prueba no llegó antes de la respuesta");
        await p.reposo();
        p.comprobar((await filas(p)).some((f) => f.startsWith("Carrera") && f.includes("7 personas") && f.includes("Vas a ir")), "la lista no refleja la respuesta");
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
        const ics = await leerIcs(p);
        const renglones = ics.split("\r\n");
        p.comprobar(renglones[0] === "BEGIN:VCALENDAR" && /DTSTART:\d{8}T\d{6}Z/.test(ics) && renglones.every((r) => new TextEncoder().encode(r).length <= 75), `calendario mal formado: ${ics}`);
        const fin = EVENTOS[2].fin.replace(/[-:]|\.\d{3}/g, "");
        p.comprobar(renglones.includes(`DTEND:${fin}`), `falta la hora de fin: ${ics}`);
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
      api: {
        "POST /api/posteos": { datos: { posteo: posteo(9) }, retraso: 300 },
        // La colonia del evento no se propone para la foto
        "GET /api/eventos/:id": ficha({ localidad: { ...LUGARES.tlaxcala[0], asentamiento: "Centro" } }),
        "GET /api/municipios/:clave/localidades": { datos: { municipio: "Tlaxcala", localidades: [{ clave: "0001", nombre: "Tlaxcala de Xicohténcatl", asentamientos: [{ id: "a1", nombre: "Centro", tipo: "colonia" }] }] } },
      },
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
        p.comprobar((await selects()) === "m33,0001,", `lugar propuesto: ${await selects()}`);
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
        p.comprobar(envio?.municipio === "m33" && envio.localidadClave === "0001" && !("lat" in envio) && !("asentamiento" in envio), `envío ${JSON.stringify(envio)}`);
        p.comprobar(await p.hayTexto("se creó con éxito"), "no confirma la publicación");
      },
    },
  },
};
