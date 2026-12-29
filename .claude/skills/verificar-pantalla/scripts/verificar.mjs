#!/usr/bin/env node
// Abre una pantalla del build de producción en Chrome con la API simulada, la mide y la captura.
// Uso: node .claude/skills/verificar-pantalla/scripts/verificar.mjs <escenario.mjs> [--caso=x] [--anchos=360,1280] [--salida=carpeta]
// Sin dependencias: Node 22+ y Chrome o Edge instalados (o CHROME_PATH).
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const raiz = process.cwd();
const args = process.argv.slice(2);
const opcion = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const archivo = args.find((a) => !a.startsWith("--"));

function salir(msg) {
  console.error(msg);
  process.exit(2);
}

if (!archivo) salir("Falta el escenario. Ejemplo: verificar.mjs .claude/skills/verificar-pantalla/escenarios/perfil.mjs");
if (!fs.existsSync("node_modules/next")) salir("Ejecútalo desde la raíz del repositorio, con las dependencias instaladas.");
revisarBuild();

const { default: escenario } = await import(pathToFileURL(path.resolve(archivo)).href);
const ALTOS = { 360: 740, 390: 844, 768: 1024, 1280: 800 };
const anchos = (opcion("anchos")?.split(",").map(Number)) ?? escenario.anchos ?? [360, 390, 768, 1280];
const casos = Object.entries(escenario.casos).filter(([n]) => !opcion("caso") || n === opcion("caso"));
if (!casos.length) salir(`No existe el caso «${opcion("caso")}».`);
const salida = path.resolve(opcion("salida") ?? fs.mkdtempSync(path.join(os.tmpdir(), "verificar-pantalla-")));
fs.mkdirSync(salida, { recursive: true });

/** El script prueba el build: si el código es más nuevo, se estaría revisando la versión anterior. */
function revisarBuild() {
  if (!fs.existsSync(".next/BUILD_ID")) salir("No hay build completo. Ejecuta antes `pnpm build`.");
  const build = fs.statSync(".next/BUILD_ID").mtimeMs;
  const nuevo = fs
    .readdirSync("src", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.join(f.parentPath, f.name))
    .find((f) => fs.statSync(f).mtimeMs > build);
  if (nuevo) salir(`El build es anterior a ${nuevo}. Ejecuta \`pnpm build\` y repite.`);
}

function buscarNavegador() {
  const pf = [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA].filter(Boolean);
  const rutas = [
    process.env.CHROME_PATH,
    ...pf.map((d) => path.join(d, "Google/Chrome/Application/chrome.exe")),
    ...pf.map((d) => path.join(d, "Microsoft/Edge/Application/msedge.exe")),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  return rutas.find((r) => r && fs.existsSync(r)) ?? salir("No se encontró Chrome ni Edge. Indica la ruta en CHROME_PATH.");
}

const puertoLibre = () =>
  new Promise((r) => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => r(port));
    });
  });

// ---------- API simulada ----------

const paginacion = { total: 0, next: null, prev: null };
// Peticiones que hace cualquier pantalla con sesión. Un escenario puede sobrescribirlas.
const API_COMUN = {
  "POST /api/auth/refresh": { estado: 401, error: { code: "UNAUTHORIZED", status: 401 } },
  "GET /api/notificaciones/nuevas-notificaciones": { datos: { totalNoLeidas: 0 } },
  "GET /api/usuarios/registrados/nuevos-usuarios-registrados": { datos: { nuevosUsuariosRegistrados: [] } },
};

/** Busca «METODO /ruta/:param». Las rutas sin parámetros ganan a las que los tienen. */
function buscarRuta(api, metodo, ruta) {
  const claves = Object.keys(api).sort((a, b) => a.split(":").length - b.split(":").length);
  for (const clave of claves) {
    const [m, patron] = clave.split(" ");
    if (m !== metodo) continue;
    const nombres = [];
    const re = new RegExp("^" + patron.replace(/:(\w+)/g, (_, n) => (nombres.push(n), "([^/]+)")) + "$");
    const hallado = ruta.match(re);
    if (hallado) {
      return { valor: api[clave], params: Object.fromEntries(nombres.map((n, i) => [n, decodeURIComponent(hallado[i + 1])])) };
    }
  }
}

