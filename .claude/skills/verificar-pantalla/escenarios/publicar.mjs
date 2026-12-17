// Formularios de una publicación: crear (con foto, ubicación y descarte), editar y reportar.
import { posteo, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const propio = posteo(0, { _idUsuario: yo });
const ajeno = posteo(1, { _idUsuario: usuario(3) });
const feed = (p) => ({ datos: [p, posteo(2, { _idUsuario: usuario(5) })], paginacion: { total: 2, next: null } });
const MUNICIPIOS = [["Apizaco", 5], ["Tlaxcala", 33]].map(([nombreMunicipio, claveMunicipio]) => ({ _id: `m${claveMunicipio}`, claveEntidad: 29, nombreEntidad: "Tlaxcala", claveMunicipio, nombreMunicipio, codigoPostal: "90300" }));

let enviados = [];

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
    "GET /api/municipios/:clave/localidades": { datos: { municipio: "Apizaco", localidades: [{ clave: "0024", nombre: "Santa María Texcalac" }] } },
    "POST /api/ubicacion/reverse": { datos: { municipio: { _id: "m5", nombreMunicipio: "Apizaco", nombreEntidad: "Tlaxcala" }, localidad_cercana: { clave: "0024", nombre: "Santa María Texcalac", distancia_metros: 420 } } },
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
        await pulsar(p, "Detectar mi ubicación");
        await p.espera(600);
        p.comprobar((await p.hayTexto("Detectada automáticamente")) && (await p.hayTexto("Cerca de")), "no muestra la ubicación detectada");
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
        await p.tecla("Escape");
        await p.espera(100);
        p.comprobar((await dialogos(p)) === 1, "se puede cerrar mientras publica");
        await p.espera(1600);
        const campos = await p.evaluar(() => window.__campos);
        p.comprobar(enviados.length === 1 && campos?.includes("img") && !campos.some((c) => /^(lat|lng|municipio)$/.test(c)), `campos enviados: ${campos}`);
        p.comprobar((await dialogos(p)) === 0 && (await scrollLibre(p)) && (await p.hayTexto("se creó con éxito")), "no termina de publicar");
      },
    },
    editar: {
      async pasos(p) {
        enviados = [];
        await abrirOpcion(p, "Editar");
        await comprobarCaja(p, "editar");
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
