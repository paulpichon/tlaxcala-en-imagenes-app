---
titulo: "Documentación de endpoints - Explorar V4d (medición de uso)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-29"
completado: "2026-12-29"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-29 22:02:21 - Explorar V4d (medición de uso)

**Generado:** 2026-12-29 22:02:21
**Total de endpoints documentados:** 116 (red social: 71 · panel de administración: 45) — **0 endpoints nuevos, 0 eliminados**; **0 cambios de contrato** (sin cambios en rutas, parámetros, respuestas, errores, limiters ni permisos)
**Archivos de rutas explorados:** `routes/*.js` y `admin/routes/*.js` (sin cambios de rutas en esta corrida; `routes/eventos.js` 33 líneas: solo cambió el comentario de `:24`, el cableado es idéntico). Montaje sin cambios (`models/server.js`).
**Controladores, helpers, modelos y scripts leídos:** `controllers/eventos.js` (195 líneas), `helpers/uso-explorar.js` (110 líneas), `models/UsoExplorar.js` (39 líneas), `helpers/tras-responder.js` (24 líneas), `helpers/fecha-tlaxcala.js`, `scripts/reporte-explorar.js` (68 líneas), y — solo para verificar el borrado de cuenta — `controllers/usuarios.js:501` y `jobs/functions/cron-jobs-functions.js:249`.
**Pruebas y evidencia leídas:** `test/integration/uso-explorar.test.js`, `test/integration/uso-explorar-invariantes.test.js`, diff de `test/integration/eventos-app.test.js` (suite «medición de uso»); `AGENTS.md` («Medición de uso (V4d, 2026-12-29)», «Eventos de Explorar (API de la app, V3, 2026-12-28)»); `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md`; feature spec `engineering/working/feature-specs/2026-12-22-feature-spec-explorar-eventos.md` (§3.4 y §4); plan `engineering/working/implementation-plans/2026-12-22-plan-explorar.md` (§7/§8); informe QA `engineering/working/qa/2026-12-29-qa-medicion-uso-v4d.md`; code review `engineering/working/code-reviews/2026-12-29-code-review-medicion-uso-explorar-v4d.md`. No se levantó el servidor.
**Origen de la corrida:** commit `4d51e02` (`feat(explorar): medición de uso de Explorar (V4d)`) y `63af983` (`docs(explorar): code review de la medición de uso (V4d)`). Rama `desarrollo`. Contexto: el working copy trae cambios sin commit de V4b/V4c (sincronización de `docs/api/` y Postman) ya documentados en `2026-12-29_20-46-19_documentacion-endpoints.md`; esta corrida trabaja **encima** de ellos y no los revierte. `docs/api/inventario-endpoints.json` y `postman/` no se tocaron (propiedad del agente `sincronizador`).

**Endpoints no verificables completamente:**
- Ejecución real de `scripts/reporte-explorar.js` contra la BD de producción (Console de App Platform) y cifras reales del reporte → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Comportamiento real con 2+ instancias y de los índices de `UsoExplorar` en el primer despliegue con Explorar (índice único `(usuario, dia)` y TTL sobre `expiraAt`) → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Valores reales de `MONGODB_CONNECTION` en la Console de App Platform → **[REQUIERE VERIFICACIÓN MANUAL]**.

---

## Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js`, `errors/error-classes.js` sin cambios). No hay clases de error, códigos ni `throw` nuevos: el registro de uso ocurre **después de responder** y cualquier fallo lo absorbe `trasResponder` (`helpers/tras-responder.js:16-22`), así que **ningún endpoint gana un código de error** por V4d. Ver [README § Formato de error (RFC 9457)](README.md#formato-de-error-rfc-9457).

---

## Cambios (verificados en el código)

### 1. `GET /api/eventos` registra la visita (sin cambio de contrato)

