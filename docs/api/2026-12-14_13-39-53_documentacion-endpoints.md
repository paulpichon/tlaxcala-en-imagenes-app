---
titulo: "Documentación de endpoints - retiro de la campaña fundadores (módulo Campañas)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-14"
completado: "2026-12-14"
autor: "API Documentation Agent"
---

# Delta de documentación — 2026-12-14 13:39:53 — módulo «Campañas»: registro vacío tras el retiro de `fundadores`

**Generado:** 2026-12-14 13:39:53
**Total de endpoints documentados:** 100 (red social: 66 · panel de administración: 34) — **sin cambio** (0 nuevos, 0 modificados de contrato, 0 eliminados)
**Alcance:** los 9 endpoints del módulo «Campañas» (`admin/routes/campanas.js`). **Las 9 rutas NO cambiaron** en los commits `7e5d6fe` + `bb01144` (verificados con `git show --stat`: solo tocaron los archivos de fundadores, `admin/campanas/index.js`, `helpers/usuarios-fundadores.js`, `models/Usuario.js`, AGENTS.md, README.md y tests). Lo que cambió es el **registro de campañas**: `admin/campanas/index.js` queda con **cero campañas registradas**. Esta corrida corrige el drift de `docs/api/admin-campanas.md` (~25+ menciones de `fundadores` como campaña vigente) y deja asentado el comportamiento real hoy.

**Origen de la corrida:** delta del sincronizador (`engineering/archive/postman-sync/2026-12-14_delta-para-agente-api.md`; corrida completa en `engineering/archive/postman-sync/2026-12-14_sincronizacion.md`). Fuente de verdad usada: el código, leído íntegro para este dominio:

- `admin/routes/campanas.js` (123 líneas, completo) — las 9 rutas y sus cadenas de middlewares, intactas.
- `admin/controllers/campanas.js` (461 líneas, completo) — controlador genérico; sin cambios en los commits del delta.
- `admin/campanas/index.js` (121 líneas, completo) — registro: `registro = new Map()` (`:71`), `registrarCampana` (`:78-92`), `obtenerCampana`/`obtenerAccion` (`:98,101-104`), `listarCampanas` (`:107-116`) y el comentario de cierre (`:118-121`); **ninguna llamada a `registrarCampana`**.
- `admin/models/EnvioCampana.js` (223 líneas, completo) — estados (`:33-38`), topes (`:42-43`), `REGEX_URL_PERFIL` (`:47`), `actualizacionDeEstado` (`:60-64`), hook de `activo` (`:208-211`), índice único parcial `envio_activo_unico` (`:214-217`).
- `errors/error-classes.js` (`:112-161`) — las 7 clases `Campana*` con sus `code`, `title` y `detail` default, verificados una a una.
- `admin/middlewares/rate-limiter.js` (`:151-187`) — `adminCampanasLecturaLimiter` (15 min/300, mensaje `:158-162`) y `adminCampanasEscrituraLimiter` (15 min/30, mensaje `:177-181`).
- `admin/middlewares/verificar-sesion.js` (96 líneas) y `admin/middlewares/verificar-permiso.js` (31 líneas) — líneas de los errores comunes citadas en el dominio.
- `helpers/usuarios-fundadores.js` (66 líneas, completo) — lo vivo tras el retiro: `META_POSTEOS_FUNDADOR` (`:9`), `CIERRE_FUNDADORES = 2026-12-14T05:59:59.999Z` (`:15`), `PROYECCION_INSIGNIAS` (`:23`), `filtroPosteosValidos` (`:34-42`), `progresoFundador` (`:54-66`, `abierto: false` tras el cierre).
- `models/Notificacion.js` (`:96-110`) — único índice único parcial: `like_agrupado_unico` (`:107-110`); no hay deduplicación para avisos `sistema`.
- `helpers/responder.js` (`:14-19`) — envelope de la respuesta vacía (`{ success: true, data: [] }`).
- `test/admin-campanas-registro.test.js` (126 líneas, nuevo en `bb01144`) — forma exacta de `listarCampanas()` (`:44-52`) e invariantes del registro.
- `admin/routes/index.js:148` — montaje en `/api/v1/admin/campanas` (sin cambio).
- `git log`/`git show --stat` — `7e5d6fe` y `bb01144` en `desarrollo`; `admin/campanas/fundadores.js`, `helpers/campana-fundadores.js`, `helpers/otorgar-insignia-fundador.js` y `email/plantilla-correo-usuarios-fundadores.js` **no existen** en el working tree (verificado con `Test-Path`).

