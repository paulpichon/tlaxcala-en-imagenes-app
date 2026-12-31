# Explorar — Eventos (app, V3 + avisos V4/V4b/V4c + medición V4d + asentamientos) — [eventos.md](eventos.md)

Documentación de los **4 endpoints** de Eventos de Explorar para la app (red social), montados en `/api/eventos` desde `routes/eventos.js` (prefijo en `models/server.js:53`; `app.use` en `models/server.js:150`).

**Fuentes de verdad leídas:** `routes/eventos.js` (33 líneas), `controllers/eventos.js` (196 líneas), `models/Evento.js` (203 líneas), `models/AsistenciaEvento.js` (79 líneas), `models/Asentamiento.js` (70 líneas), `models/UsoExplorar.js` (39 líneas), `models/Notificacion.js`, `models/ResumenSemanal.js` (36 líneas), `helpers/asentamientos.js` (26 líneas), `helpers/asistentes-evento.js` (23 líneas), `helpers/rango-eventos.js` (30 líneas), `helpers/cache-vuelo-unico.js` (31 líneas), `helpers/recordatorio-evento.js` (32 líneas), `helpers/avisos-eventos.js` (268 líneas), `helpers/correos-eventos.js` (252 líneas), `helpers/resumen-semanal.js` (172 líneas), `helpers/localidades-eventos.js` (35 líneas), `helpers/uso-explorar.js` (110 líneas), `helpers/tras-responder.js` (24 líneas), `scripts/reporte-explorar.js` (68 líneas), `email/plantilla-correo-aviso-evento.js` (56 líneas), `jobs/avisos-eventos.js` (11 líneas), `jobs/resumen-semanal.js` (9 líneas), `helpers/notificar.js`, `helpers/preferencias-notificaciones.js`, `helpers/fecha-tlaxcala.js` (28 líneas), `helpers/nombres-cortos.js` (27 líneas), `middlewares/requiere-insignia.js` (52 líneas), `middlewares/validar-jwt-cookies-sesion.js`, `helpers/estado-cuenta-sesion.js`, `middlewares/rate-limiter.js:269-306,408-422`, `middlewares/validar-campos.js`, `helpers/responder.js`. Contrastado con `test/eventos-rutas-rate-limiter.test.js`, `test/integration/eventos-app.test.js` (incluida la suite «medición de uso»), `test/integration/avisos-eventos.test.js`, `test/avisos-eventos-cableado.test.js`, `test/integration/uso-explorar.test.js`, `test/integration/uso-explorar-invariantes.test.js`, `test/integration/asentamientos.test.js` y los tests de V4b/V4c (no se levantó el servidor).

**Generado:** 2026-12-28 17:36:36
**Última revisión:** 2026-12-31 (Asentamientos: `localidad.asentamiento` y `coordenadas`; delta `2026-12-31_12-40-00_documentacion-endpoints.md`, rama `desarrollo`, HEAD `29cd94f`).
**Contrato frontend:** `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md`.