- **Cuándo:** después de `responder(...)` (`controllers/eventos.js:113-119`), con `await trasResponder('uso de Explorar', () => registrarUsoExplorar({ usuario: req.usuario, capa: 'eventos', origen: req.query.origen, ahora }))` (`controllers/eventos.js:120-122`).
- **Dónde se guarda:** `UsoExplorar` (`models/UsoExplorar.js`): un documento por persona y día de Tlaxcala (`dia` = `YYYY-MM-DD` con `diaTlaxcala`, `helpers/fecha-tlaxcala.js:28`), con `usuario`, `capas`, `origen` y `expiraAt` (TTL 60 días, `:12,32,37`); índice único `(usuario, dia)` (`:36`); sin `timestamps`, IP ni user-agent (`:4-5`).
- **Cómo:** `UsoExplorar.updateOne({ usuario, dia }, { $addToSet: { capas: 'eventos' }, $setOnInsert: { origen } }, { upsert: true, runValidators: true })` (`helpers/uso-explorar.js:27-31`). Varias visitas el mismo día = un documento; `$addToSet` suma capas y `$setOnInsert` conserva el **primer** `origen` del día.
- **`origen`:** lista cerrada `menu|resumen|aviso` (`models/UsoExplorar.js:11`, `ORIGENES_EXPLORAR`). El valor crudo de `req.query.origen` solo se guarda si está en la lista; ausente, vacío, repetido (arreglo) o desconocido → `'menu'` (`helpers/uso-explorar.js:27-29`). Sigue sin validarse en la ruta (`routes/eventos.js:24`) y no cambia la respuesta.
- **Transparente:** `UsoExplorar` no viaja en ninguna respuesta; un fallo de escritura solo se loguea (`console.error`, `helpers/tras-responder.js:20`) y la respuesta 200 ya enviada no cambia.
- **Qué NO cuenta:** `GET /api/eventos/:id`, `PUT`/`DELETE /api/eventos/:id/asistencia` y las peticiones rechazadas antes del controlador (`401`, `403`, `404`, `422`, `429`). Una respuesta servida desde la caché de 60 s **sí** cuenta (la anotación es incondicional por request).
- **Capa `movimiento`:** prevista en el modelo (`CAPAS_EXPLORAR`, `models/UsoExplorar.js:10`) y en `registrarUsoExplorar`; sin endpoint que la escriba todavía.
- **Borrado de cuenta:** `UsoExplorar.deleteMany({ usuario })` ya existía en la transacción de baja (`controllers/usuarios.js:501`) y en el hard-delete del cron (`jobs/functions/cron-jobs-functions.js:249`).

### 2. Reporte `scripts/reporte-explorar.js` (no es endpoint)

- Script **solo lectura** (`mongoose.connect(..., { autoIndex: false, autoCreate: false })`, `:50`), para la Console de App Platform sin `--env-file`; `MONGODB_CONNECTION` se valida antes de conectar (`:43-46`). Opcional `--hasta=YYYY-MM-DD` con `hasta <= hoy` (`:33-42`).
- `calcularReporteExplorar` (`helpers/uso-explorar.js:81-110`) calcula **8 semanas** de 7 días de Tlaxcala (`SEMANAS_REPORTE = 8`, `:18`, las que caben en los 60 días de retención): `abrieron`, `alcance` (solo en la semana que termina **hoy**, `:102`; cuentas activas elegibles `estatus: 1`, `email_validated: true`, `isDeleted ≠ true` que usaron sesión o hicieron una acción en la semana, y el subconjunto `fundadores`), `origenes` (conteo de visitas-día por `menu`/`resumen`/`aviso`, `:103`), `voyAIr` (quitar la asistencia lo borra), `regresaron` y `regresoEnCurso`. Imprime **solo totales**, nunca ids, correos ni nombres.
- La parte de `alcance` **no se puede recuperar** para semanas pasadas: correr el script cada semana y anotar la cifra (plan §7/§8; primer corte previsto el jueves 21 de enero).

---

## Drift corregido in place (`eventos.md`)

