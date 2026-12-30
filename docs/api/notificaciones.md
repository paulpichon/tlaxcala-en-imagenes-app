# Notificaciones (`/api/notificaciones`)

Volver al [índice](README.md). Convenciones globales: [README § Convenciones globales](README.md#convenciones-globales).

Montaje: `models/server.js:143` (prefijo `/api/notificaciones`, `models/server.js:43`). Router: `routes/notificaciones.js` (**13 rutas**). Modelos: `models/Notificacion.js` (in-app), `models/Usuario.js` (`pushSubscriptions`, `notificaciones_activadas`, `preferencias_notificaciones`, `ultimo_correo_notificacion`, `firmas_dispositivo`, `ultima_difusion_publicacion`) y `models/ResumenSemanal.js` (V4c). Servicio central: `helpers/notificar.js`. Web Push: `helpers/enviar-push.js`. Correo de eventos (V4b, fuera de `notificar`): `helpers/correos-eventos.js`.

> **Revisión 2026-12-29 (Explorar V4b y V4c: correo de eventos y resumen semanal — delta del sincronizador).** **Sin endpoints nuevos ni eliminados (siguen 13 rutas).** Cambios de catálogo y comportamiento; los endpoints no cambian de rutas, parámetros ni errores: (1) `Notificacion.tipo` pasa de 11 a **12 valores** con `resumen_semanal` (`models/Notificacion.js:30-34`) y `tipoReferencia` admite `'ResumenSemanal'` (`:43`); `GET /api/notificaciones?tipo=resumen_semanal` funciona sin tocar el router (`routes/notificaciones.js:71`). (2) Nueva preferencia `push.resumen_semanal` (default **`true`**, `helpers/preferencias-notificaciones.js:10-25`; campo sin default en `models/Usuario.js:165-180`) → **10 claves** (7 de push + 3 de correo); `correo.resumen_semanal` **todavía no existe** (sin correo hasta después del estreno; `PUT /preferencias` con esa clave → `400 BAD_REQUEST` "Preferencia no válida: correo.resumen_semanal"). (3) V4b: `evento_cambio` **ahora también manda correo** (cancelación siempre; cambio si faltan < 24 h y no cambió solo `fin`; `helpers/correos-eventos.js`, excepción declarada a `notificar()`); no cambia el item de la lista in-app. (4) V4c: resumen semanal «Este fin en Tlaxcala» (jueves, in-app + push, **sin correo**). (5) `OPCIONES_PUSH` agrega `timeout: 10_000` (10 s) para todo web push (`helpers/notificar.js:11`); sin cambio de payload. Detalle con citas en `2026-12-29_20-46-19_documentacion-endpoints.md`; contrato de la app en `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §6/§6.1 y `docs/specs/SPECS-FRONTEND-NOTIFICACIONES.md`.
>
> **Revisión 2026-12-29 (Explorar V4: avisos de eventos — delta del sincronizador).** **Sin endpoints nuevos ni eliminados (siguen 13 rutas).** Cambia el contrato observable de catálogo y preferencias: (1) `Notificacion.tipo` pasa de 9 a **11 valores** con `evento_recordatorio` y `evento_cambio` (`models/Notificacion.js:30-34`) y `tipoReferencia` admite `'Evento'` (`:43`); `GET /api/notificaciones?tipo=` acepta ambos sin tocar el router (el validador toma el enum del modelo, `routes/notificaciones.js:71`). (2) Nueva preferencia `push.evento_recordatorio` (default **`true`**, `helpers/preferencias-notificaciones.js:19-25`; campo sin default en `models/Usuario.js:165-180`) → **9 claves** (6 de push + 3 de correo); `evento_cambio` **no tiene clave** (no silenciable; `PUT /preferencias` con `push.evento_cambio` → `400 BAD_REQUEST` "Preferencia no válida: push.evento_cambio"). (3) Los avisos de eventos salen solo **in-app + push** (sin correo en V4), con `emisor: null`, `enlace: "/explorar/evento/<id>"` y **`referencia` omitida** en la lista (solo se resuelve `Posteo`). Se agrega la sección «Avisos de eventos (V4)». Detalle con citas en `2026-12-29_15-44-41_documentacion-endpoints.md`; contrato de la app en `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §6.
>
> **Revisión 2026-12-17 (categoría `no_es_tlaxcala` y nota de resolución en el aviso al autor).** El tipo `posteo_eliminado_moderacion` no cambia de enum ni de canales, pero su mensaje in-app ahora incluye la etiqueta de la categoría y, si la hay, la `nota` del moderador (`helpers/aviso-eliminacion-moderacion.js:43-54`); en la categoría `otro` la nota es obligatoria y sustituye a la etiqueta. El push sigue genérico. Productores `reporte_resuelto`/`reporte_descartado` re-baselizados (`admin/controllers/moderacion.js:348-361,487,564`). Sin cambios de contrato de los endpoints de notificaciones. Detalle en `2026-12-17_20-00-00_documentacion-endpoints.md`.

> **Revisión 2026-12-03 (campo `enlace` en la notificación in-app, commit `3f47c00`).** `GET /api/notificaciones` devuelve ahora, de forma **aditiva**, el campo opcional `enlace` (ruta interna del frontend a la que navegar al tocar la notificación). No cambian parámetros, autenticación ni códigos de error. Se documentó en «Forma de la notificación en la API», en el ejemplo de respuesta y en las notas. Además se re-baselizaron las citas de línea desplazadas por ese commit (`controllers/notificaciones.js` a partir de `:321`; `models/Notificacion.js` a partir de `:47`; índice `like_agrupado_unico`). Detalle en `2026-12-03_21-07-28_documentacion-endpoints.md` (delta del 2026-12-03, segunda corrida).

> **Revisión 2026-11-26 (cableado de rate limiting de 5 escrituras).** `POST /subscribe`, `POST /unsubscribe`, `DELETE /dispositivos/:id`, `PATCH /marcar-notificacion-leida/:id` y `DELETE /eliminar-notificacion/:id` pasan de `floodLecturaIpLimiter` a `floodEscrituraIpLimiter` (15 min / **600** por IP, env `FLOOD_ESCRITURA_IP_MAX`, `FLOOD_BLOCKED`) en `routes/notificaciones.js:24,31,58,85,104` (§9 del plan de notificaciones). **Sin cambio de contrato** de request/response ni de rutas; las citas `archivo:línea` del router no se desplazaron. Detalle en `2026-11-26_12-53-18_documentacion-endpoints.md`.

> **Revisión 2026-11-25 (Fases 3–7 de notificaciones).** Este archivo se reescribió por completo: pasa de 7 a **13 endpoints** (`/estado`, `/preferencias` GET y PUT, `/dispositivos/:id`, `/marcar-todas-leidas`, `DELETE /` son nuevos; `subscribe`, `unsubscribe`, `vapidPublicKey`, `GET /`, `eliminar-notificacion/:id` y `nuevas-notificaciones` cambiaron). Detalle con citas en `2026-11-25_20-27-06_documentacion-endpoints.md`.

> **Ejemplos:** **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.

---

## Tipos, canales y comportamiento (contexto para el frontend)

### Enum real de `Notificacion.tipo`

`models/Notificacion.js:30-34` — **12 valores**:

`follow`, `like`, `comentario`, `nueva_publicacion`, `posteo_eliminado_moderacion`, `reporte_resuelto`, `reporte_descartado`, `seguridad`, `sistema`, `evento_recordatorio`, `evento_cambio`, `resumen_semanal`.

`tipoReferencia` (`models/Notificacion.js:43`) admite `"Posteo"`, `"Follow"`, `"Like"`, `"Evento"`, `"ResumenSemanal"`, `null` (default `null`). Solo `Posteo` se resuelve en la lista.

### Canales por tipo

La `Notificacion` in-app **se crea siempre** (excepto en `nueva_publicacion`, que es opt-in, ver abajo; `evento_recordatorio` in-app también se crea siempre y solo su push es silenciable). Las preferencias (`preferencias_notificaciones`) solo gobiernan **push** y **correo** (`helpers/preferencias-notificaciones.js:1-3,54-57`).

| `tipo` | In-app | Push | Correo | ¿Silenciable? | Productor |
|---|---|---|---|---|---|
| `follow` | Sí | Sí | Sí, con cooldown | Sí: `push.follow`, `correo.follow` | `controllers/followers.js:54-75` |
| `comentario` | Sí | Sí | Sí, con cooldown | Sí: `push.comentario`, `correo.comentario` | `controllers/comentarios.js:63-87` |
| `like` | Sí (agrupada) | Sí, limitado por posteo | **No** | Sí: `push.like` | `controllers/likes.js:26-43` |
| `nueva_publicacion` | **Solo si la activó** | Sí | **No** | Sí: `push.nueva_publicacion` (**default `false`**) | `helpers/difundir-publicacion.js:134-205` |
| `posteo_eliminado_moderacion` | Sí | Sí | Sí (correo propio, fuera de `notificar`) | **No** | `admin/controllers/moderacion.js:455-488` |
| `reporte_resuelto` | Sí | Sí | **No** | **No** | `admin/controllers/moderacion.js:348-361,487` |
| `reporte_descartado` | Sí | Sí | **No** | **No** | `admin/controllers/moderacion.js:348-361,564` |
| `seguridad` | Sí | Sí | Sí, **sin cooldown** | **No** | `helpers/avisos-cuenta.js:32-113` |
| `sistema` | Sí | **No** | Sí, sin cooldown | Sí: `correo.sistema` (`push.sistema` existe pero no se usa) | `helpers/avisos-cuenta.js:116-136` |
| `evento_recordatorio` | Sí | Sí (si no está silenciado) | **No** | Sí: `push.evento_recordatorio` (**default `true`**) | `helpers/avisos-eventos.js:47-93` (cron `jobs/avisos-eventos.js:7`) |
| `evento_cambio` | Sí | Sí | **Sí** (V4b): siempre al cancelar; en un cambio, si faltan < 24 h para la hora anterior o la nueva y no cambió solo `fin` (`helpers/correos-eventos.js`; **no** se silencia y **no** mira `correo.sistema`) | **No** (sin clave; para no recibirlo se quita «Voy a ir») | `helpers/avisos-eventos.js:98-107,210-246` (envío inmediato tras responder en el panel + cron cada 5 min); correo en `helpers/correos-eventos.js:107-183` (cron `jobs/avisos-eventos.js:10`) |
| `resumen_semanal` | Sí | Sí (silenciable con `push.resumen_semanal`, default `true`) | **No** (sin correo hasta después del estreno) | Sí: `push.resumen_semanal` (**default `true`**) | `helpers/resumen-semanal.js:99-172` + cron `jobs/resumen-semanal.js:8` (jueves 10:00–20:55, hora de Tlaxcala) |

**`posteo_eliminado_moderacion` — mensaje in-app y `nota` del moderador (2026-12-17):** el `mensaje` in-app lo arma `mensajeAvisoEliminacion({ categoria, nota })` (`helpers/aviso-eliminacion-moderacion.js:43-54`; llamado en `admin/controllers/moderacion.js:474`). Incluye la etiqueta de la categoría del catálogo (`helpers/categorias-reporte.js`); si el moderador escribió una `nota` (10–500 unidades UTF-16 tras `trim`, obligatoria cuando la categoría es `otro`), agrega `\n\nDetalle del equipo de moderación: <nota>`. En `otro` la nota **es** el motivo (`\n\nMotivo, según el equipo de moderación: <nota>`) y no se muestra la etiqueta «Otro». Los saltos de línea son intencionales (la app debe renderizar con `white-space: pre-line`). El **push** sigue genérico (`title: 'TlaxApp | Aviso de moderación'`, `body: 'Tu publicación fue eliminada por infringir nuestras normas de contenido.'`; `admin/controllers/moderacion.js:476-481`). El correo usa `envioCorreoEliminacionModeracion` (`email/servicio-correo-notificacion-eliminacion-moderacion.js:197`), con la misma lógica de motivo/nota y escape HTML. La `nota` **nunca** es la `descripcion` del reportante. El emisor del aviso es el sistema (`emisor: null`); el campo `enlace` no se especifica aquí (la notificación lleva `referencia` al posteo y `url` de push `/notificaciones`).

Reglas transversales (`helpers/notificar.js:185-264`):

- **Emisor propio**: si `emisor === receptor`, no se crea nada (`omitida: 'propia'`, `:198-200`). El like propio no notifica.
- **Receptor elegible**: `estatus: 1` por defecto; `soloActivos: false` permite estatus 2/3 (avisos de moderación y de seguridad). Nunca cuentas `isDeleted` ni estatus 4 (`:205-207`).
- **Orden**: `Notificacion` en BD → push → correo. Best-effort: nunca lanza (`:260-262`). Se invoca **después** de responder al cliente.
- **Push**: exige `push` definido en la llamada, preferencia del canal y `notificaciones_activadas` con al menos una suscripción (`:231-232`). Payload: `{ title, body, icon, badge, tag, url, data: { tipo, ... } }` (`:84-92`); `icon`/`badge` caen a `ICONO_SISTEMA_TLAXAPP` y `tag` al `tipo` si no se indican. **Todas** las llamadas usan `OPCIONES_PUSH = { TTL: 24 h, urgency: 'normal', timeout: 10_000 }` (`:11`): un push colgado se corta a los 10 s y no detiene los envíos en serie.
- **Correo**: exige `correo` definido, `usuario.correo` y preferencia del canal (`:248`). Cooldown por usuario y tipo: `NOTIF_CORREO_COOLDOWN_MIN` (default **15** min) sobre `Usuario.ultimo_correo_notificacion.<tipo>` con reserva atómica (`:20-46`); `cooldown: false` envía siempre (avisos de cuenta y bienvenida).

### Defaults de preferencias

`helpers/preferencias-notificaciones.js:19-25`:

```json
{
  "push": { "follow": true, "comentario": true, "like": true, "nueva_publicacion": false, "sistema": true, "evento_recordatorio": true, "resumen_semanal": true },
  "correo": { "follow": true, "comentario": true, "sistema": true }
}
```

Claves válidas: **push** `follow`, `comentario`, `like`, `nueva_publicacion`, `sistema`, `evento_recordatorio`, `resumen_semanal` (**7**); **correo** `follow`, `comentario`, `sistema` (**3**) (`:10-11`). Total **10 claves**. `correo.resumen_semanal` **no existe todavía** (sin correo hasta después del estreno): enviarla en `PUT /preferencias` da `400 BAD_REQUEST` "Preferencia no válida: correo.resumen_semanal". Los tipos sin clave (`posteo_eliminado_moderacion`, `reporte_resuelto`, `reporte_descartado`, `seguridad`, `evento_cambio`) **no se pueden silenciar**: `canalPermitido` devuelve `true` para ellos (`:54-57`). `models/Usuario.js:165-180` guarda `preferencias_notificaciones.push.evento_recordatorio` (línea 172) y `push.resumen_semanal` (línea 173) sin default (lo resuelve el helper, sin migración).

### Avisos de eventos (V4 + V4b, 2026-12-29)

Explorar avisa a quienes tocaron «Voy a ir» (ver `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §6 y `AGENTS.md` → «Avisos de eventos (V4)» y «Correo de cancelación y de cambio de última hora (V4b)»). El aviso in-app + push sale por `notificar()` (`helpers/avisos-eventos.js:1-3`); el **correo de V4b** va por separado (`helpers/correos-eventos.js`, excepción declarada a `notificar()` porque necesita administrar la cuota de correo).

- **Forma del aviso** (`datosDeAviso`, `helpers/avisos-eventos.js:30-42`): `emisor: null` (notificación de sistema; en la lista no viene `emisor`), `tipoReferencia: 'Evento'` y `referencia` = `_id` del evento. Como `GET /api/notificaciones` solo resuelve `referencia` para `Posteo` (`controllers/notificaciones.js:294-306`), en la lista **`referencia` se omite** en estos dos tipos: la app navega con `enlace`.
- **`enlace`** = `/explorar/evento/<id>` (`helpers/avisos-eventos.js:31`); en push: `title`, `body` = `mensaje`, `url` = `enlace`, `tag: "evento:<id>"` en ambos tipos (el aviso nuevo reemplaza al anterior del mismo evento en el dispositivo) y `data: { eventoId }` (`:40`). Todo web push usa `OPCIONES_PUSH` con `timeout: 10_000` ms (`helpers/notificar.js:11`): una conexión colgada ya no detiene los envíos en serie.
- **`evento_recordatorio`** (`avisoRecordatorio`, `:47-52`): se envía cuando toca `AsistenciaEvento.recordarAt` (calculado por `calcularRecordatorio`, `helpers/recordatorio-evento.js:23-31`). `title`: `"Hoy vas a un evento"` o `"Mañana vas a un evento"`; `mensaje`: `Hoy|Mañana a las <hora> a. m.|p. m.: «<titulo>», en <lugar>.` (hora de Tlaxcala, `:28-29,47-52`). Se marca `recordadoAt` **antes** de enviar (at-most-once: si el proceso cae, se pierde y no se repite, `:80-86`). Hasta **500** por corrida (`MAX_RECORDATORIOS`, `:24,66`). Lo atrasado no sale de madrugada (00:00–07:59 de Tlaxcala), con la excepción implementada: si `recordarAt` está dentro de la última hora (`> ahora − 1 h`) en ese horario se envía igual, de modo que un recordatorio programado a las 23:xx con menos de 1 h de atraso puede salir entre 00:00 y 00:59 (`:59-65`; hallazgo C1 del code review). Espera si hay un cambio sin avisar (`versionAvisada < evento.version`, `:79`). Silenciable por **push** con `push.evento_recordatorio` (default `true`); la `Notificacion` in-app se crea siempre.
- **`evento_cambio`** (`avisoCambio`, `:98-107`): se dispara cuando un evento `aprobado` cambia de forma importante (`inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`) o se cancela. `title`: `"Cambió un evento al que vas a ir"` / `"Se canceló un evento al que ibas a ir"`; `mensaje`: `Cambió «<titulo>»: <aviso>`, `Se canceló «<titulo>»: <aviso>` o, en cancelación agrupada de una serie, `Se cancelaron <N> días de «<titulo>» a los que ibas a ir: <aviso>`. **No silenciable** (sin clave de preferencia). Envío **inmediato tras responder** en el panel con `trasResponder` (`admin/controllers/eventos.js:235,375`) y respaldo por **cron cada 5 minutos** (`jobs/avisos-eventos.js:7`, importado como efecto secundario en `app.js:7`; corre primero cambios y luego recordatorios, `helpers/avisos-eventos.js:253-268`). Lease `avisando` de **2 min** (`APARTADO_MS`, `:26`); `versionAvisada` se sube **solo al final** (`:115-127,196-199`); una asistencia apartada más de 2 min se retoma tras comprobar en `Notificacion` si el aviso ya salió (`:168-171`). Si `inicio` cambia, recalcula `recordarAt`/`recordadoAt`/`inicioEvento`; si no cambió, no toca el recordatorio (`datosAlDia`, `:115-127`). En cancelación de una serie se agrupa **un solo aviso por persona** por `(serie, aviso)` con el enlace al día más próximo (`claveDeGrupo`, `avisarGrupo`, `:110-112,152-201`). Hasta 500 recordatorios por corrida; `avisarCambios` no tiene tope por corrida (R1 del code review).
- **Correo de V4b (`evento_cambio`), `helpers/correos-eventos.js`:** se envía **siempre** al cancelar y, en un cambio, solo si cambió alguno de `inicio`/`lugar`/`punto`/`municipio`/`localidadClave` (**no** si solo cambió `fin`) y faltan **menos de 24 h** para el inicio anterior o el nuevo (`Math.min(previo.inicio, nuevo inicio) − ahora < 24 h`; `admin/controllers/eventos.js:39-40,208-209,219-223`). El panel deja el disparo interno en `Evento.correoCambio` (`models/Evento.js:47-60,151-153`; **nunca sale en la API**), y la cola se llena **al terminar** el aviso in-app (`datosCorreo`, `helpers/avisos-eventos.js:134-149`): si `notificar()` falla o la cuenta no es elegible, no se encola. Forma de la cola: `AsistenciaEvento.correoAviso` (`{ version, limite, estado, at, antes? }`, `models/AsistenciaEvento.js:17-39,60`; `estado` ∈ `pendiente|enviando|enviado|omitido|fallido|incierto`). Todo resultado se guarda condicionado a la misma `version` (`guardarEstado`, `helpers/correos-eventos.js:44-47`). Cron propio cada 5 min (`jobs/avisos-eventos.js:10`, 2 min después del de avisos): **10 correos por corrida** (`POR_CORRIDA`, `:28`), **40/h desde el buzón `info`** con `uso: 'aviso'` (`CUOTA`, `:32`), ordena primero lo que empieza antes (`leerCola`, `:83-101`). Un envío atascado más de 10 min pasa a `incierto` (`ENVIANDO_MS`, `:30,111-114`); `incierto` **nunca se reenvía**; vuelve a `pendiente` solo lo que seguro no salió (cuota, `535`, DNS o conexión que no abrió; `:42,171-176`). Se omite (`omitido`) si el evento ya no existe, pasó `limite` o la cuenta no es elegible (`:133-136`); no mira `correo.sistema` (es algo que la persona pidió, `:37-39`). Botón del correo a `/explorar/evento/<id>` (`email/plantilla-correo-aviso-evento.js:47-55`); en cancelación de serie enumera los días a los que iba la persona y conserva «Antes era» si hubo cambio previo (`helpers/correos-eventos.js:50-80`); **sin enlace de baja** (el pie dice que se quita «Voy a ir», `email/plantilla-correo-aviso-evento.js:8-9,54`). Con `NODE_ENV=development` solo escribe a `CAMPANAS_DEV_URLS` (`:34-35`).
- **Para dejar de recibir `evento_cambio` (in-app, push y correo):** quitar «Voy a ir» (`DELETE /api/eventos/:id/asistencia`). El correo no tiene preferencia de baja.

### Resumen semanal «Este fin en Tlaxcala» (V4c, 2026-12-29)

`helpers/resumen-semanal.js` y cron `jobs/resumen-semanal.js:8` (importado en `app.js:8`). Sin correo hasta después del estreno.

- **Cuándo:** cron `*/5 10-20 * * 4` con `CRON_TIMEZONE`: los **jueves de 10:00 a 20:55** (hora de Tlaxcala). Se repite solo para terminar uno cortado o que no salió por un reinicio; si el proceso se corta desde las 20:45 ya no se retoma (faltan los 10 min de `LATIDO_MS`, `helpers/resumen-semanal.js:25`; hallazgo C1 del code review V4c).
- **Una vez por semana y una por persona:** `ResumenSemanal` guarda un documento por jueves de Tlaxcala (`semana` `YYYY-MM-DD`, índice único, `models/ResumenSemanal.js:8-34`); al retomar se salta a quien ya tiene su `Notificacion` con esa `referencia` (`helpers/resumen-semanal.js:136-138`). Con **menos de 3 eventos** (`MIN_EVENTOS`, `:19`; los días de una serie cuentan como uno, `Map.groupBy` por `serie ?? _id`, `:46`) la semana queda `omitido` y no sale aunque se agreguen eventos después (`:81-92`). El texto se arma **una vez** y se guarda (`aviso`), todos reciben el mismo (`:49-67,84-90`).
- **Destinatarios:** solo **fundadores activos** durante la prueba (`estatus: 1`, `isDeleted != true`, `'insignias.tipo': 'fundador'`; excluye estatus 0/2/3; `DESTINATARIOS`, `:30-34`). Al abrir Explorar a todos se quita esa línea, junto con `requiereInsignia`.
- **Eventos:** solo `revision: 'aprobado'`, no `cancelado`, del fin de semana actual o el próximo (`rangoEventos('fin', ahora)`, `helpers/rango-eventos.js`; `:37-47`).
- **Forma del aviso** (`avisoPara`, `:99-107`): `tipo: 'resumen_semanal'`, `emisor: null` (se omite en la lista), `tipoReferencia: 'ResumenSemanal'`, `referencia` = `_id` del `ResumenSemanal` pero **se omite en `GET /api/notificaciones`** (el `$lookup` solo resuelve `Posteo`), `enlace: "/explorar?cuando=fin&origen=resumen"` (`ENLACE`, `:26`). `mensaje` **multilínea** (`armarAviso`, `:49-67`): titular `Este fin en Tlaxcala: N eventos` + hasta **6 renglones** `• <Título>, en <Lugar>: <día de la semana> <hora>` (el lugar se omite si no hay; una serie ocupa una línea y agrega ` y otro día` / ` y N días más`) + `Y N más` si faltan. `\n` literal; la app debe renderizar con `white-space: pre-line`.
- **Push** (`avisoPara`, `:106`): `title` = titular; `body` = `"<dos primeros títulos> y <N−2> más"` (`TITULOS_EN_PUSH = 2`, `:21,61-65`); `url` = enlace; `tag: 'resumen-semanal'`; `data: { tipo: 'resumen_semanal' }` (lo agrega `construirPayloadPush`, `helpers/notificar.js:84-92`). Silenciable con `push.resumen_semanal` (default `true`); la `Notificacion` in-app se crea siempre.
- **Solo in-app + push.** No hay correo de `resumen_semanal` ni clave `correo.resumen_semanal`.

### Agrupación de `like` (Fase 3)

- Una sola `Notificacion` viva por `(receptor, tipo: 'like', referencia)`; índice único parcial `like_agrupado_unico` sobre `isDeleted: false` (`models/Notificacion.js:110-113`).
- `contador` = **emisores distintos**; `emisor` = el último; `createdAt` = la última actividad; `mensaje` = `"le dio me gusta a tu publicación"` o `"y N−1 más dieron me gusta a tu publicación"` (`helpers/notificar.js:105-146`).
- `emisores` (hasta 1000) solo deduplica: **nunca se expone** (`select: false`, `models/Notificacion.js:72-76`).
- Push: como mucho uno por notificación cada `NOTIF_LIKE_PUSH_COOLDOWN_MIN` (default **10** min), `tag: like-<posteoId>` (`helpers/notificar.js:58-59,154-161`; `controllers/likes.js:34-42`).
- Quitar el like **no** modifica ni borra la notificación (`controllers/likes.js:66-71`).

### `nueva_publicacion` (Fase 6)

- Solo posteos `visibilidad: 'publico'` recién creados (`helpers/difundir-publicacion.js:139`). Editar de `perfil` a `publico` **no** difunde (la difusión solo se invoca en el alta, `controllers/posteos.js:442`).
- **Opt-in**: solo seguidores con `push.nueva_publicacion: true`; a los demás **no se les crea ni la notificación in-app** (`helpers/difundir-publicacion.js:81-86`).
- Topes: una difusión cada `NOTIF_NUEVA_PUBLICACION_AUTOR_MIN` (default **60** min) por autor (`:30-31,147-148`) y `NOTIF_NUEVA_PUBLICACION_RECEPTOR_MAX_DIA` (default **10**) avisos en 24 h por receptor (`:33-34,89-102`).
- Por lotes de 200 con push concurrente 20 (`:25-26`); sin correo.

### `seguridad` y `sistema` (Fase 6)

- `seguridad`: cambio de contraseña (`controllers/usuarios.js:308`), restablecimiento por correo (`controllers/auth.js:456`) e inicio de sesión desde un navegador/OS nuevo (`controllers/auth.js:246-250`). In-app + push + correo **sin cooldown**; `soloActivos: false`. El aviso de login solo se dispara si `registrarDispositivoLogin` confirma una firma nueva; la primera vez que la cuenta tiene `firmas_dispositivo` se **siembra sin avisar** (`helpers/dispositivos-conocidos.js:38-59`).
- `sistema`: bienvenida al verificar el correo, una sola vez (`controllers/auth.js:67`; `helpers/avisos-cuenta.js:116-136`). In-app + correo; **sin push** (en ese momento la cuenta aún no tiene dispositivos).

### Retención (Fase 5)

`helpers/retencion-notificaciones.js:15-40` + cron diario a las **05:00** (`jobs/limpiar-notificaciones-antiguas.js:5-6` → `jobs/functions/cron-jobs-functions.js`, `limpiarNotificacionesAntiguas`):

| Situación | Plazo | Variable |
|---|---|---|
| Leídas | 90 días desde `createdAt` | `NOTIF_RETENCION_LEIDAS_DIAS` |
| No leídas | 180 días desde `createdAt` | `NOTIF_RETENCION_NO_LEIDAS_DIAS` |
| Eliminadas por el usuario (soft delete) | 30 días desde `deletedAt` | `NOTIF_ELIMINADAS_DIAS` |

Las ramas por antigüedad exigen `isDeleted: false`, así una notificación eliminada solo se purga por su propio plazo (`:34-40`).

### Forma de la notificación en la API

- Las notificaciones de sistema (`emisor: null`) **no traen el campo `emisor`** en el JSON (el `$lookup` + `$arrayElemAt` lo omite).
- `referencia` solo se resuelve para `tipoReferencia: 'Posteo'`; si no aplica (p. ej. `follow`, `seguridad`, los dos tipos de eventos con `tipoReferencia: 'Evento'` y `resumen_semanal` con `tipoReferencia: 'ResumenSemanal'`), **el campo se omite** (derivado del `$arrayElemAt` sobre array vacío, `controllers/notificaciones.js:294-306,329-330`).
- **`enlace` (nuevo 2026-12-01, commit `3f47c00`):** ruta interna del frontend a la que debe llevar la notificación al tocarla (p. ej. `/inicio`, `/configuracion/sesiones`, `/<url>` del perfil propio, `/explorar?cuando=fin&origen=resumen`). Es **opcional**: se **omite** del JSON cuando la notificación no tiene destino (`$project` con `enlace: 1`, `controllers/notificaciones.js:321-322`; Mongoose omite en la respuesta un campo de tipo `String` no definido). Lo escribe **solo el backend** vía `notificar({ enlace })` (`helpers/notificar.js:190,222-224`), nunca el cliente, y el modelo lo valida contra open redirect: obliga a una sola `/` inicial (`//host` y `https://…` se rechazan) y un máximo de 200 caracteres (`models/Notificacion.js:53-57`; regex `^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$`). El frontend debe validar de nuevo antes de navegar (solo rutas relativas internas).
- `contador` solo es significativo en `like` agrupados.
- El campo de leído real es **`notificacion_leida`**; la proyección también pide `leida`, que no existe en el modelo y por tanto no aparece (`controllers/notificaciones.js:323`; `models/Notificacion.js:59-62`).

---

## [POST] /api/notificaciones/subscribe

**Descripción:** Registra (o refresca) la suscripción Web Push de un navegador. Es **idempotente y reactivador**: si el `endpoint` ya existe actualiza claves, `userAgent` y `lastUsedAt`; si no, la agrega. Antes de registrar, **quita ese `endpoint` de cualquier otra cuenta** (un endpoint pertenece a una sola cuenta, por privacidad) y activa `notificaciones_activadas`. Devuelve el `id` del dispositivo.
**Archivo de ruta:** `routes/notificaciones.js:24`
**Controlador:** `controllers/notificaciones.js` — `subscribirNotificacionesWebPush` (línea 11)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena de middlewares, en orden: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `subscribirNotificacionesWebPush`. Sin `validarCampos`: la validación es manual en el controlador.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), código `FLOOD_BLOCKED`, mensaje "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde".
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, código `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `subscription` | objeto | Sí | Debe existir (`controllers/notificaciones.js:16-23`) |
| body | `subscription.endpoint` | string | Sí | `endpointPushValido`: string, `length <= 2048`, regex `^https:\/\/[^\s]+$` (`helpers/enviar-push.js`) |
| body | `subscription.keys.p256dh` | string | Sí | `typeof === 'string'` y no vacío |
| body | `subscription.keys.auth` | string | Sí | `typeof === 'string'` y no vacío |
| body | `userAgent` | string | No | Si falta (o es falsy) se usa la cabecera `User-Agent`; se recorta a 512 caracteres (`:27`) |
| — | campos extra de `subscription` | — | No | **Se ignoran**: solo se persisten `endpoint` y `keys` (`:28`) |

Tope: **10 dispositivos** por cuenta; al agregar uno nuevo se conservan los 10 más recientes por `createdAt` (`:55,68-69`).

### Ejemplo de request
```http
POST /api/notificaciones/subscribe
Content-Type: application/json
Cookie: accessToken=…

{
  "subscription": {
    "endpoint": "https://fcm.googleapis.com/fcm/send/abc…",
    "expirationTime": null,
    "keys": { "p256dh": "BNc…", "auth": "t8…" }
  },
  "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) …"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Suscripción registrada correctamente",
  "data": { "id": "6651f0a1f0c2a3b4c5d6e7f8" }
}
```
`data.id` es el `_id` de la suscripción dentro de `Usuario.pushSubscriptions`; se usa para cerrarla con `DELETE /api/notificaciones/dispositivos/:id`. Puede ser `null` en una carrera muy concreta (otra petición registró el endpoint y el `findOne` posterior no lo encuentra, `controllers/notificaciones.js:89-97`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 400 | `BAD_REQUEST` | Bad Request | "Suscripción inválida" (falta `subscription`, `endpoint` inválido o claves ausentes) | `controllers/notificaciones.js:22` |
| 404 | `NOT_FOUND` | Resource Not Found | "Usuario no encontrado" | `controllers/notificaciones.js:81` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al guardar suscripción" (incluye fallo de `desvincularEndpointDeOtrasCuentas`) | `controllers/notificaciones.js:101` |

### Notas para el Frontend
- Encabezados: `Content-Type: application/json` + cookies con `credentials: 'include'`.
- Envía `PushSubscription.toJSON()` del navegador dentro de `subscription`.
- **Privacidad:** al registrar, el endpoint se elimina de cualquier otra cuenta que lo tuviera; las cuentas que se quedan sin dispositivos pasan a `notificaciones_activadas: false` (`helpers/dispositivos-push.js:42-63`). Por eso el mismo endpoint no puede estar en dos cuentas a la vez.
- Es idempotente: repetir la llamada refresca `lastUsedAt` y reactiva el switch; no duplica.
- Guarda `data.id` para cerrar después ese dispositivo concreto (`DELETE /dispositivos/:id`) o reconciliar con `GET /estado`.

---

## [POST] /api/notificaciones/unsubscribe

**Descripción:** Elimina la suscripción Web Push del navegador identificada por su `endpoint`. Idempotente. Si la cuenta se queda sin dispositivos, apaga `notificaciones_activadas`.
**Archivo de ruta:** `routes/notificaciones.js:31`
**Controlador:** `controllers/notificaciones.js` — `unsubscribeNotificacionesWebPush` (línea 216)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `unsubscribeNotificacionesWebPush`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), `FLOOD_BLOCKED`, mensaje "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde".
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `endpoint` | string | Sí | Si falta → 400 "Falta el endpoint de la suscripción" (`:221-223`); si no pasa `endpointPushValido` → 400 "Endpoint de suscripción inválido" (`:225-227`) |

### Ejemplo de request
```http
POST /api/notificaciones/unsubscribe
Content-Type: application/json
Cookie: accessToken=…

{ "endpoint": "https://fcm.googleapis.com/fcm/send/abc…" }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Suscripción eliminada correctamente" }
```
Si el `endpoint` no existía, la respuesta es idéntica.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 400 | `BAD_REQUEST` | Bad Request | "Falta el endpoint de la suscripción" | `controllers/notificaciones.js:222` |
| 400 | `BAD_REQUEST` | Bad Request | "Endpoint de suscripción inválido" (no es `https://…`, supera 2048 caracteres o no es string) | `controllers/notificaciones.js:226` |
| 404 | `NOT_FOUND` | Resource Not Found | "Usuario no encontrado" | `controllers/notificaciones.js:238` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al desactivar notificaciones" | `controllers/notificaciones.js:249` |

### Notas para el Frontend
- El `endpoint` **debe** ser la URL real de la suscripción (`subscription.endpoint`), no el `id` del dispositivo; para cerrar por `id` está `DELETE /dispositivos/:id`.
- Llamarlo en el logout es lo recomendado por el producto (antes de `POST /api/auth/logout`, best-effort). Si la sesión ya no vale, el endpoint muerto se limpia en el siguiente envío con el `404`/`410` del proveedor push.
- Un 400 aquí no debe bloquear el cierre de sesión local.

---

## [GET] /api/notificaciones/vapidPublicKey

**Descripción:** Devuelve la clave pública VAPID (`applicationServerKey`) para suscribirse a Web Push.
**Archivo de ruta:** `routes/notificaciones.js:42`
**Controlador:** `controllers/notificaciones.js` — `getVapidPublicKey` (línea 253)

### Autenticación y permisos
- Requiere token: **No**. Es público a propósito: iOS exige pedir el permiso dentro del gesto del usuario, así que el frontend debe poder obtener la clave antes (comentario en `routes/notificaciones.js:38-41`).
- Cadena de middlewares: `floodLecturaIpLimiter` → `getVapidPublicKey`. **Sin `verificarTokenSesion` ni limiter por usuario.**
- Rate limiter: `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / 3000 por IP, `FLOOD_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
GET /api/notificaciones/vapidPublicKey
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "data": { "key": "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U" } }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Falta la clave pública VAPID" (variable `VAPID_PUBLIC_KEY` vacía o ausente) | `controllers/notificaciones.js:257` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener la clave VAPID" | `controllers/notificaciones.js:261` |