## Verificación del brief del sincronizador — todo confirmado contra el código

1. **Registro vacío** (`admin/campanas/index.js`): el archivo define el Map (`:71`) y ya no importa ni registra ninguna campaña; el comentario final (`:118-121`) documenta el retiro y cita la definición de `fundadores` solo como ejemplo del historial de git. Consecuencias derivadas directamente del código:
   - `GET /api/v1/admin/campanas` → `data: []` (`listar` en `admin/controllers/campanas.js:130` sobre `listarCampanas()` vacía; envelope `helpers/responder.js:14-19`).
   - Cualquier `:campana` → **404 `NOT_FOUND`** «La campaña «…» no existe» (`campanaOError`, `admin/controllers/campanas.js:101-105`), en los 8 endpoints que llevan `:campana`.
   - `accion` desconocida para una campaña registrada → **422 `CAMPANA_ACCION_DESCONOCIDA`** (`:107-115`; inalcanzable hoy porque primero falla el 404 de campaña).
   - `/prueba` con acción sin `admitePrueba` → **422 `CAMPANA_SIN_PRUEBA`** (`:219-223`).
2. **Historial de campañas retiradas = API-invisible**: `historial` (`:342`), `detalle` (`:369-370`), `cancelar` (`:389-390`) y `reintentarFallidos` (`:410-411`) llaman `campanaOError` **antes** de tocar la BD, así que los envíos históricos de `fundadores` (que siguen en la colección `EnvioCampana`; ningún commit los borró) ya no se exponen por ninguna ruta. Derivado del código; no ejecutado.
3. **Forma de `listarCampanas()`** confirmada con el test real del registro (`test/admin-campanas-registro.test.js:44-52`): `[{ campana, titulo, acciones: [{ accion, titulo, permiso, admitePrueba }] }]` — sin `repetible`.

## Drift corregido en `docs/api/admin-campanas.md` (Layer 1, in place)