> **Revisión 2026-12-29 (V4d: medición de uso de Explorar).** Los 4 endpoints **no cambian de contrato** (mismas rutas, parámetros, respuestas y errores). `GET /api/eventos` **anota la visita** después de responder, con `trasResponder` (`controllers/eventos.js:120-122`), en `UsoExplorar` (`models/UsoExplorar.js`): un documento por persona y día de Tlaxcala (`dia` = `YYYY-MM-DD`, `diaTlaxcala`), `capas: ['eventos']` con `$addToSet`, `origen` de la **primera** visita del día con `$setOnInsert` (lista cerrada `menu|resumen|aviso`; ausente, repetido o desconocido = `menu`), TTL de 60 días (`expiraAt`). Es **transparente para el cliente**: `UsoExplorar` no viaja en la respuesta y un fallo al anotar no afecta la respuesta ni entra al `catch` (`helpers/tras-responder.js:16-22`, best-effort; ver «Medición de uso (V4d)» abajo). **Solo cuenta la lista** `GET /api/eventos` (también si se sirve de la caché de 60 s): la ficha `GET /:id`, `PUT`/`DELETE /:id/asistencia` y las peticiones rechazadas (401/403/404/422) **no** anotan. `origen` deja de ignorarse: se guarda el primero del día y no modifica la respuesta. El reporte de totales es `scripts/reporte-explorar.js` (solo lectura, solo totales, Console de App Platform; ver «Medición de uso (V4d)»). `controllers/eventos.js` creció +2 (imports) y +3 (bloque `trasResponder` de `eventosGet`) hasta **195 líneas**: citas re-baselizadas en todo el archivo.
>
> **Revisión 2026-12-29 (V4b: correo de cancelación y de cambio de última hora; V4c: resumen semanal).** Los 4 endpoints **no cambian de contrato** (mismas rutas, parámetros, respuestas y errores). Cambia el comportamiento asíncrono y el modelo: (1) **V4b** — al cancelar (siempre) o al cambiar un evento a **menos de 24 h** (sin contar solo `fin`) se encola un **correo** en `AsistenciaEvento.correoAviso` (`models/AsistenciaEvento.js:17-39,60`, índice parcial `:73-74`), que envía un cron propio cada 5 min (`jobs/avisos-eventos.js:10`; 10 por corrida, 40/h desde `info` con `uso: 'aviso'`; `helpers/correos-eventos.js:107-183`). El disparo lo decide el panel y se guarda en `Evento.correoCambio` (interno, `models/Evento.js:47-60,153`; **nunca sale en la API**). El correo no mira `correo.sistema`, no lleva enlace de baja y `incierto` no se reenvía. (2) **V4c** — resumen semanal «Este fin en Tlaxcala» (`helpers/resumen-semanal.js`, cron `jobs/resumen-semanal.js:8`, jueves 10:00–20:55 hora de Tlaxcala; solo in-app + push, solo fundadores durante la prueba): el aviso `resumen_semanal` no es de este endpoint, se documenta en [notificaciones.md](notificaciones.md#resumen-semanal-este-fin-en-tlaxcala-v4c-2026-12-29); su enlace usa `GET /api/eventos?cuando=fin&origen=resumen`. (3) `controllers/eventos.js` solo movió `localidadesDe` a `helpers/localidades-eventos.js:10-28` (sin cambio de contrato; citas re-baselizadas).
>
> **Revisión 2026-12-29 (V4: `evento_recordatorio` y `evento_cambio`).** Los 4 endpoints **no cambian de contrato** (mismas rutas, parámetros, respuestas y errores). Cambia el comportamiento asíncrono: los avisos a quienes tocaron «Voy a ir» **ya se envían** (recordatorio programado y aviso de cambio/cancelación; ver «Avisos de eventos (V4)» abajo). `AsistenciaEvento` suma `inicioEvento` y `avisando` (internos); `PUT /:id/asistencia` guarda `inicioEvento: evento.inicio` en el alta (`controllers/eventos.js:161`). Las preferencias (`push.evento_recordatorio`, default `true`; `evento_cambio` no silenciable) y los dos tipos del enum de `Notificacion` están en [notificaciones.md](notificaciones.md). **Orden de despliegue:** la app debe reconocer los dos tipos nuevos y estar desplegada **antes** que el backend; «Voy a ir» no se publica sin V4 en producción.

> **Revisión 2026-12-30 (V2c: eventos sin hora de fin — delta del sincronizador).** Los 4 endpoints **no cambian de rutas, parámetros, códigos de error, limiters ni permisos**. Cambio aditivo en la respuesta de la lista `GET /api/eventos` y de la ficha `GET /api/eventos/:id`: exponen **`finEstimado`** (booleano, siempre presente, `e.finEstimado ?? false`, `controllers/eventos.js:40`), heredado de `serializarComun`; `CAMPOS_LISTA` lo proyecta desde BD (`controllers/eventos.js:23`). `fin` **sigue viniendo siempre** (en la BD nunca falta: `models/Evento.js:89`), pero cuando `finEstimado: true` el `fin` guardado es la **estimación** `inicio + 4 h` (`DURACION_ESTIMADA_MS`, `models/Evento.js:22`; lo calcula `ajustarFin`, `models/Evento.js:173-175`, llamado en `pre('validate')`, `models/Evento.js:178`): sirve al backend para rangos, vigencia, «terminados» y expiración, y la app debe usarlo para saber si ya terminó (`fin > ahora`, `EXPIRA`, listas, cancelados), pero **con `finEstimado: true` no debe mostrar el fin** (solo la hora de inicio; en curso «Ya empezó» en lugar de «Hasta las…») ni poner `DTEND` en el `.ics` (spec app §2/§3). **`otrosDias` de la ficha NO trae `finEstimado`**: sigue siendo `{ id, inicio, estado }` (`controllers/eventos.js:136-139,145`). Sin migración: los documentos anteriores a V2c no tienen el campo y salen en `false` (se normaliza con `?? false`; test `test/integration/eventos-app.test.js:184-189,402-438`). Detalle con citas en `2026-12-30_20-01-21_documentacion-endpoints.md`.

> **Revisión 2026-12-31 (Asentamientos: barrios y colonias en la app — delta del sincronizador).** Los **4 endpoints no cambian de rutas, parámetros, códigos de error, limiters ni permisos**; 0 endpoints nuevos (total de la API 117 → 118; `eventos` sigue en 4). Rama `desarrollo`, HEAD `29cd94f`; commits `89c100e` (`feat(explorar): barrios y colonias en eventos y en la localidad del GPS`) y `29cd94f` (`fix(explorar): correcciones del code review (C1-C4)`). Refs: plan `engineering/working/implementation-plans/2026-12-31-plan-asentamientos.md`, QA `engineering/working/qa/2026-12-31-qa-asentamientos.md`, spec `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` (§2/§3), `AGENTS.md` → «Municipios y Localidades». **Cambio aditivo en la respuesta de `GET /api/eventos` y `GET /api/eventos/:id`:** `localidad` agrega **`asentamiento: string | null`** (solo el **nombre**; nunca `id`, `geometry` ni `origen`; `null` si el evento no tiene asentamiento, si el asentamiento ya no existe o si su nombre repite el nombre corto o completo de la localidad sin acentos ni mayúsculas — `repiteNombre`, `helpers/asentamientos.js:15`; armado en `helpers/localidades-eventos.js:30`: `localidad.asentamiento = a && !repiteNombre(a.nombre, nombre, localidad?.nombre) ? a.nombre : null`). **`coordenadas`** ahora cae al punto del asentamiento antes que al de la localidad: `e.punto?.coordinates ?? coordenadas` (`controllers/eventos.js:44`) con `coordenadas = a?.location?.coordinates ?? localidad?.location?.coordinates ?? null` (`helpers/localidades-eventos.js:32`). `CAMPOS_LISTA` proyecta `asentamiento` (`controllers/eventos.js:23`); `asentamientosDe` (`helpers/asentamientos.js:21-26`) **no consulta si ningún evento tiene asentamiento** y proyecta solo `nombre tipo location` (nunca `geometry`); la proyección de municipios agrega `localidades` completas (`helpers/localidades-eventos.js:13-15`). **`otrosDias` de la ficha no cambia** (`{ id, inicio, estado }`, `controllers/eventos.js:136-139,145`). La caché de 60 s sigue igual y la parte común cacheada incluye `localidad.asentamiento` y `coordenadas`. Para la UI: mostrar el asentamiento antes de la localidad («Mariano Matamoros, Huamantla») y **agrupar el mapa por `municipio` + `clave` + `asentamiento`** (spec app §2; solo por localidad, un evento en una colonia y otro en el centro compartirían punto). El asentamiento lo elige siempre el panel (`POST /`/`PUT /:id` de `admin-eventos.md`); la app solo lo muestra. Re-baseline de citas de `helpers/localidades-eventos.js` (28 → 35 líneas) y `controllers/eventos.js` (sigue 196 líneas); detalle con citas en `2026-12-31_12-40-00_documentacion-endpoints.md`.

> **Ejemplos:** todos los ejemplos JSON son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (las formas y códigos están verificados por lectura de código y por los tests del repo).

---

## Modelo de dominio (lo que hay que saber antes de llamar)

- **Solo se exponen eventos `revision: 'aprobado'`.** Nunca salen `fuente`, `revision`, `version`, ids de admin ni quiénes asisten (`controllers/eventos.js:3-6,28-54`). Un borrador/pendiente/rechazado es invisible (404 en la ficha, ausente en la lista).
- **Lista cerrada de campos** (`serializarComun`, `controllers/eventos.js:28-54`): lo que no está aquí no sale en la API.
  - `id`, `titulo`, `inicio` (ISO UTC), `fin`, `finEstimado` (`:40`; ver «Sin hora de fin (V2c)»), `serie` (`ObjectId` o `null`, `:41`), `lugar`.
  - `localidad`: `{ municipio, municipioNombre, clave, nombre, asentamiento }` (`helpers/localidades-eventos.js:11-35`; armado en `controllers/eventos.js:34,43`). `municipio` es el ObjectId del evento; `municipioNombre` sale de `Municipio.nombreMunicipio`; `clave` = `localidadClave` del evento; `nombre` = nombre de la localidad en el catálogo pasado por `nombreCorto` (`helpers/nombres-cortos.js:26-27`, tabla cerrada de 10 localidades: p. ej. `Ciudad de Apizaco` → `Apizaco`). Si el municipio o la localidad ya no están en el catálogo, los nombres son `null`.
  - `localidad.asentamiento` (2026-12-31): **string (solo el nombre)** o `null` (`helpers/localidades-eventos.js:30`). Es el barrio/colonia/sección del evento: `null` si el evento no tiene asentamiento, si el `Asentamiento` ya no existe o si su nombre coincide con el nombre corto o el nombre completo de la localidad sin distinguir acentos ni mayúsculas (`repiteNombre`, `helpers/asentamientos.js:15`, collator `es` con `sensitivity: 'base'`; p. ej. la colonia «Ciudad De Apizaco» no repite «Apizaco»). **Nunca** viaja el id del asentamiento, ni `geometry`, ni `origen`. Se consulta con `asentamientosDe` (`helpers/asentamientos.js:21-26`): `Asentamiento.find({ _id: { $in: ids } }).select('nombre tipo location')`, sin lectura si ningún evento tiene asentamiento; `geometry` pesa y nunca se lee en listas.
  - `coordenadas`: `[longitud, latitud]` = punto propio del evento (`punto.coordinates`) si existe; si no, el `location.coordinates` de su **asentamiento**; si no tiene o no está, el `location.coordinates` de la localidad en el catálogo; si tampoco, `null` (`controllers/eventos.js:44`; `helpers/localidades-eventos.js:32`).
  - `costo` (string, `''` si vacío), `cartel` (`public_id` o `null`, `controllers/eventos.js:46`).
  - `estado` (`programado` | `modificado` | `cancelado`), `aviso` (string o `null`, `controllers/eventos.js:47-48`).
  - `publicador`: `{ tipo, nombre }` con `nombre = 'TlaxApp'` si `tipo === 'tlaxapp'`, si no `null` (`controllers/eventos.js:50`). **Nunca sale `publicador.usuario`.**
  - `asistentes`: número real de `AsistenciaEvento` **o `null` si hay menos de 5** (`MINIMO_ASISTENTES_VISIBLE = 5`, `helpers/asistentes-evento.js:6,23`); con 5 o más, el número real.
- **Parte por persona** (`datosDePersona`, `controllers/eventos.js:76-79`): `voyAIr` (booleano: existe `AsistenciaEvento` del usuario para ese evento) y `recordatorioAt` (ISO o `null`). `recordatorioAt` solo se devuelve si hay aviso pendiente de verdad: `asistencia.recordarAt > ahora`, `!asistencia.recordadoAt` y `evento.estado !== 'cancelado'`; si no, `null`.
- **`AsistenciaEvento`** (`models/AsistenciaEvento.js`): un documento por `(evento, usuario)` con índice único (`:65`); `inicioEvento` (`:50`, el `inicio` con el que se calculó `recordarAt`; default `null`, sin backfill), `recordarAt` (cuándo recordar, `null` si no da tiempo, `:52`), `recordadoAt` (`:53`), `versionAvisada` (la `version` del evento leída al apuntarse, `:56`), `avisando` (`{ version, at }`, lease interno de 2 min del aviso de cambio, `:58`), `correoAviso` (`{ version, limite, estado, at, antes? }`, cola del correo de V4b: solo existe si hubo un aviso con correo; `models/AsistenciaEvento.js:17-39,60`; `estado` ∈ `pendiente|enviando|enviado|omitido|fallido|incierto`, `:11`; índice parcial `correo_aviso_por_enviar` `:72-75`), `expiraAt` = `fin` del evento + 90 días (`expiracionAsistencia`, `:15`) con TTL (`:76`). Quitar «Voy a ir» **borra** el documento (`deleteOne`).
- **Recordatorio** (`calcularRecordatorio`, `helpers/recordatorio-evento.js:23-31`): en hora de Tlaxcala (UTC-6 fijo): (1) un día antes a la misma hora, ajustado a 9:00–20:00; si con eso falta menos de 1 h o ya pasó, (2) 2 h antes del inicio; si esas 2 h caen antes de las 8:00, (3) a las 20:00 de la víspera; si ya no da tiempo, `null`. **En V4 se envía** cuando toca `recordarAt` (ver «Avisos de eventos (V4)» abajo).
- **Tlaxcala es UTC-6 todo el año** (`DESFASE_TLAXCALA_MS = -6h`, `helpers/fecha-tlaxcala.js:4`); `diaTlaxcala(fecha)` da el día `YYYY-MM-DD` local (`:28`); `horaTexto` da `7:05 p. m.` (`:12-16`) y `diaSemanaTexto` da `sábado` (`:19`).
- **Caché de la lista**: solo la **parte común** (idéntica para todos) se guarda 60 s en memoria por proceso (`crearCacheVueloUnico`, `helpers/cache-vuelo-unico.js:13-31`; `listaComun`, `controllers/eventos.js:71`), con clave `cuando:díaTlaxcala` (`:104`). `voyAIr` y `recordatorioAt` se consultan por persona **en cada request** y nunca entran a la caché (`:107-109`). La ficha (`GET /:id`) **no usa caché**. Con más de una instancia, cada proceso tiene su propia caché.

### Sin hora de fin (V2c, 2026-12-30)

Muchos carteles solo anuncian a qué hora empieza un evento. Para esos casos el panel puede crear el evento **sin `fin`**: el backend guarda `fin = inicio + 4 h` y marca `finEstimado: true` (ver [admin-eventos.md § Sin hora de fin (V2c)](admin-eventos.md#sin-hora-de-fin-v2c-2026-12-30)). En la app:

- **Responde con `finEstimado`** en la lista y en la ficha (`controllers/eventos.js:40`; `CAMPOS_LISTA`, `:23`): `true` si el evento no anunció hora de fin; `false` si tiene una hora real o si el documento es anterior a V2c (normalizado con `?? false`). Es siempre booleano, nunca `undefined`. Verificado por `test/integration/eventos-app.test.js:178-189,402-438`.
- **`fin` viene siempre** (la BD exige `fin`, `models/Evento.js:90`). Con `finEstimado: true`, `fin` es la estimación `inicio + 4 h` (`DURACION_ESTIMADA_MS = 4 * 60 * 60 * 1000`, `models/Evento.js:22`; `ajustarFin`, `models/Evento.js:176-178`, corre en `pre('validate')`, `:181`, y en `PUT /:id` del panel, `admin/controllers/eventos.js:220`). **No se muestra a la gente.**
- **El `fin` guardado sigue gobernando el backend:** la lista filtra por `fin > desde` y `fin > ahora` (`controllers/eventos.js:62,106`), `PUT /:id/asistencia` rechaza con `409 EVENTO_TERMINADO` si `evento.fin <= ahora` (`controllers/eventos.js:159`), y `expiraAt` de `AsistenciaEvento` es `fin + 90 días` (`controllers/eventos.js:172`). Es decir: a las 4 horas el evento se da por terminado aunque nadie haya anunciado fin. La app puede usar `fin` para saber si ya terminó.
- **Con `finEstimado: true` la app NO debe mostrar el fin** (ni «Hasta las…» ni la hora de cierre): mostrar solo el inicio y, si está en curso, «Ya empezó». En el `.ics`, omitir `DTEND` (spec `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §2/§3).
- **`otrosDias` de la ficha no trae `finEstimado`**: cada día sigue siendo `{ id, inicio, estado }` (`controllers/eventos.js:136-139,145`). Si la UI necesita saber si otro día tiene fin estimado, debe abrir su ficha con `GET /api/eventos/:id`.
- **Sin migración:** los eventos anteriores a V2c no tienen el campo en BD; se normaliza a `false` al serializar (`controllers/eventos.js:40`, panel `admin/controllers/eventos.js:90`). Los que tienen `fin` real (anteriores o con hora explícita) salen en `false`.
- **Caché:** `finEstimado` viaja en la parte común cacheada 60 s de la lista (`serializarComun`, `controllers/eventos.js:28-54`); no cambia entre personas.

### Avisos de eventos (V4 + V4b, 2026-12-29)

Los avisos a quienes tocaron «Voy a ir» los produce `helpers/avisos-eventos.js` (el aviso in-app + push sale por `notificar()`) y los completa un cron cada **5 minutos** (`jobs/avisos-eventos.js:7`, importado como efecto secundario en `app.js:7`; corre primero cambios y luego recordatorios, `helpers/avisos-eventos.js:253-268`). **V4b:** además del aviso in-app + push, se manda un **correo** de cancelación (siempre) o de cambio de última hora (<24 h), con su propio cron cada 5 min y cola en `AsistenciaEvento.correoAviso`. Detalle de canales, tipos y preferencias en [notificaciones.md § Avisos de eventos (V4 + V4b)](notificaciones.md#avisos-de-eventos-v4--v4b-2026-12-29).

- **`evento_recordatorio`** (`avisoRecordatorio`, `helpers/avisos-eventos.js:47-52`): se envía cuando toca `recordarAt` (`enviarRecordatorios`, `:58-93`). `title`: `"Hoy vas a un evento"` / `"Mañana vas a un evento"`; `mensaje`: `Hoy|Mañana a las <hora> a. m.|p. m.: «<titulo>», en <lugar>.` (`:28-29,47-52`). Se marca `recordadoAt` **antes** de enviar (at-most-once: si el proceso cae, se pierde y no se repite, `:80-86`); hasta 500 por corrida (`:24,66`). Lo atrasado no sale de madrugada (00:00–07:59 de Tlaxcala), con la excepción implementada: en ese horario solo se procesan recordatorios con `recordarAt` dentro de la última hora (`> ahora − 1 h`), así que uno de las 23:xx con menos de 1 h de atraso puede salir entre 00:00 y 00:59 (`:59-65`). Espera si hay un cambio sin avisar (`:79`). Silenciable por push con `push.evento_recordatorio` (default `true`); la `Notificacion` in-app se crea siempre.
- **`evento_cambio`** (`avisoCambio`, `:98-107`): se dispara cuando un evento `aprobado` cambia de forma importante (`inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`) o se cancela. Mensajes: `Cambió «<titulo>»: <aviso>` (title `"Cambió un evento al que vas a ir"`), `Se canceló «<titulo>»: <aviso>` (title `"Se canceló un evento al que ibas a ir"`) o, en cancelación de serie agrupada, `Se cancelaron <N> días de «<titulo>» a los que ibas a ir: <aviso>`. **No silenciable** (sin clave de preferencia; para dejar de recibirlo se quita «Voy a ir»). Envío inmediato tras responder en el panel (`admin/controllers/eventos.js:235,375` con `trasResponder`) y respaldo por el cron de 5 minutos. Lease `avisando` de 2 min (`APARTADO_MS`, `:26`), `versionAvisada` se sube **solo al final** (`:115-127,196-199`) y una asistencia apartada más de 2 min se retoma comprobando en `Notificacion` si el aviso ya salió (`:168-171`). Si cambia `inicio`, recalcula `recordarAt`/`recordadoAt`/`inicioEvento`; si no cambió, no toca el recordatorio (`:115-127`). En cancelación de serie se agrupa un solo aviso por persona por `(serie, aviso)` con el enlace al día más próximo (`:110-112,152-201`).
- **Correo de `evento_cambio` (V4b, `helpers/correos-eventos.js`):** se encola en `AsistenciaEvento.correoAviso` **al terminar** el aviso in-app (`datosCorreo`, `helpers/avisos-eventos.js:134-149`): **siempre** si el evento se canceló; en un cambio, solo si faltan **menos de 24 h** para el inicio anterior o el nuevo y cambió alguno de `inicio`/`lugar`/`punto`/`municipio`/`localidadClave` (**no** solo `fin`) — lo decide el panel y lo guarda en `Evento.correoCambio` (`models/Evento.js:49-62,158`, interno). Cron propio cada 5 min (`jobs/avisos-eventos.js:10`): 10 correos por corrida, 40/h desde el buzón `info` (`uso: 'aviso'`), ordena primero lo que empieza antes; un envío atascado más de 10 min pasa a `incierto` y **`incierto` no se reenvía**; se omite si el evento ya no existe, pasó `limite` o la cuenta no es elegible (`helpers/correos-eventos.js:107-183`). No mira `correo.sistema`, no lleva enlace de baja (se quita «Voy a ir»), botón a `/explorar/evento/<id>`; en cancelación de serie enumera los días a los que iba la persona y conserva «Antes era» si hubo cambio previo (`email/plantilla-correo-aviso-evento.js:8-9,29-55`). Con `NODE_ENV=development` solo escribe a `CAMPANAS_DEV_URLS` (`helpers/correos-eventos.js:34-35`). El correo **no cambia** la respuesta de los endpoints de este dominio.
- **Enlace y referencia:** `enlace` = `/explorar/evento/<id>` (`helpers/avisos-eventos.js:31`); push con `tag: "evento:<id>"` y `data: { eventoId }` (`:40`). `emisor: null` y `tipoReferencia: 'Evento'`; en `GET /api/notificaciones` **`referencia` se omite** para estos tipos (solo se resuelve `Posteo`): navegar con `enlace`.
- **`recordatorioAt` en la API:** sigue siendo `null` cuando ya se recordó (`recordadoAt` puesto), cuando no hay `recordarAt` o el evento está cancelado (`controllers/eventos.js:76-79`).
- **Resumen semanal «Este fin en Tlaxcala» (V4c):** no es un aviso de un evento: es una notificación `resumen_semanal` (semanal, solo fundadores durante la prueba) que enlaza a `/explorar?cuando=fin&origen=resumen` (ver [notificaciones.md](notificaciones.md#resumen-semanal-este-fin-en-tlaxcala-v4c-2026-12-29)). No cambia la forma de `GET /api/eventos`; desde V4d `origen=resumen` deja de ignorarse y se registra como origen de la visita (ver «Medición de uso (V4d)»).

### Medición de uso (V4d, 2026-12-29)

`GET /api/eventos` registra la visita para medir el uso de Explorar solo con totales agregados (el registro **nunca sale en la API**; lo lee únicamente el reporte de `scripts/reporte-explorar.js`). Lógica en `helpers/uso-explorar.js`; modelo en `models/UsoExplorar.js` (creado en V1, `7464d8c`).

- **Modelo `UsoExplorar`** (`models/UsoExplorar.js:14-37`): un documento por persona y día de Tlaxcala con `{ usuario, dia, capas, origen, expiraAt }`: `usuario` (ObjectId de `Usuario`), `dia` (`YYYY-MM-DD` en hora de Tlaxcala, `helpers/fecha-tlaxcala.js:28`), `capas` (arreglo de `CAPAS_EXPLORAR = ['eventos', 'movimiento']`, default `[]`, `:10`), `origen` (`ORIGENES_EXPLORAR = ['menu', 'resumen', 'aviso']`, default `'menu'`, `:11`), y `expiraAt` (TTL de **60 días**, `:12,32,37`). **Sin `timestamps`**: no guarda hora de visita, IP ni user-agent (`:4-5`). Índice **único** `(usuario, dia)` (`:36`); TTL sobre `expiraAt` (`:37`).
- **Escritura** (`registrarUsoExplorar`, `helpers/uso-explorar.js:27-31`, llamado en `controllers/eventos.js:121-123`): `UsoExplorar.updateOne({ usuario, dia: diaTlaxcala(ahora) }, { $addToSet: { capas: 'eventos' }, $setOnInsert: { origen } }, { upsert: true, runValidators: true })`. Varias visitas el mismo día = **un** documento: `$addToSet` suma la capa sin duplicarla y `$setOnInsert` conserva el **primer** `origen` del día. `origen` se toma crudo de `req.query.origen` y solo se guarda si está en `ORIGENES_EXPLORAR`; si falta, es vacío, repetido (`?origen=aviso&origen=resumen` llega como arreglo) o desconocido → `'menu'` (`:27-29`; `routes/eventos.js:24`). No hay validación del query ni error para el cliente.
- **Cuándo se anota y cuándo no:** solo en la lista `GET /api/eventos`, después de que el middleware ya dejó pasar sesión, limiter, insignia y `validarCampos`, y **después de responder** (`responder` en `controllers/eventos.js:114-120`; `trasResponder`, `:121-123`, `helpers/tras-responder.js:16-22`). **No cuenta:** la ficha `GET /api/eventos/:id` (`eventosGet` es la única que llama a `registrarUsoExplorar`), `PUT`/`DELETE /api/eventos/:id/asistencia`, ni las peticiones rechazadas (`401`, `403`, `404`, `422`, `429`). Sí cuenta una lista servida desde la caché de 60 s (la anotación es incondicional por request, `controllers/eventos.js:104,121-123`). Si la escritura falla, `trasResponder` la registra en el log (`console.error`, `helpers/tras-responder.js:20`) y **la respuesta 200 no cambia** (test `test/integration/eventos-app.test.js:123-128`; invariantes `test/integration/uso-explorar-invariantes.test.js`).
- **Capa `movimiento`:** prevista en el modelo (`CAPAS_EXPLORAR`, `models/UsoExplorar.js:10`) y en `registrarUsoExplorar({ usuario, capa, origen, ahora })`; **todavía no hay endpoint que la escriba** (la usará la futura capa Movimiento con la misma función, según `AGENTS.md` → «Medición de uso (V4d, 2026-12-29)»).
- **Borrado de cuenta:** `UsoExplorar.deleteMany({ usuario })` en la transacción de baja (`controllers/usuarios.js:501`) y en el hard-delete del cron (`jobs/functions/cron-jobs-functions.js:249`); además de su TTL.
- **Reporte de totales** (`scripts/reporte-explorar.js`, 68 líneas): script **de solo lectura** (`mongoose.connect(..., { autoIndex: false, autoCreate: false })`, `:50`; no crea colecciones ni índices) que se corre en la **Console de App Platform** sin `--env-file` (`MONGODB_CONNECTION` se lee del entorno y se valida antes de conectar, `:43-46`), o en desarrollo con `node --env-file=.env.development scripts/reporte-explorar.js`. Opcional `--hasta=YYYY-MM-DD` (solo fechas válidas `<=` hoy, `:33-42`). Calcula `calcularReporteExplorar` (`helpers/uso-explorar.js:81-110`): **8 semanas** (`SEMANAS_REPORTE = 8`, `:18`, las que caben en los 60 días de retención) de 7 días de Tlaxcala seguidos, de la más reciente a la más antigua; imprime **solo totales**, nunca ids, correos ni nombres: `abrieron` (personas distintas que abrieron Explorar), `alcance` (solo en la semana que termina **hoy**, `:102`: cuentas activas elegibles `estatus: 1`, `email_validated: true`, `isDeleted ≠ true` que usaron su sesión o hicieron algo en la semana, y cuántas de ellas abrieron Explorar; además el subconjunto `fundadores`), `regresaron` (volvieron otro día dentro de los 7 siguientes a su primera visita de la semana; `regresoEnCurso` si aún faltan días), `voyAIr` (personas con un «Voy a ir» de esa semana; quitar la asistencia lo borra) y `origenes` (conteo de visitas-día por `menu`/`resumen`/`aviso`, `:103`). `alcance` **no se puede recuperar** para semanas pasadas (de una sesión solo se guarda su último uso): correr el script **cada semana y anotar la cifra** (plan `engineering/working/implementation-plans/2026-12-22-plan-explorar.md` §7/§8; primer corte previsto el jueves 21 de enero). El script no forma parte de la API ni de ningún endpoint.

### Formato global de errores (RFC 9457)

Todos los errores de la API siguen **RFC 9457 (Problem Details)** (`middlewares/error-handler.js`), con esta estructura (`errors/app-error.js:40-51`):

```json
{
  "type": "about:blank",
  "title": "Authentication Required",
  "status": 401,
  "detail": "No hay token en la petición",
  "instance": "/api/eventos",
  "code": "UNAUTHORIZED",
  "trace_id": "req_829a8f1b-be1"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `type` | string | Siempre `"about:blank"` |
| `title` | string | Título fijo por clase de error |
| `status` | number | Código HTTP |
| `detail` | string | Mensaje específico. **4xx se devuelve tal cual también en producción; 5xx fuera de `NODE_ENV=development` se sustituye por `"Ocurrió un error inesperado. Por favor, intente más tarde."`** (`middlewares/error-handler.js:36-45,115-125`) |
| `instance` | string | `req.originalUrl` |
| `code` | string | Código machine-readable (en MAYÚSCULAS en el código real) |
| `trace_id` | string | `req.traceId` (correlación) |
| `errors` | array | Solo en `422 VALIDATION_FAILED`: `[{ field, code, message }]` |
| `stack` | string | Solo con `NODE_ENV=development` |

**Clases de error involucradas en este dominio** (`errors/error-classes.js`):

| HTTP | Clase | `code` | `title` | `detail` default | Línea |
|---|---|---|---|---|---|
| 401 | `AuthenticationError` | `UNAUTHORIZED` | Authentication Required | "Se requieren credenciales de autenticación" (cada `throw` pasa un `detail` propio) | `:21-25` |
| 401 | `SessionRevokedError` | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." | `:59-63` |
| 403 | `ForbiddenError` | `FORBIDDEN` | Forbidden | "No tienes permiso para realizar esta acción" | `:66-70` |
| 403 | `AccountRestrictedError` | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `:78-82` |
| 403 | `InsigniaRequiredError` (añade `extras.insignia`) | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." | `:91-95` |
| 404 | `NotFoundError` | `NOT_FOUND` | Resource Not Found | "Recurso no encontrado" (aquí siempre "Evento no encontrado") | `:98-102` |
| 409 | `EventoCanceladoError` | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `:208-212` |
| 409 | `EventoTerminadoError` | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `:215-219` |
| 422 | `ValidationError` | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" | `:243-251` |
| 500 | `InternalError` | `INTERNAL_ERROR` | Internal Server Error | "Error interno del servidor" (fuera de development, genérico) | `:267-271` |

**Errores comunes de la sesión de usuario** (los emite `verificarTokenSesion`, `middlewares/validar-jwt-cookies-sesion.js`, antes de cualquier controlador; ver README § Errores comunes de la sesión de usuario):

| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" | `middlewares/validar-jwt-cookies-sesion.js:60` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido" | `:34` |
| 401 | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." | `:38,46` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido - usuario no existe" | `helpers/estado-cuenta-sesion.js:20` (vía `:48-49`) |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" (`estatus: 0` o `email_validated: false`) | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" (`estatus` 2 o 3; no se borra la sesión) | `helpers/estado-cuenta-sesion.js:26` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión expirada - inicia sesión nuevamente" (`tokenVersion` distinto) | `middlewares/validar-jwt-cookies-sesion.js:52` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD en el middleware | `middlewares/validar-jwt-cookies-sesion.js:67-68` → `middlewares/error-handler.js:115-125` |

**Insignia (en prueba con Usuarios Fundadores, D5).** Las 4 rutas montan `requiereInsignia('fundador')` **después** de `verificarTokenSesion` (`routes/eventos.js:19-20`). El middleware (`middlewares/requiere-insignia.js:31-50`) consulta `Usuario.exists({ _id: req.usuario, 'insignias.tipo': 'fundador' })` en **cada request** (sin caché) y:
- sin la insignia → `403 INSIGNIA_REQUIRED` `title: "Forbidden"`, `detail: "Esta función está disponible por ahora solo para Usuarios Fundadores."`, con `insignia: "fundador"` en el cuerpo (`:47`; clase `errors/error-classes.js:91-95`);
- un fallo de BD consultando la insignia → `500 INTERNAL_ERROR` (nunca `403`, `:44-46`);
- si se invocara sin `req.usuario` (mal cableado) → `500 INTERNAL_ERROR` con el mensaje `"requiereInsignia requiere verificarTokenSesion antes"` (`:37-40`).

`INSIGNIA_REQUIRED` **no es un error de sesión**: la app debe mostrar «función aún no disponible» y **no** cerrar sesión ni refrescar. Cuando la función se abra a todos, el middleware se quita de las rutas (`routes/eventos.js:3`).

### Rate limiting del dominio

| Limiter | Archivo:línea | Ventana | Máximo | Clave | Código | `detail` del 429 |
|---|---|---|---|---|---|---|
| `floodLecturaIpLimiter` | `middlewares/rate-limiter.js:270-279` | 15 min | 3000 (env `FLOOD_LECTURA_IP_MAX`) | IP real | `FLOOD_BLOCKED` | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" |
| `floodEscrituraIpLimiter` | `middlewares/rate-limiter.js:282-291` | 15 min | 600 (env `FLOOD_ESCRITURA_IP_MAX`) | IP real | `FLOOD_BLOCKED` | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" |
| `eventosLecturaUsuarioLimiter` | `middlewares/rate-limiter.js:409-414` | 15 min | **100** | usuario (`req.usuario`, fallback IP real; `helpers/clave-limite.js:22-47`) | `READ_BLOCKED` | "Demasiadas solicitudes, intenta de nuevo más tarde" |
| `eventosEscrituraUsuarioLimiter` | `middlewares/rate-limiter.js:417-422` | 15 min | **30** | usuario (fallback IP real) | **`EVENTO_BLOCKED`** | "Demasiados cambios en tus eventos, intenta de nuevo más tarde" |

- Lectura (`GET /`, `GET /:id`): `floodLecturaIpLimiter` → `verificarTokenSesion` → `eventosLecturaUsuarioLimiter` → `requiereInsignia('fundador')` (`routes/eventos.js:19`).
- Escritura (`PUT`/`DELETE /:id/asistencia`): `floodEscrituraIpLimiter` → `verificarTokenSesion` → `eventosEscrituraUsuarioLimiter` → `requiereInsignia('fundador')` (`:20`). **Mismo cubo** para `PUT` y `DELETE`: «Voy a ir» y quitarlo comparten los 30/15 min por persona.
- Lectura y escritura del mismo usuario tienen cubos independientes (`test/eventos-rutas-rate-limiter.test.js:181-207`).
- Las 4 rutas usan un solo cubo por IP y el limiter por usuario va detrás de la sesión (`test/eventos-rutas-rate-limiter.test.js:66-87`).
- El 429 de los limiters **no trae `retry_after`** en el cuerpo; leer las cabeceras `Retry-After` y `RateLimit-*` (expuestas por CORS). `title: "Rate Limit Exceeded"`.

---

## [GET] /api/eventos

**Descripción:** Lista los eventos **aprobados** que caen en el rango pedido (`hoy`, `fin` o `30d`), ordenados por `inicio`, con los campos públicos y la parte personal del usuario (`voyAIr`, `recordatorioAt`).
**Archivo de ruta:** `routes/eventos.js:25-28`
**Controlador:** `controllers/eventos.js` — `eventosGet` (`:101-127`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`, sesión de usuario).
- Cadena de middlewares (en orden): `floodLecturaIpLimiter` → `verificarTokenSesion` → `eventosLecturaUsuarioLimiter` → `requiereInsignia('fundador')` → `query('cuando')` → `validarCampos` → `eventosGet` (`routes/eventos.js:19,25-28`).
- Insignia: `fundador` (en prueba con Usuarios Fundadores, D5).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `cuando` | string | No (default `fin` en el controlador, `controllers/eventos.js:104`) | `query('cuando', 'cuando debe ser uno de: hoy, fin, 30d').optional().custom((v) => ['hoy','fin','30d'].includes(v))` (`routes/eventos.js:26`; `CUANDO_EVENTOS`, `helpers/rango-eventos.js:9`). `optional()` sin opciones: solo omite `undefined`; `cuando=` (vacío), un valor fuera del enum o el parámetro repetido (`?cuando=hoy&cuando=fin`, llega arreglo) → `422 VALIDATION_FAILED` con `field: "cuando"`, `code: "field"` (test `test/integration/eventos-app.test.js:166-171`) |
| query | `origen` | string | No | **No se valida** (`routes/eventos.js:24,26-28`; test `:170`). Desde V4d se **registra** en `UsoExplorar` (`helpers/uso-explorar.js:27-31`, ver «Medición de uso (V4d)»): solo se aceptan `menu`, `resumen` o `aviso`; ausente, vacío, repetido (`?origen=aviso&origen=resumen` llega arreglo) o desconocido cuenta como `menu`. Si hay varias visitas el mismo día, queda el **primero**. **No cambia la respuesta.** El enlace del resumen semanal (V4c) usa `/explorar?cuando=fin&origen=resumen` (el aviso `resumen_semanal` no es de este endpoint; ver [notificaciones.md](notificaciones.md#resumen-semanal-este-fin-en-tlaxcala-v4c-2026-12-29)) |

**Rangos** (`rangoEventos`, `helpers/rango-eventos.js:21-30`; siempre en hora de Tlaxcala y con `desde` nunca anterior a `ahora`):
- `hoy`: `desde = ahora`, `hasta = medianoche de Tlaxcala` del día actual (fin del día).
- `fin` (default): `desde = max(ahora, viernes 18:00)`, `hasta = domingo 24:00` del **fin de semana actual o el próximo**. Cálculo: si hoy es domingo, el viernes es el de hace 2 días (el fin de semana en curso termina hoy); si no, el próximo viernes (`semana === 0 ? -2 : 5 - semana`). Entran eventos que tocan el rango aunque empiecen antes o terminen después.
- `30d`: `desde = ahora`, `hasta = medianoche de hoy + 29 días` (hoy + 29 días, inclusive hoy).
- La consulta filtra `revision: 'aprobado'`, `inicio < hasta` y `fin > desde`, y además `inicio > desde - 24h` como cota inferior del índice (ningún evento dura más de 24 h; `controllers/eventos.js:58-63`). Entran eventos en curso; los terminados (`fin <= ahora`) no salen.

**Comportamiento** (`controllers/eventos.js:101-127`):
1. `listaComun.obtener(`${cuando}:${diaTlaxcala(ahora)}`)` (`:104`): parte común en caché 60 s (`:71`), un registro por clave `cuando:día`, con vuelo único (peticiones simultáneas comparten una sola consulta, `helpers/cache-vuelo-unico.js:13-28`). Un fallo no se queda en caché (`:23-26`). A medianoche de Tlaxcala cambia el día y la clave, así que no se sirve la lista del día anterior (test `:202-217`).
2. Se filtra `e.fin > ahora` sobre lo cacheado (`:106`): un evento que terminó mientras estaba en caché deja de salir.
3. Se consultan las asistencias del usuario para los ids resultantes (`:107-109`); si hay alguna, se consultan aparte los que están `estado: 'cancelado'` en BD (`Evento.distinct`, `:111-113`) para no prometer recordatorios de eventos recién cancelados.
4. `responder(res, { data })` sin `msg` (`:114-120`). `data` es un arreglo ordenado por `inicio` (`inicio: 1, _id: 1`), máximo **200** eventos (`MAX_EVENTOS = 200`, `:22,63`), `[]` si no hay.
5. **Medición (V4d):** después de responder, `await trasResponder('uso de Explorar', () => registrarUsoExplorar({ usuario: req.usuario, capa: 'eventos', origen: req.query.origen, ahora }))` (`:121-123`; `helpers/tras-responder.js:16-22`). Anota la visita en `UsoExplorar` (un documento por persona y día de Tlaxcala; `origen` de la primera visita; ver «Medición de uso (V4d)»). Es best-effort: si falla, solo se registra en el log del servidor (`helpers/tras-responder.js:20`) y la respuesta ya enviada no cambia; el error no se filtra al cliente.

> **Nota sobre la caché y la cancelación:** el `estado` y el `aviso` devueltos salen de la parte común cacheada (pueden ir con retraso de hasta 60 s); la corrección de `cancelado` se usa **solo** para anular `recordatorioAt` (`datosDePersona` con el `estado` corregido, `:114-119`; test `:218-228`). La ficha (`GET /:id`) no tiene ese retraso. `voyAIr` y `recordatorioAt` siempre son frescos y por persona (test `:184-195`). La anotación de uso ocurre **aunque la lista salga de la caché**.

### Ejemplo de request
```http
GET /api/eventos?cuando=fin
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responder`, sin `msg`): `data` = arreglo de eventos con los campos de la lista cerrada + `voyAIr` + `recordatorioAt`:
```json
{
  "success": true,
  "data": [
    {
      "id": "65f1c2a3b4d5e6f7a8b9c0d1",
      "titulo": "Feria del pan",
      "inicio": "2027-02-07T01:00:00.000Z",
      "fin": "2027-02-07T05:30:00.000Z",
      "finEstimado": false,
      "serie": "65f1c2a3b4d5e6f7a8b9c0aa",
      "lugar": "Explanada municipal",
      "localidad": {
        "municipio": "65f1c2a3b4d5e6f7a8b9c001",
        "municipioNombre": "Tlaxcala",
        "clave": "0001",
        "nombre": "Tlaxcala de Xicohténcatl",
        "asentamiento": "Tlacomulco"
      },
      "coordenadas": [-98.25, 19.35],
      "costo": "$80",
      "cartel": "TlaxApp/carteles-eventos/65f1c2a3b4d5e6f7a8b9c0d1/9f8e7d6c-5b4a-4321-9876-0fedcba98765",
      "estado": "programado",
      "aviso": null,
      "publicador": { "tipo": "tlaxapp", "nombre": "TlaxApp" },
      "asistentes": null,
      "voyAIr": true,
      "recordatorioAt": "2027-02-06T15:00:00.000Z"
    }
  ]
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `finEstimado` (V2c): `false` en el ejemplo (el evento tiene hora de fin real). Con `finEstimado: true`, `fin` es `inicio + 4 h` y **no se muestra**; la app decide así si el fin es real o estimado (`test/integration/eventos-app.test.js:402-426`).
- `localidad.asentamiento` (2026-12-31): nombre del barrio o colonia, o `null`; en el ejemplo, `"Tlacomulco"`. Solo el nombre (nunca id, geometría ni origen).
- `asistentes: null` cuando hay 4 o menos personas que tocaron «Voy a ir»; con 5 o más devuelve el número real (`test/integration/eventos-app.test.js:176-183`).
- Un evento cancelado **sigue apareciendo** en la lista mientras no haya terminado, con `estado: "cancelado"` y `aviso` (mientras `fin > ahora`; test `:145-155`).
- `recordatorioAt` es siempre `null` en cancelados, si ya se recordó, si la hora de recordar pasó o si el evento es inminente sin tiempo de aviso (test `:279-293,356-368`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "cuando", code: "field", message: "cuando debe ser uno de: hoy, fin, 30d" }` (incluye `cuando=` vacío y repetido) | `routes/eventos.js:26-27` → `middlewares/validar-campos.js:28` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" / "Token no válido - usuario no existe" / "Sesión expirada - inicia sesión nuevamente" | `middlewares/validar-jwt-cookies-sesion.js:60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 401 | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." | `middlewares/validar-jwt-cookies-sesion.js:38,46` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:19`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:273-278` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:409-414` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (el `catch` pasa a `next`, `controllers/eventos.js:124-126`) o fallo consultando la insignia. **Un fallo al anotar la visita NO produce error**: va en `trasResponder` después de responder (`:121-123`) | `middlewares/error-handler.js:115-125` (`test/integration/eventos-app.test.js:441-450`) |

### Notas para el Frontend
- Encabezados: `Cookie: accessToken=…` (cookies `httpOnly`, `secure`, `sameSite: none`), `credentials: 'include'`. `GET` no pasa por CSRF; sí por CORS.
- `cuando` por defecto es `fin`; mandar explícitamente `hoy` o `30d` según la pestaña/filtro. No mandar `cuando=` vacío (422).
- La lista puede venir con hasta 60 s de retraso en `estado`/`aviso` (caché común); `voyAIr` y `recordatorioAt` siempre son frescos. Tras tocar «Voy a ir» o quitar, la app puede actualizar localmente `voyAIr`/`recordatorioAt` con la respuesta de la asistencia; no hace falta vaciar caché.
- **`origen` (V4d)**: es opcional y solo sirve para medir; se puede enviar `menu` (desde el menú), `resumen` (desde el aviso del resumen semanal V4c) o `aviso` (desde un aviso). Cualquier otro valor (o ninguno) cuenta como `menu` sin error. **No condiciona la respuesta ni la UI**; si el usuario abre Explorar varias veces el mismo día, el backend guarda el primero. Enviarlo bien ayuda a leer los totales del reporte; no se devuelve nada al respecto.
- **Privacidad de la medición**: la visita se registra solo con persona, día (`YYYY-MM-DD` de Tlaxcala), capa (`eventos`) y origen; retención de 60 días; sin IP, user-agent ni hora exacta; se borra con la cuenta. No viaja en ninguna respuesta. La política de privacidad de la app debe mencionar este registro de uso (pendiente, PR2 del code review de V4d).
- **Qué cuenta**: solo abrir la lista (`GET /api/eventos`, aunque venga de la caché de 60 s). Abrir la ficha (`GET /:id`) o tocar/quitar «Voy a ir» **no** cuenta.
- **`finEstimado` (V2c)**: si es `true`, el evento no anunció hora de fin; **no mostrar `fin`** ni «Hasta las…» (en curso, «Ya empezó») ni `DTEND` en el `.ics`. `fin` sigue viniendo y sirve para saber si ya terminó (`fin > ahora`), pero a las 4 h el evento se da por terminado (sale de la lista y `PUT /:id/asistencia` da `409 EVENTO_TERMINADO`).
- **`localidad.asentamiento` (2026-12-31):** si viene, mostrarlo antes de la localidad: «Mariano Matamoros, Huamantla». Nunca repite el nombre de la localidad (el backend lo anula si coincide sin acentos ni mayúsculas). El asentamiento lo elige el panel; la app solo lo muestra.
- **Mapa:** agrupar por `municipio`, `clave` **y `asentamiento`** (spec app §2). Solo por localidad, un evento en Mariano Matamoros y otro en el centro de Huamantla compartirían un punto; sin asentamiento (`null`), agrupar por localidad como antes.
- `coordenadas` puede ser `null` si ni el evento, ni su asentamiento, ni su localidad tienen punto; si quieres mostrar el marcador, cae a `null` sin error. Orden de caída: punto del evento → `location` del asentamiento → `location` de la localidad.
- Sin resultado: `200` con `data: []`.
- `403 INSIGNIA_REQUIRED`: mostrar «aún no disponible» y **no** cerrar sesión ni refrescar. `401 SESSION_REVOKED`: no refrescar; ir al login. `401 UNAUTHORIZED`: intentar `/api/auth/refresh` una vez.

---

## [GET] /api/eventos/:id

**Descripción:** Ficha completa de un evento aprobado: lo mismo que un elemento de la lista más `descripcion` y `otrosDias` (demás días vivos de su serie). Sin caché. Un evento terminado también se abre (un enlace viejo debe funcionar).
**Archivo de ruta:** `routes/eventos.js:29`
**Controlador:** `controllers/eventos.js` — `eventoGet` (`:130-152`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena: `floodLecturaIpLimiter` → `verificarTokenSesion` → `eventosLecturaUsuarioLimiter` → `requiereInsignia('fundador')` → `param('id').isMongoId()` → `validarCampos` → `eventoGet` (`routes/eventos.js:19,21,29`).
- Insignia: `fundador` (D5).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El id del evento debe ser válido').isMongoId()` (`routes/eventos.js:21`) |

### Ejemplo de request
```http
GET /api/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`controllers/eventos.js:141-148`, sin `msg`): campos de la lista cerrada + `voyAIr` + `recordatorioAt` + `descripcion` + `otrosDias`:
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "inicio": "2027-02-07T01:00:00.000Z",
    "fin": "2027-02-07T05:30:00.000Z",
    "finEstimado": false,
    "serie": "65f1c2a3b4d5e6f7a8b9c0aa",
    "lugar": "Explanada municipal",
    "localidad": {
      "municipio": "65f1c2a3b4d5e6f7a8b9c001",
      "municipioNombre": "Tlaxcala",
      "clave": "0001",
      "nombre": "Tlaxcala de Xicohténcatl",
      "asentamiento": null
    },
    "coordenadas": [-98.25, 19.35],
    "costo": "$80",
    "cartel": "TlaxApp/carteles-eventos/65f1c2a3b4d5e6f7a8b9c0d1/9f8e7d6c-5b4a-4321-9876-0fedcba98765",
    "estado": "programado",
    "aviso": null,
    "publicador": { "tipo": "tlaxapp", "nombre": "TlaxApp" },
    "asistentes": 12,
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "otrosDias": [
      { "id": "65f1c2a3b4d5e6f7a8b9c0d2", "inicio": "2027-02-08T01:00:00.000Z", "estado": "programado" },
      { "id": "65f1c2a3b4d5e6f7a8b9c0d3", "inicio": "2027-02-09T01:00:00.000Z", "estado": "cancelado" }
    ],
    "voyAIr": false,
    "recordatorioAt": null
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

**Comportamiento exacto** (`controllers/eventos.js:130-152`):
- `buscarAprobado(req.params.id)` (`:81-85`): busca `{ _id, revision: 'aprobado' }` en BD sin caché. Si no existe o no está aprobado → `404 NOT_FOUND` "Evento no encontrado" (`:83`). Un borrador/pendiente/rechazado → mismo `404` (no revela su existencia).
- `descripcion`: string (puede ser `''` y multilínea).
- `otrosDias`: los demás días de la misma `serie` con `revision: 'aprobado'` y `fin > ahora`, ordenados por `inicio`, proyección `{ id, inicio, estado }` (`:136-139,145`). No incluye borradores ni terminados, pero **sí** un día cancelado con `fin > ahora` (con `estado: 'cancelado'`; test `:297-309`). `[]` si el evento no tiene serie.
- `voyAIr`/`recordatorioAt` según la asistencia del usuario (`datosDePersona`, `:76-79,135,146`).
- Los cambios se ven al momento (sin caché; test `:312-318`).
- Un evento terminado (`fin <= ahora`) se abre igual (test `:319-324`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El id del evento debe ser válido" }` | `routes/eventos.js:21,29` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" (inexistente o no aprobado) | `controllers/eventos.js:83` (vía `:132`) |
| 401 | `UNAUTHORIZED` / `SESSION_REVOKED` | Authentication Required | Filas comunes de sesión de usuario | `middlewares/validar-jwt-cookies-sesion.js:38,46,60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:19`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:273-278` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:409-414` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (`controllers/eventos.js:149-151`) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Mismo cubo de lectura que `GET /api/eventos` (`eventosLecturaUsuarioLimiter`, 100/15 min por usuario).
- **La ficha no cuenta en la medición de uso (V4d)**: solo `GET /api/eventos` registra la visita (`controllers/eventos.js:121-123`); abrir esta ficha no anota nada en `UsoExplorar`.
- `otrosDias` sirve para la navegación de una serie/feria: enlazar cada `id` a su propia ficha. Incluye días cancelados marcados con `estado: "cancelado"`; no incluye borradores ni terminados. **No trae `finEstimado`** (sigue `{ id, inicio, estado }`, `controllers/eventos.js:145`): para saber si otro día es estimado, abrir su ficha.
- **`finEstimado` (V2c)**: mismo criterio que en la lista — si es `true`, no mostrar `fin` ni poner `DTEND` en el `.ics`; el `fin` recibido es `inicio + 4 h`.
- `descripcion` no está en la lista: solo en la ficha.
- Como no hay caché, tras un aviso de cambio (`evento_cambio`, V4) esta ficha muestra el dato nuevo al instante.

---

## [PUT] /api/eventos/:id/asistencia

**Descripción:** «Voy a ir»: crea la asistencia del usuario a un evento aprobado. **Idempotente** (repetir no cambia nada, ni el recordatorio). No exige body. No envía una notificación en el momento: guarda `recordarAt`, `versionAvisada` e `inicioEvento`; los avisos llegan después (`evento_recordatorio` y `evento_cambio`, y el correo de V4b, ver «Avisos de eventos (V4 + V4b)»).
**Archivo de ruta:** `routes/eventos.js:30`
**Controlador:** `controllers/eventos.js` — `asistenciaPut` (`:155-183`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `eventosEscrituraUsuarioLimiter` → `requiereInsignia('fundador')` → `param('id').isMongoId()` → `validarCampos` → `asistenciaPut` (`routes/eventos.js:20-21,30`).
- Insignia: `fundador` (D5). Rate limiter por usuario: `eventosEscrituraUsuarioLimiter` (30/15 min; compartido con `DELETE /:id/asistencia`), código `EVENTO_BLOCKED`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El id del evento debe ser válido').isMongoId()` (`routes/eventos.js:21`) |

Sin body.

### Ejemplo de request
```http
PUT /api/eventos/65f1c2a3b4d5e6f7a8b9c0d1/asistencia
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responderAsistencia`, `controllers/eventos.js:87-96`, sin `msg`):
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "voyAIr": true,
    "recordatorioAt": "2027-02-06T15:00:00.000Z",
    "asistentes": 6
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

(Ojo: el `id` de `data` es el del evento, no el de la asistencia; `asistentes` es `null` si hay menos de 5.)

**Comportamiento exacto** (`controllers/eventos.js:155-183`):
1. `buscarAprobado(id)` (`:157`): `404 NOT_FOUND` "Evento no encontrado" si no existe o no está aprobado.
2. Si `evento.estado === 'cancelado'` → `409 EVENTO_CANCELADO` (`:158`; `detail: "El evento está cancelado"`).
3. Si `evento.fin <= ahora` → `409 EVENTO_TERMINADO` (`:159`; `detail: "El evento ya terminó"`). No crea nada.
4. Si ya existe la asistencia (`findOne({ evento, usuario })`, `:162`), no cambia nada (ni `recordarAt` ni `versionAvisada`), devuelve la actual (`:179`).
5. Si no existe, crea `AsistenciaEvento` (`:165-172`) con:
   - `inicioEvento = evento.inicio` (`:167`; el `inicio` con el que se calculó el recordatorio; default `null` en el esquema, sin backfill);
   - `recordarAt = calcularRecordatorio(evento.inicio.getTime())` (`helpers/recordatorio-evento.js:23-31`), que puede ser `null` si ya no da tiempo;
   - `versionAvisada = evento.version` (la versión leída; si el evento cambia justo ahora, V4 le avisa, `:169-170`);
   - `expiraAt = expiracionAsistencia(evento.fin)` = `fin + 90 días` (`models/AsistenciaEvento.js:15`).
6. Si dos toques simultáneos chocan en el índice único `(evento, usuario)`, el `E11000` se trata como éxito: se relee la asistencia ganadora y se responde `200` (`:174-177`; test `:350-355,388-417`).
7. Respuesta vía `responderAsistencia` (`:87-96`): `datosDePersona(evento, asistencia)` calcula `voyAIr: true` y `recordatorioAt` solo si `recordarAt > ahora && !recordadoAt && estado !== 'cancelado'`; `asistentes` cuenta con `contarAsistentes` y aplica `asistentesVisibles` (umbral 5).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El id del evento debe ser válido" }` | `routes/eventos.js:21,30` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" (inexistente o no aprobado) | `controllers/eventos.js:83` (vía `:157`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `controllers/eventos.js:158` (clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `controllers/eventos.js:159` (clase `errors/error-classes.js:215-219`) |
| 401 | `UNAUTHORIZED` / `SESSION_REVOKED` | Authentication Required | Filas comunes de sesión de usuario | `middlewares/validar-jwt-cookies-sesion.js:38,46,60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:20`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:285-289` |
| 429 | `EVENTO_BLOCKED` | Rate Limit Exceeded | "Demasiados cambios en tus eventos, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:417-422` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD u otro no controlado (`controllers/eventos.js:180-182`) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Es un **PUT idempotente**: sirve tanto para «confirmar asistencia» como para reintentar; no alterna (para quitar está `DELETE /:id/asistencia`).
- `recordatorioAt` puede ser `null` incluso en un evento futuro (si el evento es inminente y ya no da tiempo). **Null es válido**: no mostrar «te recordaremos» si viene `null`.
- El mismo cubo de `eventosEscrituraUsuarioLimiter` (30/15 min) se comparte con `DELETE /:id/asistencia`; con 30 cambios → `429 EVENTO_BLOCKED`.
- Un evento terminado o cancelado no admite «Voy a ir» (`409`); la UI debe ocultar el botón (o usar `estado` y `fin <= ahora`).
- Este endpoint **no manda una notificación al momento**: guarda `recordarAt`, `versionAvisada` e `inicioEvento`. Los avisos llegan después, cuando toca `recordarAt` (`evento_recordatorio`) o cuando el panel edita/cancela el evento (`evento_cambio`). `evento_recordatorio` solo in-app + push, silenciable con `push.evento_recordatorio` (default `true`); `evento_cambio` **no es silenciable** y, desde V4b, al cancelar (siempre) o al cambiar a menos de 24 h (sin contar solo `fin`) manda además un **correo** (botón a `/explorar/evento/<id>`, sin enlace de baja, no mira `correo.sistema`). Ambos avisos in-app llegan con `enlace: "/explorar/evento/<id>"` y sin `referencia` en `GET /api/notificaciones` (navegar con `enlace`). Ver [notificaciones.md](notificaciones.md) y `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` §6.

---

## [DELETE] /api/eventos/:id/asistencia

**Descripción:** Quita «Voy a ir» del usuario en un evento aprobado. **Idempotente** (si no había asistencia, no falla). Se permite incluso en eventos cancelados o terminados. Sin body.
**Archivo de ruta:** `routes/eventos.js:31`
**Controlador:** `controllers/eventos.js` — `asistenciaDelete` (`:186-194`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `eventosEscrituraUsuarioLimiter` → `requiereInsignia('fundador')` → `param('id').isMongoId()` → `validarCampos` → `asistenciaDelete` (`routes/eventos.js:20-21,31`).
- Insignia: `fundador` (D5). Mismo limiter por usuario que `PUT /:id/asistencia` (`EVENTO_BLOCKED`, mismo cubo).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El id del evento debe ser válido').isMongoId()` (`routes/eventos.js:21`) |

Sin body.

### Ejemplo de request
```http
DELETE /api/eventos/65f1c2a3b4d5e6f7a8b9c0d1/asistencia
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responderAsistencia`, `controllers/eventos.js:87-96`, sin `msg`):
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "voyAIr": false,
    "recordatorioAt": null,
    "asistentes": 5
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

**Comportamiento exacto** (`controllers/eventos.js:186-194`):
1. `buscarAprobado(id)` (`:190`): `404 NOT_FOUND` "Evento no encontrado" si no existe o no está aprobado (un borrador también da 404). No comprueba `estado` ni `fin`: se permite quitar la asistencia en un evento cancelado o terminado (test `:376-387,418-431`).
2. `AsistenciaEvento.deleteOne({ evento, usuario })` (`:188`): borra solo la del usuario de la sesión; si no existía, no falla (idempotente).
3. `responderAsistencia(res, evento, null)` (`:189`) → `voyAIr: false`, `recordatorioAt: null`, `asistentes` real o `null` si < 5 (ya descontado). Como se borra el documento, se cancelan también los avisos y el correo futuros (incluido un `correoAviso` pendiente).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El id del evento debe ser válido" }` | `routes/eventos.js:21,31` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" (inexistente o no aprobado) | `controllers/eventos.js:83` (vía `:188`) |
| 401 | `UNAUTHORIZED` / `SESSION_REVOKED` | Authentication Required | Filas comunes de sesión de usuario | `middlewares/validar-jwt-cookies-sesion.js:38,46,60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:20`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:285-289` |
| 429 | `EVENTO_BLOCKED` | Rate Limit Exceeded | "Demasiados cambios en tus eventos, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:417-422` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (`controllers/eventos.js:191-193`; test `test/integration/eventos-app.test.js:451-459`) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Se puede llamar repetidamente sin error (`200` las veces que sea) y en un evento que ya terminó o se canceló (útil para que el usuario salga de la lista de asistentes).
- Mismo cubo `eventosEscrituraUsuarioLimiter` que el `PUT`: 30 cambios (altas + bajas) por 15 min.
- La respuesta trae el `asistentes` actualizado para refrescar el contador local.
- Este endpoint **no dispara notificaciones ni correos** al momento. Al borrar la asistencia, la persona deja de recibir avisos futuros de ese evento (`evento_recordatorio`, `evento_cambio` y el correo de cancelación/cambio de V4b): es la única forma de no recibir `evento_cambio` ni su correo, que no son silenciables y no tienen enlace de baja.