### Notas para el Frontend
- La clave es **`data.key`**, no `publicKey`.
- Ya **no** requiere sesión: se puede pedir al cargar la pantalla de ajustes, antes del click que abre el permiso. No envía `Authorization` ni hace falta `credentials`, pero enviarlas no rompe nada.
- Un 500 aquí suele significar configuración del servidor (`VAPID_PUBLIC_KEY`), no un problema del cliente.

---

## [GET] /api/notificaciones/estado

**Descripción:** Estado de las notificaciones push de la cuenta: si están activas, los dispositivos suscritos (sin exponer endpoints ni claves) y las preferencias efectivas.
**Archivo de ruta:** `routes/notificaciones.js:44`
**Controlador:** `controllers/notificaciones.js` — `obtenerEstadoNotificaciones` (línea 107)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `obtenerEstadoNotificaciones`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / 3000 por IP, `FLOOD_BLOCKED`.
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
GET /api/notificaciones/estado
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "data": {
    "activadas": true,
    "dispositivos": [
      {
        "id": "6651f0a1f0c2a3b4c5d6e7f8",
        "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) …",
        "creadoAt": "2026-11-20T10:00:00.000Z",
        "ultimoUso": "2026-11-25T18:12:00.000Z",
        "endpointHash": "3f2c8b…64 hex…"
      }
    ],
    "preferencias": {
      "push": { "follow": true, "comentario": true, "like": true, "nueva_publicacion": false, "sistema": true, "evento_recordatorio": true, "resumen_semanal": true },
      "correo": { "follow": true, "comentario": true, "sistema": true }
    }
  }
}
```
`dispositivos` va **del más reciente al más antiguo** por `ultimoUso` (`controllers/notificaciones.js:118-120`). `activadas = Boolean(notificaciones_activadas) && dispositivos.length > 0` (`:125`). `preferencias` trae siempre las **10 claves** (7 de push + 3 de correo).

`endpointHash` es el SHA-256 hex del `endpoint` (`helpers/dispositivos-push.js:13`): el frontend calcula la misma huella de `pushManager.getSubscription().endpoint` para reconciliar su estado con la BD. **Nunca** viajan `endpoint` ni `keys` (`helpers/dispositivos-push.js:15-27`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 404 | `NOT_FOUND` | Resource Not Found | "Usuario no encontrado" | `controllers/notificaciones.js:114` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener el estado de las notificaciones" | `controllers/notificaciones.js:132` |

### Notas para el Frontend
- `dispositivos[].creadoAt` / `ultimoUso` pueden ser `null` en suscripciones antiguas (`helpers/dispositivos-push.js:24-25`).
- Para saber si **este** navegador ya está registrado: compara `endpointHash` con `sha256(subscription.endpoint)`; no compares `userAgent` (no es único).
- `activadas` es derivado: si hay `notificaciones_activadas: true` pero no quedan dispositivos, llega `false`.
- Enviar `push` a una cuenta con 0 dispositivos no ocurre (`helpers/notificar.js:231-232`).

---

## [GET] /api/notificaciones/preferencias

**Descripción:** Devuelve las preferencias de notificación **efectivas** (lo guardado sobre los defaults).
**Archivo de ruta:** `routes/notificaciones.js:49`
**Controlador:** `controllers/notificaciones.js` — `obtenerPreferencias` (línea 138)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `obtenerPreferencias`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / 3000 por IP, `FLOOD_BLOCKED`.
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
GET /api/notificaciones/preferencias
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "data": {
    "preferencias": {
      "push": { "follow": true, "comentario": true, "like": true, "nueva_publicacion": false, "sistema": true, "evento_recordatorio": true, "resumen_semanal": true },
      "correo": { "follow": true, "comentario": true, "sistema": true }
    }
  }
}
```
Siempre llegan **las 10 claves** (7 de push + 3 de correo), con el default aplicado si el usuario no las guardó (`helpers/preferencias-notificaciones.js:34-43`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 404 | `NOT_FOUND` | Resource Not Found | "Usuario no encontrado" | `controllers/notificaciones.js:145` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener las preferencias de notificaciones" | `controllers/notificaciones.js:153` |

### Notas para el Frontend
- Renderiza los toggles desde esta respuesta (no desde constantes locales): así respetas defaults y claves futuras.
- No hay endpoint para «tipos no silenciables»; están fijados en el backend (ver la tabla de tipos). No muestres toggles para `posteo_eliminado_moderacion`, `reporte_resuelto`, `reporte_descartado`, `seguridad` ni `evento_cambio`.
- Las claves nuevas de V4 y V4c son `push.evento_recordatorio` y `push.resumen_semanal` (ambas default `true`): dibújalas desde la respuesta, no desde constantes locales.
- `correo.resumen_semanal` **no existe todavía** (no hay correo del resumen hasta después del estreno); no dibujes un toggle de correo para `resumen_semanal`.

---

## [PUT] /api/notificaciones/preferencias

**Descripción:** Actualiza preferencias de forma **parcial y estricta**: solo canales `push`/`correo`, solo claves conocidas del canal, solo booleanos, al menos una clave. Devuelve las preferencias efectivas completas.
**Archivo de ruta:** `routes/notificaciones.js:53`
**Controlador:** `controllers/notificaciones.js` — `actualizarPreferencias` (línea 159); validador `helpers/preferencias-notificaciones.js:67-89`

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `actualizarPreferencias`. Sin `validarCampos`: devuelve **400**, no 422.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), `FLOOD_BLOCKED`.
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | (objeto raíz) | objeto | Sí | Debe ser objeto no nulo y no array → "El cuerpo debe ser un objeto" |
| body | `push` | objeto | No | Debe ser objeto → "El canal push debe ser un objeto" |
| body | `push.follow` | boolean | No | Boolean estricto → "push.follow debe ser booleano" |
| body | `push.comentario` | boolean | No | Ídem |
| body | `push.like` | boolean | No | Ídem |
| body | `push.nueva_publicacion` | boolean | No | Ídem (default `false`) |
| body | `push.sistema` | boolean | No | Ídem |
| body | `push.evento_recordatorio` | boolean | No | Ídem (default `true`; push del recordatorio de eventos) |
| body | `push.resumen_semanal` | boolean | No | Ídem (default `true`; push del resumen semanal «Este fin en Tlaxcala») |
| body | `correo` | objeto | No | Debe ser objeto → "El canal correo debe ser un objeto" |
| body | `correo.follow` | boolean | No | "correo.follow debe ser booleano" |
| body | `correo.comentario` | boolean | No | Ídem |
| body | `correo.sistema` | boolean | No | Ídem |

