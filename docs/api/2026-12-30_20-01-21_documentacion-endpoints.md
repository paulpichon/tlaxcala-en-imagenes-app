---
titulo: "Documentación de endpoints - Explorar V2c (eventos sin hora de fin)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-30"
completado: "2026-12-30"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-30 20:01:21 - Explorar V2c (eventos sin hora de fin)

**Generado:** 2026-12-30 20:01:21
**Total de endpoints documentados:** 117 (red social: 71 · panel de administración: 46) — **0 endpoints nuevos, 0 eliminados**; `eventos` sigue en 4 y `admin-eventos` en 10.
**Archivos de rutas explorados:** `routes/eventos.js` (33 líneas, sin cambios), `admin/routes/eventos.js` (113 líneas, sin cambios), `admin/routes/index.js` (`/eventos` → `eventos.js` en `:154`), `models/server.js` (`/api/eventos` en `:53,150`; `/api/v1/admin` en `:55,152`). Sin cambios en las 18 parejas de archivos de rutas (71 + 46 = 117).
**Controladores, helpers, modelos, middlewares y errores leídos:** `models/Evento.js` (200 líneas), `controllers/eventos.js` (196 líneas), `admin/controllers/eventos.js` (413 líneas), `admin/helpers/cuerpo-evento.js` (105 líneas), `admin/helpers/lugar-evento.js` (73 líneas), `middlewares/error-handler.js`, `errors/error-classes.js`, `errors/app-error.js`. Sin cambios en el manejo global de errores, limiters, permisos ni middlewares de sesión.
**Pruebas y evidencia leídas:** `test/integration/admin-eventos.test.js` (suite `evento sin hora de fin (V2c)`, `:904-1045`), `test/integration/eventos-app.test.js` (`:175-195`, suite `evento sin hora de fin (V2c, 2026-12-30)`, `:402-439`), `test/integration/explorar-modelos.test.js` y `test/integration/resumen-semanal-invariantes.test.js` (citados por el brief; no se releyeron en esta corrida). Se difeó `git show 7274c8e` (V2c) y `git show 8962101` (code review y excepción del aviso en la spec). No se levantó el servidor; los ejemplos son construidos a partir del esquema y las conductas citadas están contrastadas con lectura de código y tests del repo.
**Origen de la corrida:** delta del sincronizador; rama `desarrollo`, HEAD `8962101`; commits del contrato `7274c8e` (`feat(explorar): eventos sin hora de fin (V2c)`) y `8962101` (`docs(explorar): code review de V2c y excepción del aviso en el contrato`). Brief: `engineering/working/postman-sync/2026-12-30_delta-para-agente-api-v2c.md`. Refs: spec app `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` (§2/§3, `finEstimado`), spec panel `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` (§3, §3.1 con C1 ya resuelta, §3.3 «Sin hora de fin»), QA `engineering/working/qa/2026-12-30-qa-fin-opcional-v2c.md`, code review `engineering/working/code-reviews/2026-12-30-code-review-fin-opcional-eventos-v2c.md`. `docs/api/inventario-endpoints.json` (ya en `"total": 117`, `"actualizado": "2026-12-30"`, notas V2c en `eventos` y `admin-eventos`) y `postman/` son propiedad del agente `sincronizador`: **no se tocaron en esta corrida**. La última documentación completa estaba en `docs/api/` (corrida V2b del 2026-12-29 23:30:33); no se reescribieron dominios que no cambiaron.

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB: no se levantó el servidor; los ejemplos de respuesta son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (las formas y conductas están verificadas por `test/integration/eventos-app.test.js:402-439` y `test/integration/admin-eventos.test.js:904-1045`).
- Comportamiento del frontend con `finEstimado: true` (ocultar `fin`, «Ya empezó», omitir `DTEND` en el `.ics`): es contrato en las specs; no hay nada que verificar en el backend → **[REQUIERE VERIFICACIÓN MANUAL]** del lado de la app/panel.

---

## Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js`, `errors/error-classes.js`, `errors/app-error.js` no se modificaron). **No hay clases de error ni códigos nuevos**: se reutilizan `ValidationError` (`422 VALIDATION_FAILED`) para `fin` inválido/`""` y para `AVISO_REQUIRED`/`FECHA_PASADA`, `AuthenticationError`/`ForbiddenError`/limiters/catch-all ya documentados. Ver [README § Formato de error (RFC 9457)](README.md#formato-de-error-rfc-9457).

---

## Cambios (verificados en el código)

### 1. Modelo `models/Evento.js`