| # | Antes (drift) | Ahora (anclado al código) |
|---|---|---|
| 1 | Cabecera citaba `admin/campanas/fundadores.js` como fuente de verdad (el archivo no existe) | Fuente de verdad: `admin/routes/campanas.js`, `admin/controllers/campanas.js`, `admin/models/EnvioCampana.js` y `admin/campanas/index.js` (forma de campaña en los JSDoc `:36-68`) |
| 2 | «Hoy solo existe la campaña `fundadores`…» | «Estado del registro (2026-12-14): VACÍO» con las consecuencias (`data: []`; toda `:campana` → 404) + **Nota histórica** nueva para `fundadores` (fechas, acciones, permisos, retiro en `7e5d6fe`+`bb01144`, definición solo en git) |
| 3 | Ejemplos ejecutables con `fundadores` (URLs, bodies `"accion": "aviso_recordatorio"`, respuestas `"campana": "fundadores"`, `extra` con `meta`/`cierre`, `resumen` con `posteos_0`/`ya_tienen_meta`, `campos: { posteos, push }`, `resultado: { listaFundadores, otorgadas }`) | Ejemplos con claves genéricas `<campana-registrada>`/`<accion-registrada>`, todos marcados «HOY NO EJECUTABLE: el registro está vacío y cualquier `:campana` responde 404»; `GET /` muestra la respuesta real vacía + la forma tomada del test `test/admin-campanas-registro.test.js:34-38,44-52`; los valores fundadores-specific quedan solo como referencias históricas explícitas |
| 4 | Citas de líneas de `fundadores.js` (`:69-102`, `:140-164`, `:78-93`, `:225-237`, `:202-219`, `:54-55`) | Re-ancladas a archivos vivos: selección → `DefinicionAccion.vistaPrevia` (`admin/campanas/index.js:50-51`) y controlador (`:193`); forma de resumen/ejemplos → typedef `VistaPrevia` (`:20-26`); `extra` → `DefinicionCampana.extra` (`:66`) + `admin/controllers/campanas.js:176`; `resultado` → `admin/models/EnvioCampana.js:165-168`; `repetir` duplica → `models/Notificacion.js:107-110` (único índice único parcial es `like_agrupado_unico`) + `admin/controllers/campanas.js:291-294` |
| 5 | Permisos por acción fijados a fundadores («`aviso_recordatorio` → `campanas:enviar`; `otorgamiento` → `campanas:otorgar` (solo SUPERADMIN hoy)») | Generalizados: el permiso lo define cada `DefinicionAccion.permiso` (`admin/campanas/index.js:38-39`) y se descubre con `GET /campanas` (`:113`); `c.permisoDeAccion` exige `campanas:enviar` si la acción no existe (`admin/controllers/campanas.js:455-458`); fila 403 del POST `/envios` y fila 5 de la matriz resumen reescritas |
| 6 | Cita de `listarCampanas` en `admin/campanas/index.js:109-118` (desfasada) | `:107-116` (el archivo se acortó con el retiro) |
| 7 | Cita del 429 de escritura `admin/middlewares/rate-limiter.js:176-180` (desfasada por 1) | `:177-181` |
| 8 | Faltaba `CAMPANA_SIN_PRUEBA` en la tabla de errores propios del módulo | Fila agregada (`errors/error-classes.js` no define clase propia: es `ValidationError` con `errors[0].code: CAMPANA_SIN_PRUEBA`, lanzada en `admin/controllers/campanas.js:219-223`) |
| 9 | «`forzar` solo tiene efecto con NODE_ENV=development y acciones de fecha» citado como comportamiento del controlador | Precisado: el controlador solo pasa `forzar` a `accion.permitida` (`:191-192`, `:283`); honrarlo solo en desarrollo es convención de cada definición (AGENTS.md) |

## Semánticas VIGENTES verificadas y NO tocadas (todas confirmandas contra el código)

- **`forzable` solo en development** (convención de las definiciones; el cálculo del campo está en `admin/controllers/campanas.js:150-152`).
- **`envioActivo`/`completados`** en `/estado` (`:138-167`): activos por `activo: true` sin destinatarios; completados agrega no-prueba en `completado` (`:140-144`).
- **Snapshot de selección**: `POST /envios` recalcula la vista previa en el servidor (`:297-306`) y guarda la lista como snapshot (`:308-322`); `confirmacion` debe coincidir con el `total` recalculado (`:301-306`).
- **`datos` armado por el servidor** (`accion.datosIniciales`, `:314`); nunca se copia del body.
- **409 de envío activo antes de la vista previa** (`:288-290`) + traducción del E11000 del índice parcial `envio_activo_unico` (`:326-329`; índice en `admin/models/EnvioCampana.js:214-217`).
- **Worker con lease**: crear/reintentar responden 202 y solo despiertan al worker (`:331`, `:441`); el progreso va por polling en `GET /envios/:id`.
- **`preparar` idempotente** (paso `por_preparar`, `:316-322`; reintento bloqueado si el paso no terminó, `:416-418`).
- **`prueba: true` sin ocupar la acción**: se crea ya terminada (`:245-246`); `completados` la excluye (`:141`); reintento de una prueba → 409 (`:412`).
- **Reintento de fallidos**: re-marca `pendiente` con `$unset` de `error`/`terminadoAt` y `$inc` de `totales.fallidos` (`:426-428`), condicionado al estado (`:440`), sin duplicar avisos (`notificar()` no creó nada para un fallido, `:407`).
- **Privacidad de destinatarios**: sin correos, nombres ni endpoints push (`:8-9`, `destinatarioPublico` `:55-63`).
- **`repetir: true`** solo exigido para acciones no repetibles con envío completado (`:291-294`).