const FOTO = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#9bb"/><path d="M0 600L600 0M0 300L300 0" stroke="#344" stroke-width="30"/></svg>`;

// ---------- Medidas dentro de la página ----------

function medir(ancho) {
  const doc = document.documentElement;
  const accesible = (e) =>
    (e.getAttribute("aria-label") || e.innerText || e.querySelector("img[alt]")?.alt || e.querySelector("svg > title")?.textContent || e.getAttribute("title") || e.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim();
  const nombre = (e) => (accesible(e) || `<${e.tagName.toLowerCase()} class="${e.getAttribute("class") ?? ""}">`).slice(0, 60);
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.opacity !== "0";
  };
  const problemas = [];
  const avisos = [];

  // Con emulación móvil innerWidth crece con el contenido: se compara con el ancho pedido.
  const sobra = doc.scrollWidth - ancho;
  if (sobra > 1) {
    const culpable = [...document.body.querySelectorAll("*")].find((e) => visible(e) && e.getBoundingClientRect().right > ancho + 1);
    problemas.push(`scroll horizontal de ${sobra}px${culpable ? ` (primer elemento: ${nombre(culpable)})` : ""}`);
  }

  const rotas = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && visible(i));
  if (rotas.length) problemas.push(`${rotas.length} imagen(es) sin cargar`);
  if (/Algo ha salid/i.test(document.body.innerText)) problemas.push("se muestra la pantalla de error de la app");
  if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(document.body.innerText)) problemas.push("hay «undefined», «NaN» u «[object Object]» a la vista");

  for (const e of document.querySelectorAll("button, a[href]")) {
    if (visible(e) && !accesible(e)) avisos.push(`botón o enlace sin nombre accesible: ${nombre(e)}`);
  }

  // Si el elemento está cortado por un contenedor con scroll, su zona táctil no se puede medir.
  const cortado = (e, r) => {
    for (let c = e.parentElement; c && c !== document.body; c = c.parentElement) {
      if (getComputedStyle(c).overflowY === "visible") continue;
      const q = c.getBoundingClientRect();
      if (r.top - 6 < q.top || r.bottom + 6 > q.bottom) return true;
    }
    return false;
  };

  // Área táctil real: cuenta padding y ::after. Solo en móvil y con lo que está dentro de la ventana.
  if (ancho < 768) {
    for (const e of document.querySelectorAll("button, a[href], select, input:not([type=hidden]), [role=button]")) {
      if (!visible(e) || e.disabled || getComputedStyle(e).display === "inline") continue;
      const r = e.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if ((r.width >= 43 && r.height >= 43) || cortado(e, r)) continue;
      if (y < 24 || y > innerHeight - 24 || !e.contains(document.elementFromPoint(x, y))) continue;
      const lado = (dx, dy) => {
        let n = 0;
        while (n < 22 && e.contains(document.elementFromPoint(x + dx * (n + 1), y + dy * (n + 1)))) n++;
        return n;
      };
      const w = lado(-1, 0) + lado(1, 0) + 1;
      const h = lado(0, -1) + lado(0, 1) + 1;
      if (w < 43 || h < 43) avisos.push(`zona táctil menor de 44px: «${nombre(e)}» (${w < 43 ? `ancho ${w}` : `alto ${h}`})`);
    }
  }
  return { problemas, avisos };
}

// ---------- Ejecución ----------