Errores de validación (todos **400 `BAD_REQUEST`**, `helpers/preferencias-notificaciones.js:67-89`):
- `"El cuerpo debe ser un objeto"`
- `"Canal no válido: <canal>"` (cualquier canal distinto de `push`/`correo`, incluidos `constructor` o `__proto__`)
- `"El canal <canal> debe ser un objeto"`
- `"Preferencia no válida: <canal>.<clave>"`
- `"<canal>.<clave> debe ser booleano"`
- `"Indica al menos una preferencia"` (body `{}` o con canales vacíos)

### Ejemplo de request
```http
PUT /api/notificaciones/preferencias
Content-Type: application/json
Cookie: accessToken=…

{ "push": { "nueva_publicacion": true } }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Preferencias actualizadas correctamente",
  "data": {
    "preferencias": {
      "push": { "follow": true, "comentario": true, "like": true, "nueva_publicacion": true, "sistema": true, "evento_recordatorio": true, "resumen_semanal": true },
      "correo": { "follow": true, "comentario": true, "sistema": true }
    }
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 400 | `BAD_REQUEST` | Bad Request | Uno de los 6 mensajes de validación listados arriba (p. ej. `push.evento_cambio` → `"Preferencia no válida: push.evento_cambio"`; `correo.resumen_semanal` → `"Preferencia no válida: correo.resumen_semanal"`) | `controllers/notificaciones.js:163` (mensaje de `helpers/preferencias-notificaciones.js:67-89`) |
| 404 | `NOT_FOUND` | Resource Not Found | "Usuario no encontrado" | `controllers/notificaciones.js:173` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al actualizar las preferencias de notificaciones" | `controllers/notificaciones.js:182` |

### Notas para el Frontend
- **400, no 422.** Es el único endpoint de notificaciones con validación manual de body; distinguir por `code` (`BAD_REQUEST`), no por el texto.
- El body es **parcial**: envía solo lo que cambia. `{}` o `{"push":{}}` → 400 "Indica al menos una preferencia".
- Las preferencias **no silencian la notificación in-app**: la `Notificacion` se crea siempre. Solo apagan push y correo de ese tipo/canal.
- Tipos sin clave (`posteo_eliminado_moderacion`, `reporte_resuelto`, `reporte_descartado`, `seguridad`, `evento_cambio`) no se pueden silenciar: enviar su clave da 400 "Preferencia no válida: …". En particular `{"push":{"evento_cambio":false}}` → 400 "Preferencia no válida: push.evento_cambio"; para dejar de recibir avisos de cambio/cancelación de un evento hay que quitar «Voy a ir».
- `push.nueva_publicacion` arranca en `false`: es el único opt-in del sistema (difusión a seguidores). `push.evento_recordatorio` y `push.resumen_semanal` arrancan en `true` (ambos silenciables).
- `correo.resumen_semanal` **no existe** todavía (sin correo hasta después del estreno): enviarla da 400 `"Preferencia no válida: correo.resumen_semanal"`. `push.evento_cambio` tampoco existe (no silenciable).

---

## [DELETE] /api/notificaciones/dispositivos/:id

**Descripción:** Cierra una suscripción push concreta de la cuenta. Si era el último dispositivo, apaga `notificaciones_activadas`.
**Archivo de ruta:** `routes/notificaciones.js:58`
**Controlador:** `controllers/notificaciones.js` — `eliminarDispositivo` (línea 188)

### Autenticación y permisos
- Requiere token: **Sí**. Solo dispositivos propios: un id ajeno responde 404 (no 403).
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `check('id').isMongoId()` → `validarCampos` → `eliminarDispositivo`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), `FLOOD_BLOCKED`, mensaje "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde".
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; mensaje `"El id del dispositivo debe ser un MongoId válido"` (`routes/notificaciones.js:61`) → 422 `VALIDATION_FAILED` |

### Ejemplo de request
```http
DELETE /api/notificaciones/dispositivos/6651f0a1f0c2a3b4c5d6e7f8
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Dispositivo eliminado correctamente" }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El id del dispositivo debe ser un MongoId válido"; `detail` = "La solicitud contiene errores de validación" | `routes/notificaciones.js:61` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Dispositivo no encontrado" (id inexistente o de otra cuenta) | `controllers/notificaciones.js:201` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al eliminar el dispositivo" | `controllers/notificaciones.js:212` |

