// Botón «Beneficios» del perfil propio y su modal (Fase 8).
import { posteosPaginados, usuario } from "./datos.mjs";

const fundador = [{ tipo: "fundador", otorgadaAt: "2026-12-14T06:00:00Z" }];
const yo = usuario(0, { url: "ana-lopez", insignias: fundador });
const perfil = (cambios = {}) => ({
  datos: { usuario: { ...yo, totalPosteos: 4, totalSeguidores: 15, totalSeguidos: 3, isFollowing: false, insignias: fundador, ...cambios } },
});
const URL_GRUPO = "https://chat.whatsapp.com/AbCdEfGhIjKlMnOp";
const grupo = { datos: { url: URL_GRUPO, plataforma: "whatsapp" } };
const noEncontrado = { estado: 404, error: { code: "NOT_FOUND", status: 404 } };

let pedidosGrupo = 0;
const contarGrupo = (respuesta) => () => {
  pedidosGrupo += 1;
  return respuesta;
};

const BOTON = "Beneficios de Usuario Fundador"; // aria-label del botón del perfil
const hayBoton = (p) => p.evaluar((b) => !!document.querySelector(`button[aria-label="${b}"]`), BOTON);
const dialogo = (p) => p.evaluar(() => !!document.querySelector("[role=dialog]"));

export default {
  ruta: "/ana-lopez",
  sesion: yo,
  api: {
    "GET /api/usuarios/:url": perfil(),
    "GET /api/posteos/usuario/:id": posteosPaginados(4),
    "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: [] } },
    "GET /api/usuarios/fundadores/grupo": grupo,
  },
  casos: {
    grupo: {
      api: { "GET /api/usuarios/fundadores/grupo": contarGrupo(grupo) },
      async pasos(p) {
        pedidosGrupo = 0;
        await p.espera(300);
        p.comprobar(pedidosGrupo === 0 && !(await dialogo(p)), "el perfil abre el modal o pide el grupo sin tocar el botón");
        for (const cerrar of ["x", "escape", "fondo"]) {
          await p.clic(BOTON);
          await p.reposo();
          p.comprobar(await p.hayTexto("Unirme al grupo"), `no aparece el botón del grupo (antes de cerrar con ${cerrar})`);
          if (cerrar === "x") {
            const a = await p.evaluar(() => {
              const el = document.querySelector("[role=dialog] a[target]");
              return el && { href: el.href, target: el.target, rel: el.rel };
            });
            p.comprobar(a?.target === "_blank" && a.rel.includes("noopener") && a.href === URL_GRUPO, `botón del grupo: ${JSON.stringify(a)}`);
            p.comprobar(!(await p.evaluar(() => /whatsapp/i.test(document.querySelector("[role=dialog]").innerText))), "el modal nombra a WhatsApp");
            const guardado = await p.evaluar((u) => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]).includes(u), URL_GRUPO);
            p.comprobar(!guardado, "el enlace quedó en localStorage o sessionStorage");
            await p.revisar("modal");
            await p.clic("Cerrar");
          } else if (cerrar === "escape") await p.tecla("Escape");
          else await p.evaluar(() => document.querySelector("[role=dialog]").parentElement.click());
          await p.espera(200);
          p.comprobar(!(await dialogo(p)), `no se cerró con ${cerrar}`);
          p.comprobar(await p.evaluar((b) => document.activeElement?.getAttribute("aria-label") === b, BOTON), `el foco no volvió al botón tras cerrar con ${cerrar}`);
          p.comprobar(await p.evaluar(() => document.body.style.overflow !== "hidden"), `el fondo quedó bloqueado tras cerrar con ${cerrar}`);
        }
        p.comprobar(pedidosGrupo === 1, `tres aperturas pidieron el grupo ${pedidosGrupo} veces`);
      },
    },
    "muy-pronto": {
      api: { "GET /api/usuarios/fundadores/grupo": noEncontrado },
      async pasos(p) {
        await p.clic(BOTON);
        await p.reposo();
        p.comprobar(await p.hayTexto("Muy pronto"), "sin grupo no dice «Muy pronto»");
        p.comprobar(!(await p.hayTexto("Unirme al grupo")), "sin grupo muestra el botón");
        await p.revisar("modal");
      },
    },
    "sin-insignia-backend": {
      anchos: [360],
      api: { "GET /api/usuarios/fundadores/grupo": { estado: 403, error: { code: "INSIGNIA_REQUIRED", status: 403, insignia: "fundador" } } },
      async pasos(p) {
        await p.clic(BOTON);
        await p.reposo();
        p.comprobar(await p.hayTexto("Muy pronto"), "un 403 INSIGNIA_REQUIRED no oculta el botón del grupo");
        p.comprobar(await p.hayTexto("Editar perfil"), "un 403 INSIGNIA_REQUIRED cerró la sesión");
      },
    },
    cargando: {
      anchos: [360, 1280],
      api: { "GET /api/usuarios/fundadores/grupo": { ...grupo, retraso: 4000 } },
      async pasos(p) {
        await p.clic(BOTON);
        await p.espera(300);
        p.comprobar(!(await p.hayTexto("Muy pronto")), "muestra «Muy pronto» mientras carga");
        const alto = () => p.evaluar(() => document.querySelector("[role=dialog]").offsetHeight);
        const antes = await alto();
        await p.revisar("esqueleto");
        await p.reposo();
        p.comprobar(await p.hayTexto("Unirme al grupo"), "no terminó de cargar");
        p.comprobar((await alto()) === antes, "el modal cambió de alto al cargar el enlace");
      },
    },
    "no-fundador": {
      sesion: usuario(0, { url: "ana-lopez", insignias: [] }),
      api: { "GET /api/usuarios/:url": perfil({ insignias: [] }) },
      async pasos(p) {
        p.comprobar(await p.hayTexto("Editar perfil"), "no cargó el perfil propio");
        p.comprobar(!(await hayBoton(p)), "el botón aparece sin insignia");
      },
    },
    ajeno: {
      sesion: usuario(9, { insignias: fundador }),
      api: { "GET /api/usuarios/:url": perfil({ isFollowing: true }) },
      async pasos(p) {
        p.comprobar(!(await hayBoton(p)), "el botón aparece en un perfil ajeno");
      },
    },
    "que-es": {
      anchos: [360, 1280],
      async pasos(p) {
        await p.clic("Ver qué es");
        await p.revisar("que-es");
        await p.clic("Ver mis beneficios");
        await p.reposo();
        p.comprobar(await p.hayTexto("Unirme al grupo"), "«Ver mis beneficios» no abrió los beneficios");
        p.comprobar((await p.evaluar(() => document.querySelectorAll("[role=dialog]").length)) === 1, "quedaron dos modales abiertos");
        await p.revisar("beneficios");
        await p.tecla("Escape");
        await p.espera(200);
        p.comprobar(!(await dialogo(p)), "Escape no cerró los beneficios");
        p.comprobar(await p.evaluar(() => document.body.style.overflow !== "hidden"), "el fondo quedó bloqueado");
      },
    },
  },
};