const perfilChrome = fs.mkdtempSync(path.join(os.tmpdir(), "verificar-chrome-"));
const procesos = [];
let cerrado = false;
async function limpiar() {
  if (cerrado) return;
  cerrado = true;
  for (const p of procesos) p.kill();
  await espera(500);
  try {
    fs.rmSync(perfilChrome, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  } catch {
    // Windows puede tardar en soltar los archivos; es una carpeta temporal
  }
}
process.on("SIGINT", () => limpiar().then(() => process.exit(130)));

let fallos = 0;
try {
  const puerto = await puertoLibre();
  const origen = `http://localhost:${puerto}`;
  procesos.push(spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(puerto)], { cwd: raiz, stdio: "ignore" }));
  procesos.push(
    spawn(buscarNavegador(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfilChrome}`, "--no-first-run", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" })
  );

  let destino;
  for (let i = 0; i < 80 && !destino; i++) {
    await espera(250);
    try {
      await fetch(`${origen}/robots.txt`);
      const depuracion = fs.readFileSync(path.join(perfilChrome, "DevToolsActivePort"), "utf8").split("\n")[0];
      destino = (await (await fetch(`http://127.0.0.1:${depuracion}/json`)).json()).find((t) => t.type === "page");
    } catch {
      // aún arrancando
    }
  }
  if (!destino) throw new Error("No arrancaron el servidor o el navegador en 20 s.");

  const ws = new WebSocket(destino.webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let ultimoId = 0;
  const pendientes = new Map();
  const enviar = (method, params = {}) =>
    new Promise((ok, mal) => {
      pendientes.set(++ultimoId, { ok, mal });
      ws.send(JSON.stringify({ id: ultimoId, method, params }));
    });

  let api = {};
  let red = []; // orígenes externos que el caso sí puede consultar
  let enVuelo = 0;
  let ultimaActividad = 0;
  let registro = { errores: new Set(), sinSimular: new Set(), bloqueadas: new Set() };

  const responder = (q, estado, cuerpo, tipo) =>
    enviar("Fetch.fulfillRequest", {
      requestId: q.requestId,
      responseCode: estado,
      responseHeaders: Object.entries({
        "Content-Type": tipo,
        "Access-Control-Allow-Origin": origen,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Headers": "content-type, authorization",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE",
      }).map(([name, value]) => ({ name, value })),
      body: Buffer.from(cuerpo).toString("base64"),
    });

  async function atender(q) {
    const url = new URL(q.request.url);
    if (url.origin === origen || /^(data|blob):$/.test(url.protocol)) return enviar("Fetch.continueRequest", { requestId: q.requestId });
    if (url.hostname.endsWith("cloudinary.com")) return responder(q, 200, FOTO, "image/svg+xml");
    if (red.includes(url.origin)) return enviar("Fetch.continueRequest", { requestId: q.requestId });
    if (!url.pathname.startsWith("/api/")) {
      registro.bloqueadas.add(url.origin);
      return enviar("Fetch.failRequest", { requestId: q.requestId, errorReason: "BlockedByClient" });
    }
    // Nada de /api sale a la red: ni al backend real ni al local.
    if (q.request.method === "OPTIONS") return responder(q, 204, "", "text/plain");
    const ruta = buscarRuta(api, q.request.method, url.pathname);
    if (!ruta) {
      registro.sinSimular.add(`${q.request.method} ${url.pathname}`);
      return responder(q, 404, JSON.stringify({ code: "NOT_FOUND", status: 404 }), "application/json");
    }
    let r = ruta.valor;
    if (typeof r === "function") {
      let body = null;
      try {
        body = JSON.parse(q.request.postData);
      } catch {
        // sin cuerpo o FormData
      }
      r = await r({ url, query: url.searchParams, params: ruta.params, body });
    }
    if (r.retraso) await espera(r.retraso);
    const estado = r.estado ?? 200;
    const cuerpo = r.error ?? { success: true, data: r.datos, ...(r.paginacion ? { pagination: { ...paginacion, ...r.paginacion } } : {}) };
    return responder(q, estado, JSON.stringify(cuerpo), "application/json");
  }

  ws.onmessage = async ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const p = pendientes.get(m.id);
      pendientes.delete(m.id);
      return m.error ? p.mal(new Error(m.error.message)) : p.ok(m.result);
    }
    if (m.method === "Runtime.exceptionThrown") {
      const d = m.params.exceptionDetails;
      registro.errores.add((d.exception?.description ?? d.text).split("\n")[0]);
    }
    if (m.method === "Fetch.requestPaused") {
      enVuelo++;
      try {
        await atender(m.params);
      } catch (e) {
        // La página pudo cancelar la petición al navegar; lo demás es un error del escenario
        if (!/Invalid InterceptionId/i.test(e.message)) registro.errores.add(`escenario: ${e.message}`);
      } finally {
        enVuelo--;
        ultimaActividad = Date.now();
      }
    }
  };

  await enviar("Runtime.enable");
  await enviar("Page.enable");
  await enviar("Emulation.setFocusEmulationEnabled", { enabled: true }); // sin esto, :focus no se aplica en headless
  await enviar("Fetch.enable", { patterns: [{ urlPattern: "*" }] });

  const evaluar = async (fn, ...params) => {
    const expression = typeof fn === "function" ? `(${fn})(${params.map((p) => JSON.stringify(p)).join(",")})` : fn;
    const r = await enviar("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  /** Espera a que no haya peticiones durante 600 ms (máximo 10 s). */
  const reposo = async () => {
    const limite = Date.now() + 10_000;
    ultimaActividad = Date.now();
    while (Date.now() < limite && (enVuelo > 0 || Date.now() - ultimaActividad < 600)) await espera(50);
  };

  const capturas = [];
  const avisosTotales = new Map(); // aviso → casos donde aparece
  for (const [nombreCaso, caso] of casos) {
    for (const ancho of caso.anchos ?? anchos) {
      registro = { errores: new Set(), sinSimular: new Set(), bloqueadas: new Set() };
      const sesion = caso.sesion === undefined ? escenario.sesion : caso.sesion;
      const apiSesion = sesion ? { datos: { usuario: sesion } } : { estado: 401, error: { code: "UNAUTHORIZED", status: 401 } };
      api = { ...API_COMUN, "GET /api/auth/me": apiSesion, ...escenario.api, ...caso.api };
      red = caso.red ?? escenario.red ?? [];
      const movil = ancho < 768;
      await enviar("Emulation.setDeviceMetricsOverride", { width: ancho, height: ALTOS[ancho] ?? 800, deviceScaleFactor: movil ? 2 : 1, mobile: movil });
      await enviar("Emulation.setTouchEmulationEnabled", { enabled: movil });

      const problemas = [];
      const avisos = [];
      const etiqueta = `${nombreCaso}-${ancho}`;
      const revisar = async (paso) => {
        const r = await evaluar(medir, ancho);
        const pre = paso ? `[${paso}] ` : "";
        problemas.push(...r.problemas.map((p) => pre + p));
        avisos.push(...r.avisos);
      };
      const captura = async (paso) => {
        const f = path.join(salida, `${etiqueta}${paso ? `-${paso}` : ""}.png`);
        fs.writeFileSync(f, Buffer.from((await enviar("Page.captureScreenshot")).data, "base64"));
        capturas.push({ caso: nombreCaso, f });
      };
      // Herramientas para `pasos`
      const p = {
        ancho,
        movil,
        evaluar,
        reposo,
        espera,
        /** Clic en el último botón o enlace visible cuyo texto o aria-label contiene `texto`. */
        async clic(texto) {
          const ok = await evaluar((t) => {
            const e = [...document.querySelectorAll("button, a, [role=button]")]
              .filter((x) => x.getClientRects().length && `${x.innerText ?? ""} ${x.getAttribute("aria-label") ?? ""}`.includes(t))
              .at(-1);
            e?.focus();
            e?.click();
            return Boolean(e);
          }, texto);
          if (!ok) throw new Error(`no se encontró «${texto}»`);
          await reposo();
        },
        async tecla(key) {
          const codigo = { Escape: 27, Enter: 13, Tab: 9 }[key];
          if (!codigo) throw new Error(`tecla no admitida: ${key}`);
          for (const type of ["keyDown", "keyUp"]) await enviar("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: codigo });
          await espera(500);
        },
        /** Pasa el cursor por encima (solo tiene sentido en escritorio). */
        async cursor(selector) {
          const c = await evaluar((s) => {
            const r = document.querySelector(s)?.getBoundingClientRect();
            return r && [r.x + r.width / 2, r.y + r.height / 2];
          }, selector);
          if (!c) throw new Error(`no existe ${selector}`);
          await enviar("Input.dispatchMouseEvent", { type: "mouseMoved", x: c[0], y: c[1] });
          await espera(500);
        },
        async bajar() {
          for (let i = 0; i < 8; i++) {
            await evaluar(() => scrollTo(0, document.documentElement.scrollHeight));
            await espera(250);
          }
          await reposo();
        },
        hayTexto: (t) => evaluar((x) => document.body.innerText.includes(x), t),
        comprobar(condicion, mensaje) {
          if (!condicion) problemas.push(mensaje);
        },
        /** Mide y captura el estado actual (p. ej. con un modal abierto). */
        async revisar(paso) {
          await revisar(paso);
          await captura(paso);
        },
      };

      try {
        await enviar("Page.navigate", { url: origen + (caso.ruta ?? escenario.ruta) });
        await espera(800);
        await reposo();
        await revisar();
        await captura();
        await (caso.pasos ?? escenario.pasos)?.(p);
      } catch (e) {
        problemas.push(`el caso se interrumpió: ${e.message.split("\n")[0]}`);
        await captura("interrumpido").catch(() => {});
      }
      problemas.push(...[...registro.errores].map((e) => `error de JavaScript: ${e}`));
      avisos.push(...[...registro.sinSimular].map((r) => `petición sin simular (recibió 404): ${r}`));
      avisos.push(...[...registro.bloqueadas].map((r) => `recurso externo bloqueado: ${r}`));

      fallos += problemas.length;
      console.log(`${problemas.length ? "✗" : "✓"} ${nombreCaso} · ${ancho}px`);
      for (const x of new Set(problemas)) console.log(`    ✗ ${x}`);
      for (const x of new Set(avisos)) avisosTotales.set(x, [...(avisosTotales.get(x) ?? []), etiqueta]);
    }
  }

  if (avisosTotales.size) {
    console.log("\nAvisos (revisar; no cuentan como fallo):");
    for (const [aviso, donde] of avisosTotales) console.log(`  · ${aviso} — ${donde.length > 3 ? `en ${donde.length} vistas` : donde.join(", ")}`);
  }

  // Una imagen por caso con todas sus capturas, para revisarlas de un vistazo
  await enviar("Fetch.disable");
  await enviar("Emulation.setTouchEmulationEnabled", { enabled: false });
  await enviar("Page.navigate", { url: "about:blank" });
  await espera(300);
  for (const [nombreCaso] of casos) {
    await enviar("Emulation.setDeviceMetricsOverride", { width: 1800, height: 100, deviceScaleFactor: 1, mobile: false });
    const { frameTree } = await enviar("Page.getFrameTree");
    const tarjetas = capturas
      .filter((c) => c.caso === nombreCaso)
      .map(({ f }) => `<figure><img src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}"><figcaption>${path.basename(f, ".png")}</figcaption></figure>`)
      .join("");
    await enviar("Page.setDocumentContent", {
      frameId: frameTree.frame.id,
      html: `<!doctype html><style>body{margin:8px;background:#777;font:16px sans-serif;color:#fff}figure{display:inline-block;margin:6px;vertical-align:top}img{height:560px;display:block}figcaption{padding:4px 0}</style>${tarjetas}`,
    });
    await espera(600);
    const height = Math.ceil((await enviar("Page.getLayoutMetrics")).cssContentSize.height);
    const hoja = await enviar("Page.captureScreenshot", { captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1800, height, scale: 1 } });
    fs.writeFileSync(path.join(salida, `resumen-${nombreCaso}.png`), Buffer.from(hoja.data, "base64"));
  }
  ws.close();
  console.log(`\n${fallos ? `${fallos} problema(s)` : "Sin problemas"}. Capturas: ${salida}\nVista general de cada caso: resumen-<caso>.png`);
} catch (e) {
  console.error(e);
  fallos++;
} finally {
  await limpiar();
}
process.exit(fallos ? 1 : 0);