### Notas para el Frontend
- Usa el `id` que devuelve `POST /subscribe` o `GET /estado`, no el endpoint push.
- Si el frontend ya desuscribió en el navegador (`subscription.unsubscribe()`), llamar igual aquí es correcto: limpia la fila de la BD. Si la fila ya no está, responde 404; trátalo como éxito idempotente.
- Borrar el último dispositivo deja `activadas: false` en `GET /estado`.

---

## [GET] /api/notificaciones

**Descripción:** Notificaciones in-app del usuario autenticado, paginadas y ordenadas por `createdAt` descendente, con datos del emisor y de la referencia (solo posteos). Filtro opcional por `tipo`.
**Archivo de ruta:** `routes/notificaciones.js:65`
**Controlador:** `controllers/notificaciones.js` — `obtenerNotificaciones` (línea 266)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `check('tipo').optional().isIn(<enum del modelo>)` → `validarCampos` → `obtenerNotificaciones`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / 3000 por IP, `FLOOD_BLOCKED`.
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `page` | number | No (default 1) | `parseInt`; inválido → 1; clamp mínimo 1 (`:269`) |
| query | `limite` | number | No (default **20**) | `parseInt`; inválido → 20; mínimo 1; **máximo 100** (clamp silencioso, `:272`) |
| query | `limit` | number | No | Alias de compatibilidad de `limite` (`:272`) |
| query | `tipo` | string | No | `optional().isIn(Notificacion.schema.path('tipo').enumValues)` — enum de **12 valores** (`follow`, `like`, `comentario`, `nueva_publicacion`, `posteo_eliminado_moderacion`, `reporte_resuelto`, `reporte_descartado`, `seguridad`, `sistema`, `evento_recordatorio`, `evento_cambio`, `resumen_semanal`); mensaje `"El tipo de notificación no es válido"` (`routes/notificaciones.js:71`) → 422 |