- `export const DURACION_ESTIMADA_MS = 4 * 60 * 60 * 1000;` (`models/Evento.js:22`, comentario `:21`).
- `finEstimado: { type: Boolean, default: false }` (`:92`, comentario `:90-91`); `fin` sigue **`required`** (`:89`).
- `EventoSchema.methods.ajustarFin = function () { if (this.finEstimado && this.inicio) this.fin = new Date(this.inicio.getTime() + DURACION_ESTIMADA_MS); };` (`:173-175`), llamado al inicio de `pre('validate')` (`:178`). El resto de reglas del `pre('validate')` quedó en `:179-189`.
- **Sin migración:** documentos anteriores a V2c sin `finEstimado`; se normaliza `?? false` en las serializaciones (`controllers/eventos.js:40`; `admin/controllers/eventos.js:90`; test `test/integration/eventos-app.test.js:184-189`, `test/integration/admin-eventos.test.js:982-991`).

### 2. App — `controllers/eventos.js` y `docs/api/eventos.md`

- `CAMPOS_LISTA` incluye `finEstimado` (`controllers/eventos.js:23`).
- `serializarComun` agrega `finEstimado: e.finEstimado ?? false` (`controllers/eventos.js:40`): lo heredan la lista `GET /api/eventos` y la ficha `GET /api/eventos/:id`. La lista cerrada no cambia en nada más (siguen sin salir `fuente`, `revision`, `version`, ids de admin ni quiénes asisten).
- **`fin` sigue viniendo siempre** (en BD nunca falta, `models/Evento.js:89`). Con `finEstimado: true`, `fin` es `inicio + 4 h` y el backend lo usa para rangos (`controllers/eventos.js:62`), filtro de terminados en la lista (`:106`), `409 EVENTO_TERMINADO` en `PUT /:id/asistencia` (`:159`) y `expiraAt` (`:172`). La app lo usa para saber si terminó, pero con `finEstimado: true` **no debe mostrar el fin** ni poner `DTEND` en el `.ics` (spec app §2/§3).
- **`otrosDias` de la ficha NO trae `finEstimado`**: proyección `select('inicio estado')` y mapeo `{ id, inicio, estado }` (`controllers/eventos.js:137-138,145`; test `test/integration/eventos-app.test.js:402-439`).
- Documentado in place en `eventos.md`: nota de revisión 2026-12-30 (V2c), sección nueva `### Sin hora de fin (V2c, 2026-12-30)`, `finEstimado` en la lista cerrada del modelo de dominio, ejemplos JSON de lista y ficha con `"finEstimado": false`, y notas de frontend de `GET /` y `GET /:id` (no mostrar `fin`, sin `DTEND`, `otrosDias` sin el campo).
- Re-baseline de citas de `controllers/eventos.js` (+1 línea en `serializarComun` y una en `CAMPOS_LISTA` sin cambio de línea; 195 → **196 líneas**): p. ej. `serializarComun :28-53→:28-54`, `datosDePersona :75-78→:76-79`, `buscarAprobado :80-84→:81-85`, `eventosGet :100-126→:101-127`, `eventoGet :129-151→:130-152`, `asistenciaPut :154-182→:155-183`, `asistenciaDelete :185-193→:186-194`, `responderAsistencia :86-95→:87-96`, `:120-122→:121-123`, `:68-69` de `pre('validate')` del modelo re-citadas (`models/Evento.js:177-190`).

### 3. Panel — alta `POST /api/v1/admin/eventos`

- Validación (`admin/helpers/cuerpo-evento.js:75-83`): `fin` pasa a `fecha(body('fin', mensaje('fin')).optional({ values: 'null' }))` — **opcional en alta y edición**, acepta `null` (`:83`). `fin: ""`, número/arreglo/objeto o fecha sin zona/inválida → `422 VALIDATION_FAILED` en `field: "fin"` (`code: "field"`; test `test/integration/admin-eventos.test.js:914-921`, `:920`).
- `datosDeEvento` (`:97-100`): si `cuerpo.fin !== undefined`, `datos.finEstimado = cuerpo.fin === null`; si no es null, `datos.fin = new Date(cuerpo.fin)`. **`finEstimado` del body se ignora** (`:97-100`).
- `crearEvento` (`admin/controllers/eventos.js:193-199`): `new Evento({ ...datosDeEvento({ ...req.body, fin: req.body.fin ?? null }), creadoPor: req.admin._id })` (`:194`) — sin `fin` **o** `fin: null` → `finEstimado: true` y `ajustarFin` calcula `fin = inicio + 4 h` en `validate()`; una fecha → fin real con `finEstimado: false`. Responde **201** con el evento serializado, que ahora incluye `finEstimado: evento.finEstimado ?? false` (`serializar`, `:90`). Test `:914-921,963-980`.
- Documentado en `admin-eventos.md`: descripción, fila `fin` de la tabla de parámetros, `finEstimado` en campos ignorados, ejemplo de request con nota del caso sin fin, ejemplo 201 con `"finEstimado": false`, tabla de errores y notas de frontend.

