---
titulo: "Documentación de endpoints - Explorar V2b (catálogo de municipios del panel)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-29"
completado: "2026-12-29"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-29 23:30:33 - Explorar V2b (catálogo de municipios del panel)

**Generado:** 2026-12-29 23:30:33
**Total de endpoints documentados:** 117 (red social: 71 · panel de administración: 46) — **1 endpoint nuevo, 0 eliminados** (116 → 117); `admin-eventos` 9 → **10**
**Archivos de rutas explorados:** `admin/routes/eventos.js` (113 líneas; ruta nueva en `:63`), `admin/routes/index.js` (`/eventos` → `eventos.js` en `:154`), `models/server.js` (`/api/v1/admin` en `:55,152`). Sin cambios en `routes/` (red social 71).
**Controladores, helpers, modelos, middlewares y errores leídos:** `admin/controllers/eventos.js` (405 líneas), `admin/helpers/lugar-evento.js` (73 líneas), `admin/helpers/permisos.js` (93 líneas), `admin/middlewares/verificar-sesion.js` (121 líneas), `admin/middlewares/verificar-permiso.js` (31 líneas), `admin/middlewares/rate-limiter.js` (239 líneas), `models/Municipio.js` (78 líneas), `helpers/responder.js` (65 líneas), `errors/app-error.js` (52 líneas), `errors/error-classes.js`, `middlewares/error-handler.js` (128 líneas). Sin cambios en el manejo global de errores ni en limiters.
**Pruebas y evidencia leídas:** `test/admin-eventos-rutas.test.js` (contrato de la ruta, orden antes de `/:id`, cadena sesión → `eventos:leer` → limiter, un solo limiter, `:31,86,120-144`), `test/integration/admin-eventos.test.js` (suite `GET /municipios — catálogo para el alta (V2b)`, `:903-1017`: 401/403, igualdad exacta, orden español, proyección sin `geometry`, sobre estándar sin `pagination`, `localidades: []`, `localidades: null`/ausente → `[]`, fallo de BD → 500, `/api/municipios` no acepta cookie de admin); `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` (§1 y §3.2); `AGENTS.md` («Módulo «Eventos» de Explorar»); brief `engineering/working/postman-sync/2026-12-29_delta-para-agente-api-v2b.md`; QA `engineering/working/qa/2026-12-29-qa-municipios-panel-v2b.md`; code review `engineering/working/code-reviews/2026-12-29-code-review-municipios-panel-v2b.md`. No se levantó el servidor; los ejemplos son construidos a partir del esquema y las conductas citadas están contrastadas con lectura de código y tests del repo.
**Origen de la corrida:** delta del sincronizador; rama `desarrollo`, HEAD `dd55bcf`; commits del contrato `bc3cfef` (`feat(explorar): catálogo de municipios para el panel (V2b)`) y `dd55bcf` (`fix(explorar)`: C1 del code review, `localidades: null` → `localidades ?? []`). `docs/api/inventario-endpoints.json` (ya en `"total": 117`, `"actualizado": "2026-12-29"`, `admin-eventos` con 10 entradas) y `postman/` son propiedad del agente `sincronizador`: no se tocaron en esta corrida. La última documentación completa estaba en `docs/api/` (corrida V4d del 2026-12-29 22:02:21); no se reescribieron dominios que no cambiaron.

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB: no se levantó el servidor; el ejemplo de respuesta es **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (las formas y el orden están verificados por `test/integration/admin-eventos.test.js:910-1001`).
- Conteo y tamaño reales del catálogo en producción (60 municipios, 1,741 localidades, ~85 KB) → **[REQUIERE VERIFICACIÓN MANUAL]** (cifras tomadas de la spec §3.2 y `AGENTS.md`).

---

## Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js`, `errors/error-classes.js` sin cambios). No hay clases de error, códigos ni `throw` nuevos: el endpoint nuevo reutiliza `AuthenticationError` (`401 UNAUTHORIZED`), `ForbiddenError` (`403 FORBIDDEN`), el limiter `adminEventosLecturaLimiter` (`429 ADMIN_EVENTOS_BLOCKED` con su propio cuerpo RFC 9457 sin `retry_after`) y el catch-all `500 INTERNAL_ERROR`. Ver [README § Formato de error (RFC 9457)](README.md#formato-de-error-rfc-9457).

---

## Cambios (verificados en el código)

### 1. Endpoint nuevo: `GET /api/v1/admin/eventos/municipios`

