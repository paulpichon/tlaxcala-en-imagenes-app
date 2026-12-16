// /configuracion y sus 7 subpáginas: encabezado fijo y centrado, tarjetas iguales y final visible.
import { usuario } from "./datos.mjs";

const yo = usuario(0, {
  fecha_nacimiento: "1995-04-12T00:00:00Z",
  genero: "FEMENINO",
  lugar_radicacion: { nombreEntidad: "Tlaxcala", claveEntidad: 29, nombreMunicipio: "Apizaco", claveMunicipio: 5 },
});
const sesion = (i, cambios = {}) => ({
  sessionId: `s${i}`,
  deviceName: ["Chrome en Windows", "Safari en iPhone", "Firefox en Android"][i % 3],
  paisUltimo: "MX",
  ipUltima: i ? `187.190.0.${i}` : "0:0:x:x:x:x:x:x",
  lastUsed: "2026-12-15T18:00:00Z",
  esActual: i === 0,
  ...cambios,
});
const SUBPAGINAS = {
  "editar-perfil": "Editar perfil",
  "cambiar-password": "Cambiar contraseña",
  sesiones: "Sesiones activas",
  "eliminar-cuenta": "Eliminar cuenta",
  notificaciones: "Notificaciones",
  "ayuda-y-soporte": "Ayuda y soporte",
  faq: "Preguntas frecuentes",
};

/** Encabezado a la misma altura y con el título centrado, también tras bajar; el menú no tapa el final. */
async function comprobarArmazon(p, titulo) {
  const medir = () =>
    p.evaluar(() => {
      const h1s = document.querySelectorAll("h1");
      const rango = document.createRange();
      rango.selectNodeContents(h1s[0]);
      const texto = rango.getBoundingClientRect();
      const barra = h1s[0].closest("header").getBoundingClientRect();
      const tarjeta = document.querySelector(".rounded-4").getBoundingClientRect();
      const tarjetas = [...document.querySelectorAll(".rounded-4")].at(-1).getBoundingClientRect();
      const menu = document.querySelector(".contenedor_menu_lateral_inferior").getBoundingClientRect();
      return {
        cuantos: h1s.length,
        titulo: h1s[0].innerText,
        arriba: barra.top,
        alto: barra.height,
        desvio: texto.left + texto.width / 2 - (barra.left + barra.width / 2),
        ancho: tarjeta.width,
        columna: barra.width,
        final: tarjetas.bottom,
        menu: menu.top,
      };
    });
  const antes = await medir();
  p.comprobar(antes.cuantos === 1, `hay ${antes.cuantos} <h1>`);
  p.comprobar(antes.titulo === titulo, `título «${antes.titulo}»`);
  p.comprobar(Math.abs(antes.desvio) <= 1, `título descentrado ${antes.desvio}px`);
  p.comprobar(Math.abs(antes.alto - 61) <= 1, `encabezado de ${antes.alto}px de alto`);
  p.comprobar(Math.abs(antes.ancho - Math.min(520, antes.columna - 32)) <= 1, `tarjeta de ${antes.ancho}px de ancho`);
  await p.bajar();
  const abajo = await medir();
  p.comprobar(Math.abs(abajo.arriba - 56) <= 1, `el encabezado no queda fijo (top ${abajo.arriba})`);
  if (p.movil) p.comprobar(abajo.final <= abajo.menu, `el menú tapa ${Math.round(abajo.final - abajo.menu)}px de la última tarjeta`);
  await p.revisar("final");
}