### 4. Panel — edición `PUT /api/v1/admin/eventos/:id`

- `evento.set(datosDeEvento(req.body)); evento.ajustarFin();` (`admin/controllers/eventos.js:210-211`): si el evento queda `finEstimado`, el `fin` se recalcula con el `inicio` vigente o nuevo (mover `inicio` de un estimado recorre el fin; un fin real no se mueve; test `test/integration/admin-eventos.test.js:1014-1023`).
- `valorComparable.fin = (e) => (e.finEstimado ? null : e.fin.getTime())` (`:45`; comentario `:44`): un fin estimado vale `null`. `cambios = CAMPOS_IMPORTANTES.filter((c) => antes[c] !== despues[c] && !(c === 'fin' && antes.fin === null))` (`:214`, comentario `:213`): **pasar de fin estimado (`null`) a una hora real no entra en `cambios`**. El resto de cambios de `fin` (hora real → otra, o → estimado/null) **sí**.
- `porAvisar = evento.revision === 'aprobado' ? cambios : []` (`:215`). `AVISO_REQUIRED` solo si `porAvisar.length > 0 && !req.body.aviso` (`:220-222`). Cambiar una hora real exige `aviso`, y quitar un fin real (`fin: null`) también (`test:938-941`).
- `FECHA_PASADA` se movió fuera del bloque de `porAvisar`: `if (evento.revision === 'aprobado' && haTerminado(evento))` (`:223-226`) → `422 VALIDATION_FAILED` `field: "fin"`, `code: "FECHA_PASADA"`, `"El fin debe ser una fecha futura"` para **todo** cambio de un evento publicado que lo deje terminado, aunque no haya aviso (test `:944-951`).
- `estado = 'modificado'`, `version += 1`, `aviso = req.body.aviso` y `correoCambio` solo si `porAvisar.length > 0` (`:227-236`): anunciar la primera hora real de un estimado devuelve `cambiosPorAvisar: []`, `estado` sigue `programado`, `version` no sube y `avisoPorCorreo: false` (test `:931-941,1027-1038`).
- `exigirEditable` y la respuesta no cambian de forma; la respuesta 200 incluye `finEstimado` por `serializar` (`:90`).
- Documentado en `admin-eventos.md`: descripción, filas `inicio`/`fin`/`aviso` de parámetros, `finEstimado` en campos ignorados, reglas de negocio 3-5 reescritas (con la excepción del aviso y el alcance de `FECHA_PASADA`), tabla de errores (`AVISO_REQUIRED`, `FECHA_PASADA`) y notas de frontend.

### 5. Panel — lectura `GET /api/v1/admin/eventos` y `GET /api/v1/admin/eventos/:id`

- `serializar` (`admin/controllers/eventos.js:84-107`) agrega `finEstimado: evento.finEstimado ?? false` (`:90`), con comentario sobre `.lean()` y documentos anteriores a V2c. Aplica a lista, ficha, alta, edición, publicar, cartel, duplicar, cancelar (las respuestas que devuelven evento).
- Ficha (`obtenerEvento`, `:159-188`): `otrosDias` selecciona `inicio fin finEstimado revision estado` (`:171`) y mapea `({ _id, finEstimado = false, ...dias }) => ({ id: _id, ...dias, finEstimado })` (`:181`): forma exacta `{ id, inicio, fin, finEstimado, revision, estado }` con `finEstimado` normalizado a `false` (`default = false` en el destructuring; test `test/integration/admin-eventos.test.js:982-991`).
- Documentado en `admin-eventos.md`: modelo (`finEstimado` en la forma serializada), ejemplos de lista y ficha con `finEstimado` (también en cada elemento de `otrosDias`), descripción de `otrosDias`, notas de frontend.

### 6. Panel — `POST /api/v1/admin/eventos/:id/duplicar`

- `CAMPOS_DUPLICADOS` incluye `'finEstimado'` (`admin/controllers/eventos.js:299-302`). Cada copia hereda el marcador y `Evento.create` → `pre('validate')` llama a `ajustarFin`, así que si el origen es estimado el `fin` de cada borrador es `su inicio + 4 h` (`:337-349`, `models/Evento.js:173-178`; test `test/integration/admin-eventos.test.js:953-959`). Si el origen es real, conserva el fin no estimado desplazado con la fecha (test `:1040-1044`).
- La respuesta incluye `finEstimado` en cada elemento de `creados` (por `serializarVarios` → `serializar`, `:90`).
- Documentado en `admin-eventos.md`: descripción, ejemplo de respuesta con `finEstimado`, comportamiento exacto y notas de frontend.

### 7. Resto de endpoints del panel

