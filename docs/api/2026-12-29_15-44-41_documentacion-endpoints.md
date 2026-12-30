---
titulo: "Documentación de endpoints - Explorar V4: avisos de eventos (evento_recordatorio y evento_cambio)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-29"
completado: "2026-12-29"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-29 15:44:41 - Explorar V4: avisos de eventos

**Generado:** 2026-12-29 15:44:41
**Total de endpoints documentados:** 116 (red social: 71 · panel de administración: 45) — **0 endpoints nuevos, 0 eliminados, 0 modificados de contrato**
**Archivos de rutas explorados:** `routes/*.js` y `admin/routes/*.js` (18 archivos; sin cambios en esta corrida: `routes/notificaciones.js` 117 líneas, `routes/eventos.js` 33 líneas, `admin/routes/eventos.js` 109 líneas). Montaje sin cambios (`models/server.js`).
**Controladores, helpers, modelos, middlewares y errores leídos:** `models/Notificacion.js` (113 líneas), `models/Usuario.js:162-179`, `models/AsistenciaEvento.js` (68 líneas), `helpers/preferencias-notificaciones.js` (97 líneas), `helpers/avisos-eventos.js` (243 líneas), `jobs/avisos-eventos.js` (7 líneas), `helpers/recordatorio-evento.js` (32 líneas), `helpers/notificar.js`, `controllers/eventos.js` (211 líneas), `admin/controllers/eventos.js` (378 líneas), `controllers/notificaciones.js` (obtenerNotificaciones, estado y preferencias), `app.js:1-12`, `routes/notificaciones.js` (117 líneas), `errors/error-classes.js` (sin cambios), `middlewares/rate-limiter.js` y `admin/middlewares/rate-limiter.js` (sin cambios).
**Pruebas y evidencia leídas:** brief `engineering/working/postman-sync/2026-12-29_delta-para-agente-api.md`; code review `engineering/working/code-reviews/2026-12-29-code-review-avisos-eventos-v4.md`; QA `engineering/working/qa/2026-12-29-qa-avisos-eventos-v4.md`; `AGENTS.md` → «Avisos de eventos (V4, 2026-12-29)»; `test/avisos-eventos-cableado.test.js`, `test/avisos-eventos-preferencias.test.js`, `test/integration/avisos-eventos.test.js` (referidos por el QA y el code review, no ejecutados en esta corrida). No se levantó el servidor; los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.
**Origen de la corrida:** delta del sincronizador (brief `engineering/working/postman-sync/2026-12-29_delta-para-agente-api.md`). Rama `desarrollo`, HEAD `affa82b`; commits del contrato `4b989c9` (`feat(explorar): recordatorio y avisos de cambio de eventos (V4)`) y `affa82b` (`fix(explorar): hallazgos del code review de avisos de eventos (V4)`). `docs/api/inventario-endpoints.json` ya estaba actualizado por el sincronizador (`"total": 116`, `"actualizado": "2026-12-29"`): **no se tocó**.

**Endpoints no verificables completamente:**
- Envío real de Web Push por FCM/APNs/Mozilla, recepción del `tag` y sustitución del aviso anterior en el dispositivo → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Ejecución del cron de 5 minutos en producción (una corrida por proceso/instancia; la exclusión entre instancias es lógica vía BD) y el comportamiento en una caída real del proceso → **[REQUIERE VERIFICACIÓN MANUAL]**; la atomicidad y reconciliación se verificaron por lectura de código y por los tests/probes del QA y del code review.

---

## Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js`, `errors/app-error.js:40-51`; `errors/error-classes.js` sin cambios). Todos los errores mantienen `type`, `title`, `status`, `detail`, `instance`, `code` (MAYÚSCULAS), `trace_id` y, en validación, `errors[]`. No se agregan clases de error ni códigos nuevos: los avisos de eventos son efectos asíncronos después de la respuesta y **no cambian los errores de ningún endpoint**. Los 4xx conservan su `detail` en producción; los 5xx se sustituyen fuera de development. Ver [README § Formato de error (RFC 9457)](README.md#formato-de-error-rfc-9457).

---

## Cambios de contrato (verificados en el código)

No hay endpoints nuevos, eliminados ni cambios en rutas, parámetros, respuestas de éxito o tablas de error de los endpoints. Los cambios observables son de **catálogo de notificaciones**, **preferencias** y **efectos asíncronos de eventos**:

