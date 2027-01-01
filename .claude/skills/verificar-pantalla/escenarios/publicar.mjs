// Formularios de una publicación: crear (con foto, ubicación y descarte), editar y reportar.
import { posteo, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const propio = posteo(0, { _idUsuario: yo });
const ajeno = posteo(1, { _idUsuario: usuario(3) });
const feed = (p) => ({ datos: [p, posteo(2, { _idUsuario: usuario(5) })], paginacion: { total: 2, next: null } });
const MUNICIPIOS = [["Apizaco", 5], ["Tlaxcala", 33]].map(([nombreMunicipio, claveMunicipio]) => ({ _id: `m${claveMunicipio}`, claveEntidad: 29, nombreEntidad: "Tlaxcala", claveMunicipio, nombreMunicipio, codigoPostal: "90300" }));

let enviados = [];
let consultasGps = 0;
const APIZACO = { municipio: { _id: "m5", nombreMunicipio: "Apizaco", nombreEntidad: "Tlaxcala" }, localidad_cercana: null };

const dialogos = (p) => p.evaluar(() => document.querySelectorAll("[role=dialog]").length);
const scrollLibre = (p) => p.evaluar(() => document.body.style.overflow !== "hidden");
const tocarFondo = (p) => p.evaluar(() => [...document.querySelectorAll("[role=dialog]")].at(-1).parentElement.click());
/** Pulsa un botón del modal de encima: el aviso flotante también tiene una «Cerrar». */
const pulsar = (p, texto) =>
  p.evaluar((t) => [...[...document.querySelectorAll("[role=dialog]")].at(-1).querySelectorAll("button")].find((b) => b.innerText.trim() === t || b.getAttribute("aria-label") === t).click(), texto);
const escribir = (p, texto) =>
  p.evaluar((t) => {
    const c = document.querySelector("[role=dialog] textarea");
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(c, t);
    c.dispatchEvent(new Event("input", { bubbles: true }));
  }, texto);
const elegirFoto = (p) =>
  p.evaluar(async () => {
    const lienzo = Object.assign(document.createElement("canvas"), { width: 600, height: 900 });
    const c = lienzo.getContext("2d");
    c.fillStyle = "tan";
    c.fillRect(0, 0, 600, 900);
    const blob = await new Promise((r) => lienzo.toBlob(r, "image/jpeg"));
    const datos = new DataTransfer();
    datos.items.add(new File([blob], "foto.jpg", { type: "image/jpeg" }));
    const campo = document.querySelector("#imageInput");
    campo.files = datos.files;
    campo.dispatchEvent(new Event("change", { bubbles: true }));
  });

/** Cabe en la pantalla, solo se desplaza el cuerpo y el pie siempre está a la vista. */
async function comprobarCaja(p, nombre) {
  const m = await p.evaluar(() => {
    const d = [...document.querySelectorAll("[role=dialog]")].at(-1);
    const caja = d.getBoundingClientRect();
    const [, cuerpo, pie] = d.children;
    const bajos = [...d.querySelectorAll("button, label[for$=Input]")]
      .filter((b) => b.offsetParent && !["Quitar", "Emoji"].includes(b.innerText.trim()) && b.getBoundingClientRect().height < 43.5)
      .map((b) => b.innerText || b.getAttribute("aria-label"));
    const cortados = [...d.querySelectorAll("button")].filter((b) => b.scrollHeight > b.clientHeight + 13).map((b) => b.innerText);
    return { cortados, dentro: caja.top >= 0 && caja.bottom <= innerHeight, ancho: caja.width, pie: pie.getBoundingClientRect().bottom <= innerHeight, desborda: cuerpo.scrollWidth > cuerpo.clientWidth, sobra: d.scrollHeight - d.clientHeight, bajos };
  });
  p.comprobar(m.dentro && m.pie && !m.desborda && m.sobra <= 1 && m.ancho <= 500, `${nombre}: no cabe ${JSON.stringify(m)}`);
  p.comprobar(m.cortados.length === 0, `${nombre}: el texto se sale de ${m.cortados}`);
  p.comprobar(m.bajos.length === 0, `${nombre}: menos de 44px: ${m.bajos}`);
}
const bajarCuerpo = (p) => p.evaluar(() => { const c = [...document.querySelectorAll("[role=dialog]")].at(-1).children[1]; c.scrollTop = c.scrollHeight; });

const elegirMunicipio = (p, valor) =>
  p.evaluar((v) => {
    const s = document.querySelector("[role=dialog] select");
    s.value = v;
    s.dispatchEvent(new Event("change", { bubbles: true }));
  }, valor);
/** La API simulada no lee FormData: los campos de cada envío se apuntan en window.__envios. */
const apuntarEnvios = (p) =>
  p.evaluar(() => {
    window.__envios = [];
    const original = window.fetch;
    window.fetch = (u, o) => {
      if (o?.body instanceof FormData) window.__envios.push(Object.fromEntries([...o.body].filter(([, v]) => typeof v === "string")));
      return original(u, o);
    };
  });
const envios = (p) => p.evaluar(() => window.__envios);
const AVISO = "¿Dónde tomaste esta foto?";
/** Crear con una foto ya elegida; el GPS simulado cuenta cuántas veces se pide. */
const prepararCrear = async (p, gps = "negado") => {
  await p.evaluar((modo) => {
    window.__gps = 0;
    navigator.geolocation.getCurrentPosition = (ok, mal) => {
      window.__gps++;
      if (modo === "lento") window.__responderGps = () => ok({ coords: { latitude: 19.41, longitude: -98.14 } });
      else if (modo === "negado") mal({ code: 1, message: "User denied Geolocation" });
      else ok({ coords: { latitude: 19.04, longitude: -98.2 } });
    };
  }, gps);
  await apuntarEnvios(p);
  await abrirCrear(p);
  await p.espera(200);
  await elegirFoto(p);
  await p.espera(500);
  p.comprobar((await p.evaluar(() => window.__gps)) === 0, "pide el GPS sin tocar el botón");
};
const responderGps = (p) => p.evaluar(() => window.__responderGps());
const elegirLocalidad = (p, valor) =>
  p.evaluar((v) => {
    const s = document.querySelector("[role=dialog] [aria-label='Seleccionar localidad']");
    s.value = v;
    s.dispatchEvent(new Event("change", { bubbles: true }));
  }, valor);
/** Lo elegido a mano mientras el GPS buscaba se conserva y se envía sin coordenadas. */
const mandaLoElegido = async (p) => {
  const visto = await p.evaluar(() => [...document.querySelectorAll("[role=dialog] select")].map((s) => s.value).join());
  p.comprobar(visto === "m33,0024" && (await p.hayTexto("Selección manual")), `el GPS tardío cambia lo elegido: ${visto}`);
  await pulsar(p, "Publicar");
  await p.espera(200);
  const e = await envios(p);
  p.comprobar(e.length === 1 && e[0].municipio === "m33" && e[0].localidadClave === "0024" && !("lat" in e[0]) && !("lng" in e[0]), `envío: ${JSON.stringify(e)}`);
};
/** Botón principal del modal de encima (el último del pie). */
const principal = (p) =>
  p.evaluar(() => {
    const b = [...[...document.querySelectorAll("[role=dialog]")].at(-1).querySelectorAll("button")].at(-1);
    return { texto: b.innerText, off: b.disabled };
  });
const verSeccion = (p) => p.evaluar(() => document.querySelector("[role=dialog] select").scrollIntoView({ block: "end" }));
const publicado = async (p) => {
  await p.espera(1900);
  p.comprobar((await dialogos(p)) === 0 && (await scrollLibre(p)) && (await p.hayTexto("se creó con éxito")), "no termina de publicar");
};
const sinLugar = (e) => !["municipio", "ciudad", "estado", "pais", "localidadClave", "lat", "lng"].some((c) => c in e);

const abrirCrear = (p) => p.evaluar(() => document.querySelector("[aria-label=Postear]").click());
const abrirOpcion = async (p, opcion) => {
  await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
  await p.espera(200);
  await pulsar(p, opcion);
  await p.espera(400);
};

export default {
  ruta: "/inicio",
  sesion: yo,
  api: {
    "GET /api/posteos": feed(propio),
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "GET /api/municipios": { datos: { municipios: MUNICIPIOS } },
    "GET /api/municipios/:clave/localidades": { datos: { municipio: "Apizaco", localidades: [{ clave: "0024", nombre: "Santa María Texcalac", asentamientos: [] }] } },
    "POST /api/ubicacion/reverse": { datos: { municipio: { _id: "m5", nombreMunicipio: "Apizaco", nombreEntidad: "Tlaxcala" }, localidad_cercana: { clave: "0024", nombre: "Santa María Texcalac", distancia_metros: 420 }, asentamiento_sugerido: null } },
    "POST /api/posteos": ({ body }) => (enviados.push(body), { datos: { posteo: posteo(9, { _idUsuario: yo, texto: "Recién publicada" }) }, retraso: 1500 }),
    "PUT /api/posteos/:id": ({ body }) => (enviados.push(body), { datos: { posteo: { texto: "Texto nuevo", visibilidad: "perfil" } }, retraso: 1500 }),
    "POST /api/reportes/:id": { datos: { reporteId: "r1" }, retraso: 1500 },
  },
  casos: {
    crear: {
      async pasos(p) {
        enviados = [];
        await abrirCrear(p);
        await p.espera(400);
        await comprobarCaja(p, "sin foto");
        const b = await p.evaluar(() => {
          const x = [...document.querySelectorAll("[role=dialog] button")].find((e) => e.innerText === "Publicar");
          return { off: x.disabled, opacidad: Number(getComputedStyle(x).opacity), foco: document.activeElement.getAttribute("aria-label") };
        });
        p.comprobar(b.off && b.opacidad < 0.5 && b.foco === "Cerrar", `sin foto: ${JSON.stringify(b)}`);
        await p.revisar("vacio");
        // Sin nada que perder, cierra directo
        for (const [nombre, cerrar] of [["Escape", () => p.tecla("Escape")], ["el fondo", () => tocarFondo(p)], ["la X", () => pulsar(p, "Cerrar")]]) {
          await cerrar();
          await p.espera(200);
          p.comprobar((await dialogos(p)) === 0 && (await scrollLibre(p)), `no cierra con ${nombre}`);
          await abrirCrear(p);
          await p.espera(200);
          p.comprobar(!(await scrollLibre(p)), "el fondo se desplaza");
        }

        await elegirFoto(p);
        await p.espera(500);
        await p.evaluar(() => {
          navigator.geolocation.getCurrentPosition = (ok) => ok({ coords: { latitude: 19.41, longitude: -98.14 } });
        });
        await pulsar(p, "Estoy aquí ahora");
        await p.espera(600);
        p.comprobar((await p.hayTexto("Detectada automáticamente")) && (await p.hayTexto("Localidad: Santa María Texcalac")), "no muestra la ubicación detectada");
        p.comprobar(!(await p.evaluar(() => /Cerca de|\d+ m\b/.test(document.querySelector("[role=dialog] .alert-success").innerText))), "muestra la distancia a la localidad");
        // Cambiar la localidad conserva el GPS: el recuadro sigue a la elegida
        const elegirLocalidad = async (clave) => {
          await p.evaluar((c) => {
            const s = document.querySelector("[role=dialog] [aria-label='Seleccionar localidad']");
            s.value = c;
            s.dispatchEvent(new Event("change", { bubbles: true }));
          }, clave);
          await p.espera(200);
        };
        await elegirLocalidad("");
        p.comprobar(!(await p.hayTexto("Localidad: ")) && (await p.hayTexto("Detectada automáticamente")), "sin localidad, sigue mostrando la detectada");
        await elegirLocalidad("0024");
        p.comprobar(await p.hayTexto("Localidad: Santa María Texcalac"), "no muestra la localidad elegida");
        await escribir(p, "Una foto de prueba");
        await pulsar(p, "Solo perfil\nSolo se muestra en tu perfil; no aparece en el inicio.");
        await p.espera(200);
        p.comprobar((await p.evaluar(() => [...document.querySelectorAll("[role=dialog] [aria-pressed]")].map((e) => e.getAttribute("aria-pressed")).join())) === "false,true", "visibilidad mal marcada");
        await comprobarCaja(p, "con foto");
        await p.revisar("con-foto");
        await p.evaluar(() => document.querySelector("[role=dialog] .alert-success").scrollIntoView({ block: "center" }));
        await p.revisar("ubicacion");
        await bajarCuerpo(p);
        await p.revisar("abajo");

        // Con una foto elegida siempre se pregunta antes de perderla
        for (const [nombre, cerrar] of [["Escape", () => p.tecla("Escape")], ["el fondo", () => tocarFondo(p)], ["«Cancelar»", () => pulsar(p, "Cancelar")]]) {
          await cerrar();
          await p.espera(200);
          p.comprobar((await dialogos(p)) === 2 && (await p.hayTexto("Descartar publicación")), `${nombre} no pide confirmar`);
          await p.tecla("Escape");
          await p.espera(200);
          p.comprobar((await dialogos(p)) === 1, "Escape debe cerrar solo la confirmación");
        }
        await pulsar(p, "Cerrar");
        await p.espera(200);
        await p.revisar("descartar");
        await pulsar(p, "Descartar");
        await p.espera(300);
        p.comprobar((await dialogos(p)) === 0 && (await scrollLibre(p)), "no descarta");

        // La siguiente publicación no hereda nada de la descartada
        await abrirCrear(p);
        await p.espera(200);
        await elegirFoto(p);
        await p.espera(400);
        p.comprobar(!(await p.hayTexto("Detectada automáticamente")) && (await p.evaluar(() => document.querySelector("[role=dialog] textarea").value)) === "", "conserva datos de la descartada");
        // La API simulada no lee FormData: los campos se apuntan al enviarlos
        await p.evaluar(() => {
          const original = window.fetch;
          window.fetch = (u, o) => {
            if (o?.body instanceof FormData) window.__campos = [...o.body.keys()];
            return original(u, o);
          };
        });
        await pulsar(p, "Publicar");
        await p.espera(200);
        await pulsar(p, "Publicar sin ubicación");
        await p.espera(200);
        await p.tecla("Escape");
        await p.espera(100);
        p.comprobar((await dialogos(p)) === 1, "se puede cerrar mientras publica");
        await p.espera(1600);
        const campos = await p.evaluar(() => window.__campos);
        p.comprobar(enviados.length === 1 && campos?.includes("img") && !campos.some((c) => /^(lat|lng|municipio)$/.test(c)), `campos enviados: ${campos}`);
        p.comprobar((await dialogos(p)) === 0 && (await scrollLibre(p)) && (await p.hayTexto("se creó con éxito")), "no termina de publicar");
      },
    },
    "recordatorio-agregar": {
      async pasos(p) {
        await prepararCrear(p);
        await verSeccion(p);
        await p.revisar("seccion");
        await bajarCuerpo(p);
        await pulsar(p, "Publicar");
        await p.espera(300);
        p.comprobar((await dialogos(p)) === 2 && (await p.hayTexto(AVISO)), "no recuerda la ubicación");
        await p.revisar("aviso");
        await pulsar(p, "Agregar ubicación");
        await p.espera(300);
        const f = await p.evaluar(() => {
          const r = document.activeElement.getBoundingClientRect();
          const c = document.querySelector("[role=dialog]").children[1].getBoundingClientRect();
          return { grupo: document.activeElement.getAttribute("role"), texto: document.activeElement.innerText.slice(0, 40), visible: r.top >= c.top - 1 && r.top < c.bottom - 100 };
        });
        p.comprobar((await dialogos(p)) === 1 && f.grupo === "group" && f.texto.includes("¿Dónde tomaste la foto?") && f.visible, `no lleva a la sección: ${JSON.stringify(f)}`);
        await p.revisar("tras-agregar");
        await elegirMunicipio(p, "m5");
        await p.espera(400);
        await pulsar(p, "Publicar");
        await p.espera(200);
        const e = await envios(p);
        p.comprobar(e.length === 1 && e[0].municipio === "m5" && e[0].ciudad === "Apizaco" && !("lat" in e[0]) && !("localidadClave" in e[0]), `envío: ${JSON.stringify(e)}`);
        await publicado(p);
      },
    },
    "recordatorio-sin": {
      async pasos(p) {
        await prepararCrear(p);
        await pulsar(p, "Publicar");
        await p.espera(200);
        // Dos toques seguidos, antes de que React vuelva a pintar
        await p.evaluar(() => {
          const b = [...document.querySelectorAll("[role=dialog] button")].find((x) => x.innerText === "Publicar sin ubicación");
          b.click();
          b.click();
        });
        await p.espera(200);
        const e = await envios(p);
        p.comprobar(e.length === 1 && sinLugar(e[0]), `envío: ${JSON.stringify(e)}`);
        await publicado(p);
      },
    },
    "recordatorio-una-vez": {
      anchos: [390],
      api: { "POST /api/posteos": { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } } },
      async pasos(p) {
        await prepararCrear(p);
        for (const [nombre, cerrar] of [["Escape", () => p.tecla("Escape")], ["la X", () => pulsar(p, "Cerrar")], ["el fondo", () => tocarFondo(p)]]) {
          await pulsar(p, "Publicar");
          await p.espera(200);
          p.comprobar(await p.hayTexto(AVISO), `foto nueva: no recuerda (${nombre})`);
          await cerrar();
          await p.espera(300);
          p.comprobar((await dialogos(p)) === 1 && !(await p.hayTexto("Descartar publicación")) && !(await scrollLibre(p)) && (await envios(p)).length === 0, `${nombre} debe cerrar solo el aviso`);
          // Cambiar de foto vuelve a permitir el recordatorio
          await pulsar(p, "Quitar imagen");
          await p.espera(200);
          await elegirFoto(p);
          await p.espera(400);
        }
        await pulsar(p, "Publicar");
        await p.espera(200);
        await p.tecla("Escape");
        await pulsar(p, "Publicar");
        await p.espera(500);
        p.comprobar((await envios(p)).length === 1 && !(await p.hayTexto(AVISO)), "insiste por segunda vez");
        // Tras un fallo se puede reintentar, sin otro aviso
        await pulsar(p, "Publicar");
        await p.espera(500);
        p.comprobar((await envios(p)).length === 2 && (await dialogos(p)) === 1, "tras un fallo no deja reintentar");
      },
    },
    "con-municipio": {
      async pasos(p) {
        await prepararCrear(p);
        await elegirMunicipio(p, "m33");
        await p.espera(400);
        await verSeccion(p);
        await p.revisar("elegido");
        await pulsar(p, "Publicar");
        await p.espera(200);
        const e = await envios(p);
        p.comprobar(!(await p.hayTexto(AVISO)) && e.length === 1 && e[0].municipio === "m33", `envío: ${JSON.stringify(e)}`);
        await publicado(p);
      },
    },
    "solo-perfil": {
      async pasos(p) {
        await prepararCrear(p);
        await p.evaluar(() => document.querySelectorAll("[role=dialog] [aria-pressed]")[1].click());
        await p.espera(200);
        await pulsar(p, "Publicar");
        await p.espera(200);
        const e = await envios(p);
        p.comprobar(!(await p.hayTexto(AVISO)) && e.length === 1 && e[0].visibilidad === "perfil" && sinLugar(e[0]), `envío: ${JSON.stringify(e)}`);
        await publicado(p);
      },
    },
    "gps-negado": {
      async pasos(p) {
        await prepararCrear(p);
        await pulsar(p, "Estoy aquí ahora");
        await p.espera(400);
        p.comprobar(await p.hayTexto("No pudimos detectarla. Elige el municipio aquí abajo"), "no avisa del fallo del GPS");
        await verSeccion(p);
        await p.revisar("fallo");
        await comprobarCaja(p, "gps negado");
        await elegirMunicipio(p, "m5");
        await p.espera(400);
        p.comprobar(!(await p.hayTexto("No pudimos detectarla")) && (await p.hayTexto("Selección manual")), "el fallo sigue tras elegir el municipio");
        // Una foto nueva no hereda el aviso de fallo
        await pulsar(p, "Quitar");
        await p.espera(200);
        p.comprobar(!(await p.hayTexto("No pudimos detectarla")), "al quitar el municipio reaparece un fallo anterior del GPS");
        await pulsar(p, "Estoy aquí ahora");
        await p.espera(300);
        await pulsar(p, "Quitar imagen");
        await p.espera(200);
        await elegirFoto(p);
        await p.espera(400);
        p.comprobar(!(await p.hayTexto("No pudimos detectarla")), "la foto nueva hereda el fallo del GPS");
      },
    },
    "gps-fuera": {
      anchos: [390],
      api: { "POST /api/ubicacion/reverse": { estado: 404, error: { code: "NOT_FOUND", status: 404 } } },
      async pasos(p) {
        await prepararCrear(p, "fuera");
        await pulsar(p, "Estoy aquí ahora");
        await p.espera(500);
        p.comprobar(await p.hayTexto("No pudimos detectarla"), "fuera de Tlaxcala no avisa");
        await pulsar(p, "Publicar");
        await p.espera(200);
        p.comprobar(await p.hayTexto(AVISO), "coordenadas sin municipio deben contar como sin ubicación");
        await pulsar(p, "Publicar sin ubicación");
        await p.espera(200);
        const e = await envios(p);
        p.comprobar(e.length === 1 && sinLugar(e[0]), `envía el lugar sin que se vea: ${JSON.stringify(e)}`);
        await publicado(p);
      },
    },
    // La persona elige a mano mientras el GPS todavía busca
    "gps-tardio-fuera": {
      anchos: [390],
      api: { "POST /api/ubicacion/reverse": { estado: 404, error: { code: "NOT_FOUND", status: 404 } } },
      async pasos(p) {
        await prepararCrear(p, "lento");
        await pulsar(p, "Estoy aquí ahora");
        await p.espera(100);
        await elegirMunicipio(p, "m33");
        await p.espera(400);
        await elegirLocalidad(p, "0024");
        await responderGps(p);
        await p.espera(500);
        await mandaLoElegido(p);
      },
    },
    "gps-tardio-dentro": {
      anchos: [390],
      api: { "POST /api/ubicacion/reverse": { datos: { municipio: { _id: "m5", nombreMunicipio: "Apizaco", nombreEntidad: "Tlaxcala" }, localidad_cercana: null }, retraso: 1200 } },
      async pasos(p) {
        await prepararCrear(p, "lento");
        await pulsar(p, "Estoy aquí ahora");
        await responderGps(p);
        await p.espera(100);
        await elegirMunicipio(p, "m33");
        await p.espera(400);
        await elegirLocalidad(p, "0024");
        await p.espera(1300);
        await mandaLoElegido(p);
      },
    },
    "gps-tardio-otra-foto": {
      anchos: [390],
      async pasos(p) {
        await prepararCrear(p, "lento");
        await pulsar(p, "Estoy aquí ahora");
        await pulsar(p, "Quitar imagen");
        await p.espera(200);
        p.comprobar((await principal(p)).texto === "Publicar", "sin foto sigue diciendo que ubica");
        await elegirFoto(p);
        await p.espera(400);
        await responderGps(p);
        await p.espera(500);
        p.comprobar(!(await p.hayTexto("Detectada automáticamente")), "la foto nueva recibe la ubicación pedida para la anterior");
      },
    },
    // Con la detección en curso no se publica: saldría sin la ubicación que la persona pidió
    "gps-espera": {
      api: { "POST /api/ubicacion/reverse": { datos: APIZACO } },
      async pasos(p) {
        await prepararCrear(p, "lento");
        await p.evaluar(() => document.querySelectorAll("[role=dialog] [aria-pressed]")[1].click());
        await pulsar(p, "Estoy aquí ahora");
        await p.espera(200);
        const b = await principal(p);
        p.comprobar(b.off && b.texto === "Ubicando…", `se puede publicar mientras detecta: ${JSON.stringify(b)}`);
        await verSeccion(p);
        await p.revisar("detectando");
        await comprobarCaja(p, "detectando");
        // Siempre hay salida sin esperar al GPS
        await pulsar(p, "Quitar");
        await p.espera(200);
        p.comprobar(!(await principal(p)).off && (await p.hayTexto("Estoy aquí ahora")), "«Quitar» no detiene la detección");
        await pulsar(p, "Estoy aquí ahora");
        await p.espera(100);
        await responderGps(p);
        await p.espera(500);
        await pulsar(p, "Publicar");
        await p.espera(200);
        const e = await envios(p);
        p.comprobar(e.length === 1 && e[0].municipio === "m5" && e[0].lat === "19.41", `envío: ${JSON.stringify(e)}`);
        await publicado(p);
      },
    },
    "gps-espera-editar": {
      anchos: [360, 390],
      api: { "POST /api/ubicacion/reverse": () => (consultasGps++, { datos: APIZACO }) },
      async pasos(p) {
        consultasGps = 0;
        await p.evaluar(() => {
          navigator.geolocation.getCurrentPosition = (ok) => {
            window.__responderGps = () => ok({ coords: { latitude: 19.41, longitude: -98.14 } });
          };
        });
        await abrirOpcion(p, "Editar");
        await pulsar(p, "Detectar mi ubicación");
        await p.espera(200);
        const b = await principal(p);
        p.comprobar(b.off && b.texto === "Ubicando…", `se puede guardar mientras detecta: ${JSON.stringify(b)}`);
        await p.revisar("detectando");
        // Cerrar abandona la detección: el lugar ya no se consulta
        await p.tecla("Escape");
        await p.espera(200);
        p.comprobar((await dialogos(p)) === 1, "no deja cerrar mientras detecta");
        await responderGps(p);
        await p.espera(400);
        p.comprobar(consultasGps === 0, "consulta el lugar con el modal cerrado");
      },
    },
    "gps-tardio-editar": {
      anchos: [390],
      api: { "POST /api/ubicacion/reverse": { estado: 404, error: { code: "NOT_FOUND", status: 404 } } },
      async pasos(p) {
        enviados = [];
        await p.evaluar(() => {
          navigator.geolocation.getCurrentPosition = (ok) => {
            window.__responderGps = () => ok({ coords: { latitude: 19.41, longitude: -98.14 } });
          };
        });
        await abrirOpcion(p, "Editar");
        await pulsar(p, "Detectar mi ubicación");
        await p.espera(100);
        await elegirMunicipio(p, "m33");
        await p.espera(400);
        await responderGps(p);
        await p.espera(500);
        await pulsar(p, "Guardar");
        await p.espera(300);
        p.comprobar(enviados.length === 1 && enviados[0].municipio === "m33" && !("lat" in enviados[0]), `envío: ${JSON.stringify(enviados)}`);
      },
    },
    editar: {
      async pasos(p) {
        enviados = [];
        await abrirOpcion(p, "Editar");
        await comprobarCaja(p, "editar");
        for (const t of ["Detectar mi ubicación", "Selección de ubicación manual"]) p.comprobar(await p.hayTexto(t), `editar cambió: falta «${t}»`);
        p.comprobar(!(await p.hayTexto("Estoy aquí ahora")), "editar muestra textos de crear");
        await p.tecla("Escape");
        await p.espera(300);
        p.comprobar((await dialogos(p)) === 1, "sin cambios, Escape debe cerrar solo la edición");
        await pulsar(p, "Editar");
        await p.espera(400);
        await p.evaluar(() => {
          const s = document.querySelector("[role=dialog] [aria-label='Seleccionar municipio']");
          s.value = "m5";
          s.dispatchEvent(new Event("change", { bubbles: true }));
        });
        await p.espera(400);
        p.comprobar(await p.hayTexto("Selección manual"), "no muestra la selección manual");
        await p.revisar("formulario");
        await bajarCuerpo(p);
        await p.revisar("abajo");
        await tocarFondo(p);
        await p.espera(200);
        p.comprobar(await p.hayTexto("Descartar cambios"), "pierde los cambios sin preguntar");
        await p.revisar("descartar");
        await pulsar(p, "Cancelar");
        await escribir(p, "Texto nuevo");
        await p.espera(100);
        // El aviso de éxito se ve 600 ms: un segundo toque no guarda otra vez
        await pulsar(p, "Guardar");
        await p.espera(1700);
        await pulsar(p, "Guardar");
        await p.espera(1300);
        p.comprobar(enviados.length === 1 && (await p.hayTexto("Texto nuevo")) && (await scrollLibre(p)), `guardó ${enviados.length} veces`);
      },
    },
    reportar: {
      api: { "GET /api/posteos": feed(ajeno) },
      async pasos(p) {
        await abrirOpcion(p, "Reportar publicación");
        await comprobarCaja(p, "reportar");
        await p.revisar("motivos");
        await p.evaluar(() => document.querySelector("input[value=otro]").click());
        await p.espera(200);
        await pulsar(p, "Enviar reporte");
        await p.espera(300);
        await bajarCuerpo(p);
        await comprobarCaja(p, "reportar otro");
        await p.revisar("otro");
        await escribir(p, "Motivo de prueba");
        await pulsar(p, "Enviar reporte");
        await p.espera(200);
        await p.tecla("Escape");
        await p.espera(100);
        p.comprobar((await dialogos(p)) >= 1, "se puede cerrar mientras envía");
        await p.espera(2000);
        p.comprobar((await dialogos(p)) === 0 && (await scrollLibre(p)), "no termina de reportar");
      },
    },
  },
};