- `POST /:id/publicar`, `PUT /:id/cartel`, `POST /:id/cancelar` y `DELETE /:id` **no cambian su contrato de request**; las respuestas que devuelven evento incluyen `finEstimado` por `serializar` (`admin/controllers/eventos.js:90`). Ejemplos JSON de publicar, cartel y cancelar actualizados con `"finEstimado": false`. En `publicar`, un evento estimado se publica si su `fin` calculado (`inicio + 4 h`) es futuro (misma regla `haTerminado`, `:256`).
- `GET /api/v1/admin/eventos/municipios` no cambia.

### 8. `README.md` y conteos

- Sin cambio de total: **117** (red social 71 · panel 46); `eventos` 4 y `admin-eventos` 10. Se añadió la entrada de revisión 2026-12-30 (V2c), la corrida en §Totales y la fecha del inventario (`"actualizado": "2026-12-30"`, ya actualizado por el `sincronizador`). Índice y tabla de endpoints sin cambios.

---

## Drift corregido in place

- `admin-eventos.md` no incluía `finEstimado` en la serialización del panel, ni en los ejemplos de lista/ficha/alta/edición/publicar/cartel/duplicar/cancelar, ni en `otrosDias` de la ficha; `fin` figuraba como obligatorio en el alta y en la edición. Corregido en todas las secciones y ejemplos.
- `eventos.md` no incluía `finEstimado` en la lista cerrada de campos ni en los ejemplos de lista y ficha, y no explicaba la regla de no mostrar un fin estimado. Se agregó la sección `Sin hora de fin (V2c, 2026-12-30)` y las notas de frontend.
- Citas `archivo:línea` desfasadas por `7274c8e` en `models/Evento.js` (+11), `controllers/eventos.js` (+1), `admin/controllers/eventos.js` (+8), `admin/helpers/cuerpo-evento.js` (+4): re-baselinadas en el cuerpo de `eventos.md` y `admin-eventos.md` (incluidas las tablas de errores y las filas de `pre('validate')`, `DURACION_MAX_MS`, `LIMITES_EVENTO`, `PuntoSchema`, `PublicadorSchema`, `version`, `correoCambio`). Las citas de las notas de revisión históricas (V2b/V4/V4b) se conservaron como registro.

---

## Archivos tocados

- `docs/api/eventos.md` — actualizado in place (nota de revisión V2c, sección «Sin hora de fin (V2c)», `finEstimado` en modelo y ejemplos, notas de frontend, re-baseline de citas de `controllers/eventos.js` y `models/Evento.js`).
- `docs/api/admin-eventos.md` — actualizado in place (nota de revisión V2c, sección «Sin hora de fin (V2c)», modelo, serialización, ejemplos JSON de todos los endpoints con evento, `otrosDias`, `POST /` y `PUT /:id` con `fin` opcional y excepción de `aviso`, `duplicar`, notas de frontend, re-baseline de citas de `admin/controllers/eventos.js`, `admin/helpers/cuerpo-evento.js` y `models/Evento.js`).
- `docs/api/README.md` — actualizado in place (encabezado «última revisión», bloque de revisión 2026-12-30 (V2c), fecha del inventario y entrada en §Totales; total 117 sin cambios).
- `docs/api/2026-12-30_20-01-21_documentacion-endpoints.md` — este delta (nuevo, append-only).

## Pendientes para otros agentes

- **`sincronizador`:** `docs/api/inventario-endpoints.json` ya está en `"total": 117`, `"actualizado": "2026-12-30"` con notas V2c en `eventos` y `admin-eventos`; la colección de Postman ya tiene actualizadas solo las `description` de 7 requests (lint 0 errores, push hecho). Nada pendiente; esta corrida no tocó ni el JSON ni `postman/`.
- **Frontend (app):** usar `finEstimado` en lista y ficha; con `true` no mostrar `fin`, mostrar «Ya empezó» en curso en lugar de «Hasta las…» y omitir `DTEND` en el `.ics`; `otrosDias` de la ficha no trae `finEstimado` (abrir la ficha del día si se necesita). Contrato en `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §2/§3.
- **Frontend (panel):** en el alta y la edición, `fin` es opcional (`null` o quitar un fin real → «sin hora de fin», `fin = inicio + 4 h`); `""` da 422; `finEstimado` en el body se ignora; en publicado con fin estimado, anunciar la hora real no pide `aviso`, cambiarla o quitarla sí; advertir que a las 4 h el evento se da por terminado; mostrar «sin hora de fin» también en `otrosDias` y en «Duplicar». Contrato en `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` §3/§3.1/§3.3.
- **`changelog-writer`:** verificar si falta la entrada de V2c en `CHANGELOG.md` (esta corrida no lo revisó).
