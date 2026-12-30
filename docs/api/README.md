# Documentación de Endpoints — TlaxApp API

**Generado:** 2026-12-04 18:35:39 (última revisión: 2026-12-29)
**Total de endpoints documentados:** 116 (red social: 71 · panel de administración: 45)
**Archivos de rutas explorados:**
- Red social (`routes/`): `bienvenida.js`, `auth.js`, `usuarios.js`, `uploads.js`, `posteos.js`, `likes.js`, `followers.js`, `favoritos.js`, `municipios.js`, `ubicacion.js`, `notificaciones.js`, `comentarios.js`, `reportes.js`, `soporte.js`, `eventos.js`, `earlyaccess.js`
- Panel (`admin/routes/`): `index.js`, `moderacion.js`, `influencers.js`, `campanas.js`, `eventos.js`
- Montaje: `models/server.js` (prefijos en `:23-60`; los `app.use` de las rutas en `:136-154`; `eventos` en `:150`; `admin` en `:152`; `notificaciones` en `:145`)
- Controladores, middlewares, helpers, errores, modelos, limiters y crons leídos (ver citas en cada archivo de dominio).

**Endpoints no verificables completamente:**
- Ejecución real de todos los flujos: no se levantó el servidor (requiere MongoDB, Cloudinary, SMTP y variables de entorno). Todos los ejemplos son **construidos a partir del esquema** y están etiquetados como tales.
- Comportamiento de Cloudinary (respuestas de subida/borrado) y de Web Push (códigos 404/410 de proveedores externos, entrega real, `icon`/`badge` en iOS) → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Valores reales de variables de entorno (`ACCESS_TOKEN_EXPIRY`, `JWT_SEED`, `NODE_ENV`, `ADMIN_FRONTEND_URL`, `CSRF_ALLOWED_ORIGINS`, `FLOOD_LECTURA_IP_MAX`, `FLOOD_ESCRITURA_IP_MAX`, `POLLING_IP_MAX`, `NOTIF_*`) → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Comportamiento de la cookie de atribución entre dominios (SameSite=Lax) → **[REQUIERE VERIFICACIÓN MANUAL]**.

