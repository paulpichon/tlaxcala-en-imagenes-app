// Detalle de una publicación cuando el access token venció: el backend responde como a un visitante
// (docs/api/posteos.md) y la app debe renovar y volver a pedirla una sola vez. Incluye editar la ubicación.
import { posteo, posteosPaginados, usuario, usuarios } from "./datos.mjs";

const yo = usuario(0, { url: "ana-lopez" });
const GPS = { type: "Point", coordinates: [-98.147, 19.417] };
const UBICACION = { municipio: "m5", ciudad: "Apizaco", estado: "Tlaxcala", pais: "México", localidadClave: "0001", localidadNombre: "Ciudad de Apizaco", esExacta: true };
const propio = posteo(0, { _idUsuario: yo, ubicacion: { ...UBICACION, coordinates: GPS } });
const ajeno = posteo(1, { _idUsuario: usuario(3), ubicacion: { ...UBICACION, coordinates: null } });
const MUNICIPIOS = [["Apizaco", 5], ["Tlaxcala", 33]].map(([nombreMunicipio, claveMunicipio]) => ({ _id: `m${claveMunicipio}`, claveEntidad: 29, nombreEntidad: "Tlaxcala", claveMunicipio, nombreMunicipio, codigoPostal: "90300" }));
const NO_AUTORIZADO = (code) => ({ estado: 401, error: { code, status: 401 } });
const NO_EXISTE = { estado: 404, error: { code: "NOT_FOUND", status: 404 } };

// Estado del «backend». Se reinicia al terminar cada caso.
let s;
const reiniciar = () => (s = { yaEntro: false, vencido: false, me: 0, refresh: 0, detalle: 0, cambios: [], quitadas: 0 });
reiniciar();

/** `renueva`: qué responde el refresh. `vence`: el token vence justo después de entrar. */
const backend = ({ de = propio, vence = true, renueva = { datos: {} }, me, siempreVisitante = false, oculta = false } = {}) => ({
  "GET /api/auth/me": () => {
    if (!s.yaEntro) {
      s.yaEntro = true;
      s.vencido = vence;
      return { datos: { usuario: yo } };
    }
    s.me++;
    if (me) return me;
    return s.vencido ? NO_AUTORIZADO("UNAUTHORIZED") : { datos: { usuario: { ...yo } } };
  },
  "POST /api/auth/refresh": () => {
    s.refresh++;
    if (!renueva.estado) s.vencido = false;
    return renueva;
  },
  "GET /api/posteos/post/:id": () => {
    s.detalle++;
    if (s.vencido || siempreVisitante) {
      if (oculta) return NO_EXISTE;
      const { hasLiked, isFollowing, isFavorito, ...visto } = de;
      return { datos: { posteo: { ...visto, ubicacion: { ...de.ubicacion, coordinates: null } } } };
    }
    return { datos: { posteo: { ...de, hasLiked: true, ocultoPorModeracion: oculta }, isFollowing: de === ajeno, isFavorito: true } };
  },
  "PUT /api/posteos/:id": ({ body }) => {
    s.cambios.push(body);
    return { datos: { posteo: { texto: body.texto, ubicacion: { ...UBICACION, coordinates: siempreVisitante ? null : GPS } } } };
  },
});

/** Compara las peticiones hechas con las esperadas: [detalle, /me, refresh]. */
const contar = (p, detalle, me, refresh) =>
  p.comprobar(s.detalle === detalle && s.me === me && s.refresh === refresh, `peticiones: detalle ${s.detalle}, /me ${s.me}, refresh ${s.refresh} (se esperaba ${detalle}, ${me}, ${refresh})`);
const caso = (opciones, pasos, extra = {}) => ({
  ...extra,
  api: backend(opciones),
  async pasos(p) {
    try {
      await p.espera(800); // por si hubiera un bucle
      await pasos(p);
    } finally {
      reiniciar();
    }
  },
});
const meGusta = (p) => p.evaluar(() => Boolean(document.querySelector("[aria-label='Me gusta'][aria-pressed=true]")));

// ---------- Editar ----------