/** Escribe en un campo controlado por React. */
const escribir = (p, id, valor) =>
  p.evaluar(
    (i, v) => {
      const campo = document.getElementById(i);
      const proto = campo.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(campo, v);
      campo.dispatchEvent(new Event(campo.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
    },
    id,
    valor
  );
const guardar = (p) => p.evaluar(() => ({ bloqueado: document.querySelector("button[type=submit]").disabled }));
const haceAnios = (anios, dias = 0) => {
  const f = new Date();
  f.setFullYear(f.getFullYear() - anios);
  f.setDate(f.getDate() + dias);
  return [f.getFullYear(), f.getMonth() + 1, f.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

const hayModal = (p) => p.evaluar(() => Boolean(document.querySelector("[role=dialog]")));

let enviado = null; // último cuerpo de PUT /api/usuarios/update

export default {
  ruta: "/configuracion",
  sesion: yo,
  api: {
    "GET /api/municipios/": { datos: { municipios: [{ _id: "m5", claveMunicipio: 5, nombreMunicipio: "Apizaco" }] } },
    "GET /api/auth/sesiones": { datos: [sesion(0), sesion(1), sesion(2), sesion(3), sesion(4), sesion(5)] },
    "GET /api/notificaciones/vapidPublicKey": { datos: { key: "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U" } },
    "GET /api/notificaciones/estado": {
      datos: {
        activadas: true,
        dispositivos: [1, 2].map((i) => ({ id: `d${i}`, userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0", creadoAt: null, ultimoUso: "2026-12-10T18:00:00Z", endpointHash: `h${i}` })),
      },
    },
    "GET /api/notificaciones/preferencias": {
      datos: {
        preferencias: {
          push: { follow: true, comentario: true, like: true, nueva_publicacion: false, sistema: true },
          correo: { follow: true, comentario: false, sistema: true },
        },
      },
    },
  },
  casos: {
    principal: {
      async pasos(p) {
        await p.clic("Cerrar sesión");
        p.comprobar(await hayModal(p), "no se abrió la confirmación");
        await p.revisar("cerrar-sesion");
        await p.tecla("Escape");
        p.comprobar(!(await hayModal(p)), "Escape no cerró la confirmación");
        await p.clic("Cerrar sesión");
        await p.evaluar(() => document.querySelector("[role=dialog]").parentElement.click());
        await p.espera(300);
        p.comprobar(!(await hayModal(p)), "tocar el fondo no cerró la confirmación");
        await comprobarArmazon(p, "Configuración");
      },
    },
    logout: {
      anchos: [390],
      api: { "POST /api/auth/logout": { datos: {}, retraso: 1500 } },
      async pasos(p) {
        await p.clic("Cerrar sesión");
        await p.evaluar(() => [...document.querySelectorAll("[role=dialog] button")].at(-1).click());
        await p.espera(400);
        p.comprobar(await p.hayTexto("Cerrando..."), "no se nota que está cerrando la sesión");
        await p.tecla("Escape");
        p.comprobar(await hayModal(p), "Escape cerró el modal mientras salía");
        await p.reposo();
        await p.espera(1000);
        p.comprobar((await p.evaluar(() => location.pathname)) === "/cuentas/login", "no llegó al login");
      },
    },
    volver: {
      anchos: [390],
      async pasos(p) {
        // Con historial de la app: vuelve a la pantalla anterior
        await p.clic("Sesiones activas");
        await p.espera(800);
        p.comprobar((await p.evaluar(() => location.pathname)) === "/configuracion/sesiones", "no abrió sesiones");
        await p.clic("Volver");
        await p.espera(800);
        p.comprobar((await p.evaluar(() => location.pathname)) === "/configuracion", "«Volver» no regresó");
        // Enlace directo, sin historial: se simula porque el navegador de la prueba ya navegó antes
        await p.clic("Cambiar contraseña");
        await p.espera(800);
        await p.evaluar(() => Object.defineProperty(window.navigation, "canGoBack", { value: false }));
        const antes = await p.evaluar(() => history.length);
        await p.clic("Volver");
        await p.espera(800);
        p.comprobar((await p.evaluar(() => location.pathname)) === "/configuracion", "sin historial no fue a /configuracion");
        p.comprobar((await p.evaluar(() => history.length)) > antes, "sin historial usó back() en vez de push()");
      },
    },
    "perfil-form": {
      ruta: "/configuracion/editar-perfil",
      anchos: [360, 1280],
      api: {
        "PUT /api/usuarios/update": ({ body }) => {
          enviado = body;
          return { datos: { usuario: { ...yo, ...body, url: yo.url, fecha_nacimiento: `${body.fecha_nacimiento}T00:00:00Z` } }, retraso: 300 };
        },
      },
      async pasos(p) {
        enviado = null;
        const estado = await p.evaluar(() => ({
          altos: [...new Set([...document.querySelectorAll("form input, form select")].map((c) => Math.round(c.getBoundingClientRect().height)))],
          azulOVerde: document.querySelectorAll(".alert-info, .is-valid, .valid-feedback").length,
          sinEtiqueta: [...document.querySelectorAll("form input, form select")].filter((c) => !c.labels.length).length,
          anchos: [...document.querySelectorAll("form .form-control, form button[type=submit]")].map((c) => Math.round(c.getBoundingClientRect().width)),
        }));
        p.comprobar(estado.altos.length === 1, `campos de distinto alto: ${estado.altos}`);
        p.comprobar(estado.azulOVerde === 0, "quedan alertas azules o campos verdes");
        p.comprobar(estado.sinEtiqueta === 0, `${estado.sinEtiqueta} campos sin etiqueta`);
        p.comprobar(new Set(estado.anchos).size === 1, `anchos distintos: ${estado.anchos}`);
        p.comprobar((await guardar(p)).bloqueado, "«Guardar» activo sin cambios");
        await escribir(p, "nombre", "Ana ");
        p.comprobar((await guardar(p)).bloqueado, "un espacio al final cuenta como cambio");

        for (const [fecha, mensaje] of [
          [haceAnios(0), "Debes tener al menos 18 años"],
          [haceAnios(18, 1), "Debes tener al menos 18 años"],
          ["1899-12-31", "Debe ingresar una fecha válida"],
          ["", "La fecha de nacimiento es obligatoria"],
        ]) {
          await escribir(p, "fecha_nacimiento", fecha);
          await p.clic("Guardar cambios");
          p.comprobar(await p.hayTexto(mensaje), `con «${fecha}» no dice «${mensaje}»`);
          p.comprobar(enviado === null, `se envió la fecha «${fecha}»`);
          if (fecha === haceAnios(0)) {
            await p.evaluar(() => document.getElementById("fecha_nacimiento").scrollIntoView({ block: "center" }));
            await p.revisar("menor");
          }
        }

        await escribir(p, "fecha_nacimiento", haceAnios(18));
        await p.clic("Guardar cambios");
        p.comprobar(enviado?.fecha_nacimiento === haceAnios(18), "no guardó con 18 años cumplidos hoy");
        p.comprobar(enviado?.nombre_completo.nombre === "Ana", "envió el nombre con espacios");
        p.comprobar(await p.hayTexto("Perfil actualizado correctamente"), "no confirmó el guardado");
        p.comprobar((await guardar(p)).bloqueado, "«Guardar» sigue activo tras guardar");
      },
    },
    "perfil-espera": {
      ruta: "/configuracion/editar-perfil",
      anchos: [360, 1280],
      sesion: { ...yo, url: "maria-guadalupe-de-los-angeles-hernandez-7a3f9", nombre_completo_changed_at: new Date(Date.now() - 5 * 864e5).toISOString() },
      async pasos(p) {
        await escribir(p, "genero", "MASCULINO");
        p.comprobar(!(await guardar(p)).bloqueado, "en espera no deja guardar otros datos");
        await escribir(p, "nombre", "Anahí");
        p.comprobar((await guardar(p)).bloqueado, "en espera deja cambiar el nombre");
        if (p.movil) {
          await p.clic("Podrás cambiar en");
          await escribir(p, "apellido", "Lópe");
          p.comprobar(await p.hayTexto("Estás en periodo de espera"), "el aviso se cerró al escribir");
        }
        await p.evaluar(() => document.getElementById("apellido").scrollIntoView({ block: "start" }));
        await p.evaluar(() => scrollBy(0, -160));
        await p.revisar("avisos");
      },
    },
    ...Object.fromEntries(
      Object.entries(SUBPAGINAS).map(([ruta, titulo]) => [ruta, { ruta: `/configuracion/${ruta}`, pasos: (p) => comprobarArmazon(p, titulo) }])
    ),
  },
};