### Ejemplo de request
```http
GET /api/notificaciones?page=1&limite=20&tipo=like
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "data": [
    {
      "_id": "6651e0…",
      "tipo": "like",
      "mensaje": "y 3 más dieron me gusta a tu publicación",
      "notificacion_leida": false,
      "createdAt": "2026-11-25T18:00:00.000Z",
      "contador": 4,
      "emisor": {
        "_id": "6650b2…",
        "nombre_completo": { "nombre": "Luis", "apellido": "Pérez" },
        "imagen_perfil": { "secure_url": "https://res.cloudinary.com/…", "public_id": "…" },
        "url": "luis-perez-9d4e0"
      },
      "referencia": { "_id": "6650d4…", "public_id": "…", "texto": "…", "imagen_perfil": { "public_id": "…" } }
    },
    {
      "_id": "6651e1…",
      "tipo": "seguridad",
      "mensaje": "Nuevo inicio de sesión desde Chrome en Windows.",
      "enlace": "/configuracion/sesiones",
      "notificacion_leida": false,
      "createdAt": "2026-11-24T09:00:00.000Z"
    },
    {
      "_id": "6651e2…",
      "tipo": "evento_recordatorio",
      "mensaje": "Hoy a las 7:05 p. m.: «Feria del pan», en Explanada municipal.",
      "enlace": "/explorar/evento/65f1c2a3b4d5e6f7a8b9c0d1",
      "notificacion_leida": false,
      "createdAt": "2027-02-06T00:05:00.000Z"
    },
    {
      "_id": "6651e3…",
      "tipo": "resumen_semanal",
      "mensaje": "Este fin en Tlaxcala: 4 eventos\n• Feria del pan, en Tlaxcala de Xicohténcatl: viernes 7:00 p. m.\n• Danza de los voladores, en Papalotla: sábado 11:00 a. m. y otro día\nY 2 más",
      "enlace": "/explorar?cuando=fin&origen=resumen",
      "notificacion_leida": false,
      "createdAt": "2027-02-04T16:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1, "limit": 20, "total": 42, "totalPages": 3,
    "next": "/api/notificaciones?page=2&limite=20&tipo=like",
    "prev": null
  }
}
```
- `emisor` **se omite** cuando es `null` (notificaciones de sistema).
- `referencia` **se omite** cuando el `tipoReferencia` no es `Posteo` o el posteo ya no existe (derivado de `$arrayElemAt`, `controllers/notificaciones.js:294-306`). Así ocurre con **`evento_recordatorio`** y **`evento_cambio`** (`tipoReferencia: 'Evento'`, `helpers/avisos-eventos.js:35-36`) y con **`resumen_semanal`** (`tipoReferencia: 'ResumenSemanal'`, `helpers/resumen-semanal.js:103`): navegar con `enlace`, no con `referencia`.
- `enlace` **se omite** cuando la notificación no tiene ruta de destino (p. ej. `follow`, `like`, `comentario`); cuando existe, es siempre una ruta interna relativa (`/inicio`, `/configuracion/sesiones`, `/<url>` del perfil, `/explorar/evento/<id>`, `/explorar?cuando=fin&origen=resumen`). Ver «Forma de la notificación en la API».
- `contador` solo aparece en `like` agrupados; `emisores` nunca se expone.
- Los links `next`/`prev` conservan `tipo` vía `extraQuery` (`:344-345`) y **siempre usan `limite`**, no `limit` (`helpers/responder.js:38-44`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El tipo de notificación no es válido"; `detail` = "La solicitud contiene errores de validación" | `routes/notificaciones.js:71` → `middlewares/validar-campos.js:28` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener notificaciones" | `controllers/notificaciones.js:352` |

### Notas para el Frontend
- ⚠ **`leida` no existe**: usa `notificacion_leida`. La proyección pide `leida`, pero el campo real es `notificacion_leida` (`controllers/notificaciones.js:323`).
- **`enlace` (2026-12-01):** si llega, navega a esa ruta interna al tocar la notificación (nunca a un host externo). Si no llega, cae al comportamiento por `tipo`/`emisor`. Verifícalo en el cliente antes de navegar (debe empezar por una sola `/`).
- `tipo` inválido es **422**, no se ignora. Valida en el cliente contra los **12 valores** del enum.
- Los dos tipos de eventos de V4 (`evento_recordatorio`, `evento_cambio`) llegan sin `emisor` y sin `referencia`, con `enlace` `/explorar/evento/<id>`; renderízalos como aviso de sistema y navega con `enlace`. `evento_cambio` no se puede silenciar (para no recibirlo, quitar «Voy a ir»). Desde V4b, `evento_cambio` también genera un correo (ver [Avisos de eventos (V4 + V4b)](#avisos-de-eventos-v4--v4b-2026-12-29)), pero el item de la lista no cambia.
- **`resumen_semanal`** (V4c) llega sin `emisor` y sin `referencia`, con `mensaje` **multilínea** (renderízalo con `white-space: pre-line`) y `enlace: "/explorar?cuando=fin&origen=resumen"`. Es silenciable por push con `push.resumen_semanal` (default `true`). Ver [Resumen semanal «Este fin en Tlaxcala» (V4c)](#resumen-semanal-este-fin-en-tlaxcala-v4c-2026-12-29) y `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §6.1.
- `limite` tiene tope 100 (clamp silencioso, sin error). `page` inválido se normaliza a 1.
- Sin `emisor` (campo ausente) = notificación de sistema o de seguridad: renderízala sin avatar ni enlace a perfil.
- En `like` agrupados: el título lo pone el frontend con el nombre del **último** emisor + `mensaje` («Ana y 3 más dieron me gusta…»). `contador` es el número de personas distintas.
- Solo se devuelven notificaciones con `isDeleted: false`.

---

## [PATCH] /api/notificaciones/marcar-notificacion-leida/:id

**Descripción:** Marca una notificación propia como leída. Idempotente.
**Archivo de ruta:** `routes/notificaciones.js:85`
**Controlador:** `controllers/notificaciones.js` — `marcarNotificacionLeida` (línea 356)

### Autenticación y permisos
- Requiere token: **Sí**. Solo la notificación del propio usuario (`receptor`) y no eliminada.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `check('id').isMongoId()` → `validarCampos` → `marcarNotificacionLeida`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), `FLOOD_BLOCKED`, mensaje "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde".
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; mensaje `"El id de la notificación es obligatorio"` (`routes/notificaciones.js:91`) → 422 |

### Ejemplo de request
```http
PATCH /api/notificaciones/marcar-notificacion-leida/6651e0a1f0c2a3b4c5d6e7f8
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Notificación marcada como leída" }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El id de la notificación es obligatorio"; `detail` = "La solicitud contiene errores de validación" | `routes/notificaciones.js:91` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Notificación no encontrada" (inexistente, ajena o ya eliminada) | `controllers/notificaciones.js:379` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al marcar notificación como leída" | `controllers/notificaciones.js:385` |

### Notas para el Frontend
- Una notificación ajena responde 404 (no 403): no se revela su existencia.
- Es idempotente: marcar dos veces responde 200 ambas.
- Una notificación con soft delete (`isDeleted: true`) responde 404.
- Tras el éxito, `GET /nuevas-notificaciones` baja el contador en 1.

---

## [GET] /api/notificaciones/nuevas-notificaciones

**Descripción:** Cantidad de notificaciones no leídas y no eliminadas del usuario (contador de la campana). Endpoint de polling.
**Archivo de ruta:** `routes/notificaciones.js:97`
**Controlador:** `controllers/notificaciones.js` — `obtenerTotalNotificacionesNoLeidas` (línea 391)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `pollingIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `obtenerTotalNotificacionesNoLeidas`.
- Rate limiters:
  - `pollingIpLimiter` (`middlewares/rate-limiter.js:297-306`), 15 min / 3000 por IP (env `POLLING_IP_MAX`), `FLOOD_BLOCKED`. **Cubo propio de polling**, separado de `floodLecturaIpLimiter`.
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
GET /api/notificaciones/nuevas-notificaciones
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "data": { "totalNoLeidas": 3 } }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:297-306` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener notificaciones no leídas" | `controllers/notificaciones.js:407` |

### Notas para el Frontend
- Es la clave `data.totalNoLeidas`.
- Cuenta solo `notificacion_leida: false` **y** `isDeleted: false` (`:396-400`).
- Usa **`pollingIpLimiter`** (cubo propio): el polling de muchas pestañas de una misma red ya no consume el cupo del feed ni de las lecturas interactivas. Aun así, evita intervalos por debajo de 30 s.
- Consulta con `hint` del índice `{ receptor, notificacion_leida, isDeleted }` (`:400`): si ese índice cambia, puede fallar con 500 (derivado).

---

## [PATCH] /api/notificaciones/marcar-todas-leidas

**Descripción:** Marca como leídas todas las notificaciones no leídas y no eliminadas del usuario. Devuelve cuántas cambió.
**Archivo de ruta:** `routes/notificaciones.js:75`
**Controlador:** `controllers/notificaciones.js` — `marcarTodasLeidas` (línea 438)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `marcarTodasLeidas`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / 600 por IP, `FLOOD_BLOCKED`.
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
PATCH /api/notificaciones/marcar-todas-leidas
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Notificaciones marcadas como leídas",
  "data": { "actualizadas": 7 }
}
```
`actualizadas` es `modifiedCount`: solo cuenta las que estaban **no leídas** y no eliminadas (`:438-445`). Puede ser `0`.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al marcar las notificaciones como leídas" | `controllers/notificaciones.js:450` |

### Notas para el Frontend
- Tras el éxito puedes poner el contador de la campana a `0` sin volver a consultar `GET /nuevas-notificaciones`.
- No afecta al push ya enviado ni a los correos.

---

## [DELETE] /api/notificaciones

**Descripción:** Elimina **lógicamente** (soft delete) todas las notificaciones del usuario. El cron las purga físicamente a los 30 días.
**Archivo de ruta:** `routes/notificaciones.js:80`
**Controlador:** `controllers/notificaciones.js` — `eliminarTodasNotificaciones` (línea 456)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `eliminarTodasNotificaciones`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / 600 por IP, `FLOOD_BLOCKED`.
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
DELETE /api/notificaciones
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Notificaciones eliminadas correctamente",
  "data": { "eliminadas": 42 }
}
```
`eliminadas` es `modifiedCount` de las que pasaron de `isDeleted: false` a `true` (`:456-463`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al eliminar las notificaciones" | `controllers/notificaciones.js:468` |

### Notas para el Frontend
- Es soft delete: tras la respuesta, `GET /` devuelve lista vacía y `nuevas-notificaciones` devuelve `0`.
- No se puede deshacer desde la API (no hay restauración).
- **No** hay confirmación de contraseña ni step-up: una sesión válida basta.

---

## [DELETE] /api/notificaciones/eliminar-notificacion/:id

**Descripción:** Elimina lógicamente (soft delete) una notificación propia. El cron la purga físicamente a los 30 días de `deletedAt`.
**Archivo de ruta:** `routes/notificaciones.js:104`
**Controlador:** `controllers/notificaciones.js` — `eliminarNotificacion` (línea 411)

> **Cambio 2026-11-25:** ya **no** es borrado físico (`findOneAndDelete`). Ahora hace `$set: { isDeleted: true, deletedAt }` acotado a `receptor` y `isDeleted: false` (`controllers/notificaciones.js:419-423`).

### Autenticación y permisos
- Requiere token: **Sí**. Solo notificaciones propias.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `notificacionesUsuarioLimiter` → `check('id').notEmpty()` → `check('id').isMongoId()` → `validarCampos` → `eliminarNotificacion`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), `FLOOD_BLOCKED`, mensaje "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde".
  - `notificacionesUsuarioLimiter` (`:325-330`), 15 min / 120 por usuario, `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `notEmpty()` → `"El id de la notificación es obligatorio"` (`routes/notificaciones.js:110`); `isMongoId()` → `"El id debe ser un MongoId valido"` (`:112`) → 422 |

### Ejemplo de request
```http
DELETE /api/notificaciones/eliminar-notificacion/6651e0a1f0c2a3b4c5d6e7f8
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Notificación eliminada correctamente" }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:325-330` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El id de la notificación es obligatorio" / "El id debe ser un MongoId valido"; `detail` = "La solicitud contiene errores de validación" | `routes/notificaciones.js:110,112` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Notificación no encontrada" (ajena, inexistente **o ya eliminada**) | `controllers/notificaciones.js:426` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al eliminar la notificación" | `controllers/notificaciones.js:432` |

### Notas para el Frontend
- Segunda llamada sobre la misma notificación → **404** (ya está `isDeleted: true`). Trátalo como éxito idempotente al hacer limpieza de UI.
- Es soft delete: la notificación desaparece de `GET /` y deja de contar en `nuevas-notificaciones`.
- Eliminar una notificación no afecta a correos o push ya entregados.