> **Alcance de esta corrida.** Esta documentación reemplaza la corrida parcial de las 13:36 (`2026-10-27_13-36-09_documentacion-endpoints.md`, que solo documentaba `DELETE /api/v1/admin/influencers/:id`). Ese archivo se **eliminó** al quedar superado por este conjunto (README + dominios).
>
> **Revisión 2026-10-27 (corrección de auth).** Se auditó el sistema de sesiones contra el código y se aplicaron tres cambios: (a) `ACCESS_TOKEN_EXPIRY` pasa a tener default `1h` en código; (b) el `maxAge` de todas las cookies de sesión se deriva del `exp` del JWT (`helpers/vigencia-cookie.js`), de modo que token y cookie no pueden desincronizarse, tampoco en el panel; (c) el icono de Web Push de comentarios ya no cae en un path relativo. Las filas de la tabla de autenticación, los hallazgos H22–H24, I1 e I4 y el archivo `comentarios.md` reflejan el estado nuevo. Los riesgos H22–H24 se **documentan sin corregir** por decisión explícita.
>
> **Delta frente al inventario base** (`docs/api/inventario-endpoints.json`, 80 entradas): se contrastaron método y ruta de los 80 endpoints contra el código. **Sin diferencias de método ni de ruta** (80/80). No se volvió a diffear cada campo del JSON; donde el JSON difiere del código en detalle, se indica en el archivo de dominio correspondiente (por ejemplo, `GET /api/health` devuelve más campos que los listados en el JSON).
>
> **Revisión 2026-11-10 (sync Postman).** Delta de 7 endpoints modificados (0 nuevos, 0 eliminados), documentado en detalle en `2026-11-10_12-12-40_documentacion-endpoints.md` y aplicado a `auth.md` y `bienvenida.md`: (1) capa IP anti-evasión `flujoTokenIpLimiter` (15 min/60, `FLOOD_BLOCKED`, instancia compartida) delante de los limiters con token en `verificar-correo`, `reenviar-correo`, `reenviar-correo-restablecer-password`, `validar-token-reset-password` y `reestablecer-password` (H1); (2) capa IP dedicada `recuperacionSolicitudIpLimiter` (15 min/10) en `password-olvidado` (H2); (3) tokens de enlace vencidos/inválidos ahora responden **401** `TOKEN_EXPIRED`/`UNAUTHORIZED` en lugar de 500 (H6, `helpers/validar-jwt.js`); (4) `password-olvidado` devuelve siempre `data.token` (opaco 64-hex, sesión 60 min) y `reenviar-correo-restablecer-password` recibe ese token opaco (`^[a-f0-9]{64}$`), no un JWT (O1); un reset exitoso limpia la sesión; (5) `GET /api/health`: limiter real `healthLimiter` (1 min/60, `HEALTH_BLOCKED`) y respuesta mínima `{ "status": "ok" | "degraded" }` con 200/503 (la respuesta extensa con `pid`/`memory` ya no existe y su hallazgo queda obsoleto).
>
> **Revisión 2026-11-10 (cierre de hallazgo).** El hallazgo **H2** (_toggle de comentarios con strings_) quedó **resuelto**: `routes/comentarios.js:59` ahora valida con `isBoolean({ strict: true })`, de modo que solo un booleano JSON real llega al controlador; strings y números se rechazan con 422 `VALIDATION_FAILED`. Verificado en ejecución con la cadena exacta de la ruta (`express-validator` 7.3.2 + `validator` 13.15.35). `comentarios.md` actualizado.
>
> **Revisión 2026-11-12 (step-up de contraseña, E1b/E1c).** Delta de 1 endpoint nuevo y 1 modificado, aplicado a `usuarios.md` (detalle con citas `archivo:línea` en `2026-11-12_21-28-49_documentacion-endpoints.md`): (1) **nuevo** `PUT /api/usuarios/password` (commit `66dea8b`): cambio de contraseña autenticado que exige `passwordActual`, valida `passwordNueva` con las reglas del registro (8–128 + complejidad), rechaza una nueva igual a la actual con 422 `SAME_AS_CURRENT`, y en una transacción MongoDB guarda el hash y borra las demás sesiones (`UserToken.deleteMany` con `token: { $ne: hash(refreshToken) }`), respondiendo `data.sesionesCerradas`; limiter nuevo `passwordUsuarioLimiter` (15 min/5, clave usuario, `PASSWORD_BLOCKED`, `middlewares/rate-limiter.js:354-359`); (2) `DELETE /api/usuarios/delete` (commit `138afe1`): ahora exige `passwordActual` (401 `INVALID_CURRENT_PASSWORD` si no coincide) y borra todas las filas `UserToken` del usuario dentro de la transacción (antes quedaban huérfanas hasta el TTL); comparte el cubo de `passwordUsuarioLimiter` con el cambio de contraseña. La sesión actual sobrevive en ambos endpoints. Además se re-baselizaron las citas de línea de `usuarios.md` (el route file se corrió por la inserción de la ruta nueva) y se corrigió la referencia de montaje (`models/server.js:125`). Los hallazgos **H13** y **H14** quedan anotados como mitigados parcialmente: el flujo recomendado exige contraseña, pero `PUT /api/usuarios/update` sigue aceptando `password` sin verificar la actual. Nota para el frontend: un 401 `INVALID_CURRENT_PASSWORD` **no** debe disparar el refresh. `docs/api/inventario-endpoints.json` ya lista los 81 endpoints (commit del merge), pero su campo `"total"` sigue en 80 — lo corrige el agente `sincronizador`.
>
> **Revisión 2026-11-12 (verificación, sin cambios de código).** Re-corrida de verificación ligera (sin backend nuevo: HEAD sigue en `d3ab71f`): 0 discrepancias de contenido contra `routes/usuarios.js`, `controllers/usuarios.js`, `middlewares/rate-limiter.js` y `errors/error-classes.js` (citas de línea re-contrastadas una a una) y spot-check de conteos por dominio contra `routes/` y `admin/routes/` (56 + 25 = 81 ✓). Único drift encontrado: la nota de que `inventario-endpoints.json` tenía `"total": 80` quedó obsoleta — el agente `sincronizador` ya lo corrigió a **81** en su corrida concurrente (ver `engineering/archive/postman-sync/2026-11-12_sincronizacion.md`); se actualizaron las referencias vivas de este README (pie de la tabla de endpoints y §Totales). La entrada de la revisión anterior de hoy se conserva tal cual (era correcta al momento de escribirse); no hubo cambios en `usuarios.md` ni en el delta anterior. Delta: `2026-11-12_21-40-05_documentacion-endpoints.md`.
>
> **Revisión 2026-11-13 (`PUT /api/usuarios/update` ya no acepta contraseña).** Delta de 1 endpoint con cambio de contrato, 0 nuevos y 0 eliminados, aplicado a `usuarios.md` (detalle con citas `archivo:línea` en `2026-11-13_12-15-58_documentacion-endpoints.md`): (1) `PUT /api/usuarios/update` rechaza `password` con 422 `VALIDATION_FAILED` y `errors[0].code = USE_PASSWORD_ENDPOINT` (cualquier valor distinto de `undefined`), antes de escribir nada (`controllers/usuarios.js:136-141`); el cambio de contraseña queda solo en `PUT /api/usuarios/password`. Por eso H13 queda **resuelto** para ese endpoint y H14 y I11 dejan de aplicar a `PUT /update`. (2) `PUT /api/usuarios/password` y `DELETE /api/usuarios/delete` se contrastaron contra el código: sin cambio de contrato. Se documentó el reset de `intentos_login` a `0` (`controllers/usuarios.js:287`) y se re-citaron sus líneas de error. (3) Nuevo punto de verificación manual: `PUT /api/usuarios/update` sin body JSON devuelve 500 (`req.body` queda `undefined` y el desestructurado de `controllers/usuarios.js:143` lanza `TypeError`; derivado del código, no ejecutado). (4) Re-baseline de citas de línea en `usuarios.md` (`routes/usuarios.js` y `controllers/usuarios.js` se desplazaron). Sin cambios en el conteo (81) ni en `inventario-endpoints.json`, ni en los dominios distintos de `usuarios.md`.
>
> **Revisión 2026-11-17 (sesiones de usuario, Fase E: olas 3 y 4 — E2, E3, E3b, E4, E5a, E6).** Delta de **3 endpoints nuevos**, 7 con cambio de contrato y 0 eliminados (detalle con citas `archivo:línea` en `2026-11-17_19-29-53_documentacion-endpoints.md`). Base de comparación: el estado del 2026-11-13; se contrastaron los commits `9f14360`…`d35a1e0` y el working tree (este último solo trae cambios de documentación, sin código). (1) **Nuevos** (E6, `1f9b243`): `GET /api/auth/sesiones` (sesiones vigentes, IP enmascarada con `helpers/enmascarar-ip.js`, `esActual`), `DELETE /api/auth/sesiones/otras` (step-up con `passwordActual`, comparte `passwordUsuarioLimiter`) y `DELETE /api/auth/sesiones/:sessionId` (propia; ajena → 404; la actual = logout); limiter nuevo `sesionesUsuarioLimiter` (15 min/30, clave usuario, `SESIONES_BLOCKED`, `middlewares/rate-limiter.js:364-369`). (2) **Validación de sesión en cada request** (E4): `verificarTokenSesion` exige `sid` y una fila viva en `UserToken`; nuevos errores `401 SESSION_REVOKED` y `403 ACCOUNT_RESTRICTED` (estatus 2/3) que afectan a **todos** los endpoints con sesión (sección nueva [Errores comunes de la sesión de usuario](#errores-comunes-de-la-sesión-de-usuario); se añadió una fila de referencia en cada tabla de error de los dominios y se corrigieron las citas de línea del middleware). (3) `POST /api/auth/refresh` (E3b + E5a): rotación atómica, `409 CONFLICT` en la gracia de 30 s, el reuso borra solo esa sesión, revisa el estado de la cuenta, `expiraEn` deslizante con tope de 90 días y señales de riesgo `ip_nueva`/`ua_nuevo` **solo informativas**. (4) `POST /api/auth/login` crea la sesión con `sessionId`; `POST /api/auth/logout` identifica la sesión por `sid` (access o refresh) y corta el access token al instante. (5) `PUT /api/usuarios/password` y `DELETE /api/usuarios/delete` ya no exigen la cookie `refreshToken` (se elimina su 403). (6) **Drift corregido:** `POST /api/auth/cuentas/reestablecer-password` sí revoca todas las sesiones desde E1a (`f022c39`); `PUT /api/usuarios/update` sin body responde 200, no 500 (`9f14360`); tabla de clases de error incompleta (faltaban `ExpiredTokenError`, `SessionRevokedError`, `AccountRestrictedError`) y con líneas desfasadas. Hallazgos **H3, H11, H23, H24** e **I9** quedan **resueltos** para usuarios; **H22** resuelto para usuarios y vigente para el panel; **H4** marcado como resuelto (ya lo estaba desde el 2026-11-10). Conteo: 81 → **84**. `inventario-endpoints.json` sigue con 81 entradas: lo actualiza el agente `sincronizador`.
>
> **Revisión 2026-11-17 (delta sincronizador: sesiones, logout, usuarios/update).** Delta de 0 endpoints nuevos y 0 eliminados (los 3 de sesiones ya estaban documentados en la revisión anterior de hoy); se contrastaron contra el código y las pruebas de sesión: `GET /api/auth/sesiones`, `DELETE /api/auth/sesiones/otras`, `DELETE /api/auth/sesiones/:sessionId` (`routes/auth.js:104-125`, `controllers/sesiones.js`), `POST /api/auth/logout` (`routes/auth.js:96`, `controllers/auth.js:554-566`; siempre 200, sin cookie obligatoria) y `PUT /api/usuarios/update` (`routes/usuarios.js:68-99`, `controllers/usuarios.js:136-141`; `password` → 422 `USE_PASSWORD_ENDPOINT`). Sin cambio de contrato respecto al estado documentado. Drift corregido en `auth.md`: el 422 de `DELETE /api/auth/sesiones/otras` y de `DELETE /api/auth/sesiones/:sessionId` tiene `detail` literal `"La solicitud contiene errores de validación"` (`middlewares/validar-campos.js:28`), no el texto con número de errores. Pruebas ejecutadas: `test/integration/sesiones-activas.test.js` + `test/logout.test.js` (20/20) y `test/cambio-password.test.js` (9/9). Detalle en `2026-11-17_19-57-42_documentacion-endpoints.md`.
>
> **Revisión 2026-11-25 (Fases 3–7 de notificaciones, tope de rate limiting por IP y `detail` de 5xx).** Base: HEAD `dd88f4b` (árbol limpio). Delta de **6 endpoints nuevos**, 7 modificados y 0 eliminados; detalle con citas `archivo:línea` en `2026-11-25_20-27-06_documentacion-endpoints.md`. (1) **Nuevos** en `/api/notificaciones` (el router pasa de 7 a **13** rutas): `GET /estado`, `GET /preferencias`, `PUT /preferencias`, `DELETE /dispositivos/:id`, `PATCH /marcar-todas-leidas` y `DELETE /`. `notificaciones.md` se reescribió entero con secciones de tipos, canales, silenciabilidad, agrupación de likes y retención. (2) **Modificados:** `POST /subscribe` devuelve `data.id` y desvincula el endpoint de otras cuentas (`helpers/dispositivos-push.js:42-63`); `POST /unsubscribe` valida `endpointPushValido` (nuevo 400 "Endpoint de suscripción inválido"); `GET /vapidPublicKey` deja de exigir sesión; `GET /` añade `tipo` (422 si no es del enum) y tope `limite` 100; `DELETE /eliminar-notificacion/:id` pasa a soft delete; `GET /nuevas-notificaciones` usa `pollingIpLimiter`. (3) **Rate limiting global:** `floodLecturaIpLimiter` 300 → **3000**/15 min (env `FLOOD_LECTURA_IP_MAX`), `floodEscrituraIpLimiter` 60 → **600**/15 min (env `FLOOD_ESCRITURA_IP_MAX`), nuevo `pollingIpLimiter` (3000/15 min, env `POLLING_IP_MAX`) para los dos endpoints de polling, `registroLimiter` 3 → **10**/h, y `POST /api/auth/refresh` pasa a `refreshIpLimiter` (300/15 min solo IP) + `refreshLimiter` con clave por **`sid`** (10/15 min). CORS expone `Retry-After` y `RateLimit-*` (`models/server.js`). (4) **Errores:** el `detail` de los `AppError` **5xx** ya no se devuelve fuera de `NODE_ENV=development` (`middlewares/error-handler.js:36-45,112-123`); los 4xx conservan su `detail`. Hallazgo **H8** actualizado. (5) Corregidas las afirmaciones obsoletas de `followers.md`, `comentarios.md`, `likes.md`, `reportes.md`, `auth.md`, `usuarios.md` y `posteos.md` sobre notificaciones y limiters. Conteo: 84 → **90** (65 + 25). `inventario-endpoints.json` quedó actualizado a **90** (`"total": 90`, 13 entradas de notificaciones) en la corrida concurrente del agente `sincronizador` del 2026-11-25 (ver `engineering/archive/postman-sync/2026-11-25_sincronizacion.md`).
>
> **Revisión 2026-11-25 (addendum admin: verificación de los 25 endpoints del panel).** Se auditó el dominio `admin`, que faltó en la entrada anterior: **0 endpoints nuevos, 0 eliminados** (siguen **25**: auth/TOTP 10 + cuentas 3 + moderación 7 + influencers 5) y el total se mantiene en **90**. **Único drift de contrato:** en `PUT /api/v1/admin/moderacion/reportes/:id/resolver` y `.../descartar`, los reportantes del posteo ahora reciben `reporte_resuelto` / `reporte_descartado` (in-app + push, sin correo, mensaje genérico y sin `referencia`), después de responder y best-effort (`admin/controllers/moderacion.js:323-356,449-451,526-528`); `recategorizar`, `ocultar` y `restaurar` **no** notifican. Corregida la nota «el reportero no recibe ninguna señal». Se re-baselizaron las citas `archivo:línea` de `admin-moderacion.md`, `admin-auth-totp.md` (incluido el montaje `models/server.js:141`) y `admin-influencers.md`; `admin-cuentas.md` no tenía drift. Limiters del panel sin cambios (login 15/5, TOTP 5/5, refresh 15/10, moderación 300/60, influencers 300/60). Detalle en el apartado «Addendum (admin)» de `2026-11-25_20-27-06_documentacion-endpoints.md`.
>
> **Revisión 2026-11-26 (cableado de rate limiting de 5 escrituras de notificaciones).** Base: HEAD `69aa3ad` + árbol de trabajo con el cambio **no commiteado** de `routes/notificaciones.js` (§9 del plan de notificaciones). **0 endpoints nuevos, 0 eliminados**; **5 modificados**, todos solo en el cableado del rate limiter (**sin cambio de contrato** de request/response, de rutas ni de códigos de error): `POST /api/notificaciones/subscribe`, `POST /api/notificaciones/unsubscribe`, `DELETE /api/notificaciones/dispositivos/:id`, `PATCH /api/notificaciones/marcar-notificacion-leida/:id` y `DELETE /api/notificaciones/eliminar-notificacion/:id` pasan de `floodLecturaIpLimiter` (15 min/3000, "Demasiadas solicitudes desde esta conexión…") a `floodEscrituraIpLimiter` (15 min/**600**, env `FLOOD_ESCRITURA_IP_MAX`, "Demasiadas acciones desde esta conexión…"), ambos `429 FLOOD_BLOCKED` (`middlewares/rate-limiter.js:282-291`); el `429 READ_BLOCKED` de `notificacionesUsuarioLimiter` se conserva en los cinco. Motivo: cinco escrituras consumían el cubo de lectura; lo valida `test/notificaciones-rate-limiter.test.js`. Corregidas en `notificaciones.md` las cadenas de middlewares, la descripción del limiter, las filas `429` de las cinco tablas de error y las dos notas invertidas «consume el cubo de lectura» (`DELETE /dispositivos/:id` y `DELETE /eliminar-notificacion/:id`); también las cinco filas del índice de endpoints de este README. Las citas `archivo:línea` de `routes/notificaciones.js` **no** se desplazaron (`:24,31,58,85,104`) porque el cambio es simétrico. Verificación del panel: **25/25 endpoints, 0 drift** (spot-check del refactor `trasResponder`/`enParalelo` de `admin/controllers/moderacion.js`: citas `:310,313,449-451,458,528,534,560,578` correctas). Conteo: **90** (65 + 25). `inventario-endpoints.json` sigue coherente (`"total": 90`, 13 entradas de notificaciones); solo su campo informativo `limiter` de esas 5 entradas conserva los valores anteriores, y lo actualizará el agente `sincronizador` en su próxima corrida. Detalle en `2026-11-26_12-53-18_documentacion-endpoints.md`.
>
> **Revisión 2026-11-27 (verificación del delta de sync: cursor de comentarios y `URL_NOT_ALLOWED`).** Corrida de **verificación** del delta reportado por el sincronizador (commits `d14a611` y `25899bf`; brief en `engineering/archive/postman-sync/2026-11-27_delta-para-agente-api.md`): **0 endpoints nuevos, 0 eliminados, 0 cambios de contrato no documentados**. (1) `GET /api/comentarios/:posteoId/comentarios`: el contenido del delta ya estaba en `comentarios.md` y es **correcto contra el código** — query params `orden` (`asc`|`desc`, default `desc`, `routes/comentarios.js:33`) y `cursor` (MongoId, `:34`), `pagination.next` construido por `construirLinkPagina` con `page`+`limite`+`orden`+`cursor` (`helpers/responder.js:38-44`, `controllers/comentarios.js:177-179`), `prev: null` al paginar por cursor (`:180`), `page` sin cursor como `skip` por compatibilidad, `limite` default 10 con clamp silencioso 1–100 (`:118`). (2) `422 URL_NOT_ALLOWED`: la regla de solo enlaces de Google Maps (`helpers/enlaces-permitidos.js`, inyectada por `crearValidadorTexto` en `middlewares/validar-texto.js:55-61`) ya estaba documentada en la nota de enlaces de `posteos.md` (POST) y en la tabla y notas de `comentarios.md` (POST). **Completado:** la fila `texto` de `POST /api/posteos` y las filas 422 de `POST`/`PUT /api/posteos/:id` no mencionaban el código ni el mensaje literal "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)." — se agregaron; el `PUT /api/posteos/:id` recibió además una nota de enlaces propia. **Re-baseline de citas `archivo:línea` en `comentarios.md` y `posteos.md`**: los commits habían corrido las líneas de `routes/comentarios.js` (`:28→29`, `:38→42`, `:45→50`, `:55→57`, checks `:30-33→32-37`, toggle `:59→61`), `controllers/comentarios.js` (`obtenerComentarios :119→113`, errores `:159→186`, `:174→201`, `:182→209`, `:202-251→229-278`, `:270→297`, `:281→308`), `routes/posteos.js` (`:47→49`, `:57→59`, `:71→75`, `:98→104`, `:121→129`, `:131→141`, checks y validadores) y `controllers/posteos.js` (las 7 funciones y sus errores; p. ej. `posteosPost :311→346`, 403 `:495→536`/`:527→568`/`:550→591`), así como `middlewares/validar-texto.js` (`throw` `:60→73`; default `validarTexto` `:68→81`) y los montajes (`models/server.js:126→130` posteos, `:134→138` comentarios). Actualizada la nota de `extraQuery` de paginación de este README (los links de comentarios ahora llevan `orden`+`cursor`). Conteo: **90** sin cambios. Detalle en `2026-11-27_22-40-20_documentacion-endpoints.md`.

> **Revisión 2026-12-03 (Fase 5 de Usuarios Fundadores, commit `6261ad8`).** **0 endpoints nuevos, 0 eliminados; 6 endpoints con respuesta aditiva modificada.** `GET /api/usuarios/:url` ahora devuelve `data.usuario.insignias` siempre como arreglo, con solo `{ tipo, otorgadaAt }` (`controllers/usuarios.js:41-43,74-78`; proyección en `helpers/usuarios-fundadores.js:15-21`). La proyección común del autor de posteos agrega esos dos subcampos a `_idUsuario` en `GET /api/posteos`, `GET /api/posteos/post/:id`, `POST /api/posteos`, `PUT /api/posteos/:id` y `DELETE /api/posteos/:id/ubicacion` (`controllers/posteos.js:20-25,90-92,196,435,535,591`). `GET /api/posteos/usuario/:idUsuario` no popula autor y no cambia. Comentarios, likes, seguidores, favoritos y `PUT /api/usuarios/update` quedan fuera de alcance según la spec frontend (`docs/specs/SPECS-FRONTEND-USUARIOS-FUNDADORES.md:143-167`). No se modificó el total de 90 endpoints. Delta detallado: `2026-12-03_10-25-04_documentacion-endpoints.md`.

> **Revisión 2026-12-03 (auditoría completa: `enlace` en notificaciones, fundadores en `/me`, 404 de perfil y re-baseline de citas).** **0 endpoints nuevos, 0 eliminados; el total sigue en 90** (65 red social + 25 panel). Revisados los 18 archivos de rutas (`routes/*.js` y `admin/routes/*.js`) contra el código. (1) **`GET /api/notificaciones`** devuelve `enlace` (campo opcional, ruta interna del frontend) desde el commit `3f47c00`: documentado en `notificaciones.md` (forma de la notificación, ejemplo, notas y validación de open redirect en `models/Notificacion.js:47-54`). (2) **`GET /api/auth/me`** devuelve `insignias` y `fundador` desde `33841d0`: era el único endpoint de fundadores sin documentar (`auth.md`), pese a que el perfil y los posteos ya lo estaban desde `6261ad8`. (3) **`GET /api/usuarios/:url`** documenta el `404 NOT_FOUND` "Usuario no encontrado" que agregó `069b16c` (carrera entre `validarUrlUsuario` y la consulta). (4) **Re-baseline de citas `archivo:línea`** en `auth.md`, `usuarios.md`, `notificaciones.md`, `posteos.md`, `favoritos.md`, `followers.md`, `municipios-ubicacion.md`, `early-access.md`, `uploads.md` y las tablas de limiters de este README: los commits de rate limiting (`923e33e`, `4377a1f`) y de fundadores (`33841d0`, `6261ad8`) habían desplazado decenas de citas (en `auth.md` hasta 30+ líneas en `controllers/auth.js`). (5) Verificados los limiters reales en `middlewares/rate-limiter.js` y `admin/middlewares/rate-limiter.js` (31 + 7): sin cambios de topes ni de códigos; solo se corrigieron las líneas de los 7 limiters del panel y de los dos de `routes/earlyaccess.js`. **Sin cambios de contrato en el panel** (25/25 verificados). `inventario-endpoints.json` no se modificó (propiedad del agente `sincronizador`); sigue coherente en 90 entradas y no se detectó drift de método ni de ruta. Detalle: `2026-12-03_21-07-28_documentacion-endpoints.md`.

> **Revisión 2026-12-04 (módulo «Campañas» del panel, Fase 7 — delta del sincronizador).** **9 endpoints nuevos, 0 eliminados; 90 → 99** (65 + 34). Documentado el router genérico `admin/routes/campanas.js` (montado en `/api/v1/admin/campanas` desde `admin/routes/index.js:148`): `GET /` (listado de campañas y acciones), `GET /:campana/estado` (hora del servidor, `permitido`/`forzable`/`envioActivo`/`completados` por acción), `GET /:campana/vista-previa` (query `accion` req, `excluir` ≤200 URLs, `forzar`), `POST /:campana/prueba` (201, body `{ accion, url }`, solo `admitePrueba`), `POST /:campana/envios` (**202**, body `{ accion, confirmacion, excluidos?, repetir?, forzar? }`, permiso por acción vía `permisoDeAccion` — `campanas:enviar`/`campanas:otorgar`; 409 `CAMPANA_ENVIO_ACTIVO` **antes** de la vista previa), `GET /:campana/envios` (paginado `page`/`limite`|`limit`, default 15, tope 100), `GET /:campana/envios/:id` (detalle con `columnas`/`resultado`/`destinatarios` sin PII, polling del worker), `POST .../envios/:id/cancelar` y `POST .../envios/:id/reintentar-fallidos` (body vacío). Dominio nuevo en `docs/api/admin-campanas.md`. Clases de error nuevas (`errors/error-classes.js:112-162`): 409 `CAMPANA_ENVIO_ACTIVO`, `CAMPANA_FUERA_DE_FECHA`, `CAMPANA_YA_ENVIADA`, `CAMPANA_ESTADO_INVALIDO`; 422 `CAMPANA_CONFIRMACION_NO_COINCIDE`, `CAMPANA_TEXTOS_INVALIDOS`, `CAMPANA_SIN_DESTINATARIOS`, `CAMPANA_ACCION_DESCONOCIDA`, `CAMPANA_SIN_PRUEBA`. Limiters nuevos `adminCampanasLecturaLimiter` (15 min/300) y `adminCampanasEscrituraLimiter` (15 min/30), clave `Admin._id`, código `ADMIN_CAMPANAS_BLOCKED` (`admin/middlewares/rate-limiter.js:153-187`). Hoy solo existe la campaña `fundadores` con `aviso_recordatorio` y `otorgamiento` (`admin/campanas/fundadores.js`). *(Correcto al 2026-12-04; la campaña se retiró el 2026-12-14 y el registro quedó vacío — ver la revisión del 2026-12-14.)* Contrato frontend ya en `docs/specs/SPECS-FRONTEND-CAMPANAS-PANEL.md`; snapshot del sincronizador en `docs/api/inventario-endpoints.json` (`total: 99`, módulo `admin-campanas`). Detalle: `2026-12-04_18-35-39_documentacion-endpoints.md`.

> **Revisión 2026-12-10 (sugerencias de cuentas a seguir — delta del sincronizador).** **1 endpoint nuevo, 0 modificados, 0 eliminados; 99 → 100** (66 + 34). `GET /api/followers/sugerencias` (commit `acaa7ae`; correcciones del code review ya en `26d2f30`): lista de cuentas que el usuario autenticado podría seguir; candidatos = autores de los 500 posteos públicos más recientes no ocultos por moderación (`POSTEOS_RECIENTES_SUGERENCIAS`, `controllers/followers.js:13,253-256`), con cuenta activa y verificada (`:266-271`), excluyendo al propio usuario, las cuentas que ya sigue y los autores de posteos que reportó; orden `teSigue` desc → `enComun` desc → posteo más reciente (`:290-294`); query `limite` opcional (`isInt({min:1,max:20})` → 422, default `LIMITE_SUGERENCIAS = 6`, `controllers/followers.js:14,239`); `imagen_perfil` viaja **solo** como `public_id` (`:271`) e `isFollowing` es constante `false` (`:288`). Montado en `routes/followers.js:65-73`; limiters `floodLecturaIpLimiter` + `socialUsuarioLimiter` (sin topes nuevos). El endpoint ya estaba documentado en `followers.md` desde `ee4c413`: esta corrida lo verificó contra el código (**sin drift de contrato**) y añadió precisiones (exclusión de ocultos por moderación, líneas de las citas, nota de `public_id`). **NO es paginado:** solo acepta `?limite=`, sin `page` y **sin alias `limit`** — el controlador lee únicamente `req.query.limite` (`controllers/followers.js:239`); excepción anotada en §Paginación. Índice actualizado: fila #37 nueva en la tabla de endpoints y renumeración de las filas posteriores (#38–100). **Re-baseline de citas de montaje desfasadas por la Fase 7** (desplazamiento de +8 líneas en `models/server.js`, no introducido por este delta): rutas `:126-143` → `:134-151` (admin `:149`, notificaciones `:143`, followers `:140`), helmet/cors/cookieParser/json/validarOrigen/traceId/404/errorHandler en §Convenciones globales y §CORS, hallazgos H6/H18/H19, y los encabezados «Montaje» de los 14 archivos de dominio. `inventario-endpoints.json` lista **100** entradas (`"total": 100`, `"actualizado": "2026-12-10"`); lo actualizó el agente `sincronizador` en su corrida del 2026-12-10 (`engineering/archive/postman-sync/2026-12-10_sincronizacion.md`). Detalle: `2026-12-10_23-15-29_documentacion-endpoints.md`.

> **Revisión 2026-12-14 (retiro de la campaña `fundadores` — delta del sincronizador).** **0 endpoints nuevos, 0 modificados de contrato, 0 eliminados; el total sigue en 100** (66 red social + 34 panel). Commits `7e5d6fe` (retiro) + `bb01144` (tests), rama `desarrollo`: la campaña «Usuarios Fundadores» cerró el 2026-12-13 (`CIERRE_FUNDADORES`, `helpers/usuarios-fundadores.js:15`) y sus insignias se otorgaron el 2026-12-14. Se eliminaron `admin/campanas/fundadores.js`, `helpers/campana-fundadores.js`, `helpers/otorgar-insignia-fundador.js`, `email/plantilla-correo-usuarios-fundadores.js` y los 2 scripts (solo en historial de git). **Las 9 rutas de `admin/routes/campanas.js` NO cambiaron**; lo que cambió es el **registro**: `admin/campanas/index.js` queda con **cero campañas registradas** (`:71` sin llamadas a `registrarCampana`, comentario `:118-121`). Comportamiento vigente: `GET /api/v1/admin/campanas` → `data: []` (`admin/controllers/campanas.js:130`); cualquier `:campana` → `404 NOT_FOUND` «La campaña "…" no existe» (`:101-105`), **incluido el historial de campañas retiradas** (sus envíos siguen en la colección `EnvioCampana` pero quedaron API-invisibles); `accion` desconocida → `422 CAMPANA_ACCION_DESCONOCIDA` (`:110-113`); `/prueba` sin `admitePrueba` → `422 CAMPANA_SIN_PRUEBA` (`:219-223`). `admin-campanas.md` corregido in place (~25 menciones): re-anclaje de la fuente de verdad a los archivos vivos, ejemplos reescritos con claves genéricas `<campana-registrada>`/`<accion-registrada>` (ninguno ejecutable hoy; la forma de `GET /` se ejemplifica con la campaña falsa del test real `test/admin-campanas-registro.test.js:44-52`), permisos por acción generalizados (`DefinicionAccion.permiso`, `admin/campanas/index.js:38-39`; `permisoDeAccion` exige `campanas:enviar` si la acción no existe, `admin/controllers/campanas.js:455-458`) y nota histórica nueva con lo que sigue vivo (`fundador` con `abierto: false` en `GET /api/auth/me` e `insignias` en perfiles/autores — `helpers/usuarios-fundadores.js:23,54-66`; sin cambio de contrato, documentado en `auth.md`/`usuarios.md`/`posteos.md`). Corregida además la cita del 429 de escritura (`admin/middlewares/rate-limiter.js:176-180` → `:177-181`). `inventario-endpoints.json` ya está en `"actualizado": "2026-12-14"` (corrida del sincronizador; no modificado por esta corrida; las referencias a `"2026-12-10"` en §Totales y el pie de la tabla quedan para la próxima corrida que toque ese índice). Colección de Postman ya sincronizada (placeholders en vez de `fundadores`). Detalle: `2026-12-14_13-39-53_documentacion-endpoints.md`.

> **Revisión 2026-12-17 (categoría `no_es_tlaxcala` y nota de resolución — delta del sincronizador).** **0 endpoints nuevos, 0 eliminados, 4 endpoints con cambio de contrato; el total sigue en 100** (66 red social + 34 panel). Rama `desarrollo`; commits `36e0d45` (categoría `no_es_tlaxcala` y enums derivados del catálogo), `574050f` (nota de resolución, obligatoria en `otro`), `c3df949` (topes de texto en unidades UTF-16), `4a152aa` (correcciones C1–C4 del code review) y `3b21bb4` (tildes en los mensajes de la nota y `etiqueta: 'La nota'` en `crearValidadorTexto`, `admin/routes/moderacion.js:67`, `middlewares/validar-texto.js:39-45`). (1) **Catálogo de 8 categorías** (`helpers/categorias-reporte.js:10-43`): `no_es_tlaxcala` (prioridad 7, label `No es una imagen de Tlaxcala`) y `otro` pasa a prioridad **8**; los enums de `categoria`/`prioridad` de `models/ReportePosteo.js:36-47` se derivan del catálogo, `PRIORIDAD_MAX = 8` (`admin/controllers/moderacion.js:45`) y el score máximo de la cola es 8100. **`POST /api/reportes/:posteoId`** acepta la nueva categoría sin `descripcion`; solo `otro` la exige; `descripcion` máx. 200 unidades UTF-16 (`routes/reportes.js:21-38`). **`PUT /api/v1/admin/moderacion/reportes/:id/recategorizar`** acepta las 8 categorías (`admin/routes/moderacion.js:86`). (2) **`PUT /api/v1/admin/moderacion/reportes/:id/resolver`** acepta body opcional `{ nota }` (`admin/routes/moderacion.js:60-68`): `isString()` + `crearValidadorTexto({ campo: 'nota', opcional: true, max: 500, min: 10 })` (10–500 unidades UTF-16 tras `trim`, sin controles/bidi, solo enlaces de Google Maps; `middlewares/validar-texto.js:42-101`). En un reporte de categoría `otro` la nota es **obligatoria**: `422 VALIDATION_FAILED` con `errors[0].code = 'NOTA_REQUIRED'`, exigido dentro del claim atómico (`admin/controllers/moderacion.js:384-392`). La nota se guarda en `ReportePosteo.notaResolucion` solo si esa llamada eliminó el posteo (`:432-442`), viaja en el correo y en el mensaje in-app `posteo_eliminado_moderacion` (`helpers/aviso-eliminacion-moderacion.js:43-54`; el push sigue genérico); **`GET /api/v1/admin/moderacion/reportes/:id`** expone `notaResolucion` (`admin/controllers/moderacion.js:268`). (3) **Tope de texto en unidades UTF-16** (`String.prototype.length`) en el validador compartido y en `recategorizar`/`reportes`: 250 emojis de 2 unidades superan el máximo de 500 en `nota`; 101 emojis superan 200 en `descripcion` (`middlewares/validar-texto.js:69-74`; `admin/routes/moderacion.js:89-93`). (4) **Drift corregido in place:** `reportes.md` (categorías/prioridades 1–8, mensaje literal del enum, códigos y citas de línea); `admin-moderacion.md` (detalle, resolver con `nota` y `NOTA_REQUIRED`, recategorizar, y re-baseline completo de citas del controlador y del router: `resolverReporte :366`, `descartarReporte :503`, `recategorizarReporte :579`, `ocultarPosteo :621`, `restaurarPosteo :675`, montaje `admin/routes/index.js:138`, score de ejemplo 7100 → 8100, prioridad de `otro` 7 → 8; además los `422` de `express-validator` documentan ahora el `detail` real neutro `"La solicitud contiene errores de validación"` y los literales en `errors[]`); `notificaciones.md` (fila y descripción de `posteo_eliminado_moderacion`, productores de `reporte_resuelto`/`reporte_descartado`, composición del mensaje in-app con categoría y nota). **Sin cambios en rate limiters** (mismos 31 + 7; `adminModeracionEscrituraLimiter` 15 min/60, `ADMIN_MODERACION_BLOCKED`). `inventario-endpoints.json` ya está en `"actualizado": "2026-12-17"` (corrida del sincronizador; esta corrida no lo tocó). Detalle: `2026-12-17_20-00-00_documentacion-endpoints.md`.

> **Revisión 2026-12-17 (feed «Siguiendo» y filtros en `pagination.next`/`prev` de `GET /api/posteos` — delta del sincronizador).** **0 endpoints nuevos, 0 eliminados, 1 endpoint con cambio de contrato; el total sigue en 100** (66 red social + 34 panel). Rama `desarrollo`; commits `95db74c` (`?siguiendo=true` y `extraQuery`), `080ca43` (regla en `AGENTS.md`), `604a19a` (tests) y `fc4f509` (C1: rechazar `siguiendo` repetido). (1) **Nuevo query param `siguiendo`** (`routes/posteos.js:44-47`): `optional({ values: 'falsy' }).isString().isIn(['true', 'false'])`; solo `'true'`/`'false'` (vacío/ausente = feed «Todos»); otro valor o parámetro repetido → **422 `VALIDATION_FAILED`** con `errors[0].field = 'siguiendo'` y mensaje `"El parametro SIGUIENDO debe ser true o false"`. (2) **Comportamiento** (`controllers/posteos.js:54-55,82-107`): con `siguiendo=true` solo posteos `visibilidad: 'publico'` de las cuentas seguidas (`Follow` activo, `isDeleted: false`), con los mismos filtros del feed (sin eliminados, sin ocultos por moderación, sin reportados por el lector), combinable con `municipio`/`localidadClave`; `_idUsuario: { $in: seguidosIds }` reemplaza al `$ne` del propio usuario; sin seguidos → `200` con `data: []`, `total: 0`, `totalPages: 0` (sin consultar `Posteo`); `isFollowing` siempre `true` (se omite la consulta de follows por autor). (3) **Paginación** (`controllers/posteos.js:94-96,197-204`): `extraQuery = { municipio, localidadClave, siguiendo: soloSiguiendo ? 'true' : undefined }`; los links `next`/`prev` **ahora conservan** `municipio`, `localidadClave` y `siguiendo` (los vacíos se omiten, `helpers/responder.js:38-44`), lo que también corrige la pérdida preexistente de `municipio`/`localidadClave` en la página 2. Corregido además el arrastre de la corrida anterior: citas de `middlewares/validar-texto.js` re-baselizadas en `posteos.md:262,366,459` (`:81→:107`, `:73→:99`) y `comentarios.md:81` (`:73→:99`). Detalle con citas en `2026-12-17_21-43-00_documentacion-endpoints.md`.

> **Revisión 2026-12-18 (Fase 8 T1/T2: `GET /api/usuarios/fundadores/grupo` y `403 INSIGNIA_REQUIRED` — delta del sincronizador).** **1 endpoint nuevo, 0 eliminados, 0 modificados de contrato; 100 → 101** (67 red social + 34 panel). Rama `desarrollo`; commits `715c5b5` (T1: middleware `requiereInsignia` y `InsigniaRequiredError`), `91a120b` (T2: `GET /api/usuarios/fundadores/grupo`), `966912a` (tests QA) y `cbf266e` (C1: `sinCache` en toda la respuesta; C3: código de invitación no vacío). (1) **Endpoint nuevo** `GET /api/usuarios/fundadores/grupo` (`routes/usuarios.js:25-30`, `controllers/fundadores.js:21-36`, `helpers/grupo-fundadores.js:37-63`): ruta fija declarada antes de `GET /:url`, cadena `sinCache → floodLecturaIpLimiter → verificarTokenSesion → cuentaUsuarioLimiter → requiereInsignia('fundador') → grupoFundadoresGet`; sin body ni query; `200` con `{ success: true, msg: "Enlace del grupo de fundadores", data: { url, plataforma } }` (`plataforma`: `"whatsapp"` para `chat.whatsapp.com` o `"telegram"` para `t.me`; hoy siempre `whatsapp`, D1); `Cache-Control: no-store` en todas las respuestas de la cadena (`middlewares/sin-cache.js:8-11`, también en errores); `FUNDADORES_GRUPO_URL` (solo env, nunca en `/me`) validada y normalizada: `https`, sin credenciales ni puerto, host exacto, al menos un segmento de ruta no vacío, conserva query y fragmento; ausente o inválida → `404 NOT_FOUND` "El grupo de fundadores aún no está disponible" (`controllers/fundadores.js:28`, sin filtrar el valor en respuesta ni log) (D3). `cuentaUsuarioLimiter` (10/15 min por usuario, `CUENTA_BLOCKED`) es el **mismo cubo** que `PUT /api/usuarios/update` y `DELETE /api/usuarios/delete` (D4). (2) **Error nuevo** `InsigniaRequiredError` (`errors/error-classes.js:91-95`, exportado en `errors/index.js:10`): `403` `code: "INSIGNIA_REQUIRED"`, `title: "Forbidden"`, `detail` por defecto "Esta función está disponible por ahora solo para Usuarios Fundadores.", `extras.insignia` (`"fundador"`). Lo emite `requiereInsignia(tipo)` (`middlewares/requiere-insignia.js:31-50`), hoy montado solo en este endpoint; valida el tipo contra el enum `Usuario.insignias.tipo` al montar (`:21,31-34`), consulta BD en cada request sin caché (`:42-46`), sin `req.usuario` o fallo de BD → `500 INTERNAL_ERROR` (nunca `403`). No es error de sesión: decidir por `code`, no renovar/cerrar sesión. (3) **Documentado** en `usuarios.md` (sección nueva del endpoint + sección del error `403 INSIGNIA_REQUIRED`) y en este README (clase de error, middleware, limiter, índice y tabla de endpoints). Re-baseline de citas de `routes/usuarios.js` (+14 líneas por la ruta nueva) en `usuarios.md`, `auth.md:423` y este README (H13, H14, H25); líneas de `errors/error-classes.js` en la tabla de clases re-baselizadas (+ la fila nueva de `InsigniaRequiredError`). `docs/api/inventario-endpoints.json` ya está sincronizado con 101 entradas (`"total": 101`, `"actualizado": "2026-12-18"`) por el agente `sincronizador`; esta corrida no lo tocó. Detalle: `2026-12-18_10-42-44_documentacion-endpoints.md`.

> **Revisión 2026-12-24 (Campañas T9/T10 Fase 8 y `admin-auth/refresh` — delta del sincronizador).** **2 endpoints nuevos, 0 eliminados; el total pasa de 101 a 103** (67 red social + 36 panel; `admin-campanas` 9 → **11**). Rama `desarrollo`, HEAD `fcc416d` (`feat(campanas): mensaje libre escrito en el panel por correo, in-app y push (T9)`); commits del contrato desde el 2026-12-18: Fase 8 T10 (`55f722f` obligatorios, `bafc9ca` canal correo en worker, `39698eb` cuota/estimación/vista previa, `aaf8f46` `/inciertos`), P1/P2 (`6c108c1`, `2728c14` texto libre) y fixes de sesión del panel (`8aacbfe`: `/refresh` 403 a desactivada, fallo BD 500, HS256 fijo). (1) **Nuevos en `/api/v1/admin/campanas`**: `POST /:campana/vista-previa` (T9; permiso y limiter de **lectura** `campanas:leer`/**lectura**, body `{ accion, excluidos?, forzar?, buzon?, contenido? }`; `contenido` obligatorio en acciones `textoLibre` y prohibido en texto fijo; validación Unicode/UTF-16/una línea/ruta interna; respuesta 200 igual al GET con `maxDestinatarios: 2000` y bloque `correo`; `GET /:campana/vista-previa` ahora responde `422 CAMPANA_TEXTO_REQUERIDO` en acciones `textoLibre`) y `POST /:campana/envios/:id/inciertos` (T10.6b; `campanas:enviar` + `campanas:correo_obligatorio` si el envío es obligatorio; body `{ usuarioIds (1–200 MongoId), decision: 'reenviar'|'dar_por_enviado' }`; todos deben estar en `incierto` o 409 con `extras.usuarioIds`; atómico; `200` con detalle completo). (2) **Registro ya NO vacío:** `mensaje_libre` se registra siempre (acciones `fundadores` y `todos`, `textoLibre`, `canales ['app','push','correo']`, `buzones ['info','soporte']`, `lote 10`/`pausaSeg 1800`/20 h) y `desarrollo_correo` solo con `NODE_ENV=development` + `CAMPANAS_DEV_URLS` (acciones `aviso_normal` y `aviso_obligatorio` con permiso `campanas:correo_obligatorio`, `obligatorio: true`, motivo y 40/h). Corregido in place `admin-campanas.md` (decía 9 endpoints y registro «VACÍO»); nota histórica de `fundadores` (retirada 2026-12-14) conservada y `beneficios_fundadores` (archivo no registrado) aclarado. (3) **Contrato modificado de los 9 endpoints previos** (campos aditivos y errores nuevos documentados en `admin-campanas.md`): `GET /` expone `textoLibre` y `canales`/`buzones`/`buzonPredeterminado`/`obligatorio`/`motivoObligatorio`/`ritmo` por acción (sigue sin `repetible`); `GET /estado` agrega `textoLibre`, esos campos, `repetible` y `correo.buzones[]` (cuota global de los tres buzones, `hora.max` 20 normal / 40 con obligatorio activo, `dia.max` 100 por `CAMPANAS_CORREO_MAX_DIA`, `envioActivoId`/`envioActivoCampana`, `bloqueadoHasta`); `GET /vista-previa` agrega `buzon` (query), `maxDestinatarios` y bloque `correo`; `POST /prueba` agrega `buzon`/`contenido`, permiso `campanas:correo_obligatorio` en obligatorias (sin la palabra `OBLIGATORIO`), `409 CAMPANA_CUOTA_AGOTADA` con `reanudarAt` (consume cuota), resumen/destinatario con `canales`/`buzon`/`buzones`/`obligatorio`/`motivoObligatorio`/`contenido`/`correo`/`decisionIncierto` y totales ampliados (`correosEnviados`, `correosOmitidos`, `inciertos`); `POST /envios` agrega `buzon`/`confirmacionObligatorio` (texto exacto `OBLIGATORIO` → 422 `CAMPANA_CONFIRMACION_OBLIGATORIO`)/`contenido`, permiso por acción con `campanas:correo_obligatorio`, nuevos 409 `CAMPANA_OBLIGATORIO_ACTIVO`/`CAMPANA_BUZON_OCUPADO`, 422 `CAMPANA_DEMASIADOS_DESTINATARIOS` (tope 2000; `extras { total, maximo }`), `CAMPANA_BUZON_NO_PERMITIDO`, `CAMPANA_TEXTO_REQUERIDO`/`NO_PERMITIDO`, reparto en turno de destinatarios en obligatorias y pausa de envíos normales; `GET /envios` y `GET /envios/:id` agregan los campos nuevos y estados `en_pausa`/`esperando_cuota` (activos) y destinatario `incierto`/`correo`/`decisionIncierto`; `GET /envios/:id` agrega `correo` (`null` o `{ buzones[], estimacion|null }`); `POST /cancelar` acepta `esperando_cuota`/`en_pausa`, limpia `reanudarAt`/pausa y reanuda envíos pausados si era obligatorio (no exige `campanas:correo_obligatorio`); `POST /reintentar-fallidos` exige `campanas:correo_obligatorio` si el envío es obligatorio y puede dar `409 CAMPANA_BUZON_OCUPADO`/`CAMPANA_OBLIGATORIO_ACTIVO`. (4) **Errores nuevos** (`errors/error-classes.js:129-203`): `CampanaBuzonOcupadoError` `409 CAMPANA_BUZON_OCUPADO`, `CampanaCuotaAgotadaError` `409 CAMPANA_CUOTA_AGOTADA`, `CampanaObligatorioActivoError` `409 CAMPANA_OBLIGATORIO_ACTIVO`, `CampanaDemasiadosDestinatariosError` `422 CAMPANA_DEMASIADOS_DESTINATARIOS`; códigos en `VALIDATION_FAILED`: `CAMPANA_BUZON_NO_PERMITIDO`, `CAMPANA_CONFIRMACION_OBLIGATORIO`, `CAMPANA_TEXTO_REQUERIDO`, `CAMPANA_TEXTO_NO_PERMITIDO`, `TEXTO_UNA_LINEA`, `ENLACE_NO_PERMITIDO`, `URL_NOT_ALLOWED`, `invalid`. Permiso nuevo `campanas:correo_obligatorio` (`admin/helpers/permisos.js:41-43`, solo `SUPERADMIN` por `*`). (5) **`admin-auth`**: `POST /api/v1/admin/auth/refresh` (`admin/controllers/auth.js:192-265`) documenta el contrato actual — JWT del panel HS256 fijo (`admin/helpers/tokens.js:17-18`), `401 UNAUTHORIZED` sin cookie / refresh inválido o vencido (borra el `AdminToken`) / reuso de token rotado con firma válida (revoca todas las sesiones + `[SEGURIDAD]`), `403 FORBIDDEN` token no registrado sin firma válida o cuenta desactivada (`activo: false`, sin alerta de reuso), y **fallo de BD → `500 INTERNAL_ERROR`** sin borrar la sesión (antes 401); `GET /api/v1/admin/auth/me` aclara que `permisos` es snapshot y ahora puede incluir `campanas:correo_obligatorio` (solo `SUPERADMIN` vía `*`). Re-baseline de citas de `admin/controllers/auth.js`, `admin/middlewares/verificar-sesion.js`, `admin/routes/index.js` y `admin/middlewares/rate-limiter.js` en `admin-auth-totp.md`. Sin cambios de rate limiters (31 en `middlewares/rate-limiter.js` + 9 en `admin/middlewares/rate-limiter.js` + 2 en `routes/earlyaccess.js`; `adminCampanasLecturaLimiter` 300/15 min incluye el POST de vista previa, `adminCampanasEscrituraLimiter` 30/15 min incluye `/inciertos`). `docs/api/inventario-endpoints.json` ya está en `"total": 103` y `"actualizado": "2026-12-24"` (corrida del `sincronizador`; esta corrida no lo tocó). Detalle: `2026-12-24_12-35-25_documentacion-endpoints.md`.

> **Revisión 2026-12-24 (marca `/{perfil}` en `contenido.boton.enlace` del texto libre de campañas — delta del sincronizador).** **0 endpoints nuevos, 0 eliminados, 1 campo con cambio de contrato (aditivo); el total sigue en 103** (67 red social + 36 panel; `admin-campanas` sigue en 11). Rama `desarrollo`; HEAD `d762f3f`; commits `3eb5835` (feature «Perfil de cada quien»), `b22c966` (tests QA r2) y `d762f3f` (regla en `AGENTS.md` y code review). Refs: `engineering/working/code-reviews/2026-12-24-code-review-enlace-perfil-campanas.md` (PR2), QA r2 `engineering/working/qa/2026-12-24-qa-enlace-perfil-campanas-r2.md`, spec `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` §13.2. **Contrato:** `contenido.boton.enlace` (`admin/helpers/contenido-campana.js:91-92`) admite la marca exacta `"/{perfil}"` (`ENLACE_PERFIL`, `:29`; `REGEX_PERFIL = /^\/(?:\{|%7B)perfil(?:\}|%7D)$/i`, `:30`); cada destinatario recibe el enlace a su perfil (`/<url>`) en el correo, el aviso in-app y el push (`enlacePara`, `:73-77`; `admin/campanas/mensaje-libre.js:42` aviso/push y `:61` botón del correo; sin botón, `/notificaciones`). `contenido` se guarda y se devuelve con la marca canónica (también si llegó como `/%7Bperfil%7D`, `:67`); la vista previa la resuelve para el destinatario del ejemplo y la prueba para la cuenta de prueba; la marca no se combina con otra ruta ni parámetros y cualquier llave codificada (`%7B`/`%7D`, una o más veces de `%25`) fuera de la marca exacta da `422 VALIDATION_FAILED` con `field: 'contenido.boton.enlace'`, `code: 'ENLACE_NO_PERMITIDO'` (`REGEX_LLAVE_CODIFICADA`, `:32,68`; trade-off aceptado de QA r2: también se rechaza en la query de una ruta normal). Aplica a los tres endpoints que aceptan `contenido` (`POST /api/v1/admin/campanas/:campana/vista-previa`, `POST .../prueba` y `POST .../envios`); `GET /` y `GET /:campana/estado` no cambian de forma. **Documentado in place en `admin-campanas.md`** (modelo de dominio, validación de `POST /:campana/vista-previa`, tablas de parámetros/errores de los tres endpoints, notas de frontend y ejemplo de vista previa con `"/{perfil}"`), con re-baseline de citas de `admin/helpers/contenido-campana.js` (`infoTextoLibre` `:38-40` → `:44-46`; `contenidoDeAccion` `:91-100` → `:108-117`; `TEXTO_UNA_LINEA` `:62-67` → `:83`; `ENLACE_NO_PERMITIDO` `:72-76` → `:91-92`; `validarContenido` `:110-147` → `:127-164`; `rutaInterna` `:48-60` → `:56-70`; `reunirErrores` `:78,138-143` → `:95,156-160`) y de `admin/campanas/mensaje-libre.js` (`:145-160` → `:147-162`; `:65-68` → `:67-69`). Sin cambios en rate limiters, errores ni endpoints. `docs/api/inventario-endpoints.json` no se tocó (propiedad del `sincronizador`; ya actualizado). Detalle: `2026-12-24_15-18-17_documentacion-endpoints.md`.

> **Revisión 2026-12-24 (`textoCorto` en el texto libre de campañas — delta del sincronizador).** **0 endpoints nuevos, 0 eliminados, 1 campo con cambio de contrato (aditivo); el total sigue en 103** (67 red social + 36 panel; `admin-campanas` sigue en 11). Rama `desarrollo`; HEAD `f2df5fe`; commits `0ae60cc` (feature «Texto corto para la app») y `f2df5fe` (precisión del resumen in-app y code review); refs: `engineering/working/code-reviews/2026-12-24-code-review-texto-corto-campanas.md` (PR1; C1/C2 seguimiento), `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` §13.1/§13.2. **Contrato:** `contenido.textoCorto` (`admin/helpers/contenido-campana.js:20,40`) es **opcional** (texto plano, máx. 200 unidades UTF-16 tras `trim`, `multilinea: true`, misma política de `crearValidadorTexto`: Unicode/emojis, rechaza controles/invisibles/bidi y URLs no Google Maps; `\r\n`/`\r` → `\n`) en acciones con texto libre (`mensaje_libre` → `fundadores` y `todos`); omitido, `null`, vacío o solo espacios = sin texto corto y `contenido` se guarda y devuelve sin el campo (`:157,165`). Errores de campo: `422 VALIDATION_FAILED` con `errors[].field: 'contenido.textoCorto'` y `codes` ya existentes (`field`, `URL_NOT_ALLOWED`, `invalid`); sin códigos nuevos. **Regla de canales** (`admin/campanas/mensaje-libre.js:44-62`): el in-app (`Notificacion.mensaje` = `titulo + "\n\n" + textoParaApp(contenido)`) y el push (`body = resumenPush(textoCorto || mensaje)`, hasta 140 unidades por grafemas) usan `textoCorto` en lugar de `mensaje`; el correo lleva **siempre `mensaje` completo** y nunca `textoCorto`. Sin `textoCorto`: el in-app lleva `mensaje` si mide hasta 200 unidades; si es más largo, un resumen en una línea de hasta 200 (termina en «…» solo si hubo que recortar —C2 del review—); el push hasta 140 unidades de `mensaje`. `EnvioCampana.contenido.textoCorto` es `maxlength: 200` e `immutable: true` (`admin/models/EnvioCampana.js:155`); el worker y «reintentar fallidos» usan el texto guardado; `contenido` legacy sin el campo funciona sin migración ni env vars nuevas; `/{perfil}` es ortogonal. **`textoLibre.campos` de `GET /api/v1/admin/campanas` y `GET /api/v1/admin/campanas/:campana/estado`** añade `{ campo: 'textoCorto', etiqueta: 'Texto corto para la app', obligatorio: false, max: 200, multilinea: true }` en cuarto lugar (asunto, titulo, mensaje, textoCorto, boton.texto, boton.enlace; verificado por `test/integration/texto-corto-campanas.test.js:128-149`). Aplica a los tres POST que aceptan `contenido` (`POST /:campana/vista-previa`, `POST /:campana/prueba`, `POST /:campana/envios`); las respuestas que exponen `contenido` (resumen, prueba, historial, detalle, `envioActivo` de `/estado`) lo devuelven con `textoCorto` solo si el admin lo envió. **Documentado in place en `admin-campanas.md`** (modelo de dominio, validación y ejemplos de los tres POST, errores, notas de frontend, ejemplos de `GET /` y `/estado`) con re-baseline de citas de `admin/helpers/contenido-campana.js` (`LIMITES` `:16-23` → `:16-24`; `infoTextoLibre` `:44-46` → `:46-48`; `ENLACE_PERFIL` `:29` → `:30`; `REGEX_PERFIL` `:30` → `:31`; `REGEX_LLAVE_CODIFICADA` `:32,68` → `:33,70`; `rutaInterna` `:56-70` → `:58-72`; `enlacePara` `:73-77` → `:75-79`; `TEXTO_UNA_LINEA` `:83` → `:88`; `ENLACE_NO_PERMITIDO` `:91-92` → `:95-96`; `contenidoDeAccion` `:108-117` → `:112-121`; `validarContenido` `:127-164` → `:131-172`; `reunirErrores` `:95,156-160` → `:99,162-168`), de `admin/campanas/mensaje-libre.js` (definición `:147-162` → `:157-172`; `filtroDeEntorno` `:67-69` → `:77-79`; `enlacePara` `:42,61` → `:52,71`) y de `admin/models/EnvioCampana.js` (`contenido` `:148-163,257-263` → `:148-165,259-265`; `TotalesSchema` `:165-174` → `:167-176`; `resultado` `:269-273` → `:272-275`). Sin cambios en rate limiters, errores ni permisos. `docs/api/inventario-endpoints.json` no se tocó (propiedad del `sincronizador`; ya actualizado). Detalle: `2026-12-24_16-54-12_documentacion-endpoints.md`.

> **Revisión 2026-12-28 (Explorar / Eventos: panel V2 y app V3 — delta del sincronizador).** **13 endpoints nuevos, 0 eliminados; 103 → 116** (red social 67 → **71**; panel 36 → **45**). Rama `desarrollo`, HEAD `bbe758b`. Commits del contrato: V1 `7464d8c` (modelos `Evento`, `AsistenciaEvento`), V2 `ca4c2b1` (+ `5776ba3`, `f655cc4`: **9 endpoints** del panel `/api/v1/admin/eventos` y permisos `eventos:*`), V3 `1a85045` (+ `bbe758b`: **4 endpoints** de la app `/api/eventos` y `eventosEscrituraUsuarioLimiter` con código `EVENTO_BLOCKED`). Dominios nuevos: [eventos.md](eventos.md) (4) y [admin-eventos.md](admin-eventos.md) (9). (1) **App `/api/eventos`** (`routes/eventos.js`, `controllers/eventos.js`): `GET /` (query `cuando` `hoy|fin|30d` default `fin`, `origen` sin validar; solo eventos `aprobado`; rango en hora de Tlaxcala; parte común en caché 60 s por `cuando:díaTlaxcala`, `voyAIr`/`recordatorioAt` por persona en cada request; `estado`/`aviso` pueden ir cacheados hasta 60 s, pero `recordatorioAt` se anula al momento en cancelados; `asistentes` `null` si < 5), `GET /:id` (sin caché; `descripcion` y `otrosDias`; un terminado se abre; un borrador da 404), `PUT /:id/asistencia` (idempotente, índice único, `E11000` = éxito, `409 EVENTO_CANCELADO`/`EVENTO_TERMINADO`), `DELETE /:id/asistencia` (idempotente, permitido en cancelado o terminado). Las 4 rutas exigen `verificarTokenSesion` + **`requiereInsignia('fundador')`** (en prueba con Usuarios Fundadores, D5 → `403 INSIGNIA_REQUIRED` con `extras.insignia: "fundador"`; al abrir a todos se quita); cadenas `floodLecturaIpLimiter` → sesión → `eventosLecturaUsuarioLimiter` (100/15 min, `READ_BLOCKED`) → insignia, y `floodEscrituraIpLimiter` → sesión → **`eventosEscrituraUsuarioLimiter`** (30/15 min, **`EVENTO_BLOCKED`**, mismo cubo para PUT y DELETE) → insignia. (2) **Panel `/api/v1/admin/eventos`** (`admin/routes/eventos.js`, `admin/controllers/eventos.js`, `admin/helpers/cuerpo-evento.js`, `admin/helpers/lugar-evento.js`, `models/Evento.js`): `GET /` (filtros `desde`/`hasta`/`revision`/`estado`, `page` 1-10000, `limite`/`limit` 1-100 default 20; `desde > hasta` → 422; orden `inicio, _id`), `GET /:id` (`otrosDias` + `personasPorAvisar`), `POST /` (siempre borrador, **201**; `validarFechasYLugar` → `validarCampos` → `validarTextosEvento`; `comprobarLugar`), `PUT /:id` (parcial; `save()` con `optimisticConcurrency`; en aprobado, cambios importantes exigen `aviso` → `estado: "modificado"` y `version += 1`; `AVISO_REQUIRED`/`FECHA_PASADA`/`FUENTE_REQUIRED`), `POST /:id/publicar` (idempotente; `FUENTE_REQUIRED`), `PUT /:id/cartel` (`multipart` campo `img`, 8 MB, jpg/jpeg/png/webp, Cloudinary `carteles-eventos`; borra el anterior solo si nadie lo usa), `POST /:id/duplicar` (1-31 fechas `YYYY-MM-DD`, transacción, misma serie y hora de Tlaxcala, **201**/**200**, `omitidas`, `FECHA_PASADA`), `POST /:id/cancelar` (`alcance` `dia|serie`, `aviso` 5-200, `updateMany` con `$inc __v`; `EVENTO_CANCELADO`/`EVENTO_TERMINADO`/`EVENTO_SIN_SERIE`/`EVENTO_ESTADO_INVALIDO`), `DELETE /:id` (solo borradores; borrado físico; limpia cartel). Permisos nuevos `eventos:leer`, `eventos:crear`, `eventos:editar`, `eventos:cancelar` (`admin/helpers/permisos.js:45-50`; solo `SUPERADMIN` vía `*`; `MODERADOR` ninguno). (3) **Errores nuevos** (`errors/error-classes.js:205-233`): `EventoCanceladoError` `409 EVENTO_CANCELADO`, `EventoTerminadoError` `409 EVENTO_TERMINADO`, `EventoEstadoInvalidoError` `409 EVENTO_ESTADO_INVALIDO`, `EventoDesactualizadoError` `409 EVENTO_DESACTUALIZADO`; códigos dentro de `422 VALIDATION_FAILED`: `AVISO_REQUIRED`, `FUENTE_REQUIRED`, `FECHA_PASADA`, `EVENTO_SIN_SERIE`, `MUNICIPIO_NO_EXISTE`, `LOCALIDAD_FUERA_DEL_MUNICIPIO`, `PUNTO_FUERA_DEL_MUNICIPIO`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`. Reutiliza `InsigniaRequiredError` (ya documentado). (4) **Limiters nuevos**: `eventosLecturaUsuarioLimiter` (`middlewares/rate-limiter.js:409-414`, 15 min/100, clave usuario, `READ_BLOCKED`) y `eventosEscrituraUsuarioLimiter` (`:417-422`, 15 min/30, clave usuario, `EVENTO_BLOCKED`); `adminEventosLecturaLimiter` (`admin/middlewares/rate-limiter.js:190-205`, 15 min/300) y `adminEventosEscrituraLimiter` (`:210-225`, 15 min/120; tope alto a propósito por «Duplicar»), ambos clave `Admin._id` (fallback IP), `ADMIN_EVENTOS_BLOCKED`. (5) **`admin-auth-totp.md`**: `GET /api/v1/admin/auth/me` documenta que `permisos` puede incluir `eventos:leer|crear|editar|cancelar` (solo `SUPERADMIN` vía `*`). (6) **Re-baseline de citas en este README**: montaje de `models/server.js` (`:86-91` helmet, `:93-121` cors, `:123`, `:125`, `:127`, `:129`, `:131`, rutas `:136-154`, 404 `:157-158`, errorHandler `:162`), middlewares de sesión del panel (`admin/middlewares/verificar-sesion.js:35-64,72-98,109-115`), catálogo/roles (`admin/helpers/permisos.js:15-59,62-76`), `requiereInsignia` (ahora también en las 4 rutas de `/api/eventos`), tabla de clases de error (`GoneError :236`, `ValidationError :243`, `RateLimitError :254`, `InternalError :267`, más filas `Evento*`) e I3. `docs/api/inventario-endpoints.json` ya está en `"total": 116` y `"actualizado": "2026-12-28"` (corrida del `sincronizador`; esta corrida no lo tocó). Detalle: `2026-12-28_17-36-36_documentacion-endpoints.md`.

> **Revisión 2026-12-29 (Explorar V4: avisos de eventos — delta del sincronizador).** **0 endpoints nuevos, 0 eliminados; el total sigue en 116** (red social 71 + panel 45). Rama `desarrollo`, HEAD `affa82b`; commits `4b989c9` (V4: recordatorio y avisos de cambio) y `affa82b` (hallazgos del code review). **No hay cambios de contrato en rutas, parámetros, respuestas ni errores de los endpoints**; cambia el catálogo de notificaciones y el comportamiento asíncrono de eventos. (1) `Notificacion.tipo` pasa de 9 a **11 valores**, con `evento_recordatorio` y `evento_cambio` (`models/Notificacion.js:29-33`), y `tipoReferencia` admite `'Evento'` (`:42`); `GET /api/notificaciones?tipo=` acepta ambos sin tocar el router (`routes/notificaciones.js:71`). (2) Nueva preferencia `push.evento_recordatorio` (default `true`, `helpers/preferencias-notificaciones.js:19-24`; campo sin default en `models/Usuario.js:165-173`) → **9 claves** (6 de push + 3 de correo); `evento_cambio` **no tiene clave** (no silenciable: `PUT /preferencias` con `push.evento_cambio` → `400 BAD_REQUEST` "Preferencia no válida: push.evento_cambio"; para dejar de recibirlo se quita «Voy a ir»). `GET /estado`, `GET /preferencias` y `PUT /preferencias` devuelven las 9 claves. (3) **Avisos de eventos (V4)** (`helpers/avisos-eventos.js`, `jobs/avisos-eventos.js` importado en `app.js:7`): solo **in-app + push** (sin correo hasta V4b), por `notificar()`, `emisor: null`, `tipoReferencia: 'Evento'`, `referencia` **omitida** en la lista (solo se resuelve `Posteo`), `enlace: "/explorar/evento/<id>"`, push `tag: evento:<id>` y `data: { eventoId }`. `evento_recordatorio` se envía cuando toca `recordarAt` (cron cada 5 min; at-most-once: `recordadoAt` antes de enviar; lo atrasado no sale de madrugada salvo uno de las 23:xx con <1 h de atraso en 00:00–00:59, excepción implementada en `helpers/avisos-eventos.js:65-71`; hasta 500 por corrida). `evento_cambio` (cambio importante o cancelación) se dispara tras responder en el panel (`admin/controllers/eventos.js:214,354`, `trasResponder`) y por el cron; lease `avisando` de 2 min, `versionAvisada` al final, reconciliación contra `Notificacion`, agrupación de cancelación de serie por persona con el enlace al día más próximo; `AsistenciaEvento` suma `inicioEvento` y `avisando` (`models/AsistenciaEvento.js:40,48`). (4) **Documentado in place:** `notificaciones.md` (enum 11, filas y sección «Avisos de eventos (V4)», defaults/claves 9, ejemplos de `GET /estado`, `GET/PUT /preferencias`, `GET /api/notificaciones?tipo=` con los tipos nuevos, `evento_cambio` en no silenciables, re-baseline de citas de `helpers/preferencias-notificaciones.js`), `eventos.md` (frases obsoletas de V3 «no se envía ningún aviso» corregidas, `AsistenciaEvento` con los campos nuevos, `inicioEvento` en `PUT /:id/asistencia` `controllers/eventos.js:182`, notas de `PUT`/`DELETE` y sección «Avisos de eventos (V4)», re-baseline de citas desplazadas +1 desde `:182`), `admin-eventos.md` (notas de `PUT /:id` y `POST /:id/cancelar` con `evento_cambio` tras responder, `cambiosPorAvisar` actualizado, re-baseline de todas las citas de `admin/controllers/eventos.js`: +1/+2 antes de `publicar`, +3 hasta `cancelar` y +4 después; 378 líneas). Sin cambios en rate limiters, clases de error, middlewares de sesión ni permisos; las 4 rutas de `/api/eventos` y las 9 del panel conservan sus cadenas. Orden de despliegue (PR3 del code review): app con los tipos nuevos antes que el backend; «Voy a ir» sigue sin publicarse. `docs/api/inventario-endpoints.json` ya está en `"total": 116` (corrida del `sincronizador`; esta corrida no lo tocó). Detalle: `2026-12-29_15-44-41_documentacion-endpoints.md`.
>
> **Revisión 2026-12-29 (Explorar V4b y V4c: correos de eventos y resumen semanal — delta del sincronizador).** **0 endpoints nuevos, 0 eliminados; el total sigue en 116** (red social 71 + panel 45). Rama `desarrollo`, HEAD `7cb1e9b`; commits `4043f0e` + `4c7b996` (V4b: correo de cancelación y de cambio de última hora) y `cc6df5c` + `7cb1e9b` (V4c: resumen semanal «Este fin en Tlaxcala»). **No hay rutas, parámetros ni errores nuevos**; cambian el catálogo de notificaciones, la cuota de `info` y algunos campos/efectos de los endpoints de eventos y campañas. (1) `Notificacion.tipo` pasa de 11 a **12 valores** con `resumen_semanal` (`models/Notificacion.js:30-34`) y `tipoReferencia` admite `'ResumenSemanal'` (`:43`); nueva preferencia `push.resumen_semanal` (default `true`, `helpers/preferencias-notificaciones.js:10-25`; campo sin default en `models/Usuario.js:165-180`) → **10 claves** (7 de push + 3 de correo); `correo.resumen_semanal` todavía no existe (`PUT /preferencias` → 400). `OPCIONES_PUSH` agrega `timeout: 10_000` (`helpers/notificar.js:11`). (2) **V4b** (`helpers/correos-eventos.js`, `jobs/avisos-eventos.js:10`, `email/plantilla-correo-aviso-evento.js`): correo de cancelación (siempre) y de cambio de última hora (<24 h y sin contar solo `fin`); cola `AsistenciaEvento.correoAviso` (`models/AsistenciaEvento.js:17-39,60`), disparo interno `Evento.correoCambio` (`models/Evento.js:47-60,153`, nunca sale en la API), cron cada 5 min, 10 por corrida, 40/h desde `info` con `uso: 'aviso'`, `incierto` no se reenvía, no mira `correo.sistema`, sin enlace de baja. En el panel: `GET /api/v1/admin/eventos/:id` agrega `correoPorAvisar` y `correos` (`admin/controllers/eventos.js:151-181`); `PUT /:id` agrega `avisoPorCorreo` (`:197-236`); `POST /:id/cancelar` manda siempre correo (un solo correo por persona en alcance serie). En la app: `evento_cambio` también manda correo; los 4 endpoints de `/api/eventos` no cambian de forma. (3) **V4c** (`helpers/resumen-semanal.js`, `jobs/resumen-semanal.js:8`, `models/ResumenSemanal.js`): resumen semanal «Este fin en Tlaxcala» los jueves 10:00–20:55 (Tlaxcala), una vez por semana y una por persona, mínimo 3 eventos (serie = uno), solo fundadores durante la prueba, **solo in-app + push** (sin correo), `mensaje` multilínea, `enlace: "/explorar?cuando=fin&origen=resumen"`, push `tag: "resumen-semanal"`; si el proceso se corta desde las 20:45 ya no se retoma. (4) **Cuota de `info` (V4b):** `GET /api/v1/admin/campanas/:campana/estado` (y `vista-previa`/detalle) muestran `dia.max` **60** en `info` para campaña normal (100 en `legal`/`soporte` y con obligatorio activo): `CORREO_RESERVA_AVISOS` (default 40, no desactivable por env) aparta lo de los avisos; `usados` incluye avisos y **puede pasar de `max`** (`admin/helpers/cuota-correo.js:24,36-41`; `uso: 'campana'|'obligatorio'|'aviso'`). Documentado in place en `notificaciones.md` (enum 12, 10 claves, secciones V4b/V4c, ejemplos de `/estado`, `GET/PUT /preferencias`, `GET /api/notificaciones`), `eventos.md` (re-baseline de `controllers/eventos.js` tras extraer `helpers/localidades-eventos.js`, correo V4b y nota V4c), `admin-eventos.md` (campos nuevos, `correoCambio` interno, re-baseline de citas), `admin-campanas.md` (cuota de `info` 60, ejemplos, re-baseline de `admin/controllers/campanas.js` +1 y helpers) y este README. `docs/api/inventario-endpoints.json` ya está en `"total": 116` y `"actualizado": "2026-12-29"` (corrida del `sincronizador`; esta corrida no lo tocó). Detalle: `2026-12-29_20-46-19_documentacion-endpoints.md`.
>
> **Revisión 2026-12-29 (Explorar V4d: medición de uso — sin endpoints nuevos).** **0 endpoints nuevos, 0 eliminados; el total sigue en 116** (red social 71 + panel 45). Rama `desarrollo`, HEAD `4d51e02`; commits `4d51e02` (V4d) y `63af983` (code review: C1 sin cambio, MongoDB reintenta el choque de visitas simultáneas). Refs: code review `engineering/working/code-reviews/2026-12-29-code-review-medicion-uso-explorar-v4d.md` (PR1 resuelto en esta corrida), QA `engineering/working/qa/2026-12-29-qa-medicion-uso-v4d.md`, plan `engineering/working/implementation-plans/2026-12-22-plan-explorar.md` §7/§8, `AGENTS.md` → «Medición de uso (V4d, 2026-12-29)». **No cambian rutas, parámetros, respuestas, errores, limiters ni permisos de los 4 endpoints de `/api/eventos`.** Lo observable: `GET /api/eventos` anota la visita después de responder con `trasResponder` (`controllers/eventos.js:120-122`) en `UsoExplorar` (`models/UsoExplorar.js`, creado en V1): un documento por persona y día de Tlaxcala (`dia` `YYYY-MM-DD`), `capas` con `$addToSet` (`['eventos']` hoy; `movimiento` prevista), `origen` de la primera visita del día con `$setOnInsert` (`menu|resumen|aviso`; ausente, repetido o desconocido = `menu`), TTL 60 días (`expiraAt`), índice único `(usuario, dia)`, sin timestamps, IP ni user-agent; privado: nunca sale en la API. Transparente para el cliente: un fallo de escritura solo se loguea (`helpers/tras-responder.js:16-22`) y la respuesta 200 no cambia. Solo cuenta la lista (también servida de la caché de 60 s); la ficha `GET /:id`, `PUT`/`DELETE /:id/asistencia` y las peticiones rechazadas no cuentan. `origen` deja de ignorarse. El borrado de cuenta ya elimina sus documentos (`controllers/usuarios.js:501`; cron `jobs/functions/cron-jobs-functions.js:249`). Reporte de totales `scripts/reporte-explorar.js` (solo lectura, solo totales, Console de App Platform; 8 semanas que caben en 60 días; `alcance` solo en la semana que termina hoy — correr cada semana y anotar). **Documentado in place en `eventos.md`** (sección «Medición de uso (V4d)», fila y nota de `origen`, notas de frontend del `GET /` y de la ficha `GET /:id`, re-baseline de todas las citas de `controllers/eventos.js`, 190 → 195 líneas: +2 imports y +3 del bloque `trasResponder`) y en este README. Drift corregido: `eventos.md` decía que `origen` «hoy se ignora» (PR1 del code review). Sin errores, limiters ni permisos nuevos y sin cambios en `docs/api/inventario-endpoints.json` (propiedad del `sincronizador`; sigue en 116). Detalle: `2026-12-29_22-02-21_documentacion-endpoints.md`.

---

## Índice de archivos

| Archivo | Dominio | Endpoints |
|---|---|---|
| [bienvenida.md](bienvenida.md) | Raíz y health check | 2 |
| [auth.md](auth.md) | Autenticación de usuarios (verificación, login, recuperación, refresh, logout, me, sesiones activas) | 13 |
| [usuarios.md](usuarios.md) | Perfil de usuario (alta, consulta por URL, actualización, cambio de contraseña, baja, nuevos usuarios, enlace del grupo de fundadores) | 7 |
| [uploads.md](uploads.md) | Imagen de perfil | 1 |
| [posteos.md](posteos.md) | Posteos (feed, detalle, perfil, alta, edición, eliminación, ubicación) | 7 |
| [likes.md](likes.md) | Likes de posteos | 3 |
| [followers.md](followers.md) | Seguidores / seguidos / sugerencias | 5 |
| [favoritos.md](favoritos.md) | Favoritos | 3 |
| [comentarios.md](comentarios.md) | Comentarios de posteos | 5 |
| [reportes.md](reportes.md) | Reportes de posteos | 1 |
| [municipios-ubicacion.md](municipios-ubicacion.md) | Catálogo de municipios/localidades y geolocalización inversa | 4 |
| [notificaciones.md](notificaciones.md) | Notificaciones in-app, Web Push, dispositivos y preferencias | 13 |
| [soporte.md](soporte.md) | Ayuda y soporte (correo) | 1 |
| [early-access.md](early-access.md) | Acceso anticipado y captura de atribución de influencers | 2 |
| [eventos.md](eventos.md) | Explorar: eventos para la app (lista, ficha y «Voy a ir») | 4 |
| [admin-auth-totp.md](admin-auth-totp.md) | Panel: login en 2 pasos, sesión, cambio de contraseña y TOTP | 10 |
| [admin-cuentas.md](admin-cuentas.md) | Panel: cuentas de administrador | 3 |
| [admin-moderacion.md](admin-moderacion.md) | Panel: moderación de reportes y ocultamiento de posteos | 7 |
| [admin-influencers.md](admin-influencers.md) | Panel: influencers / early access | 5 |
| [admin-campanas.md](admin-campanas.md) | Panel: campañas (vista previa, prueba, envíos del módulo Fase 7 + correo/obligatorios/inciertos y texto libre T9/T10) | 11 |
| [admin-eventos.md](admin-eventos.md) | Panel: eventos de Explorar (borradores, publicación, cartel, duplicado y cancelación) | 9 |

**Total: 116 endpoints** (red social 71 + panel 45). El conteo por dominio está al final de la tabla de endpoints.

---

## Convenciones globales

### Montaje y orden de middlewares globales (`models/server.js`)

Orden real de registro (aplica antes de cualquier ruta):

1. `helmet` (CSP desactivada; `crossOriginResourcePolicy: cross-origin`) — `models/server.js:86-91`
2. `cors` con `credentials: true`, allow-list y `exposedHeaders` (`Retry-After`, `RateLimit-*`) — `models/server.js:93-121`
3. `cookieParser()` — `:123`
4. `express.static('public')` — `:125`
5. `express.json()` (límite por defecto de body-parser: **100 kb**) — `:127`
6. `validarOrigen` (CSRF por Origin/Referer en métodos mutantes) — `:129` → `middlewares/validar-origen.js`
7. `traceId` (genera `req.traceId` y el header `X-Trace-Id`) — `:131` → `middlewares/trace-id.js`
8. Rutas (en el orden de los `app.use` de `models/server.js:136-154`; `eventos` app en `:150`, `admin` en `:152`)
9. 404 catch-all → `NotFoundError` (`code: NOT_FOUND`) — `:157-158`
10. `errorHandler` — `:162`

**Consecuencia:** los errores de CORS y de CSRF se producen **antes** de `traceId`, por lo que su `trace_id` es `"unknown"` y no llevan `X-Trace-Id` (ver §Hallazgos).

### Autenticación

| Ámbito | Cookies | Secreto (variable) | Expiración | Atributos |
|---|---|---|---|---|
| Usuarios — access | `accessToken` | `ACCESS_TOKEN_SECRET` | `ACCESS_TOKEN_EXPIRY`; default en código **`1h`** (`helpers/tokensUtils.js:20`), igual que `.env.example` | `httpOnly`, `secure`, `sameSite: none`, `path: /`, `maxAge` **derivado del `exp`** del JWT (`helpers/tokensUtils.js:88-106`). Claims `{ id, tokenVersion, sid }`, solo HS256 (`helpers/tokensUtils.js:7-9,23-24`) |
| Usuarios — refresh | `refreshToken` | `REFRESH_TOKEN_SECRET` | `REFRESH_TOKEN_EXPIRY` (default `7d`), con tope absoluto de sesión `SESION_MAX_ABSOLUTA_DIAS` (default 90, `helpers/vigencia-sesion.js:14,56-68`) | igual (`maxAge` derivado del `exp`). Claims `{ id, tokenVersion, sid, jti, type: "refresh" }`. **Una fila `UserToken` por sesión** (`sessionId` = `sid`, hash SHA-256 del refresh vigente, `tokenAnterior`/`rotadoAt`, `expiraEn` con TTL, metadata de IP/UA y `riesgo.motivos`; `models/UserToken.js:7-90`) |
| Panel — access | `adminAccessToken` | `ADMIN_ACCESS_TOKEN_SECRET` | `ADMIN_ACCESS_TOKEN_EXPIRY` (default `10m`) | `httpOnly`, `secure`, `sameSite: none`, **`path: /api/v1/admin`**, `maxAge` derivado del `exp` (`admin/helpers/sesiones.js:38-42`) |
| Panel — refresh | `adminRefreshToken` | `ADMIN_REFRESH_TOKEN_SECRET` | `ADMIN_REFRESH_TOKEN_EXPIRY` (default `4h`) | igual; hash en `AdminToken` |
| Panel — preAuth | (body `preAuthToken` o header `x-preauth-token`) | `ADMIN_PREAUTH_SECRET` | `5m` fijo (`admin/helpers/tokens.js:54`) | No abre rutas del panel |
| Atribución | `early_access_atribucion` | `EARLY_ACCESS_ATTR_SECRET` (fallback a `ACCESS_TOKEN_SECRET` **solo fuera de producción**) | 30 días | `httpOnly`, `secure` en prod, **`sameSite: lax`**, `path: /api/early-access` (`helpers/atribucion.js:271-277`) |

**Middlewares de sesión de usuario:**
- `verificarTokenSesion` (`middlewares/validar-jwt-cookies-sesion.js:58-70`, lógica en `resolverSesion` `:28-55`): exige cookie `accessToken`; verifica firma HS256 y expiración; exige claim `sid`; consulta **en paralelo** `Usuario.findById` y `UserToken.exists({ sessionId: sid, userId, expiraEn > now })` (sin caché); aplica `errorEstadoCuenta` (`helpers/estado-cuenta-sesion.js:17-28`) y compara `tokenVersion`. Deja `req.usuario` (ObjectId string) y **`req.sessionId`** (el `sid`). Un fallo de BD → 500, nunca 401.
- `verificarTokenSesionOpcional` (`:74-87`): misma lógica, pero **nunca** responde error (tampoco ante fallo de BD); si falla deja `req.usuario` y `req.sessionId` sin definir. Una sesión revocada se trata como anónima.
- `requiereInsignia(tipo)` (`middlewares/requiere-insignia.js:31-50`): fábrica que exige la insignia `tipo` (`Usuario.insignias.tipo`, enum actual `['fundador']`, `models/Usuario.js:202-209`). Va **después** de `verificarTokenSesion` (usa `req.usuario`); valida `tipo` contra el enum del modelo al montar (`:21,31-34`); consulta `Usuario.exists({ _id: req.usuario, 'insignias.tipo': tipo })` en cada request sin caché (`:42-46`); sin la insignia → `403 INSIGNIA_REQUIRED` con `extras.insignia` (`:47`); sin `req.usuario` o fallo de BD → `500`, nunca `403` (`:37-40,44-46`). Está montado en `GET /api/usuarios/fundadores/grupo` (`routes/usuarios.js:25-30`) y, desde 2026-12-28 y en prueba con Usuarios Fundadores (D5), en las 4 rutas de `/api/eventos` (`routes/eventos.js:19-20`; al abrir a todos se quita).

### Errores comunes de la sesión de usuario

Toda ruta con `verificarTokenSesion` puede responder estos errores **antes** de llegar al controlador. Decidir siempre por `code`, nunca por `detail`.

| Status | code | title | detail | Cuándo | Dónde | Acción del frontend |
|---|---|---|---|---|---|---|
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" | Sin cookie `accessToken` | `middlewares/validar-jwt-cookies-sesion.js:60` | Intentar `POST /api/auth/refresh` una vez |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido" | Access vencido, firma inválida o algoritmo ≠ HS256 | `:34` | Intentar `POST /api/auth/refresh` una vez |
| 401 | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." | Access sin `sid` (anterior al rediseño), o su sesión ya no existe o venció (logout, cierre remoto, cambio/reset de contraseña, borrado de cuenta, TTL) | `:38`, `:46` (clase `errors/error-classes.js:59-63`) | **No** refrescar: limpiar estado local e ir al login |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido - usuario no existe" | Usuario inexistente o `estatus: 4` | `helpers/estado-cuenta-sesion.js:20` vía `:48-49` | Ir al login |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `estatus: 0` o `email_validated: false` | `helpers/estado-cuenta-sesion.js:23` vía `:48-49` | Ir a verificación |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `estatus` 2 (violó reglas) o 3 (suspendida); **la sesión no se borra** (decisión B1) | `helpers/estado-cuenta-sesion.js:26` vía `:48-49` (clase `errors/error-classes.js:78-82`) | **No** refrescar: cerrar sesión local y mostrar "cuenta restringida" |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión expirada - inicia sesión nuevamente" | `tokenVersion` distinto con la sesión todavía viva (en la práctica casi inalcanzable: toda revocación con `tokenVersion++` borra también las filas) | `:51-53` | Intentar refresh; el refresh responderá `SESSION_REVOKED` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | Genérico fuera de desarrollo | Fallo de BD en el middleware | `:67-68` → `middlewares/error-handler.js:113-123` | Error genérico; no cerrar sesión |

Orden de evaluación (`resolverSesion`, `:28-55`): firma → `sid` → (consultas en paralelo) sesión viva → estado de la cuenta → `tokenVersion`. Por eso una cuenta suspendida **con la sesión ya cerrada** recibe `SESSION_REVOKED`, no `ACCOUNT_RESTRICTED`. El mismo `errorEstadoCuenta` lo aplica `POST /api/auth/refresh` (ver [auth.md](auth.md)).

**Middlewares de sesión del panel:**
- `verificarSesionAdmin` (`admin/middlewares/verificar-sesion.js:35-64`): cookie `adminAccessToken`; carga `Admin`; 403 si `activo: false`; compara `tokenVersion` (`tv`). Deja `req.admin`.
- `validarPreAuthToken` (`:72-98`): body `preAuthToken` (o header `x-preauth-token`); exige claim `preauth: true`.
- `verificarSesionOPreAuth` (`:109-115`): si viene `preAuthToken` usa ese; si no, la cookie.
- `verificarPermisoAdmin('<recurso>:<acción>')` (`admin/middlewares/verificar-permiso.js:18-29`): 403 si el permiso no está en `Admin.permisos` (o `*`). Catálogo en `admin/helpers/permisos.js:15-59`.

**Roles del panel** (`admin/helpers/permisos.js:62-76`): `SUPERADMIN = ['*']`; `MODERADOR` = `moderacion:leer`, `moderacion:resolver`, `moderacion:descartar`, `moderacion:recategorizar`, `posteos:ocultar`, `posteos:restaurar`. **`MODERADOR` no tiene `influencers:*`, `campanas:*`, `eventos:*` ni `cuentas:*`** (el enum `Admin.rol` solo admite `SUPERADMIN` y `MODERADOR`). Desde 2026-12-28 el catálogo incluye `eventos:leer`, `eventos:crear`, `eventos:editar`, `eventos:cancelar` (`:45-50`; solo `SUPERADMIN` vía `*`).

### Formato de éxito

Helpers: `helpers/responder.js` (`responder`, `responderPaginado`).

```json
{ "success": true, "msg": "Texto opcional", "data": { ... } }
```

- `msg` solo aparece si el controlador lo pasa; `data` solo si existe.
- **Excepciones al envelope** (no usan `responder`):
  - `GET /` y `GET /api/health` → JSON plano (`controllers/bienvenida.js`).
  - `POST /api/early-access` → `{ "ok": true, "contacto": "...", "msg": "..." }` (`controllers/earlyaccess.js:65-69`), contrato intencional según AGENTS.md.
  - `GET /api/early-access/atribucion` → `204` sin cuerpo.
  - `validarUrlUsuario` (en `GET /api/usuarios/:url`) puede responder `200` con `{ success, msg: "La URL ha cambiado", data: { urlActual, redirect: "permanent" } }` y cabecera `Location` **sin código 301** (`middlewares/validar-url-usuario.js:16-26`).

**Respuesta paginada** (`responderPaginado`, `helpers/responder.js:46-63`):

```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 1, "limit": 15, "total": 42, "totalPages": 3,
    "next": "/api/posteos?page=2&limite=15",
    "prev": null
  }
}
```

Nota: en las respuestas paginadas **no viene `msg`**. Los enlaces `next`/`prev` son rutas relativas que reconstruyen el query con `page`, `limite` **y los filtros extra** que el controlador pase en `extraQuery` (hoy: `tipo` en `GET /api/notificaciones`; `orden` y `cursor` en `GET /api/comentarios/:posteoId/comentarios`; `municipio`, `localidadClave` y `siguiendo` en `GET /api/posteos`, `helpers/responder.js:38-44`). Nunca emiten `limit`.

### Paginación

- Parámetro canónico: **`limite`**. Alias de compatibilidad: **`limit`** (`req.query.limite ?? req.query.limit`).
- `page` default `1`.
- **Los valores por defecto y los límites NO son uniformes** (ver tabla):

| Endpoint | Default `limite` | Máximo | Cómo se valida |
|---|---|---|---|
| `GET /api/posteos` | 15 | **50** | `isInt({min:1,max:50})` para `limite`/`limit` y `isInt({min:1,max:1000})` para `page` → 422 |
| `GET /api/posteos/usuario/:idUsuario` | 15 | **50** | `isInt({min:1,max:50})` para `limite`/`limit` y `isInt({min:1,max:1000})` para `page` → 422 |
| `GET /api/comentarios/:posteoId/comentarios` | **10** | **100** (clamp silencioso) | `isNumeric()` + clamp `Math.min(100, …)` |
| `GET /api/favoritos` | 15 | sin máximo | `isNumeric()` + mínimo 1 (clamp) |
| `GET /api/notificaciones` | **20** | **100** (clamp silencioso) | clamp mínimo 1 + `Math.min(100, …)`; filtro `tipo` validado con 422 |
| `GET /api/v1/admin/moderacion/reportes` | 15 | **100** | `isInt({min:1,max:100})` → 422 |
| `GET /api/v1/admin/influencers` | 15 | **100** | `isInt({min:1,max:100})` → 422 |
| `GET /api/v1/admin/campanas/:campana/envios` | 15 | **100** | `isInt({min:1,max:100})` → 422 (alias `limit`; `page` 1–10000) |
| `GET /api/v1/admin/eventos` | **20** | **100** | `isString().isInt({min:1,max:100})` → 422 (alias `limit`; `page` 1–10000; `desde`/`hasta`/`revision`/`estado` opcionales) |

- **`GET /api/followers/sugerencias` NO es paginado** (2026-12-10): su `limite` opcional (default **6**, `isInt({min:1,max:20})` → 422) solo acota el largo de la lista (`controllers/followers.js:239,295`); no acepta `page` ni el alias `limit` — el controlador lee únicamente `req.query.limite`. La convención global del alias `limit` no aplica a este endpoint.
- En el panel, `page` tiene máximo `10000` (`isInt({max:10000})`, 422 si excede).
- **`page=0` / `limite=0` en `GET /api/posteos` o `/usuario/:id`:** los rechaza el validador con **422** (`isInt({min:1})`); ya no llegan a `skip`/`limit` de MongoDB.
- En notificaciones y comentarios el tope de 100 es un **clamp silencioso** (no hay 422); en el panel y en el feed es validación con 422 (feed: `page` 1–1000 y `limite` 1–50).

### Formato de error (RFC 9457)

Implementado en `middlewares/error-handler.js` y en las clases de `errors/`. Forma real de la respuesta (`errors/app-error.js:40-51`):

```json
{
  "type": "about:blank",
  "title": "Authentication Required",
  "status": 401,
  "detail": "No hay token en la petición",
  "instance": "/api/usuarios/update",
  "code": "UNAUTHORIZED",
  "trace_id": "req_829a8f1b-be1"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `type` | string | Siempre `"about:blank"` |
| `title` | string | Título fijo por clase (tabla abajo) |
| `status` | number | Código HTTP |
| `detail` | string | Mensaje específico. **4xx: se devuelve tal cual, también en producción. 5xx: fuera de `NODE_ENV=development` se sustituye por `"Ocurrió un error inesperado. Por favor, intente más tarde."`** (`middlewares/error-handler.js:36-45`) |
| `instance` | string | `req.originalUrl` |
| `code` | string | Código machine-readable (**en MAYÚSCULAS** en el código real) |
| `trace_id` | string | `req.traceId` (cabecera de cliente `X-Trace-Id` o `req_<uuid12>`) |
| `errors` | array | Solo en validación/conflicto de correo: `[{ field, code, message }]` |
| `retry_after` | number | Solo en `RateLimitError` (segundos) |
| `stack` | string | **Solo con `NODE_ENV=development`** |

**Clases de error del dominio** (`errors/error-classes.js`):

| HTTP | Clase | `code` (real) | `title` | Línea |
|---|---|---|---|---|
| 400 | `BadRequestError` | `BAD_REQUEST` | `Bad Request` | `:14` |
| 401 | `AuthenticationError` | `UNAUTHORIZED` | `Authentication Required` | `:21` |
| 401 | `InvalidCurrentPasswordError` (default "La contraseña actual es incorrecta"; **no** disparar refresh) | `INVALID_CURRENT_PASSWORD` | `Authentication Required` | `:33` |
| 401 | `ExpiredTokenError` (default "El enlace ha expirado"; enlaces de correo) | `TOKEN_EXPIRED` | `Authentication Required` | `:47` |
| 401 | `SessionRevokedError` (default "La sesión fue cerrada. Inicia sesión nuevamente."; **no** disparar refresh) | `SESSION_REVOKED` | `Authentication Required` | `:59` |
| 403 | `ForbiddenError` | `FORBIDDEN` | `Forbidden` | `:66` |
| 403 | `AccountRestrictedError` (default "Tu cuenta está restringida"; estatus 2/3) | `ACCOUNT_RESTRICTED` | `Forbidden` | `:78` |
| 403 | `InsigniaRequiredError` (default "Esta función está disponible por ahora solo para Usuarios Fundadores."; añade `extras.insignia`; **no** es error de sesión: decidir por `code`) | `INSIGNIA_REQUIRED` | `Forbidden` | `:91-95` |
| 404 | `NotFoundError` | `NOT_FOUND` | `Resource Not Found` | `:98` |
| 409 | `ConflictError` | `CONFLICT` | `Conflict` | `:105` |
| 409 | `InfluencerCodeNotReusableError` | `INFLUENCER_CODE_NOT_REUSABLE` | `Conflict` | `:119` |
| 409 | `EventoCanceladoError` (default "El evento está cancelado") | `EVENTO_CANCELADO` | `Conflict` | `:208-212` |
| 409 | `EventoTerminadoError` (default "El evento ya terminó") | `EVENTO_TERMINADO` | `Conflict` | `:215-219` |
| 409 | `EventoEstadoInvalidoError` (default "El evento no está en un estado que permita esta operación") | `EVENTO_ESTADO_INVALIDO` | `Conflict` | `:222-226` |
| 409 | `EventoDesactualizadoError` (default "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo.") | `EVENTO_DESACTUALIZADO` | `Conflict` | `:229-233` |
| 410 | `GoneError` (**no se usa en ningún endpoint**) | `GONE` | `Gone` | `:236` |
| 422 | `ValidationError` | `VALIDATION_FAILED` | `Validation Failed` | `:243` |
| 429 | `RateLimitError` | `RATE_LIMIT_EXCEEDED` | `Rate Limit Exceeded` | `:254` |
| 500 | `InternalError` | `INTERNAL_ERROR` | `Internal Server Error` | `:267` |

> **Nota (2026-12-28):** las líneas de las clases posteriores a `AccountRestrictedError` se re-baselizaron tras insertar el bloque «Eventos de Explorar» (`Evento*`, `errors/error-classes.js:205-233`), que se documenta en [admin-eventos.md](admin-eventos.md) y [eventos.md](eventos.md). El bloque «Campañas» (`Campana*`, `errors/error-classes.js:129-203`) se documenta en [admin-campanas.md](admin-campanas.md). `InsigniaRequiredError` se emite desde `requiereInsignia('fundador')` en `GET /api/usuarios/fundadores/grupo` (ver [usuarios.md § Error 403 INSIGNIA_REQUIRED](usuarios.md#error-403-insignia_required-fase-8-t1)) y, en prueba con Usuarios Fundadores, en las 4 rutas de `/api/eventos` (ver [eventos.md](eventos.md)).

**Errores generados por el error handler** (`middlewares/error-handler.js`):

| Origen | HTTP | `code` | `title` | Línea |
|---|---|---|---|---|
| Multer `LIMIT_*` (no mapeado) | 400 | `FILE_ERROR` | `File Upload Error` | `:48-63` |
| Error de express-validator (`.array()`) | 422 | `VALIDATION_FAILED` | `Validation Failed` | `:66-82` |
| JSON malformado (`entity.parse.failed`) | 400 | `INVALID_JSON` | `Invalid JSON` | `:85-95` |
| Duplicado Mongo `E11000` (`err.code === 11000`) | 409 | `CONFLICT` (con `errors[0].code = "DUPLICATE_KEY"`) | `Conflict` | `:98-110` |
| Cualquier otro error | 500 | `INTERNAL_ERROR` | `Internal Server Error` | `:113-123` |

**Ocultamiento del `detail` en 5xx** (`:36-45`): para un `AppError` con `statusCode >= 500` y `NODE_ENV !== 'development'`, el handler reemplaza el `detail` por `"Ocurrió un error inesperado. Por favor, intente más tarde."`. El `code` sí se conserva (p. ej. `INTERNAL_ERROR`), el `trace_id` se conserva y el `stack` solo aparece en development. Los **4xx** (`BAD_REQUEST`, `VALIDATION_FAILED`, `NOT_FOUND`, `CONFLICT`, `TOKEN_EXPIRED`, `SESSION_REVOKED`, `ACCOUNT_RESTRICTED`, …) mantienen su `detail` real en producción, así que muchos `detail` citados en los dominios siguen siendo observables por el cliente. El catch-all de errores no contemplados (`:113-123`) aplica la misma regla.

### Rate limiting

Todos los limiters de la red social usan `validate: false` y responden RFC 9457 con un `code` propio (`helpers/crear-limiter.js:19-29,46-54`). Los de la red social **no incluyen `retry_after`**; sí lo incluyen los `RateLimitError` de los controladores. El almacén es **en memoria por proceso** (`express-rate-limit` por defecto) → **[REQUIERE VERIFICACIÓN MANUAL]** si hay más de una instancia desplegada.

Regla de doble capa (desde 2026-11-10): todo limiter cuya clave incluya un valor controlado por el cliente (token, correo, `sid`) lleva delante una capa IP-only. Los 5 endpoints de flujo de token comparten `flujoTokenIpLimiter` (60/15 min), `password-olvidado` tiene la capa dedicada `recuperacionSolicitudIpLimiter` (10/15 min) y `POST /api/auth/refresh` lleva `refreshIpLimiter` (300/15 min) delante del limiter por sesión. El componente de token de las claves pasa por `claveToken` (`helpers/ip-cliente.js:166-171`): SHA-256 del token trimmeado, 32 hex, case-sensitive, nunca el token crudo. La IP siempre sale de `ipCliente(req)`, nunca de `req.ip`.

**Topes por IP dimensionados para NAT/CGNAT** (`middlewares/rate-limiter.js:264-306`): los `flood*` y el polling son solo un freno anti-flood; el límite fino lo ponen los limiters por usuario que van detrás. Sus máximos se leen de env con `enteroPositivoEnv` (`helpers/entero-env.js`): valor vacío, `0`, negativo o no numérico → default. Variables: `FLOOD_LECTURA_IP_MAX` (default 3000), `FLOOD_ESCRITURA_IP_MAX` (default 600), `POLLING_IP_MAX` (default 3000). Los valores vigentes en producción se consultan en el dashboard de App Platform → **[REQUIERE VERIFICACIÓN MANUAL]**.

| Limiter | Archivo:línea | Ventana | Máximo | Clave | Código |
|---|---|---|---|---|---|
| `loginLimiter` | `middlewares/rate-limiter.js:18-32` | 15 min | 5 | IP + correo (fallback IP) | `LOGIN_BLOCKED` |
| `flujoTokenIpLimiter` | `:41-51` | 15 min | 60 | solo IP (instancia compartida por los 5 endpoints de flujo de token) | `FLOOD_BLOCKED` |
| `recuperacionSolicitudIpLimiter` | `:59-69` | 15 min | 10 | solo IP (dedicado a `password-olvidado`) | `RECOVERY_BLOCKED` |
| `recuperacionSolicitudLimiter` | `:74-88` | 15 min | 3 | IP + correo | `RECOVERY_BLOCKED` |
| `recuperacionReenvioLimiter` | `:90-104` | 15 min | 3 | IP + token | `RECOVERY_BLOCKED` |
| `recuperacionValidarTokenLimiter` | `:106-120` | 15 min | 20 | IP + token | `RECOVERY_BLOCKED` |
| `recuperacionResetLimiter` | `:122-136` | 15 min | 5 | IP + token | `RECOVERY_BLOCKED` |
| `verificacionLimiter` | `:140-154` | 15 min | 20 | IP + token | `VERIFICATION_BLOCKED` |
| `reenvioCorreoLimiter` | `:157-171` | 5 min | 3 | IP + token | `EMAIL_BLOCKED` |
| `registroLimiter` | `:174-183` | 1 h | **10** | IP | `REGISTER_BLOCKED` |
| `soporteLimiter` | `:186-195` | 15 min | 5 | IP | `SOPORTE_BLOCKED` |
| `lecturaLimiter` | `:198-207` | 15 min | 100 | IP | `READ_BLOCKED` (legacy, no se usa en rutas sociales) |
| `posteoPublicoLimiter` | `:210-219` | 15 min | 100 | IP | `POST_DETAIL_BLOCKED` |
| `refreshIpLimiter` | `:224-233` | 15 min | **300** | solo IP (delante de `refreshLimiter`) | `REFRESH_BLOCKED` |
| `refreshLimiter` | `:237-247` | 15 min | 10 | **`sid`** de la cookie `refreshToken` (ver nota al pie; `claveSesionRefresh`, `helpers/clave-limite.js:67-78`) | `REFRESH_BLOCKED` |
| `healthLimiter` | `:250-259` | 1 min | 60 | IP | `HEALTH_BLOCKED` |
| `floodLecturaIpLimiter` | `:270-279` | 15 min | **3000** (env `FLOOD_LECTURA_IP_MAX`) | IP | `FLOOD_BLOCKED` |
| `floodEscrituraIpLimiter` | `:282-291` | 15 min | **600** (env `FLOOD_ESCRITURA_IP_MAX`) | IP | `FLOOD_BLOCKED` |
| `pollingIpLimiter` | `:297-306` | 15 min | **3000** (env `POLLING_IP_MAX`) | IP (cubo propio del polling) | `FLOOD_BLOCKED` |
| `feedUsuarioLimiter` | `:309-314` | 15 min | 200 | usuario | `READ_BLOCKED` |
| `comentariosUsuarioLimiter` | `:317-322` | 15 min | 300 | usuario | `READ_BLOCKED` |
| `notificacionesUsuarioLimiter` | `:325-330` | 15 min | 120 | usuario | `READ_BLOCKED` |
| `socialUsuarioLimiter` | `:333-338` | 15 min | 300 | usuario | `READ_BLOCKED` |
| `catalogoUsuarioLimiter` | `:341-346` | 15 min | 100 | usuario | `READ_BLOCKED` |
| `posteoUsuarioLimiter` | `:349-354` | 15 min | 20 | usuario | `POSTEO_BLOCKED` |
| `comentarioUsuarioLimiter` | `:357-362` | 1 min | 10 | usuario | `COMENTARIO_BLOCKED` |
| `reporteUsuarioLimiter` | `:365-370` | 15 min | 10 | usuario | `REPORTE_BLOCKED` |
| `imagenUsuarioLimiter` | `:373-378` | 15 min | 10 | usuario | `IMAGEN_BLOCKED` |
| `cuentaUsuarioLimiter` | `:381-386` | 15 min | 10 | usuario | `CUENTA_BLOCKED` (compartido entre `PUT /api/usuarios/update`, `DELETE /api/usuarios/delete` y `GET /api/usuarios/fundadores/grupo`; decisión D4) |
| `passwordUsuarioLimiter` | `:391-396` | 15 min | 5 | usuario | `PASSWORD_BLOCKED` (compartido entre `PUT /api/usuarios/password`, `DELETE /api/usuarios/delete` y `DELETE /api/auth/sesiones/otras`) |
| `sesionesUsuarioLimiter` | `:401-406` | 15 min | 30 | usuario | `SESIONES_BLOCKED` (compartido por `GET /api/auth/sesiones` y los dos `DELETE /api/auth/sesiones*`; detrás de `floodLecturaIpLimiter`/`floodEscrituraIpLimiter`) |
| `eventosLecturaUsuarioLimiter` | `:409-414` | 15 min | 100 | usuario | `READ_BLOCKED` (Explorar: `GET /api/eventos` y `GET /api/eventos/:id`; detrás de `floodLecturaIpLimiter`) |
| `eventosEscrituraUsuarioLimiter` | `:417-422` | 15 min | 30 | usuario | **`EVENTO_BLOCKED`** (Explorar: `PUT`/`DELETE /api/eventos/:id/asistencia`, mismo cubo; detrás de `floodEscrituraIpLimiter`) |
| `earlyAccessLimiter` (POST) | `routes/earlyaccess.js:9` | 10 min (env `EARLY_ACCESS_RATE_LIMIT_WINDOW_MS`) | 5 (env `EARLY_ACCESS_RATE_LIMIT_MAX`) | IP | `EARLY_ACCESS_BLOCKED` |
| `atribucionLimiter` | `routes/earlyaccess.js:32` | 1 min (env) | 60 (env) | IP | `ATRIBUCION_BLOCKED` |
| `adminLoginLimiter` | `admin/middlewares/rate-limiter.js:28` | 15 min | 5 | IP + correo | `ADMIN_LOGIN_BLOCKED` |
| `adminTotpLimiter` | `:48` | 5 min | 5 | IP | `ADMIN_TOTP_BLOCKED` |
| `adminRefreshLimiter` | `:64` | 15 min | 10 | IP | `ADMIN_REFRESH_BLOCKED` |
| `adminModeracionLecturaLimiter` | `:80` | 15 min | 300 | `Admin._id` | `ADMIN_MODERACION_BLOCKED` |
| `adminModeracionEscrituraLimiter` | `:98` | 15 min | 60 | `Admin._id` | `ADMIN_MODERACION_BLOCKED` |
| `adminInfluencersLecturaLimiter` | `:116` | 15 min | 300 | `Admin._id` | `ADMIN_INFLUENCERS_BLOCKED` |
| `adminInfluencersEscrituraLimiter` | `:134` | 15 min | 60 | `Admin._id` | `ADMIN_INFLUENCERS_BLOCKED` |
| `adminCampanasLecturaLimiter` | `:153` | 15 min | 300 | `Admin._id` | `ADMIN_CAMPANAS_BLOCKED` (Fase 7; `POST /vista-previa` también es lectura) |
| `adminCampanasEscrituraLimiter` | `:172` | 15 min | 30 | `Admin._id` | `ADMIN_CAMPANAS_BLOCKED` (Fase 7; prueba/envío/cancelar/reintentar/inciertos) |
| `adminEventosLecturaLimiter` | `:190` | 15 min | 300 | `Admin._id` | `ADMIN_EVENTOS_BLOCKED` (V2: `GET /`, `GET /:id`) |
| `adminEventosEscrituraLimiter` | `:210` | 15 min | **120** | `Admin._id` | `ADMIN_EVENTOS_BLOCKED` (V2: otras 7 rutas; tope alto a propósito por «Duplicar») |

**Nota al pie (clave del `refreshLimiter`):** se lee **sin verificar la firma** (`sid:<uuid>` si la cookie trae un `sid` con formato UUID; `tok:<hash>` si el token es ilegible; `ip:<claveIp>` si no hay cookie). Es solo una clave de cubo, nunca una decisión de autorización; por eso el techo por IP (`refreshIpLimiter`) va obligatoriamente delante (`helpers/clave-limite.js:49-78`).

Además, `RateLimitError` (429, `code: RATE_LIMIT_EXCEEDED`) se lanza desde controladores para bloqueos de cuenta y cooldowns (login de usuario, reenvío de correo, cambio de nombre, bloqueo del panel). Esos sí incluyen `retry_after`.

### CORS y CSRF

- **CORS** (`models/server.js:91-119`): sin cabecera `Origin` → permitido. Con `NODE_ENV=development` → **todo origen permitido**. Si no: origen en `FRONTEND_URL`, `ADMIN_FRONTEND_URL` o `CSRF_ALLOWED_ORIGINS` (CSV). `credentials: true`.
  - `exposedHeaders: ['Retry-After', 'RateLimit', 'RateLimit-Policy', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset']` (`:110`): el frontend puede leer `Retry-After` y `RateLimit-*` **cross-origin** para esperar el tiempo exacto tras un `429`. No contienen datos sensibles.
  - Origen no permitido → `callback(new Error('Origen no permitido por CORS'))` → `cors` lo reenvía con `next(err)` (`node_modules/cors/lib/index.js:206`) → el error handler lo convierte en **500 `INTERNAL_ERROR`** (ver §Hallazgos).
- **CSRF** (`middlewares/validar-origen.js`): para `POST/PUT/PATCH/DELETE` se exige `Origin` (o `Referer`) en la allow-list (mismas variables que CORS, más `ADMIN_FRONTEND_URL`):
  - Sin Origin/Referer: en `NODE_ENV=production` → **403** `"Origen no permitido"` (`:49-54`); fuera de producción pasa.
  - Origin no permitido → **403** `"Origen no permitido"` (`:57-59`).
  - Origin mal formado → **403** `"Origen inválido"` (`:61`).
  - Los `GET`, `HEAD` y `OPTIONS` no se validan (`:43`).

### Cabeceras y formato de envío para el frontend

- JSON: `Content-Type: application/json` en todas las peticiones con body (salvo `PUT /api/uploads/:coleccion`, que es `multipart/form-data`).
- Todas las peticiones autenticadas deben enviar cookies: `credentials: 'include'` (o `withCredentials: true`).
- Las cookies usan `sameSite: none` + `secure: true`: requieren HTTPS en el origen de la API.
- Cabecera de respuesta `X-Trace-Id` (no está presente en los rechazos de CORS/CSRF).
- Ante un `429`, leer `Retry-After` (segundos) y `RateLimit-*`: están **expuestos por CORS** (`models/server.js:118`), así que son legibles desde el navegador cross-origin. Los 429 emitidos por los limiters de Express no traen `retry_after` en el cuerpo; los de controlador, sí.
- Si el `429` **no** es JSON (página HTML), viene de la regla de Cloudflare (300 req/10 s por IP, error 1015): trátalo como error genérico, no como un `code` de la API.

---

## Tabla de endpoints

Leyenda de auth: **Público**, **Usuario** (`verificarTokenSesion`), **Usuario + insignia** (`verificarTokenSesion` + `requiereInsignia`), **Opcional** (`verificarTokenSesionOpcional`), **Refresh** (cookie refresh), **Panel** (`verificarSesionAdmin`), **Panel+permiso** (`verificarSesionAdmin` + `verificarPermisoAdmin`), **PreAuth/Sesión** (`verificarSesionOPreAuth`).

### Bienvenida y salud — [bienvenida.md](bienvenida.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 1 | GET | `/` | Público | — |
| 2 | GET | `/api/health` | Público | `healthLimiter` |

### Auth de usuarios — [auth.md](auth.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 3 | GET | `/api/auth/verificar-correo{/:token}` | Público | `verificacionLimiter` |
| 4 | POST | `/api/auth/reenviar-correo` | Público | `reenvioCorreoLimiter` |
| 5 | POST | `/api/auth/login` | Público | `loginLimiter` |
| 6 | POST | `/api/auth/cuentas/password-olvidado` | Público | `recuperacionSolicitudLimiter` |
| 7 | POST | `/api/auth/reenviar-correo-restablecer-password` | Público | `recuperacionReenvioLimiter` |
| 8 | GET | `/api/auth/cuentas/restablecer-password/validar-token-reset-password{/:token}` | Público | `recuperacionValidarTokenLimiter` |
| 9 | POST | `/api/auth/cuentas/reestablecer-password{/:token}` | Público | `recuperacionResetLimiter` |
| 10 | POST | `/api/auth/refresh` | Refresh (cookie `refreshToken`) | `refreshIpLimiter` + `refreshLimiter` (clave `sid`) |
| 11 | POST | `/api/auth/logout` | Público (cookies opcionales; identifica la sesión por `sid`) | — |
| 12 | GET | `/api/auth/me` | Usuario | — |
| 13 | GET | `/api/auth/sesiones` | Usuario | `floodLecturaIpLimiter` + `sesionesUsuarioLimiter` |
| 14 | DELETE | `/api/auth/sesiones/otras` | Usuario + contraseña | `floodEscrituraIpLimiter` + `sesionesUsuarioLimiter` + `passwordUsuarioLimiter` |
| 15 | DELETE | `/api/auth/sesiones/:sessionId` | Usuario | `floodEscrituraIpLimiter` + `sesionesUsuarioLimiter` |

### Usuarios — [usuarios.md](usuarios.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 16 | GET | `/api/usuarios/:url` | Usuario | `floodLecturaIpLimiter` + `catalogoUsuarioLimiter` |
| 17 | POST | `/api/usuarios` | Público | `registroLimiter` |
| 18 | PUT | `/api/usuarios/update` | Usuario | `floodEscrituraIpLimiter` + `cuentaUsuarioLimiter` |
| 19 | PUT | `/api/usuarios/password` | Usuario + contraseña | `floodEscrituraIpLimiter` + `passwordUsuarioLimiter` |
| 20 | DELETE | `/api/usuarios/delete` | Usuario + contraseña | `floodEscrituraIpLimiter` + `cuentaUsuarioLimiter` + `passwordUsuarioLimiter` |
| 21 | GET | `/api/usuarios/registrados/nuevos-usuarios-registrados` | Usuario | `pollingIpLimiter` + `catalogoUsuarioLimiter` |
| 22 | GET | `/api/usuarios/fundadores/grupo` | Usuario + insignia `fundador` | `sinCache` + `floodLecturaIpLimiter` + `cuentaUsuarioLimiter` |

### Imagen de perfil — [uploads.md](uploads.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 23 | PUT | `/api/uploads/:coleccion` | Usuario | `floodEscrituraIpLimiter` + `imagenUsuarioLimiter` |

### Posteos — [posteos.md](posteos.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 24 | GET | `/api/posteos` | Usuario | `floodLecturaIpLimiter` + `feedUsuarioLimiter` |
| 25 | GET | `/api/posteos/post/:id` | Opcional | `posteoPublicoLimiter` |
| 26 | GET | `/api/posteos/usuario/:idUsuario` | Usuario | `floodLecturaIpLimiter` + `feedUsuarioLimiter` |
| 27 | POST | `/api/posteos` | Usuario | `floodEscrituraIpLimiter` + `posteoUsuarioLimiter` |
| 28 | PUT | `/api/posteos/:id` | Usuario | `floodEscrituraIpLimiter` + `posteoUsuarioLimiter` |
| 29 | DELETE | `/api/posteos/:id/ubicacion` | Usuario | `floodEscrituraIpLimiter` + `posteoUsuarioLimiter` |
| 30 | DELETE | `/api/posteos/:id` | Usuario | `floodEscrituraIpLimiter` + `posteoUsuarioLimiter` |

### Likes — [likes.md](likes.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 31 | POST | `/api/likes/:id/like` | Usuario | `floodEscrituraIpLimiter` + `socialUsuarioLimiter` |
| 32 | GET | `/api/likes/posteo/:id` | Usuario | `floodLecturaIpLimiter` + `socialUsuarioLimiter` |
| 33 | GET | `/api/likes/:id/likes/usuarios` | Usuario | `floodLecturaIpLimiter` + `socialUsuarioLimiter` |

### Followers — [followers.md](followers.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 34 | POST | `/api/followers/follow/:id` | Usuario | `floodEscrituraIpLimiter` + `socialUsuarioLimiter` |
| 35 | DELETE | `/api/followers/unfollow/:id` | Usuario | `floodEscrituraIpLimiter` + `socialUsuarioLimiter` |
| 36 | GET | `/api/followers/usuario/lista-followers/:id` | Usuario | `floodLecturaIpLimiter` + `socialUsuarioLimiter` |
| 37 | GET | `/api/followers/usuario/lista-followings/:id` | Usuario | `floodLecturaIpLimiter` + `socialUsuarioLimiter` |
| 38 | GET | `/api/followers/sugerencias` | Usuario | `floodLecturaIpLimiter` + `socialUsuarioLimiter` |

### Favoritos — [favoritos.md](favoritos.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 39 | GET | `/api/favoritos` | Usuario | `floodLecturaIpLimiter` + `socialUsuarioLimiter` |
| 40 | POST | `/api/favoritos/:posteoId` | Usuario | `floodEscrituraIpLimiter` + `socialUsuarioLimiter` |
| 41 | DELETE | `/api/favoritos/:posteoId` | Usuario | `floodEscrituraIpLimiter` + `socialUsuarioLimiter` |

### Comentarios — [comentarios.md](comentarios.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 42 | POST | `/api/comentarios/:posteoId/comentarios` | Usuario | `floodEscrituraIpLimiter` + `comentarioUsuarioLimiter` |
| 43 | GET | `/api/comentarios/:posteoId/comentarios` | Usuario | `floodLecturaIpLimiter` + `comentariosUsuarioLimiter` |
| 44 | GET | `/api/comentarios/:posteoId/comentarios/count` | Usuario | `floodLecturaIpLimiter` + `comentariosUsuarioLimiter` |
| 45 | DELETE | `/api/comentarios/:comentarioId` | Usuario | `floodEscrituraIpLimiter` + `comentarioUsuarioLimiter` |
| 46 | PUT | `/api/comentarios/:posteoId/comentarios/toggle` | Usuario | `floodEscrituraIpLimiter` + `comentarioUsuarioLimiter` |

### Reportes — [reportes.md](reportes.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 47 | POST | `/api/reportes/:posteoId` | Usuario | `floodEscrituraIpLimiter` + `reporteUsuarioLimiter` |

### Municipios y ubicación — [municipios-ubicacion.md](municipios-ubicacion.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 48 | GET | `/api/municipios` | Usuario | `floodLecturaIpLimiter` + `catalogoUsuarioLimiter` |
| 49 | GET | `/api/municipios/:claveMunicipio/localidades` | Usuario | `floodLecturaIpLimiter` + `catalogoUsuarioLimiter` |
| 50 | POST | `/api/ubicacion/reverse` | Usuario | `floodEscrituraIpLimiter` + `catalogoUsuarioLimiter` |
| 51 | GET | `/api/ubicacion` | Usuario | `floodLecturaIpLimiter` + `catalogoUsuarioLimiter` |

### Notificaciones — [notificaciones.md](notificaciones.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 52 | POST | `/api/notificaciones/subscribe` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |
| 53 | POST | `/api/notificaciones/unsubscribe` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |
| 54 | GET | `/api/notificaciones/vapidPublicKey` | **Público** (sin sesión desde 2026-11-25) | `floodLecturaIpLimiter` |
| 55 | GET | `/api/notificaciones/estado` | Usuario | `floodLecturaIpLimiter` + `notificacionesUsuarioLimiter` |
| 56 | GET | `/api/notificaciones/preferencias` | Usuario | `floodLecturaIpLimiter` + `notificacionesUsuarioLimiter` |
| 57 | PUT | `/api/notificaciones/preferencias` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |
| 58 | DELETE | `/api/notificaciones/dispositivos/:id` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |
| 59 | GET | `/api/notificaciones` | Usuario | `floodLecturaIpLimiter` + `notificacionesUsuarioLimiter` |
| 60 | PATCH | `/api/notificaciones/marcar-todas-leidas` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |
| 61 | DELETE | `/api/notificaciones` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |
| 62 | PATCH | `/api/notificaciones/marcar-notificacion-leida/:id` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |
| 63 | GET | `/api/notificaciones/nuevas-notificaciones` | Usuario | `pollingIpLimiter` + `notificacionesUsuarioLimiter` |
| 64 | DELETE | `/api/notificaciones/eliminar-notificacion/:id` | Usuario | `floodEscrituraIpLimiter` + `notificacionesUsuarioLimiter` |

### Soporte — [soporte.md](soporte.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 65 | POST | `/api/ayuda-soporte/envio-correo` | Usuario | `soporteLimiter` |

### Acceso anticipado — [early-access.md](early-access.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 66 | GET | `/api/early-access/atribucion` | Público | `atribucionLimiter` |
| 67 | POST | `/api/early-access` | Público | `EARLY_ACCESS` (10 min / 5) |

### Explorar — Eventos (app) — [eventos.md](eventos.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 68 | GET | `/api/eventos` | Usuario + insignia `fundador` (D5, en prueba) | `floodLecturaIpLimiter` + `eventosLecturaUsuarioLimiter` |
| 69 | GET | `/api/eventos/:id` | Usuario + insignia `fundador` (D5, en prueba) | `floodLecturaIpLimiter` + `eventosLecturaUsuarioLimiter` |
| 70 | PUT | `/api/eventos/:id/asistencia` | Usuario + insignia `fundador` (D5, en prueba) | `floodEscrituraIpLimiter` + `eventosEscrituraUsuarioLimiter` (`EVENTO_BLOCKED`) |
| 71 | DELETE | `/api/eventos/:id/asistencia` | Usuario + insignia `fundador` (D5, en prueba) | `floodEscrituraIpLimiter` + `eventosEscrituraUsuarioLimiter` (`EVENTO_BLOCKED`) |

### Panel — login, sesión, cambio de contraseña y TOTP — [admin-auth-totp.md](admin-auth-totp.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 72 | POST | `/api/v1/admin/auth/login` | Público | `adminLoginLimiter` |
| 73 | POST | `/api/v1/admin/auth/login/totp` | PreAuth | `adminTotpLimiter` |
| 74 | POST | `/api/v1/admin/auth/refresh` | Refresh (cookie) | `adminRefreshLimiter` |
| 75 | POST | `/api/v1/admin/auth/logout` | Público (usa cookie si existe) | — |
| 76 | GET | `/api/v1/admin/auth/me` | Panel | — |
| 77 | POST | `/api/v1/admin/auth/cambiar-password` | PreAuth/Sesión | — |
| 78 | POST | `/api/v1/admin/totp/setup` | PreAuth/Sesión | — |
| 79 | POST | `/api/v1/admin/totp/activate` | PreAuth/Sesión | `adminTotpLimiter` |
| 80 | POST | `/api/v1/admin/totp/backup/regenerar` | PreAuth/Sesión | `adminTotpLimiter` |
| 81 | POST | `/api/v1/admin/totp/reemitir` | PreAuth/Sesión | `adminTotpLimiter` |

### Panel — cuentas — [admin-cuentas.md](admin-cuentas.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 82 | POST | `/api/v1/admin/cuentas` | Panel+`cuentas:crear` | — |
| 83 | GET | `/api/v1/admin/cuentas` | Panel+`cuentas:leer` | — |
| 84 | PATCH | `/api/v1/admin/cuentas/:id` | Panel+`cuentas:desactivar` | — |

### Panel — moderación — [admin-moderacion.md](admin-moderacion.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 85 | GET | `/api/v1/admin/moderacion/reportes` | Panel+`moderacion:leer` | `adminModeracionLecturaLimiter` |
| 86 | GET | `/api/v1/admin/moderacion/reportes/:id` | Panel+`moderacion:leer` | `adminModeracionLecturaLimiter` |
| 87 | PUT | `/api/v1/admin/moderacion/reportes/:id/resolver` | Panel+`moderacion:resolver` | `adminModeracionEscrituraLimiter` |
| 88 | PUT | `/api/v1/admin/moderacion/reportes/:id/descartar` | Panel+`moderacion:descartar` | `adminModeracionEscrituraLimiter` |
| 89 | PUT | `/api/v1/admin/moderacion/reportes/:id/recategorizar` | Panel+`moderacion:recategorizar` | `adminModeracionEscrituraLimiter` |
| 90 | PUT | `/api/v1/admin/moderacion/posteos/:posteoId/ocultar` | Panel+`posteos:ocultar` | `adminModeracionEscrituraLimiter` |
| 91 | PUT | `/api/v1/admin/moderacion/posteos/:posteoId/restaurar` | Panel+`posteos:restaurar` | `adminModeracionEscrituraLimiter` |

### Panel — influencers — [admin-influencers.md](admin-influencers.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 92 | GET | `/api/v1/admin/influencers` | Panel+`influencers:leer` | `adminInfluencersLecturaLimiter` |
| 93 | GET | `/api/v1/admin/influencers/metricas` | Panel+`influencers:leer` | `adminInfluencersLecturaLimiter` |
| 94 | POST | `/api/v1/admin/influencers` | Panel+`influencers:crear` | `adminInfluencersEscrituraLimiter` |
| 95 | PATCH | `/api/v1/admin/influencers/:id` | Panel+`influencers:editar` | `adminInfluencersEscrituraLimiter` |
| 96 | DELETE | `/api/v1/admin/influencers/:id` | Panel+`influencers:eliminar` | `adminInfluencersEscrituraLimiter` |

### Panel — campañas — [admin-campanas.md](admin-campanas.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 97 | GET | `/api/v1/admin/campanas` | Panel+`campanas:leer` | `adminCampanasLecturaLimiter` |
| 98 | GET | `/api/v1/admin/campanas/:campana/estado` | Panel+`campanas:leer` | `adminCampanasLecturaLimiter` |
| 99 | GET | `/api/v1/admin/campanas/:campana/vista-previa` | Panel+`campanas:leer` | `adminCampanasLecturaLimiter` |
| 100 | POST | `/api/v1/admin/campanas/:campana/vista-previa` | Panel+`campanas:leer` | `adminCampanasLecturaLimiter` (no escribe nada) |
| 101 | POST | `/api/v1/admin/campanas/:campana/prueba` | Panel+`campanas:enviar` (+ `campanas:correo_obligatorio` si la acción es obligatoria) | `adminCampanasEscrituraLimiter` |
| 102 | POST | `/api/v1/admin/campanas/:campana/envios` | Panel+permiso de la acción (`campanas:enviar` / `campanas:otorgar` / `campanas:correo_obligatorio`) | `adminCampanasEscrituraLimiter` |
| 103 | GET | `/api/v1/admin/campanas/:campana/envios` | Panel+`campanas:leer` | `adminCampanasLecturaLimiter` |
| 104 | GET | `/api/v1/admin/campanas/:campana/envios/:id` | Panel+`campanas:leer` | `adminCampanasLecturaLimiter` |
| 105 | POST | `/api/v1/admin/campanas/:campana/envios/:id/cancelar` | Panel+`campanas:enviar` | `adminCampanasEscrituraLimiter` |
| 106 | POST | `/api/v1/admin/campanas/:campana/envios/:id/reintentar-fallidos` | Panel+`campanas:enviar` (+ `campanas:correo_obligatorio` si el envío es obligatorio) | `adminCampanasEscrituraLimiter` |
| 107 | POST | `/api/v1/admin/campanas/:campana/envios/:id/inciertos` | Panel+`campanas:enviar` (+ `campanas:correo_obligatorio` si el envío es obligatorio) | `adminCampanasEscrituraLimiter` |

### Panel — eventos de Explorar — [admin-eventos.md](admin-eventos.md)

| # | Método | Ruta | Auth | Rate limiter |
|---|---|---|---|---|
| 108 | GET | `/api/v1/admin/eventos` | Panel+`eventos:leer` | `adminEventosLecturaLimiter` |
| 109 | GET | `/api/v1/admin/eventos/:id` | Panel+`eventos:leer` | `adminEventosLecturaLimiter` |
| 110 | POST | `/api/v1/admin/eventos` | Panel+`eventos:crear` | `adminEventosEscrituraLimiter` |
| 111 | PUT | `/api/v1/admin/eventos/:id` | Panel+`eventos:editar` | `adminEventosEscrituraLimiter` |
| 112 | POST | `/api/v1/admin/eventos/:id/publicar` | Panel+`eventos:editar` | `adminEventosEscrituraLimiter` |
| 113 | PUT | `/api/v1/admin/eventos/:id/cartel` | Panel+`eventos:editar` | `adminEventosEscrituraLimiter` |
| 114 | POST | `/api/v1/admin/eventos/:id/duplicar` | Panel+`eventos:crear` | `adminEventosEscrituraLimiter` |
| 115 | POST | `/api/v1/admin/eventos/:id/cancelar` | Panel+`eventos:cancelar` | `adminEventosEscrituraLimiter` |
| 116 | DELETE | `/api/v1/admin/eventos/:id` | Panel+`eventos:editar` | `adminEventosEscrituraLimiter` |

> Conteo por dominio: bienvenida 2 · auth **13** · usuarios **7** · uploads 1 · posteos 7 · likes 3 · followers **5** · favoritos 3 · comentarios 5 · reportes 1 · municipios/ubicación 4 · notificaciones **13** · soporte 1 · early-access 2 · **eventos 4** → **71 (red social)**. Panel: auth/TOTP 10 · cuentas 3 · moderación 7 · influencers 5 · **campanas 11** · **eventos 9** → **45 (panel)**. **Total: 116** (contrastado con los registros `router.<método>(` de `routes/` y `admin/routes/`: 71 + 45). ✓ `inventario-endpoints.json` lista **116** entradas (`"total": 116`, `"actualizado": "2026-12-29"`); lo actualizó el agente `sincronizador` en su corrida del 2026-12-29 (V4b/V4c; sin endpoints nuevos).

---

## Resumen de la documentación, inconsistencias y hallazgos

### Totales

- **Endpoints documentados: 116** (red social **71** · panel **45**). El inventario `docs/api/inventario-endpoints.json` está actualizado a **116** entradas (`"total": 116`, `"actualizado": "2026-12-29"`); lo actualizó el agente `sincronizador` en su corrida del 2026-12-29 (esta corrida documental no lo tocó).
- **Archivos de dominio: 21**, más este índice.
- **Método:** cada endpoint se trazó desde `routes/` o `admin/routes/` hasta su controlador, validadores, middlewares, modelo y helpers, y las citas de línea se tomaron de esos archivos. **No se levantó el servidor** (requiere MongoDB, Cloudinary y SMTP): todos los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.
- **Corrida 2026-12-29 (V4d — medición de uso de Explorar):** 0 endpoints nuevos (total 116); `GET /api/eventos` anota la visita en `UsoExplorar` (`helpers/uso-explorar.js`, `models/UsoExplorar.js`) con `trasResponder` (una por persona y día de Tlaxcala, `capas` `$addToSet`, `origen` de la primera visita, TTL 60 días), transparente para el cliente; solo cuenta la lista; `origen` deja de ignorarse; reporte `scripts/reporte-explorar.js` (solo lectura, solo totales). Actualiza `eventos.md` (drift PR1: «`origen` hoy se ignora») y este README; re-baseline de citas de `controllers/eventos.js` (195 líneas). Detalle con citas en `2026-12-29_22-02-21_documentacion-endpoints.md`.
- **Corrida 2026-12-29 (V4b + V4c):** delta del sincronizador de 0 endpoints nuevos (total 116): correo de cancelación y de cambio de última hora de eventos (`helpers/correos-eventos.js`, `AsistenciaEvento.correoAviso`, `Evento.correoCambio`), resumen semanal «Este fin en Tlaxcala» (12 tipos, 10 claves de preferencias: `push.resumen_semanal`), `correoPorAvisar`/`correos` en `GET /api/v1/admin/eventos/:id`, `avisoPorCorreo` en `PUT /:id`, correo en toda cancelación y cuota diaria de `info` = 60 para campañas normales (`CORREO_RESERVA_AVISOS`). Actualiza `notificaciones.md`, `eventos.md`, `admin-eventos.md`, `admin-campanas.md` y este README. Detalle con citas en `2026-12-29_20-46-19_documentacion-endpoints.md`.
- **Corrida 2026-12-28 (Explorar / Eventos: panel V2 y app V3):** delta del sincronizador de 13 endpoints nuevos (4 de `/api/eventos`, 9 de `/api/v1/admin/eventos`) y de los permisos `eventos:*`, clases `Evento*` y limiters `eventos*`/`adminEventos*`. Detalle con citas en `2026-12-28_17-36-36_documentacion-endpoints.md`. Crea `eventos.md` y `admin-eventos.md`; actualiza este README y `admin-auth-totp.md` (`permisos` de `/me`).
- **Corrida 2026-12-24:** delta del sincronizador del módulo Campañas (T9 texto libre, T10 correo/obligatorios/inciertos) y del `admin-auth` (`refresh` y permisos de `/me`). Detalle con citas en `2026-12-24_12-35-25_documentacion-endpoints.md`. Actualiza `admin-campanas.md` (11 endpoints; registro ya **no** vacío) y `admin-auth-totp.md` (contrato de `POST /api/v1/admin/auth/refresh` y `permisos` de `/me`).
- **Corrida 2026-12-24 (delta `/{perfil}`):** delta del sincronizador de la marca `"/{perfil}"` en `contenido.boton.enlace` del texto libre de campañas (commit `3eb5835`). Detalle con citas en `2026-12-24_15-18-17_documentacion-endpoints.md`. Actualiza solo `admin-campanas.md` (contrato de la marca y re-baseline de citas de `admin/helpers/contenido-campana.js` y `admin/campanas/mensaje-libre.js`); sin cambios en el conteo (103) ni en `inventario-endpoints.json`.
- **Corrida 2026-12-24 (delta `textoCorto`):** delta del sincronizador del campo opcional `contenido.textoCorto` (máx. 200, multilínea) en el texto libre de campañas (commits `0ae60cc`/`f2df5fe`): reemplaza a `mensaje` en in-app y push, el correo lleva `mensaje` completo, `textoLibre.campos` añade la entrada entre `mensaje` y `boton.texto`, y sin `textoCorto` el in-app lleva `mensaje` si cabe en 200 o un resumen de 200 y el push hasta 140. Detalle con citas en `2026-12-24_16-54-12_documentacion-endpoints.md`. Actualiza solo `admin-campanas.md` (contrato, ejemplos y re-baseline de citas de `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js` y `admin/models/EnvioCampana.js`); sin cambios en el conteo (103) ni en `inventario-endpoints.json`.
- **Pruebas de librería ejecutadas con Node** (scripts temporales, sin tocar código fuente): `validator` 13.15.35 (`isBoolean` y `isInt`) y lectura de `node_modules/cors/lib/index.js`.
- **Contraste con contratos:** se leyó `AGENTS.md` completo y `SPECS-FRONTEND-TEXTO-POSTEOS-COMENTARIOS.md` (coincide con el código: 500 posteos, 250 comentarios, regex Unicode). **Los demás `SPECS-*.md` no se revisaron en detalle en esta corrida.**
- **Corrida anterior:** `2026-11-17_19-57-42_documentacion-endpoints.md` (delta del sincronizador) y `2026-11-17_19-29-53_documentacion-endpoints.md` (sesiones Fase E). Este conjunto de archivos (README + dominios) se mantiene actualizado en el lugar; cada corrida añade solo su delta con marca de tiempo.

### Hallazgos de alta prioridad (verificados en código)

Ordenados por impacto en el frontend y en la seguridad. Ninguno se corrigió: son solo reporte. *(Excepción: H2 quedó mitigado en el código tras esta revisión; ver la corrección de 2026-11-10 en el encabezado.)*

| # | Hallazgo | Dónde |
|---|---|---|
| H1 | **Activar y desactivar cuentas del panel con strings.** `PATCH /api/v1/admin/cuentas/:id` con `{"activo":"false"}` **activa** la cuenta. El validador `isBoolean` acepta `"false"` y el controlador hace `Boolean(activo)`; `Boolean("false") === true`. | `admin/controllers/cuentas.js:148`; validador `admin/routes/index.js:130` |
| H2 | ~~**Toggle de comentarios con strings.**~~ **RESUELTO 2026-11-10.** `"activar": "true"` o `1` ya **no** desactivan los comentarios: `routes/comentarios.js:59` valida con `isBoolean({ strict: true })` y cualquier string o número se rechaza con 422 `VALIDATION_FAILED` antes de llegar al controlador (compara `activar === true` en `controllers/comentarios.js:290`). Verificado en ejecución con `express-validator` 7.3.2 + `validator` 13.15.35. | `routes/comentarios.js:59`; `controllers/comentarios.js:290` |
| H3 | ~~**La suspensión no corta sesiones existentes.**~~ **RESUELTO (2026-11-17, E4):** `verificarTokenSesion` y `POST /api/auth/refresh` aplican `errorEstadoCuenta`: estatus 2/3 → `403 ACCOUNT_RESTRICTED` en cada request y en el refresh (sin borrar la sesión, decisión B1). Verificado por `test/integration/verificar-sesion.test.js` (ejecutado en esta corrida). | `helpers/estado-cuenta-sesion.js:17-28`; `middlewares/validar-jwt-cookies-sesion.js:48-49`; `controllers/auth.js:478-479` |
| H4 | ~~**Tokens de correo y de reset expirados → 500, no 401/400.**~~ **RESUELTO (2026-11-10, H6 del code review):** responden 401 `TOKEN_EXPIRED`/`UNAUTHORIZED` (ver revisión 2026-11-10 y `auth.md`). Texto original: `validarJWT` rechaza con un objeto plano, que no es `AppError`, y los `catch` lo convierten en `InternalError`. Afecta a verificar-correo, reenviar-correo, validar-token-reset, reestablecer-password y reenviar-restablecer. Además, el `detail` expone el texto de `jsonwebtoken`. | `helpers/validar-jwt.js:9-15`; `controllers/auth.js:94,316,355,368`; `email/servicios-autenticacion-correo.js:225` |
| H5 | **Extensión o MIME no permitidos → 500.** `fileFilter` lanza un `Error` sin `code`; `validarImagenesMulter` lo reenvía y el handler global responde 500. Afecta a `PUT /api/uploads/:coleccion` y `POST /api/posteos`. | `helpers/multer.js:22,27`; `middlewares/validar-imagen-posteo.js:31`; `middlewares/error-handler.js:113-123` |
| H6 | **Origen CORS no permitido → 500.** El callback devuelve `Error` y `cors` lo reenvía con `next(err2)`; el handler global lo convierte en 500 sin cabeceras CORS. | `models/server.js:113`; `node_modules/cors/lib/index.js:219-221` |
| H7 | **Carrera de correo en el alta → 500, no 409.** Un `E11000` durante el `save()` cae en el `catch` genérico. | `controllers/usuarios.js:118-123` |
| H8 | ~~**Detalle interno en respuestas 5xx.**~~ **RESUELTO (2026-11-25, parcial por diseño):** `middlewares/error-handler.js:36-45` sustituye el `detail` de cualquier `AppError` con `statusCode >= 500` por `"Ocurrió un error inesperado. Por favor, intente más tarde."` cuando `NODE_ENV !== 'development'`. El `code` y el `trace_id` se conservan y el `stack` solo aparece en development. Los **4xx** siguen devolviendo su `detail` real (mensajes de validación, `TOKEN_EXPIRED`, etc.), que es lo esperado. Texto original: muchos controladores hacen `new InternalError(error.message)` y el handler devolvía el `detail` incluso en producción. | `middlewares/error-handler.js:36-45,113-123`; `controllers/auth.js` |
| H9 | **Paginación sin validar en el feed.** `page=0` (o negativo) da `skip` negativo y, según el driver, 500. `limite=0` equivale a sin límite en Mongo. Sigue **sin tope** de `limite` en posteos y favoritos; notificaciones y comentarios ya tienen tope 100 con clamp silencioso (2026-11-25). *(Probable; confirmar.)* | `controllers/posteos.js:88-90,263-265`; `controllers/favoritos.js:15`; `controllers/notificaciones.js:269-273` |
| H10 | **Cuenta de panel desactivada se revela sin contraseña.** `loginPaso1` responde 403 "desactivada" **antes** de verificar la contraseña. | `admin/controllers/auth.js:67` |
| H11 | ~~**Restablecer contraseña no revoca sesiones.**~~ **RESUELTO (E1a, commit `f022c39`; drift detectado el 2026-11-17):** guarda la contraseña, hace `tokenVersion++` y `UserToken.deleteMany` en una sola transacción. | `email/servicios-correo-reestablecer-password.js:229-240` |
| H12 | **Enumeración de cuentas y contactos.** `POST /api/usuarios` devuelve 409 si el correo existe; `POST /api/early-access` devuelve 409 con el contacto; ~~`password-olvidado` cambia la respuesta en cooldown (sin `data`)~~ **parcialmente resuelto (2026-11-10, O1):** la respuesta de `password-olvidado` ahora es idéntica en todos los casos (incluye `data.token` también en cooldown); persiste el 500 SMTP solo para cuentas elegibles y los 409 de registro/early-access. | `controllers/usuarios.js:76`; `controllers/earlyaccess.js:51`; `controllers/auth.js:271-318` |
| H13 | ~~**Cambio de contraseña sin contraseña actual.** `PUT /api/usuarios/update` acepta `password` solo con sesión válida.~~ **RESUELTO en `PUT /api/usuarios/update` (2026-11-13, E1b2):** el endpoint responde 422 `USE_PASSWORD_ENDPOINT` antes de escribir nada; el único camino para cambiar la contraseña con sesión es `PUT /api/usuarios/password` (exige `passwordActual` y cierra las demás sesiones). | `controllers/usuarios.js:147-152` (rechazo en PUT /update); `routes/usuarios.js:116-133` (PUT /password) |
| H14 | **Políticas de contraseña inconsistentes.** Registro: mayúscula, minúscula, número y especial. `PUT /update`: ya no acepta contraseña (2026-11-13, ver H13). Reestablecer: 8, sin complejidad. Panel `cambiar-password`: 12, sin complejidad. **Actualizado (2026-11-12):** el nuevo `PUT /api/usuarios/password` exige las reglas completas del registro (8–128 + complejidad, `routes/usuarios.js:127-131`); persiste la inconsistencia en reestablecer y panel. | `routes/usuarios.js:67-68,127-131`; `routes/auth.js:66`; `admin/routes/index.js:77` |
| H15 | ~~**`/api/health` expone datos internos sin autenticación**~~ **RESUELTO (2026-11-10):** la respuesta se redujo a `{ "status": "ok" \| "degraded" }` (`controllers/bienvenida.js:12-15`); ya no expone `pid`, memoria ni `environment`. | `controllers/bienvenida.js:12-15` |
| H16 | **`POST /api/favoritos/:posteoId` confía en `autorId` del cliente.** No se compara con el autor real del posteo, así que el favorito guarda un autor arbitrario. | `controllers/favoritos.js:113,124` |
| H17 | **Quitar el ocultamiento sin `reporteId` rompe la restauración.** `ocultarPosteo` sin `reporteId` escribe `ocultadoPorReporteId: null`, y el descarte ya no restaura el posteo. | `admin/controllers/moderacion.js:552` |
| H18 | **Errores de CORS y CSRF sin `trace_id` útil.** `traceId` se registra después de `validarOrigen` y de CORS, así que esos rechazos devuelven `trace_id: "unknown"` y sin `X-Trace-Id`. | `models/server.js:127,129` |
| H19 | **Cuerpos grandes → 500.** `express.json()` usa el límite por defecto (100 kb) y el error `entity.too.large` no tiene rama propia en el handler. *(Derivado; confirmar.)* | `models/server.js:125`; `middlewares/error-handler.js` |
| H20 | **Respuesta 201 seguida de errores (riesgo residual).** En comentarios y seguidores el `responder` ocurre antes de las notificaciones y el `await notificar(...)` sigue dentro del `try` del controlador; como `notificar()` **nunca lanza** (`helpers/notificar.js:257-260`), hoy no puede llegar un `next(err)` con la respuesta ya enviada. En `POST /api/posteos` se usa `trasResponder` (`controllers/posteos.js:439`, `helpers/tras-responder.js:16-22`), que se traga cualquier error. El riesgo vuelve si un efecto posterior lanza. | `controllers/comentarios.js:43-47,63-87`; `controllers/followers.js:49-79`; `controllers/likes.js:80-81` |
| H21 | **Atribución con `SameSite=Lax`.** La landing y la API están en dominios distintos según AGENTS.md; la cookie podría no enviarse ni aceptarse. **[REQUIERE VERIFICACIÓN MANUAL]** | `helpers/atribucion.js:271-277` |
| H22 | **Usuarios: RESUELTO (2026-11-17, E2/E3b)** — el TTL de `UserToken` es sobre `expiraEn` (deslizante, tope 90 d) y una sesión vencida o sin fila responde `401 SESSION_REVOKED` sin tocar las demás (`models/UserToken.js:78-81`, `controllers/auth.js:465`). **Panel: vigente** (fuera de alcance por decisión 5). Texto original: **Falso positivo de reuso por TTL del registro.** El TTL de `UserToken` (30 d) y `AdminToken` (12 h) se mide desde `createdAt` y la rotación **no lo reinicia**. Una sesión más longeva que el TTL pierde su fila; el siguiente `POST /refresh` encuentra un token con firma válida y sin fila → lo trata como robo, incrementa `tokenVersion` y **cierra todas las sesiones**. En el panel la ventana (12 h) es menor que una jornada laboral. *(Documentado por decisión; no corregido.)* | `models/UserToken.js:38`; `admin/models/AdminToken.js:43`; `controllers/auth.js:425-434`; `admin/controllers/auth.js:225-234` |
| H23 | ~~**Refresh concurrente tratado como reuso.**~~ **RESUELTO para usuarios (2026-11-17, E3b):** rotación atómica condicionada al hash vigente con gracia de 30 s: de dos refresh simultáneos uno responde 200 y el otro `409 CONFLICT`, y la sesión sobrevive (`test/integration/refresh-sesion.test.js:145`, ejecutado en esta corrida). Un reuso real fuera de la gracia borra **solo** esa sesión. El panel conserva el comportamiento anterior. | `controllers/auth.js:429-432,467-475,494-518` |
| H24 | ~~**El logout no revoca el access token.**~~ **RESUELTO para usuarios (2026-11-17, E3/E4):** el logout borra la fila por `sessionId` y cada request valida el `sid` contra `UserToken`, así que una copia del access token recibe `401 SESSION_REVOKED` de inmediato. Lo mismo vale para el cierre remoto, el cambio y el reset de contraseña. | `controllers/auth.js:542-566`; `helpers/cerrar-sesion-cookies.js:17-27`; `middlewares/validar-jwt-cookies-sesion.js:40-46` |
| H25 | **`passwordUsuarioLimiter` compartido por tres endpoints.** 5 intentos/15 min por usuario combinados entre `PUT /api/usuarios/password`, `DELETE /api/usuarios/delete` y `DELETE /api/auth/sesiones/otras`. Es intencional (los tres comparan la contraseña), pero un usuario que falla al cerrar otras sesiones queda bloqueado también para cambiar la contraseña. | `routes/auth.js:113`; `routes/usuarios.js:120,141` |
| H26 | **`[SEGURIDAD]` y `[RIESGO]` solo en logs.** El reuso de refresh y las señales de riesgo se registran con `console.warn` (con IP y UA completos); no hay correo al usuario (E9) ni escalada (E10). `riesgo.motivos` e `ipHistorial` no se exponen en ningún endpoint. *(Documentado como pendiente por decisión; no es un fallo.)* | `controllers/auth.js:473,522`; `controllers/sesiones.js:30` |

### Inconsistencias entre código y documentación de referencia

| # | Referencia | Código | Dónde |
|---|---|---|---|
| I1 | AGENTS.md: duplicado Mongo → `409 CONFLICT` con `code: DUPLICATE_KEY`. | ~~El `code` de primer nivel es `CONFLICT`; `DUPLICATE_KEY` está en `errors[0].code`.~~ **RESUELTO (2026-10-27):** AGENTS.md ya describe `code: "CONFLICT"` + `errors[0].code: "DUPLICATE_KEY"`. | `middlewares/error-handler.js:98-110` |
| I2 | Prompt de referencia (y tabla de clases): códigos en minúsculas (`bad_request`, `not_found`, `validation_failed`, `rate_limit_exceeded`, `internal_error`, `file_error`, `invalid_json`). | Los códigos son en **mayúsculas** (`BAD_REQUEST`, `NOT_FOUND`, `VALIDATION_FAILED`, `RATE_LIMIT_EXCEEDED`, `INTERNAL_ERROR`, `FILE_ERROR`, `INVALID_JSON`). | `errors/error-classes.js:16-82`; `middlewares/error-handler.js` |
| I3 | Prompt de referencia: líneas de `error-classes.js` (49, 60, 73) y del error handler (41-56, 59-75, 78-88, 91-99). | Líneas reales (2026-12-28): `ValidationError` `:243`, `RateLimitError` `:254`, `InternalError` `:267`; handler `:50-65` (multer), `:68-84` (express-validator), `:87-97` (JSON), `:100-112` (E11000), `:115-125` (catch-all). | `errors/error-classes.js`; `middlewares/error-handler.js` |
| I4 | AGENTS.md: access token de 1 h. | ~~Sin `ACCESS_TOKEN_EXPIRY`, el código usa **`15m`**.~~ **RESUELTO (2026-10-27):** el default del código pasó a **`1h`** y el `maxAge` de la cookie se deriva del `exp` del token, así que token y cookie ya no pueden desincronizarse. | `helpers/tokensUtils.js:17`; `helpers/vigencia-cookie.js` |
| I5 | AGENTS.md: multer 8 MB (y nota sobre el mensaje de 5 MB). | El mensaje de 5 MB sigue en el handler, pero el de 8 MB se aplica primero, así que el de 5 MB no se alcanza. | `middlewares/error-handler.js:45`; `middlewares/validar-imagen-posteo.js:7` |
| I6 | AGENTS.md: "Regla de Oro": con municipio manual, `coordinates` = `null`. | El backend guarda `coordinates` si llegan `lat` y `lng` aunque también llegue `municipio`. Depende del cliente. | `controllers/posteos.js:368,470-478` |
| I7 | AGENTS.md: los iconos de Web Push deben ser URLs absolutas. | ~~El fallback de `comentarios.js` es relativo: `/public/assets/icono-tlaxapp-beige.png`.~~ **RESUELTO (2026-10-27):** el fallback relativo se eliminó; ahora es `imagen_perfil.secure_url` || `ICONO_SISTEMA_TLAXAPP` y, sin ninguna, se omite el `icon`. | `controllers/comentarios.js:73`; `controllers/followers.js:71` |
| I8 | AGENTS.md: tabla de limiters. | No incluye el limiter `EARLY_ACCESS` (POST, 10 min / 5 por defecto). | `routes/earlyaccess.js:8` |
| I9 | AGENTS.md: suspensión de cuenta (estatus 3). | ~~Ver H3: la suspensión no se aplica a sesiones existentes ni al refresh.~~ **RESUELTO (2026-11-17):** coincide con AGENTS.md («Estatus 2/3 → `403 ACCOUNT_RESTRICTED` sin borrar la sesión»). | `helpers/estado-cuenta-sesion.js:26` |
| I10 | `models/Usuario.js:54` y AGENTS.md: los slugs históricos redirigen (301). | La respuesta es **200** con `redirect: "permanent"` y `Location`; no hay 301. | `middlewares/validar-url-usuario.js:16-26` |
| I11 | Mensajes de validación con límite distinto al aplicado. | Soporte dice "mínimo 10" y aplica **15** (`routes/soporte.js:15`). ~~`PUT /update` dice "6" y aplica **8** (`routes/usuarios.js:83`).~~ **RESUELTO (2026-11-13):** `PUT /update` ya no valida `password` (responde 422 `USE_PASSWORD_ENDPOINT`). | ver dominios |
| I12 | Esquema de `notificaciones`: campo `leida`. | La proyección pide `leida`; el campo real es `notificacion_leida`. `leida` no existe en el modelo y por tanto nunca aparece en la respuesta. | `controllers/notificaciones.js:321` |
| I13 | Inventario base `inventario-endpoints.json`: `GET /api/health` (`{status, uptime, timestamp, version, db}`). | ~~El código añade `service`, `environment`, `memory`, `heapUsedPercentage` y `pid`~~ **Obsoleto desde 2026-11-10:** el código actual devuelve solo `{ "status": "ok" \| "degraded" }` con 200/503. | `controllers/bienvenida.js:12-15` |
| I14 | Login vs `/me`: ambos deben devolver el mismo perfil. | El login devuelve `_id` y `uid`; `/me` solo `uid` (por `toJSON`). | `controllers/auth.js:189-201`; `models/Usuario.js:192-200` |
| I15 | Feed de favoritos: `posteoId` como id. | `posteoId` es un **objeto** `{_id, public_id, visibilidad}`. | `controllers/favoritos.js:70-76` |

### Verificación manual pendiente **[REQUIERE VERIFICACIÓN MANUAL]**

1. Cookie `early_access_atribucion` con `SameSite=Lax` en un flujo cross-site real (H21).
2. Respuestas reales de Cloudinary (subida, borrado) y comportamiento de `SEND_EMAIL=false`.
3. Entregas de Web Push y el manejo de suscripciones 404/410.
4. Valores reales de `ACCESS_TOKEN_EXPIRY`, `JWT_SEED`, `NODE_ENV`, `FRONTEND_URL`, `ADMIN_FRONTEND_URL` y `CSRF_ALLOWED_ORIGINS`.
5. Cron de borrado físico de cuentas y posteos (no revisado: `jobs/`).
6. `PATCH /api/v1/admin/influencers/:id` con `nombre: ""`: el validador lo deja pasar (`optional({values:'falsy'})`) y Mongoose lo rechaza por `required`. Resultado esperado: 500 (probable; confirmar).
7. `page=0` en `GET /api/posteos` y `GET /api/posteos/usuario/:id` (H9).
8. Origen del JWT que envía `POST /api/auth/reenviar-correo-restablecer-password`: ningún endpoint lo emite (la respuesta de `password-olvidado` entrega un token opaco).
9. `PUT /api/usuarios/update` con `$set` sobre `nombre_completo` y `lugar_radicacion`: si se envía un subdocumento parcial, ¿se pierden campos? (derivado del código).
10. Rate limiters en memoria por proceso: si hay más de una instancia, los límites no se comparten.
11. ~~`PUT /api/usuarios/update` sin body JSON: 500 esperado.~~ **Cerrado (2026-11-17):** el commit `9f14360` cambió el desestructurado a `req.body ?? {}` (`controllers/usuarios.js:143`); sin body responde 200.
12. `GET /api/auth/sesiones` devuelve solo `ipUltima` enmascarada, `deviceName`, `lastUsed`, `paisUltimo` (`null`) y `esActual`; no expone `ipPrimera`, `ipHistorial` ni `riesgo.motivos`. Confirmar con el frontend que es suficiente (contrato en `docs/specs/SPECS-FRONTEND-SESION-Y-CONTRATOS.md`, no contrastado en detalle en esta corrida).
13. Rama `401 UNAUTHORIZED` "Sesión expirada - inicia sesión nuevamente" de `verificarTokenSesion` (`middlewares/validar-jwt-cookies-sesion.js:51-53`): existe y está probada (`test/integration/verificar-sesion.test.js:174`, `tokenVersion++` directo en BD), pero en los flujos reales parece inalcanzable: todo `tokenVersion++` del código va acompañado de `UserToken.deleteMany`, que dispara antes `SESSION_REVOKED`. Derivado del código.
14. Entregas reales de Web Push de los tipos nuevos (`like` agrupado, `nueva_publicacion`, `reporte_resuelto`/`reporte_descartado`, `seguridad`): el payload y los tags están en el código (`helpers/notificar.js:83-91`; `helpers/difundir-publicacion.js:165-173`), pero la entrega y el reemplazo por `tag` en cada navegador no se probaron en ejecución.
15. Valores reales en producción de `FLOOD_LECTURA_IP_MAX`, `FLOOD_ESCRITURA_IP_MAX`, `POLLING_IP_MAX`, `NOTIF_CORREO_COOLDOWN_MIN`, `NOTIF_LIKE_PUSH_COOLDOWN_MIN`, `NOTIF_NUEVA_PUBLICACION_AUTOR_MIN`, `NOTIF_NUEVA_PUBLICACION_RECEPTOR_MAX_DIA`, `NOTIF_RETENCION_*`: los defaults están en código; los vigentes viven en App Platform.
16. Cron de retención de notificaciones (`jobs/limpiar-notificaciones-antiguas.js`, diario 05:00): el filtro está verificado por lectura (`helpers/retencion-notificaciones.js:34-40`), no se ejecutó el cron.

### Nota de método

Los 116 endpoints están documentados. Los `throw` se citan por línea del archivo real. Donde el código no permite afirmar el comportamiento, se marca **[REQUIERE VERIFICACIÓN MANUAL]**. Donde se deduce de la lectura sin ejecutar, se indica "derivado". Las tablas de error listan el `code` real, aunque no coincida con la referencia del prompt (ver I2).

> **Criterio de contrato:** el frontend debe decidir por `code`, nunca por el texto de `detail`. El `detail` solo es contrato donde el código lo fija en un `throw` propio (todos los citados en los dominios son literales); los mensajes de `express-validator` y los de `mongoose` pueden cambiar entre versiones.