- **PR1 del code review:** `docs/api/eventos.md:221` decía «`origen` se puede enviar … pero hoy se ignora; no usar su valor para condicionar la UI». Corregido: desde V4d `origen` se registra (primera visita del día) y no condiciona la respuesta ni la UI; fila de la tabla de parámetros (`eventos.md`, antes `:142`) actualizada con la lista cerrada, valores por defecto y `origen` repetido; la nota de V4c (antes `:45`, «`origen=resumen` se sigue ignorando en el backend») corregida con el estado real.
- **Nueva sección** «Medición de uso (V4d, 2026-12-29)» en el modelo de dominio de `eventos.md` (modelo, escritura, qué cuenta y qué no, capa `movimiento`, borrado de cuenta, reporte y plan).
- **`GET /api/eventos`:** paso 5 del comportamiento (llamada a `trasResponder`/`registrarUsoExplorar`), nota de que la caché no impide el registro, fila 500 aclarando que un fallo al anotar **no** produce error, y nota de privacidad/`origen` para el frontend.
- **`GET /api/eventos/:id`:** nota de que la ficha no cuenta en la medición.

## Re-baseline de citas

- `controllers/eventos.js` pasó de 190 a **195 líneas** (+2 imports en `:18-19` y +3 del bloque `trasResponder` en `eventosGet`). Re-baselizadas en `eventos.md` todas las citas del controlador: `serializarComun :26-51 → :28-53` (y `:38/:32,40/:41/:43/:44-45/:47 → :40/:34,42/:43/:45/:46-47/:49`), `listaComun :68 → :70`, `datosDePersona :73-76 → :75-78`, `buscarAprobado :78-82 → :80-84` (throw `:80 → :82`), `responderAsistencia :84-93 → :86-95`, `eventosGet :98-121 → :100-126` (cuerpo `:101/:103/:104-106/:108-110/:111-117/:118-120 → :103/:105/:106-108/:110-112/:113-119/:123-125`), `buscarLista :55-60 → :57-62` (`MAX_EVENTOS :20,60 → :22,62`), `eventoGet :124-146 → :129-151` (cuerpo `:130-133,139/:135-142/:143-145 → :135-138,144/:140-147/:148-150`), `asistenciaPut :149-177 → :154-182` (pasos `:151/:152/:153/:156/:159-166/:161/:163-164/:168-171/:173/:174-176 → :156/:157/:158/:161/:164-171/:166/:168-169/:173-176/:178/:179-181`), `asistenciaDelete :180-188 → :185-193` (pasos `:182/:183/:184/:185-187 → :187/:188/:189/:190-192`).
- `routes/eventos.js` no cambió de líneas (33): las citas siguen vigentes.

## Archivos tocados

- `docs/api/eventos.md` — actualizado in place (ver arriba).
- `docs/api/README.md` — bloque de revisión 2026-12-29 (V4d) añadido al historial y bullet nuevo en §Totales («Corrida 2026-12-29 (V4d)»). El total sigue en **116**; la tabla de endpoints no cambia.
- `docs/api/2026-12-29_22-02-21_documentacion-endpoints.md` — este delta (nuevo, append-only).

## Pendientes para otros agentes

- **`sincronizador`:** no hace falta cambio de requests en `postman/` ni en `docs/api/inventario-endpoints.json` (0 endpoints nuevos, 0 cambios de contrato; el contrato de `GET /api/eventos` sigue igual). Si actualiza la descripción del request `GET /api/eventos` de la colección, puede mencionar que `origen` (`menu|resumen|aviso`) se registra desde V4d.
- **`changelog-writer`:** falta la entrada de V4d en `CHANGELOG.md` (PR2 del code review).
- **Frontend (app, PR2 del code review):** la política de privacidad de la app debe mencionar el registro de uso de Explorar (persona, día, capa y origen; 60 días).
- **Operación:** correr `scripts/reporte-explorar.js` en la Console de App Platform **cada semana** y anotar la cifra de cuentas activas de la semana que termina ese día (después ya no se puede recuperar); primer corte previsto el jueves 21 de enero. Verificar los índices de `UsoExplorar` si es el primer despliegue con Explorar.