1. **Enum de `Notificacion.tipo`**: de 9 a **11 valores**, con `evento_recordatorio` y `evento_cambio` (`models/Notificacion.js:28-33`). **`tipoReferencia`** admite `'Evento'` además de `Posteo`, `Follow`, `Like`, `null` (`models/Notificacion.js:42`).
2. **`GET /api/notificaciones?tipo=`**: el validador usa `Notificacion.schema.path('tipo').enumValues` (`routes/notificaciones.js:71`), así que acepta los dos tipos nuevos sin cambio en el router; fuera del enum sigue dando `422 VALIDATION_FAILED` "El tipo de notificación no es válido".
3. **Preferencias**: `TIPOS_PUSH = ['follow', 'comentario', 'like', 'nueva_publicacion', 'sistema', 'evento_recordatorio']` (6 claves, `helpers/preferencias-notificaciones.js:10`); `TIPOS_CORREO = ['follow', 'comentario', 'sistema']` (3, `:11`); total **9 claves**. `PREFERENCIAS_POR_DEFECTO` agrega `push.evento_recordatorio: true` (`:19-24`). `models/Usuario.js:165-179` agrega `preferencias_notificaciones.push.evento_recordatorio: { type: Boolean }` (sin default en el esquema, como el resto; lo resuelve el helper).
4. **`evento_cambio` no tiene clave de preferencia** (no está en `TIPOS_PUSH` ni `TIPOS_CORREO`): `canalPermitido` devuelve `true` siempre (`helpers/preferencias-notificaciones.js:53-56`) y `validarCambioPreferencias` rechaza `push.evento_cambio` con `400 BAD_REQUEST` "Preferencia no válida: push.evento_cambio" (`:66-88`, mensaje en `:77-79`). Lista completa de tipos sin clave (no silenciables): `posteo_eliminado_moderacion`, `reporte_resuelto`, `reporte_descartado`, `seguridad`, **`evento_cambio`**.
5. **Avisos de eventos (V4)** (`helpers/avisos-eventos.js`, `jobs/avisos-eventos.js` importado en `app.js:7`): todo pasa por `notificar()`, solo **in-app + push**, **sin correo** (V4b). `emisor: null`; `tipoReferencia: 'Evento'`; `referencia` = id del evento pero **se omite en `GET /api/notificaciones`** porque el `$lookup` solo resuelve `Posteo` (`controllers/notificaciones.js:294-306`); `enlace` = `/explorar/evento/<id>` (`helpers/avisos-eventos.js:37`); push con `title`, `body` = `mensaje`, `url` = `enlace`, `tag: evento:<id>` y `data: { eventoId }` (`:46`).
   - **`evento_recordatorio`** (`avisoRecordatorio`, `helpers/avisos-eventos.js:53-58`): se envía cuando toca `AsistenciaEvento.recordarAt` (`enviarRecordatorios`, `:64-99`); `title` `"Hoy vas a un evento"` / `"Mañana vas a un evento"`; `mensaje` `Hoy|Mañana a las <hora> a. m.|p. m.: «<titulo>», en <lugar>.`; se marca `recordadoAt` **antes** de enviar (at-most-once, `:86-90`); máximo 500 por corrida (`:23,72`); espera si hay un cambio sin avisar (`versionAvisada < evento.version`, `:85`). Ventana de madrugada: `esMadrugada` = 00:00–07:59 de Tlaxcala; en ese horario solo entran asistencias con `recordarAt > ahora − 1 h` (`:65-71`), por lo que un recordatorio de las 23:xx con menos de 1 h de atraso puede salir entre 00:00 y 00:59 (excepción implementada; C1 del code review, no corregida en `affa82b`). Silenciable por push con `push.evento_recordatorio` (default `true`); la `Notificacion` in-app se crea siempre.
   - **`evento_cambio`** (`avisoCambio`, `:104-113`): cambio importante en un evento `aprobado` (`inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`, `admin/controllers/eventos.js:36`) o cancelación. `title` `"Cambió un evento al que vas a ir"` / `"Se canceló un evento al que ibas a ir"`; `mensaje` `Cambió «<titulo>»: <aviso>`, `Se canceló «<titulo>»: <aviso>` o `Se cancelaron <N> días de «<titulo>» a los que ibas a ir: <aviso>`. Envío inmediato tras responder en el panel (`admin/controllers/eventos.js:214,354` con `trasResponder`) y respaldo por cron cada 5 min (`jobs/avisos-eventos.js:6`; primero cambios, luego recordatorios, `helpers/avisos-eventos.js:228-243`). Lease `avisando` de 2 min (`APARTADO_MS`, `:25`); `versionAvisada` se sube solo al final (`:121-133,174`); una asistencia apartada más de 2 min se retoma tras `Notificacion.exists` (`:152-155`); agrupación de cancelación de serie por `(serie, aviso)` (`:116-118,136-176`).