## Lo de `fundadores` que SIGUE vivo (no retirado de la documentación; sin cambio de contrato)

- `GET /api/auth/me` → `data.fundador` = `{ meta, posteos, faltan, cierre, abierto, esFundador }` (`helpers/usuarios-fundadores.js:54-66`); tras el cierre (`CIERRE_FUNDADORES`, `:15`), `abierto` es siempre `false`. Documentado en `auth.md`.
- `insignias` (`{ tipo, otorgadaAt }`) en `GET /api/usuarios/:url` y en el autor de posteos vía `PROYECCION_INSIGNIAS` (`helpers/usuarios-fundadores.js:23`). Documentados en `usuarios.md` y `posteos.md`.
- Ningún endpoint público escribe `insignias` hoy (invariante cubierto por `test/insignias-no-escritura.test.js`, commit `bb01144`).

## Archivos escritos (Layer 1 — living documentation)

| Archivo | Operación |
|---|---|
| `docs/api/admin-campanas.md` | Reescrito in place con las 9 correcciones de la tabla de drift: cabecera (fuente de verdad sin `fundadores.js`; última revisión 2026-12-14), «Modelo de dominio» con estado del registro y nota histórica, tabla de errores con `CAMPANA_SIN_PRUEBA`, ejemplos genéricos no ejecutables en los 9 endpoints (la respuesta vacía de `GET /` con doble ejemplo: real + forma del test), permisos generalizados, citas re-ancladas (`index.js:107-116`, `rate-limiter.js:177-181`) y matriz resumen con el permiso por acción generalizado. Estructura y estilo del archivo preservados. |
| `docs/api/README.md` | Encabezado (última revisión 2026-12-14), anotación en la entrada histórica del 2026-12-04 («Hoy solo existe la campaña `fundadores`…» ahora lleva «*(Correcto al 2026-12-04; retirada el 2026-12-14 — ver la revisión del 2026-12-14)*») y bloque nuevo «Revisión 2026-12-14» al final del registro. Totales sin cambio (100 = 66 + 34); ninguna fila de la tabla de endpoints ni del índice de archivos llevó cambio (ninguna mencionaba `fundadores` como activa). |

## Fuera de alcance de esta corrida (no modificados)

- `docs/api/inventario-endpoints.json` — propiedad del agente `sincronizador`; ya actualizado a `"actualizado": "2026-12-14"` con las notas del registro vacío. Las referencias del README a `"actualizado": "2026-12-10"` (§Totales y pie de la tabla de endpoints) quedaron como estaban por alcance acotado de esta corrida; se actualizan en la próxima que toque ese índice.
- Colección de Postman (`postman/collections/…/Campanas/*.request.yaml`) — ya sincronizada y publicada por el `sincronizador` con placeholders `PEGAR_NOMBRE_DE_CAMPANA_REGISTRADA`/`PEGAR_NOMBRE_DE_ACCION_REGISTRADA`.
- `docs/specs/SPECS-FRONTEND-CAMPANAS-PANEL.md` — contrato del frontend ajustado por la sesión principal.
- `docs/api/auth.md`, `docs/api/usuarios.md`, `docs/api/posteos.md` — el contrato vivo de `fundador`/`insignias` no cambió con el retiro; verificados por lectura y sin drift detectado en esta corrida (no se tocaron).

## Nota de método

No se levantó el servidor (requiere MongoDB y variables del panel): la respuesta vacía de `GET /api/v1/admin/campanas` está derivada del código (registro vacío determinista) y el resto de los ejemplos siguen etiquetados **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**, ahora con la marca adicional «HOY NO EJECUTABLE». La forma de `listarCampanas()` se tomó del test real `test/admin-campanas-registro.test.js` (artefacto del repo). Ningún ejemplo de este delta puede leerse como ejecutable hoy: cualquier `fundadores` responde 404 (`admin/controllers/campanas.js:101-105`).
