// Colonia o barrio opcional al crear y editar: sugerencia del GPS sin marcar, selector, envío, etiqueta y 400.
import { posteo, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const MATAMOROS = { id: "a1", nombre: "Mariano Matamoros", tipo: "colonia" };
const LARGA = { id: "a2", nombre: "Quinta Sección Colonia Agrícola de Dolores", tipo: "otro" };
const COLONIAS = [{ id: "a3", nombre: "Los Pinos", tipo: "barrio" }, { id: "a4", nombre: "Los Pinos", tipo: "colonia" }, MATAMOROS, LARGA];
const MUNICIPIOS = [["Huamantla", 13], ["Tlaxcala", 33]].map(([nombreMunicipio, claveMunicipio]) => ({ _id: `m${claveMunicipio}`, claveEntidad: 29, nombreEntidad: "Tlaxcala", claveMunicipio, nombreMunicipio, codigoPostal: "90500" }));
const localidades = (asentamientos = COLONIAS) => [
  { clave: "0001", nombre: "Huamantla", asentamientos },
  { clave: "0024", nombre: "Benito Juárez", asentamientos: [] },
];
const SIN_CAMPOS = localidades().map(({ clave, nombre }) => ({ clave, nombre }));
const REVERSE = { municipio: { _id: "m13", nombreMunicipio: "Huamantla", nombreEntidad: "Tlaxcala" }, localidad_cercana: { clave: "0001", nombre: "Huamantla", distancia_metros: 420 } };

const GPS = { type: "Point", coordinates: [-97.92, 19.31] };
const UBICACION = { municipio: "m13", ciudad: "Huamantla", estado: "Tlaxcala", pais: "México", localidadClave: "0001", localidadNombre: "Huamantla", esExacta: true, coordinates: GPS };
const CON_COLONIA = { ...UBICACION, asentamiento: "a1", asentamientoNombre: "Mariano Matamoros" };
const feed = (ubicacion, otra = { ...CON_COLONIA, localidadNombre: "Benito Juárez", asentamiento: "a2", asentamientoNombre: LARGA.nombre, coordinates: null }) => ({
  datos: [posteo(0, { _idUsuario: yo, ubicacion }), posteo(1, { _idUsuario: usuario(4), ubicacion: otra })],
  paginacion: { total: 2, next: null },
});
const ERROR_400 = { estado: 400, error: { code: "BAD_REQUEST", status: 400, detail: "La colonia no pertenece a la localidad seleccionada" } };

let puts = [];
let catalogos = 0;
let fallar = false;

const pulsar = (p, texto) =>
  p.evaluar((t) => [...[...document.querySelectorAll("[role=dialog]")].at(-1).querySelectorAll("button")].find((b) => b.innerText.trim() === t || b.getAttribute("aria-label") === t).click(), texto);
/** n: 0 municipio, 1 localidad, 2 colonia */
const elegir = async (p, n, valor) => {
  await p.evaluar(([i, v]) => {
    const s = document.querySelectorAll("[role=dialog] select")[i];
    s.value = v;
    s.dispatchEvent(new Event("change", { bubbles: true }));
  }, [n, valor]);
  await p.espera(400);
};
const selects = (p) => p.evaluar(() => [...document.querySelectorAll("[role=dialog] select")].map((s) => s.value).join());
const casilla = (p) => p.evaluar(() => document.querySelector("[role=dialog] input[type=checkbox]")?.checked ?? null);
const marcar = async (p) => {
  await p.evaluar(() => document.querySelector("[role=dialog] input[type=checkbox]").click());
  await p.espera(150);
};
const recuadro = (p) => p.evaluar(() => document.querySelector("[role=dialog] .alert-success")?.innerText ?? "");
const verSeccion = (p) => p.evaluar(() => [...document.querySelectorAll("[role=dialog] select")].at(-1).scrollIntoView({ block: "end" }));
const noDesborda = async (p, nombre) => {
  const m = await p.evaluar(() => {
    const c = document.querySelector("[role=dialog] select").closest("[role=dialog]").children[1];
    const fila = document.querySelector("[role=dialog] input[type=checkbox]")?.closest("label");
    const bajos = [...document.querySelectorAll("[role=dialog] select"), fila].filter((e) => e && e.getBoundingClientRect().height < 43.5).length;
    return { sobra: c.scrollWidth - c.clientWidth, bajos };
  });
  p.comprobar(m.sobra <= 0 && m.bajos === 0, `${nombre}: ${JSON.stringify(m)}`);
};
const elegirFoto = async (p) => {
  await p.evaluar(async () => {
    const lienzo = Object.assign(document.createElement("canvas"), { width: 600, height: 400 });
    lienzo.getContext("2d").fillRect(0, 0, 600, 400);
    const blob = await new Promise((r) => lienzo.toBlob(r, "image/jpeg"));
    const datos = new DataTransfer();
    datos.items.add(new File([blob], "foto.jpg", { type: "image/jpeg" }));
    const campo = document.querySelector("#imageInput");
    campo.files = datos.files;
    campo.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await p.espera(500);
};
/** El GPS responde al llamar a `responder`; los campos de cada FormData quedan en window.__envios. */
const preparar = (p) =>
  p.evaluar(() => {
    navigator.geolocation.getCurrentPosition = (ok) => {
      window.__gps = () => ok({ coords: { latitude: 19.31, longitude: -97.92 } });
    };
    window.__envios = [];
    const original = window.fetch;
    window.fetch = (u, o) => {
      if (o?.body instanceof FormData) window.__envios.push(Object.fromEntries([...o.body].filter(([, v]) => typeof v === "string")));
      return original(u, o);
    };
  });
const abrirCrear = async (p) => {
  await preparar(p);
  await p.evaluar(() => document.querySelector("[aria-label=Postear]").click());
  await p.espera(300);
  await elegirFoto(p);
};
const responder = async (p) => {
  await p.evaluar(() => window.__gps());
  await p.espera(600);
};
const detectar = async (p, boton = "Estoy aquí ahora") => {
  await pulsar(p, boton);
  await p.espera(100);
  await responder(p);
};
const publicar = async (p) => {
  await pulsar(p, "Publicar");
  await p.espera(400);
  return (await p.evaluar(() => window.__envios)).at(-1);
};
const abrirEditar = async (p) => {
  puts = [];
  await preparar(p);
  await p.evaluar(() => document.querySelector(".card [aria-label='Opciones de la publicación']").click());
  await p.espera(200);
  await pulsar(p, "Editar");
  await p.espera(600);
};
const guardar = async (p) => {
  await pulsar(p, "Guardar");
  await p.espera(400);
  return puts.at(-1);
};
const escribir = (p, texto) =>
  p.evaluar((t) => {
    const c = document.querySelector("[role=dialog] textarea");
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(c, t);
    c.dispatchEvent(new Event("input", { bubbles: true }));
  }, texto);
const json = JSON.stringify;
const ubicacionCompleta = (b) => b?.municipio === "m13" && b.ciudad === "Huamantla" && b.localidadClave === "0001" && b.lat === 19.31 && b.lng === -97.92;

export default {
  ruta: "/inicio",
  sesion: yo,
  anchos: [390],
  api: {
    "GET /api/posteos": feed(CON_COLONIA),
    "GET /api/followers/sugerencias": { datos: { sugerencias: [] } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "GET /api/municipios": { datos: { municipios: MUNICIPIOS } },
    "GET /api/municipios/:clave/localidades": { datos: { municipio: "Huamantla", localidades: localidades() } },
    "POST /api/ubicacion/reverse": { datos: { ...REVERSE, asentamiento_sugerido: MATAMOROS } },
    "POST /api/posteos": { datos: { posteo: posteo(9, { _idUsuario: yo }) }, retraso: 300 },
    "PUT /api/posteos/:id": ({ body }) => {
      puts.push(body);
      const u = body.municipio ? { ...UBICACION, asentamiento: body.asentamiento ?? null, asentamientoNombre: COLONIAS.find((c) => c.id === body.asentamiento)?.nombre ?? null } : CON_COLONIA;
      return { datos: { posteo: { texto: body.texto, ubicacion: u } } };
    },
  },
  casos: {
    // Tarjetas: etiqueta corta y la más larga del catálogo
    etiquetas: {
      anchos: [360, 390, 768, 1280],
      async pasos(p) {
        p.comprobar(await p.hayTexto("Mariano Matamoros, Huamantla"), "etiqueta con colonia");
        p.comprobar(!(await p.hayTexto("Huamantla, Huamantla")), "repite nombres");
        p.comprobar(await p.hayTexto(`${LARGA.nombre}, Benito Juárez, Huamantla`), "etiqueta larga");
        const fuera = await p.evaluar(() => [...document.querySelectorAll(".card-header")].filter((c) => c.scrollWidth > c.clientWidth + 1).length);
        p.comprobar(fuera === 0, "la etiqueta desborda la tarjeta");
        await p.evaluar(() => document.querySelectorAll(".card-header")[1].scrollIntoView({ block: "center", behavior: "instant" }));
        await p.espera(300);
        await p.revisar("larga");
      },
    },
    "a-selector": {
      anchos: [360, 390, 768, 1280],
      async pasos(p) {
        await abrirCrear(p);
        await elegir(p, 0, "m13");
        p.comprobar((await selects(p)) === "m13,", "colonia sin localidad");
        await elegir(p, 1, "0024");
        p.comprobar((await selects(p)) === "m13,0024", "selector en una localidad sin colonias");
        await elegir(p, 1, "0001");
        p.comprobar((await selects(p)) === "m13,0001,", "no sale el selector, o sale con algo elegido");
        const opciones = await p.evaluar(() => [...document.querySelectorAll("[role=dialog] select")[2].options].map((o) => o.text).join("|"));
        p.comprobar(opciones === `Sin colonia o barrio|Los Pinos (barrio)|Los Pinos (colonia)|Mariano Matamoros (colonia)|${LARGA.nombre}`, opciones);
        p.comprobar((await p.hayTexto("Se verá en tu publicación")) && (await casilla(p)) === null, "aviso o casilla sin GPS");
        await elegir(p, 2, "a2");
        p.comprobar((await recuadro(p)).includes(LARGA.nombre), "el recuadro no muestra la elegida");
        await verSeccion(p);
        await noDesborda(p, "crear");
        await p.revisar("elegida");
        const e = await publicar(p);
        p.comprobar(e.asentamiento === "a2" && e.localidadClave === "0001" && !("lat" in e), json(e));
      },
    },
    "b-sugerida-sin-marcar": {
      async pasos(p) {
        await abrirCrear(p);
        await detectar(p);
        p.comprobar((await casilla(p)) === false && (await selects(p)) === "m13,0001,", "la sugerencia sale marcada");
        p.comprobar(!(await recuadro(p)).includes("Matamoros"), "el recuadro muestra la sugerida");
        const e = await publicar(p);
        p.comprobar(e.municipio === "m13" && e.lat === "19.31" && !("asentamiento" in e), json(e));
      },
    },
    "c-sugerida-marcada": {
      anchos: [360, 390, 768, 1280],
      async pasos(p) {
        await abrirCrear(p);
        await detectar(p);
        await p.evaluar(() => document.querySelector("[role=dialog] .alert-success").scrollIntoView({ block: "start" }));
        await noDesborda(p, "sugerencia");
        await p.revisar("sin-marcar");
        await marcar(p);
        p.comprobar((await selects(p)) === "m13,0001,a1" && (await recuadro(p)).includes("Matamoros"), "marcarla no la elige");
        await p.revisar("marcada");
        await marcar(p);
        p.comprobar((await selects(p)) === "m13,0001,", "desmarcarla no la quita");
        await elegir(p, 2, "a1");
        p.comprobar((await casilla(p)) === true, "el selector no marca la casilla");
        await elegir(p, 2, "a3");
        p.comprobar((await casilla(p)) === false, "otra colonia deja la casilla marcada");
        await marcar(p);
        const e = await publicar(p);
        p.comprobar(e.asentamiento === "a1" && e.lat === "19.31", json(e));
      },
    },
    "limpiezas-al-crear": {
      async pasos(p) {
        await abrirCrear(p);
        await detectar(p);
        await marcar(p);
        // g) Cambiar la localidad: se van la colonia y la sugerencia; las coordenadas siguen
        await elegir(p, 1, "0024");
        p.comprobar((await casilla(p)) === null, "la sugerencia sigue en otra localidad");
        await elegir(p, 1, "0001");
        p.comprobar((await selects(p)) === "m13,0001," && (await recuadro(p)).includes("Detectada"), "reaparece la colonia");
        await pulsar(p, "Quitar");
        await p.espera(200);
        await detectar(p);
        await marcar(p);
        await elegir(p, 0, "m33");
        p.comprobar((await selects(p)) === "m33," && (await casilla(p)) === null, "cambiar de municipio no la limpia");
        await pulsar(p, "Quitar");
        await p.espera(200);
        await detectar(p);
        await marcar(p);
        await pulsar(p, "Quitar");
        await p.espera(200);
        p.comprobar((await selects(p)) === "," && (await casilla(p)) === null, "«Quitar» no la limpia");
        // Detectar otra vez: la anterior no vuelve marcada
        await detectar(p);
        p.comprobar((await casilla(p)) === false, "detectar de nuevo conserva la elección");
        await marcar(p);
        await pulsar(p, "Quitar imagen");
        await p.espera(200);
        await elegirFoto(p);
        p.comprobar((await selects(p)) === "," && (await casilla(p)) === null, "otra foto hereda la colonia");
        // GPS tardío: la elección a mano manda
        await pulsar(p, "Estoy aquí ahora");
        await elegir(p, 0, "m13");
        await elegir(p, 1, "0001");
        await elegir(p, 2, "a3");
        await responder(p);
        p.comprobar((await selects(p)) === "m13,0001,a3" && (await casilla(p)) === null, "el GPS tardío cambia la colonia");
        const e = await publicar(p);
        p.comprobar(e.asentamiento === "a3" && !("lat" in e), json(e));
      },
    },
    "sin-ubicacion": {
      async pasos(p) {
        await abrirCrear(p);
        await detectar(p);
        await marcar(p);
        await pulsar(p, "Quitar");
        await p.espera(200);
        await pulsar(p, "Publicar");
        await p.espera(200);
        await pulsar(p, "Publicar sin ubicación");
        await p.espera(200);
        const e = (await p.evaluar(() => window.__envios)).at(-1);
        p.comprobar(e && !["municipio", "localidadClave", "asentamiento", "lat"].some((c) => c in e), json(e));
      },
    },
    "d-solo-texto": {
      anchos: [360, 390, 768, 1280],
      async pasos(p) {
        await abrirEditar(p);
        p.comprobar((await selects(p)) === "m13,0001,a1" && (await recuadro(p)).includes("Matamoros"), "no carga la colonia guardada");
        await verSeccion(p);
        await noDesborda(p, "editar");
        await p.revisar("guardada");
        await p.tecla("Escape");
        await p.espera(300);
        p.comprobar(!(await p.hayTexto("Descartar cambios")), "sin cambios, pregunta al cerrar");
        await pulsar(p, "Editar");
        await p.espera(500);
        await escribir(p, "Texto nuevo");
        const b = await guardar(p);
        p.comprobar(json(b) === json({ texto: "Texto nuevo" }), json(b));
        await p.espera(700);
        p.comprobar(await p.hayTexto("Mariano Matamoros, Huamantla"), "se pierde la etiqueta");
      },
    },
    "e-solo-colonia": {
      async pasos(p) {
        await abrirEditar(p);
        await elegir(p, 2, "a3");
        await p.tecla("Escape");
        await p.espera(200);
        p.comprobar(await p.hayTexto("Descartar cambios"), "cambiar la colonia no cuenta como cambio");
        await pulsar(p, "Cancelar");
        await p.espera(200);
        const b = await guardar(p);
        p.comprobar(ubicacionCompleta(b) && b.asentamiento === "a3", json(b));
        await p.espera(700);
        p.comprobar(await p.hayTexto("Los Pinos, Huamantla"), "la tarjeta no se actualiza");
      },
    },
    "f-quitar-colonia": {
      async pasos(p) {
        await abrirEditar(p);
        await elegir(p, 2, "");
        const b = await guardar(p);
        p.comprobar(ubicacionCompleta(b) && !("asentamiento" in b), json(b));
        await p.espera(700);
        p.comprobar(await p.hayTexto("Huamantla · Huamantla"), "la tarjeta no vuelve a la etiqueta de siempre");
      },
    },
    "g-otra-localidad": {
      async pasos(p) {
        await abrirEditar(p);
        await elegir(p, 1, "0024");
        p.comprobar((await selects(p)) === "m13,0024" && !(await recuadro(p)).includes("Matamoros"), "conserva la colonia");
        const b = await guardar(p);
        p.comprobar(b.localidadClave === "0024" && b.lat === 19.31 && !("asentamiento" in b), json(b));
      },
    },
    "editar-con-gps": {
      api: { "GET /api/posteos": feed(undefined) },
      async pasos(p) {
        await abrirEditar(p);
        await detectar(p, "Detectar mi ubicación");
        p.comprobar((await casilla(p)) === false, "al editar sale marcada");
        await marcar(p);
        const b = await guardar(p);
        p.comprobar(ubicacionCompleta(b) && b.asentamiento === "a1", json(b));
      },
    },
    "h-publicacion-anterior": {
      api: { "GET /api/posteos": feed({ ...UBICACION, localidadClave: null, localidadNombre: null }, { ...UBICACION, asentamiento: null, asentamientoNombre: null }) },
      async pasos(p) {
        p.comprobar((await p.hayTexto("Huamantla, Tlaxcala, México")) && (await p.hayTexto("Huamantla · Huamantla")), "cambió la etiqueta sin colonia");
        await abrirEditar(p);
        p.comprobar((await selects(p)) === "m13,", "selector de colonia sin localidad");
        await p.tecla("Escape");
        await p.espera(300);
        p.comprobar(!(await p.hayTexto("Descartar cambios")), "sin los campos, cree que hay cambios");
      },
    },
    "i-backend-actual": {
      api: {
        "GET /api/posteos": feed(UBICACION),
        "GET /api/municipios/:clave/localidades": { datos: { municipio: "Huamantla", localidades: SIN_CAMPOS } },
        "POST /api/ubicacion/reverse": { datos: REVERSE },
      },
      async pasos(p) {
        await abrirCrear(p);
        await detectar(p);
        p.comprobar((await selects(p)) === "m13,0001" && (await casilla(p)) === null && !(await p.hayTexto("Colonia o barrio")), "aparece la colonia");
        const e = await publicar(p);
        p.comprobar(e.localidadClave === "0001" && e.lat === "19.31" && !("asentamiento" in e), json(e));
      },
    },
    "j-400-crear": {
      anchos: [360, 390],
      api: {
        "POST /api/posteos": ERROR_400,
        "GET /api/municipios/:clave/localidades": () => (catalogos++, { datos: { municipio: "Huamantla", localidades: localidades(catalogos > 1 ? [COLONIAS[0]] : COLONIAS) } }),
      },
      async pasos(p) {
        catalogos = 0;
        await abrirCrear(p);
        await detectar(p);
        await marcar(p);
        await escribir(p, "Mi texto");
        await publicar(p);
        await p.espera(500);
        p.comprobar(await p.hayTexto("La colonia no pertenece a la localidad seleccionada. Vuelve a elegir la ubicación."), "mensaje");
        const queda = await p.evaluar(() => ({ texto: document.querySelector("[role=dialog] textarea").value, foto: !!document.querySelector("[role=dialog] img"), opciones: document.querySelectorAll("[role=dialog] select")[2].options.length }));
        p.comprobar(queda.texto === "Mi texto" && queda.foto, `pierde lo escrito: ${json(queda)}`);
        p.comprobar(catalogos === 2 && queda.opciones === 2, `el selector abierto no recarga: ${catalogos}, ${json(queda)}`);
        p.comprobar((await selects(p)) === "m13,0001," && (await casilla(p)) === null, "no limpia la colonia");
        await verSeccion(p);
        await p.revisar("tras-400");
      },
    },
    "j-400-editar": {
      api: { "PUT /api/posteos/:id": ({ body }) => (puts.push(body), fallar ? ((fallar = false), ERROR_400) : { datos: { posteo: { texto: body.texto, ubicacion: UBICACION } } }) },
      async pasos(p) {
        fallar = true;
        await abrirEditar(p);
        await elegir(p, 2, "a3");
        await guardar(p);
        await p.espera(300);
        p.comprobar((await p.hayTexto("Vuelve a elegir la ubicación")) && (await selects(p)) === "m13,0001,", "no pide elegir de nuevo");
        const b = await guardar(p);
        p.comprobar(puts.length === 2 && ubicacionCompleta(b) && !("asentamiento" in b), json(puts));
      },
    },
    // Guardada, pero ya no está en el catálogo: se ve y se puede quitar
    "fuera-del-catalogo": {
      api: { "GET /api/municipios/:clave/localidades": { datos: { municipio: "Huamantla", localidades: localidades([]) } } },
      async pasos(p) {
        await abrirEditar(p);
        p.comprobar((await selects(p)) === "m13,0001,a1", "no muestra la guardada");
        await elegir(p, 2, "");
        const b = await guardar(p);
        p.comprobar(ubicacionCompleta(b) && !("asentamiento" in b), json(b));
      },
    },
    "sin-coordenadas-cargadas": {
      api: { "GET /api/posteos": feed({ ...CON_COLONIA, coordinates: null }) },
      async pasos(p) {
        await abrirEditar(p);
        for (const v of ["a3", ""]) {
          await elegir(p, 2, v);
          await guardar(p);
          p.comprobar(puts.length === 0 && (await p.hayTexto("para cambiar la localidad o la colonia")), `borra las coordenadas: ${json(puts)}`);
        }
      },
    },
  },
};