- **Ruta** (`admin/routes/eventos.js:63`): `router.get('/municipios', leer, listarMunicipios);`. Declarada **antes** de `GET /:id` (`:65`) para que «municipios» no se lea como ObjectId y responda `422`; sin `idValido` ni `validarCampos` (verificado en `test/admin-eventos-rutas.test.js:134-144`).
- **Cadena de middlewares**: `leer = [verificarSesionAdmin, verificarPermisoAdmin('eventos:leer'), adminEventosLecturaLimiter]` (`admin/routes/eventos.js:33`). Un solo limiter de lectura, compartido con `GET /` y `GET /:id` (`admin/middlewares/rate-limiter.js:190-205`, 15 min / 300, clave `Admin._id` con fallback IP, `429 ADMIN_EVENTOS_BLOCKED`, `detail` `:195-199`, sin `retry_after`). Sin limiter de escritura.
- **Permiso**: `eventos:leer` (`admin/helpers/permisos.js:47`, "Ver eventos de Explorar"); `SUPERADMIN` lo tiene por `'*'` (`:63`), `MODERADOR` no (`:68-75`). Sin permiso → `403 FORBIDDEN` "No tienes el permiso requerido: eventos:leer" (`admin/middlewares/verificar-permiso.js:26`).
- **Controlador** (`admin/controllers/eventos.js:123-126`): `listarMunicipios = controlador(async (req, res) => { responder(res, { msg: 'Municipios obtenidos', data: { municipios: await catalogoDeLugares() } }); });` — `200` sobre estándar `{ success, msg, data }` de `helpers/responder.js:14-19`, **sin `pagination`** (`test/integration/admin-eventos.test.js:953-961`). No lee `req.body`, `req.query` ni `req.params`.
- **Helper** (`admin/helpers/lugar-evento.js:29-51`): `catalogoDeLugares()` ejecuta `Municipio.find().select('nombreMunicipio localidades.clave localidades.nombre').lean()` (`:38-40`) — nunca lee `geometry`, `location`, `altitud`, `claveEntidad` ni `claveMunicipio` (`test/integration/admin-eventos.test.js:946-951`); re-mapea a `{ _id, nombreMunicipio, localidades: [{ clave, nombre }] }` (`:42-49`). `localidades` siempre arreglo: `(localidades ?? [])` (`:46`, corregido en `dd55bcf`, C1 del code review; `test/integration/admin-eventos.test.js:978-994`). Orden alfabético español con `Intl.Collator('es')` de módulo (`:30`): municipios por `nombreMunicipio` (`:50`), localidades por `nombre` con desempate por `clave` (`:48`). Sin caché de servidor (R1 del code review aceptado; spec §3.2 pide al frontend pedirlo una vez y conservarlo).
- **Errores**: `401 UNAUTHORIZED` (`admin/middlewares/verificar-sesion.js:38,42,49,57`), `403 FORBIDDEN` (`admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26`), `429 ADMIN_EVENTOS_BLOCKED` (`admin/middlewares/rate-limiter.js:190-205`), `500 INTERNAL_ERROR` si falla la BD (`admin/controllers/eventos.js:56-67` → `middlewares/error-handler.js:115-125`; `test/integration/admin-eventos.test.js:996-1001`; un fallo de BD en `verificarSesionAdmin` también es 500, `admin/middlewares/verificar-sesion.js:61-63`). **Sin 404 ni 422.**
- **Documentado in place en `admin-eventos.md`**: sección `## [GET] /api/v1/admin/eventos/municipios` insertada entre `GET /` y `GET /:id` (orden real de rutas), con auth/permisos, tabla de parámetros (sin parámetros), ejemplo de request, ejemplo de respuesta 200, forma exacta/orden/volumen, tabla de errores, notas de frontend (orden resuelto, `clave` texto con ceros, nombres repetidos, pedirlo una vez y conservarlo, sin caché de servidor, no usar `/api/municipios`) y nota de revisión V2b. Encabezado pasa de 9 a **10 endpoints**, fuentes de verdad actualizadas y `eventos:leer` suma `GET /municipios`.

### 2. Re-baseline de citas (`admin-eventos.md`)