6. **`AsistenciaEvento`** (`models/AsistenciaEvento.js`): nuevos campos `inicioEvento` (`:40`, default `null`, sin backfill; `PUT /:id/asistencia` lo guarda en el alta, `controllers/eventos.js:182`) y `avisando` (`:48`, lease interno `{ version, at }`); `recordadoAt`, `recordarAt` sin cambio; índices sin cambio (re-baseline de líneas: índice único `:55`, TTL `:66`).
7. **Sin cambios de contrato en los endpoints de eventos**: `GET /api/eventos`, `GET /api/eventos/:id`, `PUT /api/eventos/:id/asistencia`, `DELETE /api/eventos/:id/asistencia`, `PUT /api/v1/admin/eventos/:id`, `POST /api/v1/admin/eventos/:id/cancelar` mantienen rutas, parámetros, respuestas y errores. `PUT /:id` y `POST /:id/cancelar` ahora disparan `evento_cambio` **después** de responder; el resto del panel no envía avisos.

---

## Archivos actualizados

### `docs/api/notificaciones.md`

- Cabecera: bloque `> **Revisión 2026-12-29 (Explorar V4...)**` al inicio.
- «Enum real de `Notificacion.tipo`»: cita `models/Notificacion.js:29-33`, **11 valores** con `evento_recordatorio` y `evento_cambio`; nueva línea de `tipoReferencia` con `'Evento'` (`:42`).
- Tabla «Canales por tipo»: filas nuevas para `evento_recordatorio` (in-app sí, push sí salvo silenciado por `push.evento_recordatorio` default `true`, correo no, productor `helpers/avisos-eventos.js:53-99` + cron) y `evento_cambio` (in-app sí, push sí, correo no hasta V4b, **no silenciable**, productor `helpers/avisos-eventos.js:104-221` + envío inmediato en el panel + cron 5 min).
- Nueva sección «Avisos de eventos (V4, 2026-12-29)»: forma del aviso (`emisor: null`, `tipoReferencia: 'Evento'`, `referencia` omitida), `enlace`, push `tag`/`data`, recordatorio at-most-once y ventana de madrugada con la excepción de las 23:xx, cambio/cancelación con `avisando`/`versionAvisada`, agrupación de serie, sin correo y cómo dejar de recibir `evento_cambio`.
- «Defaults de preferencias»: JSON con `evento_recordatorio: true`, cita `helpers/preferencias-notificaciones.js:19-24`, claves push 6 / correo 3, total **9**, y `evento_cambio` en tipos sin clave; nota de `models/Usuario.js:165-173`.
- «Forma de la notificación en la API»: `referencia` omitida también para `tipoReferencia: 'Evento'`.
- `GET /api/notificaciones/estado`: ejemplo con `"evento_recordatorio": true`.
- `GET /api/notificaciones/preferencias`: ejemplo con 9 claves; «Siempre llegan **las 9 claves** (6 de push + 3 de correo)» y cita `:33-42`; notas con `evento_cambio` entre los no silenciables y mención de la clave nueva.
- `PUT /api/notificaciones/preferencias`: fila `push.evento_recordatorio` (boolean, no, default `true`), cita del validador `:66-88`, nota de `push.evento_cambio` → `400 BAD_REQUEST` "Preferencia no válida: push.evento_cambio", ejemplo de response con 9 claves, `evento_cambio` en tipos sin clave.
- `GET /api/notificaciones`: fila `tipo` con el enum de 11 valores; ejemplo con un item `evento_recordatorio` (sin `emisor`, sin `referencia`, `enlace` `/explorar/evento/<id>`); nota de `referencia` omitida para `Evento`; nota de `tipo` inválido contra los **11 valores** y de los tipos nuevos de V4 con enlace a la sección y a `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §6.
- Re-baseline de citas de `models/Notificacion.js` (`enlace` `:47-54` → `:52-56`; `notificacion_leida` `:55-59` → `:58-61`; `emisores` `:69-73` → `:71-75`; `like_agrupado_unico` `:107-110` → `:109-112`) y de `helpers/preferencias-notificaciones.js` (`:1-3,50-53` → `:1-3,53-56`; `:18-21` → `:19-24`; `:9-12` → `:10-11`; `:30-39` → `:33-42`; `:63-85` → `:66-88`). `routes/notificaciones.js` y `controllers/notificaciones.js` no cambiaron en V4: sus citas se conservaron.

### `docs/api/eventos.md`

- Título y cabecera: «V3 + avisos V4»; `Última revisión: 2026-12-29`; fuentes de verdad actualizadas (líneas de `controllers/eventos.js` 211, `models/AsistenciaEvento.js` 68, `helpers/avisos-eventos.js`, `jobs/avisos-eventos.js`); bloque de revisión con el orden de despliegue (app antes que backend; «Voy a ir» no se publica sin V4).
- «`AsistenciaEvento`»: índice único `:55`; campos `inicioEvento` (`:40`, default `null`, sin backfill), `recordarAt` `:42`, `recordadoAt` `:43`, `versionAvisada` `:46`, `avisando` `:48`, `correoAviso` `:50`, TTL `:66`.
- «Recordatorio»: eliminada la frase obsoleta «En V3 no se envía ningún aviso todavía (V4)»; ahora «En V4 se envía cuando toca `recordarAt`».
- Nueva sección «Avisos de eventos (V4, 2026-12-29)»: `evento_recordatorio` (mensajes, at-most-once, 500 por corrida, ventana de madrugada con la excepción de las 23:xx, espera por cambio sin avisar, silenciable por `push.evento_recordatorio`), `evento_cambio` (mensajes de cambio/cancelación/agrupado, no silenciable, envío inmediato tras responder en el panel y cron 5 min, lease `avisando` 2 min, `versionAvisada` al final, recálculo de recordatorio), enlace y referencia (`/explorar/evento/<id>`, `tag: evento:<id>`, `data: { eventoId }`, `emisor: null`, `tipoReferencia: 'Evento'`, `referencia` omitida), y `recordatorioAt` en la API.
- `PUT /api/eventos/:id/asistencia`: descripción actualizada (no envía notificación al momento; guarda `recordarAt`, `versionAvisada` e `inicioEvento`); paso 5 con `inicioEvento = evento.inicio` (`:182`); citas re-baselinadas (`:170-198`, `:180-187`, `:184-185`, `:189-192`, `:196-198`); nota de frontend obsoleta «En V3 no se dispara ningún correo/push/notificación…» reemplazada por el comportamiento V4 (in-app + push, sin correo; `evento_recordatorio` silenciable, `evento_cambio` no; `enlace` y sin `referencia`).
- `GET /api/eventos/:id` (nota) y `DELETE /api/eventos/:id/asistencia`: nota de que `DELETE` no dispara notificaciones al momento pero quita los avisos futuros del evento y es la única forma de no recibir `evento_cambio`; citas re-baselinadas (`:201-209`, `:203`, `:204`, `:205`, `:206-208`).

### `docs/api/admin-eventos.md`

- Título y cabecera: «V2 + avisos V4»; `Última revisión: 2026-12-29`; fuentes de verdad actualizadas (`admin/controllers/eventos.js` 378 líneas, `models/AsistenciaEvento.js` 68, `helpers/avisos-eventos.js`, `jobs/avisos-eventos.js`, `helpers/preferencias-notificaciones.js`, `helpers/notificar.js`); bloque de revisión V4.
- Modelo de dominio: viñeta nueva «Avisos V4 (`evento_cambio`)» (`versionAvisada`, `avisando`, `avisarCambios`, no silenciable, sin correo hasta V4b) y nota V4 tras los errores de dominio (`actualizarEvento` y `cancelarEvento` avisan tras responder; publicar/cartel/duplicar/delete no).
- `PUT /api/v1/admin/eventos/:id`: nota de `cambiosPorAvisar` actualizada (V4 implementado: `trasResponder` → `avisarCambios({ ids: [evento._id] })`, `admin/controllers/eventos.js:214`; el `200` no espera el envío).
- `POST /api/v1/admin/eventos/:id/cancelar`: nota obsoleta «No se envía notificación desde este endpoint en V2… queda para V4» reemplazada por el aviso `evento_cambio` tras responder (`admin/controllers/eventos.js:354`), agrupación de serie por `(serie, aviso)` con el enlace al día más próximo y cómo dejar de recibirlo; nota de frontend «No dispara notificaciones en V2» actualizada.
- Re-baseline de **todas** las citas de `admin/controllers/eventos.js` (~110 líneas citadas) por el diff de `4b989c9`: +1 por línea de comentario de cabecera, +1 por import de `avisarCambios` (offset +2 antes de `actualizarEvento`), +1 en `actualizarEvento` (+3 hasta `cancelarEvento`) y +1 en `cancelarEvento` (+4 desde `eliminarEvento`). Ejemplos verificados: `listarEventos :118-143` → `:120-145`; `obtenerEvento :146-169` → `:148-171`; `crearEvento :174-180` → `:176-182`; `actualizarEvento :183-212` → `:185-215`; `publicarEvento :215-226` → `:218-229`; `actualizarCartel :235-260` → `:238-263`; `duplicarEvento :268-320` → `:271-323`; `cancelarEvento :323-351` → `:326-355`; `eliminarEvento :354-362` → `:358-366`; `buscarEvento` `:65` → `:67`; `exigirEditable` `:71/:72` → `:73/:74`; `VersionError` `:54` → `:56`; `ValidationError` `:55-58` → `:57-60`.

### `docs/api/README.md`

- Cabecera: última revisión `2026-12-29`.
- Bloque `> **Revisión 2026-12-29 (Explorar V4: avisos de eventos — delta del sincronizador).**` con 0 endpoints nuevos/eliminados, total **116** (71 + 45), resumen de enum de 11 tipos, 9 claves de preferencias, `evento_cambio` no silenciable y comportamiento real de los avisos V4.

### No tocado

- `docs/api/inventario-endpoints.json` (propiedad del `sincronizador`; ya actualizado), `docs/specs/`, `postman/`.
- Sin cambios en los demás dominios (`auth.md`, `usuarios.md`, `posteos.md`, `comentarios.md`, `likes.md`, `followers.md`, `favoritos.md`, `reportes.md`, `admin-*.md`, `bienvenida.md`, etc.): V4 no altera sus endpoints.

---

## Drift y observaciones

- **Corregido in place:** las frases de V3/V2 de `eventos.md` («En V3 **no se envía ningún aviso** todavía (V4)», «Hoy no envía ningún aviso (V4)», «En V3 no se dispara ningún correo/push/notificación…», «En V3 no se dispara…») y `admin-eventos.md` («V4 usará `version`/`versionAvisada`», «queda para V4», «No dispara notificaciones en V2»); las citas desplazadas de `controllers/eventos.js` (+1 desde `:182`), `admin/controllers/eventos.js` (hasta +4), `models/AsistenciaEvento.js`, `models/Notificacion.js` y `helpers/preferencias-notificaciones.js`; y en `notificaciones.md` los conteos «9 valores»/«8 claves»/«5 de push».
- **Observación de calibración (no corregida, fuera de alcance):** `docs/api/admin-campanas.md:782` cita `models/Notificacion.js:107-110` (índice `like_agrupado_unico`); con V4 ese índice quedó en `models/Notificacion.js:109-112`. No es un cambio de contrato de campañas; queda anotado para la próxima corrida que toque ese dominio.
- **Observación del code review C1 (no corregida en `affa82b`):** la ventana de madrugada del recordatorio (`helpers/avisos-eventos.js:65-71`) deja salir entre 00:00 y 00:59 de Tlaxcala un recordatorio programado a las 23:xx con menos de 1 h de atraso. Se documentó como comportamiento real (con esa excepción explícita) en `notificaciones.md` y `eventos.md`.
- **Pendientes de proceso (code review, fuera de `docs/api/`):** PR2 (`changelog-writer`), PR3 (coordinar `despliegue`: app con los dos tipos nuevos desplegada antes que el backend; «Voy a ir» sigue bloqueado en producción; sin env vars ni migraciones de esquema; backfill de `inicioEvento` solo en desarrollo).