const pulsar = (p, texto) =>
  p.evaluar((t) => [...[...document.querySelectorAll("[role=dialog]")].at(-1).querySelectorAll("button")].find((b) => b.innerText.trim() === t).click(), texto);
const editar = async (p) => {
  await p.clic("Opciones de la publicación");
  await pulsar(p, "Editar");
  await p.reposo();
};
const elegir = async (p, i, valor) => {
  const ok = await p.evaluar((n, v) => {
    const e = [...document.querySelectorAll("[role=dialog] select")][n];
    if (![...e.options].some((o) => o.value === v)) return false;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(e, v);
    e.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }, i, valor);
  p.comprobar(ok, `no existe la opción ${valor}`);
  await p.reposo();
};
const MUNICIPIO = 0;
const LOCALIDAD = 1;
const escribir = (p, texto) =>
  p.evaluar((t) => {
    const c = document.querySelector("[role=dialog] textarea");
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(c, t);
    c.dispatchEvent(new Event("input", { bubbles: true }));
  }, texto);
const guardar = async (p) => {
  await pulsar(p, "Guardar");
  await p.espera(1000);
};
const AVISO = "Recarga la página para cambiar la localidad";

export default {
  ruta: "/posteo/p0",
  sesion: yo,
  anchos: [360],
  api: {
    "GET /api/usuarios/:url": { datos: { usuario: { ...yo, totalPosteos: 3, totalSeguidores: 1, totalSeguidos: 0, isFollowing: false } } },
    "GET /api/posteos/usuario/:id": posteosPaginados(3),
    "GET /api/comentarios/:id/comentarios": { datos: [], paginacion: { total: 0 } },
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: usuarios(3) } },
    "GET /api/municipios": { datos: { municipios: MUNICIPIOS } },
    "GET /api/municipios/:clave/localidades": { datos: { municipio: "x", localidades: [{ clave: "0001", nombre: "Ciudad de Apizaco" }, { clave: "0024", nombre: "Santa María Texcalac" }] } },
    "DELETE /api/posteos/:id/ubicacion": () => (s.quitadas++, { datos: { posteo: { ubicacion: null } } }),
    "POST /api/auth/logout": { datos: {} },
  },
  casos: {
    "vencido-propia": caso({}, async (p) => {
      p.comprobar(s.detalle === 2 && s.refresh === 1, `detalle ${s.detalle}, refresh ${s.refresh}`);
      p.comprobar(await meGusta(p), "no se ve el «Me gusta» propio");
    }),
    "vencido-ajena": caso({ de: ajeno }, async (p) => {
      p.comprobar(s.detalle === 2 && s.refresh === 1, `detalle ${s.detalle}, refresh ${s.refresh}`);
      p.comprobar(await meGusta(p), "no se ve el «Me gusta» propio");
      await p.clic("Opciones de la publicación");
      p.comprobar((await p.hayTexto("Dejar de seguir")) && (await p.hayTexto("Quitar de favoritos")), "seguir o favorito incorrectos");
    }, { ruta: "/posteo/p1" }),
    "vencido-perfil": caso({ vence: false }, async (p) => {
      s.vencido = true;
      await p.evaluar(() => document.querySelector("button[class*=celda_publicacion]").click());
      await p.reposo();
      p.comprobar(s.detalle === 2 && s.refresh === 1, `detalle ${s.detalle}, refresh ${s.refresh}`);
      p.comprobar(await meGusta(p), "no se ve el «Me gusta» propio");
      await p.revisar("abierta");
    }, { ruta: "/ana-lopez" }),
    vigente: caso({ vence: false }, async (p) => {
      contar(p, 1, 0, 0);
      // Volver a la pestaña refresca `user`, pero no debe pedir otra vez la publicación
      await p.evaluar(() => {
        const ahora = Date.now;
        Date.now = () => ahora() + 60_000;
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await p.reposo();
      contar(p, 1, 1, 0);
    }),
    visitante: {
      sesion: null,
      api: { ...backend({ siempreVisitante: true }), "GET /api/auth/me": NO_AUTORIZADO("UNAUTHORIZED"), "POST /api/auth/refresh": NO_AUTORIZADO("UNAUTHORIZED") },
      async pasos(p) {
        p.comprobar(s.detalle === 1, `sin sesión: ${s.detalle} peticiones`);
        reiniciar();
      },
    },
    "renovacion-falla": caso({ renueva: { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } } }, async (p) => {
      p.comprobar(s.detalle === 1 && s.refresh === 1, `detalle ${s.detalle}, refresh ${s.refresh}`);
      p.comprobar(await p.hayTexto("Foto de prueba 0"), "no se ve la publicación");
    }),
    "sigue-visitante": caso({ vence: false, siempreVisitante: true }, async (p) => {
      contar(p, 2, 1, 0);
      p.comprobar(await p.hayTexto("Foto de prueba 0"), "no se ve la publicación");
    }),
    revocada: caso({ me: NO_AUTORIZADO("SESSION_REVOKED") }, async (p) => {
      // La segunda lectura es la de visitante, ya con la sesión cerrada
      contar(p, 2, 1, 0);
      p.comprobar((await p.evaluar(() => sessionStorage.getItem("motivoCierreSesion"))) === "sesion_revocada", "no se cerró la sesión");
      await p.evaluar(() => sessionStorage.clear());
    }),
    "oculta-propia": caso({ oculta: true }, async (p) => {
      p.comprobar(s.detalle === 2 && s.refresh === 1, `detalle ${s.detalle}, refresh ${s.refresh}`);
      p.comprobar(await p.hayTexto("Foto de prueba 0"), "el autor no ve su publicación en revisión");
    }),
    "no-existe": caso({ vence: false, siempreVisitante: true, oculta: true }, async (p) => {
      contar(p, 2, 1, 0);
      p.comprobar(!(await p.hayTexto("Foto de prueba 0")), "se ve una publicación que no existe");
    }),
    "editar-sin-coordenadas": caso({ vence: false, siempreVisitante: true }, async (p) => {
      await editar(p);
      await escribir(p, "Texto nuevo");
      await guardar(p);
      p.comprobar(s.cambios.length === 1 && !("municipio" in s.cambios[0]), `solo texto: ${JSON.stringify(s.cambios)}`);
      await p.espera(500);
      await editar(p);
      await elegir(p, LOCALIDAD, "0024");
      await guardar(p);
      p.comprobar(s.cambios.length === 1 && (await p.hayTexto(AVISO)), "deja cambiar la localidad sin las coordenadas");
      await p.revisar("aviso");
      await elegir(p, MUNICIPIO, "m33");
      await guardar(p);
      p.comprobar(s.cambios.length === 2 && s.cambios[1].municipio === "m33" && !("lat" in s.cambios[1]), `otro municipio: ${JSON.stringify(s.cambios[1])}`);
      await p.espera(500);
      await editar(p);
      await pulsar(p, "Quitar");
      await guardar(p);
      p.comprobar(s.quitadas === 1, "no deja quitar la ubicación");
    }),
    "editar-con-coordenadas": caso({}, async (p) => {
      await editar(p);
      await elegir(p, LOCALIDAD, "0024");
      await guardar(p);
      p.comprobar(s.cambios[0]?.lat === 19.417 && s.cambios[0]?.lng === -98.147, `localidad: ${JSON.stringify(s.cambios[0])}`);
      await p.espera(500);
      await editar(p);
      await elegir(p, MUNICIPIO, "m33");
      await elegir(p, MUNICIPIO, "m5");
      await elegir(p, LOCALIDAD, "0024");
      await guardar(p);
      p.comprobar(s.cambios[1]?.lat === 19.417 && s.cambios[1]?.localidadClave === "0024", `volver al municipio: ${JSON.stringify(s.cambios[1])}`);
      await p.espera(500);
      await editar(p);
      await pulsar(p, "Quitar");
      await elegir(p, MUNICIPIO, "m5");
      await elegir(p, LOCALIDAD, "0024");
      await guardar(p);
      p.comprobar(s.cambios[2]?.municipio === "m5" && !("lat" in s.cambios[2]), `tras «Quitar»: ${JSON.stringify(s.cambios[2])}`);
    }),
  },
};