- `admin/routes/eventos.js` pasó de 109 a **113 líneas** (+1 import de `listarMunicipios` en `:15`, comentario y ruta nueva en `:62-63`, y +2 líneas de comentario/blank). Re-baselinadas las citas: `leer` `:32` → `:33`; `idValido` `:34` → `:35`; `esFecha` `:37-38` → `:38-39`; `rechazarArchivo` `:41` → `:42`; `opcional`/`fechaDeFiltro`/`entero` `:43-47` → `:44-48`; `GET /` `:49-59` → `:50-60` y filtros `:51-57` → `:52-58`; `GET /:id` `:61` → `:65`; `POST /` `:63-68` → `:67-72`; `PUT /:id` `:70-76` → `:74-80`; `POST /:id/publicar` `:78` → `:82`; `PUT /:id/cartel` `:80-88` → `:84-92`; `POST /:id/duplicar` `:90-96` → `:94-100`; `POST /:id/cancelar` `:98-105` → `:102-109`; `DELETE /:id` `:107` → `:111`.
- `admin/controllers/eventos.js` pasó de 399 a **405 líneas** (+1 import reordenado en `:22`, +5 líneas de `listarMunicipios` en `:123-127` y +1 línea en el `export`). Todo lo posterior a `:120` se desplazó **+5**: `listarEventos :124-149 → :129-154`, `obtenerEvento :152-181 → :157-186`, `crearEvento :186-192 → :191-197`, `actualizarEvento :195-236 → :200-241`, `publicarEvento :239-250 → :244-255`, `actualizarCartel :259-284 → :264-289`, `duplicarEvento :292-345 → :297-350`, `cancelarEvento :347-376 → :352-381`, `eliminarEvento :379-387 → :384-392`, con sus líneas internas y `throw` re-baselinados (p. ej. `AVISO_REQUIRED :212-213 → :217-218`, `FUENTE_REQUIRED :243 → :248`, `FECHA_PASADA` de publicar `:244 → :249`, de duplicar `:334 → :338`, `EVENTO_SIN_SERIE :354 → :359`, `EventoEstadoInvalidoError` de cancelar `:351 → :356`, `EventoCanceladoError :368 → :373`, `EventoTerminadoError :369 → :374`, `EventoEstadoInvalidoError` de eliminar `:383 → :388`). Se corrigieron de paso desfases de ±1 que ya traía la versión anterior (`FECHA_PASADA` de duplicar estaba en `:334` y el `throw` real es `:338`; el `:id` inexistente de duplicar pasa a `:307`, no `:308`).
- `admin/helpers/lugar-evento.js` pasó de 49 a **73 líneas** (+24 del bloque `catalogoDeLugares` en `:29-51`): `nombresDeLugares` `:35-49` → `:59-73` (y su uso de `municipioNombre`/`nombre` `:44-46` → `:68-70`). `comprobarLugar` y `rechazar` (`:7,17,19,26`) no se movieron.

### 3. `README.md` y conteos

- Total **117** (red social 71 + panel **46**); índice `admin-eventos.md` 10; tabla de endpoints reenumerada (nuevo `#109`, los anteriores `#109-116` pasan a `#110-117`); `adminEventosLecturaLimiter` documenta `GET /`, `GET /municipios` y `GET /:id`; §Totales con la corrida V2b; entrada de revisión 2026-12-29 (V2b); nota de método actualizada a 117. El historial de revisiones anteriores (V4b/V4c/V4d) se conserva tal cual (registro histórico de lo que era cierto en su momento).

---

## Drift corregido in place

- `admin-eventos.md` decía «9 endpoints» y `admin-eventos.md` / `README.md` reflejaban 116 / panel 45: actualizado a **10** / **117** / panel **46** (endpoint nuevo V2b).
- Tabla de permisos de `admin-eventos.md`: `eventos:leer` ahora lista también `GET /municipios`.
- Tabla de rate limiting de `admin-eventos.md`: «Lectura: `GET /` y `GET /:id`. Escritura: los otros 7 endpoints» → ahora lectura incluye `GET /municipios` (3 de lectura, 7 de escritura).
- Citas `archivo:línea` desfasadas de `admin/routes/eventos.js`, `admin/controllers/eventos.js` y `admin/helpers/lugar-evento.js` por los commits `bc3cfef`/`dd55bcf` (ver arriba). Las citas de las notas históricas de revisión (V4/V4b) se conservan como registro; las del cuerpo del documento quedaron re-baselinadas.

---

## Archivos tocados

- `docs/api/admin-eventos.md` — actualizado in place (encabezado 10 endpoints, nota de revisión V2b, permisos, rate limiting, sección nueva `GET /api/v1/admin/eventos/municipios`, re-baseline de citas).
- `docs/api/README.md` — actualizado in place (total 117 / panel 46, índice, tabla de endpoints reenumerada con `#109`, limiter de lectura de eventos, bloque de revisión 2026-12-29 (V2b), §Totales, nota de método).
- `docs/api/2026-12-29_23-30-33_documentacion-endpoints.md` — este delta (nuevo, append-only).

## Pendientes para otros agentes

- **`sincronizador`:** ya actualizó `docs/api/inventario-endpoints.json` (`"total": 117`, `admin-eventos` con 10) y la colección de Postman (request `Panel Admin/Eventos/Catalogo de municipios (panel).request.yaml`, lint 0 errores, push default). No hay cambios pendientes en Postman; esta corrida no tocó eso.
- **`changelog-writer`:** verificar si falta la entrada de V2b en `CHANGELOG.md` (esta corrida no lo detectó en la búsqueda rápida).
- **Frontend (panel):** usar `GET /api/v1/admin/eventos/municipios` (no `/api/municipios`), pedirlo una vez por sesión y conservarlo; no reordenar; mostrar la `clave` junto al nombre cuando haya homónimos; guardar `municipio` = `_id` y `localidadClave` = `clave` (texto con ceros). Contrato en `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` §1/§3.2.
