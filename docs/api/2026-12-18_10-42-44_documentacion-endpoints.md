---
titulo: "Documentación de endpoints - Fase 8 T1/T2: GET /api/usuarios/fundadores/grupo y 403 INSIGNIA_REQUIRED"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-18"
completado: "2026-12-18"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-18 10:42:44 - `GET /api/usuarios/fundadores/grupo` y `403 INSIGNIA_REQUIRED`

**Generado:** 2026-12-18 10:42:44
**Total de endpoints documentados:** 101 (red social: 67 · panel de administración: 34) — **1 endpoint nuevo** (100 → 101)
**Endpoint nuevo documentado en esta corrida (1):**
- `GET /api/usuarios/fundadores/grupo` (`docs/api/usuarios.md`)

**Error de dominio nuevo documentado (1):**
- `403 INSIGNIA_REQUIRED` (`InsigniaRequiredError`, `errors/error-classes.js:91-95`) — documentado en `docs/api/usuarios.md` y en la tabla de clases de `docs/api/README.md`.

**Archivos de rutas explorados:** `routes/usuarios.js` (156 líneas, completo; ruta nueva en `:25-30`, declarada antes de `GET /:url` en `:33`; montaje en `/api/usuarios` en `models/server.js:136`, sin cambio).

**Controladores, helpers, middlewares, errores y modelos leídos:** `controllers/fundadores.js` (38 líneas, completo; `grupoFundadoresGet` en `:21-36`), `helpers/grupo-fundadores.js` (63 líneas, completo), `middlewares/sin-cache.js` (13 líneas, completo), `middlewares/requiere-insignia.js` (52 líneas, completo), `middlewares/validar-jwt-cookies-sesion.js` (92 líneas, completo), `middlewares/error-handler.js` (126 líneas, completo), `middlewares/rate-limiter.js` (440 líneas, completo; `floodLecturaIpLimiter` `:270-279`, `cuentaUsuarioLimiter` `:381-386`), `helpers/crear-limiter.js` (59 líneas, completo), `helpers/clave-limite.js` (84 líneas, completo), `helpers/estado-cuenta-sesion.js` (30 líneas, completo), `helpers/responder.js` (65 líneas, completo), `errors/app-error.js` (52 líneas, completo), `errors/error-classes.js` (213 líneas, completo), `errors/index.js` (25 líneas, completo), `models/Usuario.js` (esquema `insignias` `:202-209` e índice parcial `:249-252`).

**Pruebas y evidencia leídas:** `test/integration/grupo-fundadores.test.js` (295 líneas, completo: 200 con `Cache-Control: no-store`, `403 INSIGNIA_REQUIRED` con `insignia: 'fundador'` sin el enlace, `401`, `403 ACCOUNT_RESTRICTED`, `404` sin variable y con valor inválido sin filtrar el valor en respuesta ni log, pérdida de insignia sin caché, `429 CUENTA_BLOCKED` a la 11.ª petición con cubo independiente por fundador, Telegram, cableado por `router.stack` y orden antes de `GET /:url`, y 27 casos del helper). No se levantó el servidor.

**Origen de la corrida:** delta del sincronizador (`engineering/working/postman-sync/2026-12-18_delta-para-agente-api.md`), rama `desarrollo`, commits `715c5b5` (T1: `requiereInsignia` y `InsigniaRequiredError`), `91a120b` (T2: endpoint del grupo), `966912a` (tests QA) y `cbf266e` (C1: `sinCache` en toda la respuesta; C3: código de invitación no vacío). Plan: `engineering/working/implementation-plans/2026-12-18-plan-fase8-beneficios-fundadores.md` (D1–D5). Spec: `docs/specs/SPECS-FRONTEND-APP-BENEFICIOS-FUNDADORES.md`. Code review: `engineering/working/code-reviews/2026-12-18-code-review-beneficios-fundadores-t1-t2.md` (señalaba que `docs/api/usuarios.md` no mencionaba `/fundadores/grupo` ni `403 INSIGNIA_REQUIRED`; queda atendido). Base documental previa: `docs/api/` tras el commit `d8042b3` (revisión del 2026-12-17 del feed «Siguiendo»).

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB/App Platform: no se levantó el servidor; los ejemplos de request/response son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (el 200 y el 403 están contrastados con las aserciones de `test/integration/grupo-fundadores.test.js`, no con un servidor en ejecución).
- Valor real de `FUNDADORES_GRUPO_URL` en App Platform (y si hoy está definida) → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Valor vigente de `FLOOD_LECTURA_IP_MAX` en App Platform (default en código 3000) → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Comportamiento de cachés de navegador/service worker frente a `Cache-Control: no-store` → **[REQUIERE VERIFICACIÓN MANUAL]** (el header se verificó por test; el efecto en clientes no).

### Formato global de errores (RFC 9457)

Todos los errores de la API siguen el estándar **RFC 9457 (Problem Details)** (`middlewares/error-handler.js`), con esta estructura (`errors/app-error.js:40-51`):

```json
{
  "type": "about:blank",
  "title": "Authentication Required",
  "status": 401,
  "detail": "No hay token en la petición",
  "instance": "/api/usuarios/fundadores/grupo",
  "code": "UNAUTHORIZED",
  "trace_id": "req_829a8f1b-be1",
  "errors": []
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `type` | string | URI de referencia (actualmente `"about:blank"`) |
| `title` | string | Título legible del error |
| `status` | number | Código HTTP |
| `detail` | string | Descripción específica del error (4xx tal cual; 5xx neutro fuera de `NODE_ENV=development`, `middlewares/error-handler.js:36-45`) |
| `instance` | string | Ruta que causó el error (`req.originalUrl`) |
| `code` | string | Código de error machine-readable (en MAYÚSCULAS) |
| `trace_id` | string | ID único de correlación para logging (`req.traceId`) |
| `errors` | array | Detalles de validación (opcional): `[{ field, code, message }]` |
| `insignia` | string | **Nuevo (Fase 8):** solo en `403 INSIGNIA_REQUIRED`; indica la insignia requerida (`"fundador"`) |

#### Clases de error del dominio

Definidas en `errors/error-classes.js` (heredan de `AppError` en `errors/app-error.js`). Líneas re-baselizadas tras insertar `InsigniaRequiredError` (`:91-95`):

| HTTP | Clase | `code` | `title` | Archivo |
|---|---|---|---|---|
| 400 | `BadRequestError` | `BAD_REQUEST` | `Bad Request` | `errors/error-classes.js:14` |
| 401 | `AuthenticationError` | `UNAUTHORIZED` | `Authentication Required` | `errors/error-classes.js:21` |
| 401 | `InvalidCurrentPasswordError` | `INVALID_CURRENT_PASSWORD` | `Authentication Required` | `errors/error-classes.js:33` |
| 401 | `ExpiredTokenError` | `TOKEN_EXPIRED` | `Authentication Required` | `errors/error-classes.js:47` |
| 401 | `SessionRevokedError` | `SESSION_REVOKED` | `Authentication Required` | `errors/error-classes.js:59` |
| 403 | `ForbiddenError` | `FORBIDDEN` | `Forbidden` | `errors/error-classes.js:66` |
| 403 | `AccountRestrictedError` | `ACCOUNT_RESTRICTED` | `Forbidden` | `errors/error-classes.js:78` |
| 403 | **`InsigniaRequiredError` (nuevo, Fase 8)** | **`INSIGNIA_REQUIRED`** | `Forbidden` | `errors/error-classes.js:91-95` |
| 404 | `NotFoundError` | `NOT_FOUND` | `Resource Not Found` | `errors/error-classes.js:98` |
| 409 | `ConflictError` | `CONFLICT` | `Conflict` | `errors/error-classes.js:105` |
| 409 | `InfluencerCodeNotReusableError` | `INFLUENCER_CODE_NOT_REUSABLE` | `Conflict` | `errors/error-classes.js:119` |
| 410 | `GoneError` | `GONE` | `Gone` | `errors/error-classes.js:178` |
| 422 | `ValidationError` | `VALIDATION_FAILED` | `Validation Failed` | `errors/error-classes.js:185` |
| 429 | `RateLimitError` | `RATE_LIMIT_EXCEEDED` | `Rate Limit Exceeded` | `errors/error-classes.js:196` |
| 500 | `InternalError` | `INTERNAL_ERROR` | `Internal Server Error` | `errors/error-classes.js:209` |

(Clases `Campana*` del panel, `errors/error-classes.js:129-175`: sin cambios; documentadas en `admin-campanas.md`.)

#### Errores adicionales manejados por el error handler

| Origen | `code` | HTTP | Dónde se captura |
|---|---|---|---|
| Multer (subida de archivos, `LIMIT_*`) | `FILE_ERROR` | 400 | `middlewares/error-handler.js:48-63` |
| express-validator (`err.array()`) | `VALIDATION_FAILED` | 422 | `middlewares/error-handler.js:66-82` |
| JSON parse malformado (`entity.parse.failed`) | `INVALID_JSON` | 400 | `middlewares/error-handler.js:85-95` |
| Clave duplicada Mongo (`E11000`) | `CONFLICT` (con `errors[0].code = "DUPLICATE_KEY"`) | 409 | `middlewares/error-handler.js:98-110` |
| Error no contemplado (catch-all) | `INTERNAL_ERROR` | 500 | `middlewares/error-handler.js:113-123` |

#### Rate limiting

Los rate limiters están definidos en `middlewares/rate-limiter.js` (31 limiters de la red social, más el de `routes/earlyaccess.js`). Cada uno produce una respuesta RFC 9457 con un `code` propio e incluye cabeceras `RateLimit-*`/`Retry-After` (expuestas por CORS); los 429 de los limiters de Express **no** llevan `retry_after` en el cuerpo. Sin cambios en esta corrida: `floodLecturaIpLimiter` 15 min / 3000 por IP (`FLOOD_BLOCKED`, `:270-279`), `cuentaUsuarioLimiter` 15 min / 10 por usuario (`CUENTA_BLOCKED`, `:381-386`).

---

## [GET] /api/usuarios/fundadores/grupo

**Descripción:** Devuelve el enlace de invitación al grupo de los Usuarios Fundadores (`url` ya validada y normalizada por el servidor) y su `plataforma` (`"whatsapp"` o `"telegram"`). Solo responde a cuentas con la insignia `fundador`. El enlace vive únicamente en la variable de entorno `FUNDADORES_GRUPO_URL` (App Platform), nunca en código, BD ni `/me` (`helpers/grupo-fundadores.js:1-9`). Si la variable falta o es inválida, responde `404` (`D3`, `controllers/fundadores.js:13-16,27-29`).
**Archivo de ruta:** `routes/usuarios.js:25-30`
**Controlador:** `controllers/fundadores.js` — `grupoFundadoresGet` (línea 21)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken` de una sesión viva).
- Middleware de auth y cadena, en orden: `sinCache` → `floodLecturaIpLimiter` → `verificarTokenSesion` → `cuentaUsuarioLimiter` → `requiereInsignia('fundador')` → `grupoFundadoresGet` (`routes/usuarios.js:25-30`; orden verificado por `test/integration/grupo-fundadores.test.js:236-248`). `sinCache` va primero (fuera del arreglo) y fija `Cache-Control: no-store` en **todas** las respuestas de la cadena, incluidas las de error (`middlewares/sin-cache.js:8-11`).
- Roles/permisos permitidos: cualquier usuario con sesión activa **y** la insignia `fundador` en `Usuario.insignias.tipo` (enum actual `['fundador']`, `models/Usuario.js:202-209`). `requiereInsignia('fundador')` valida el tipo contra el enum real del modelo al montar (`middlewares/requiere-insignia.js:21,31-34`), consulta la BD en **cada request** sin caché (`:42-46`), sin la insignia → `403 INSIGNIA_REQUIRED` con `insignia: 'fundador'` (`:47`), sin `req.usuario` o fallo de BD → `500`, nunca `403` (`:37-40,44-46`).
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / **3000** por IP (env `FLOOD_LECTURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `cuentaUsuarioLimiter` (`middlewares/rate-limiter.js:381-386`), 15 min / **10** por usuario (clave `u:<id>`, fallback IP; `helpers/clave-limite.js:22-28,40-47`), código `CUENTA_BLOCKED`. Es la **misma instancia/cubo** que protege `PUT /api/usuarios/update` (`routes/usuarios.js:86`) y `DELETE /api/usuarios/delete` (`routes/usuarios.js:139`) (decisión D4): las peticiones a este endpoint consumen el mismo cupo de 10/15 min por usuario que esas dos operaciones de cuenta.
- Ruta fija de dos segmentos declarada **antes** de `GET /:url` (`routes/usuarios.js:25-30` vs `:33`), para no chocar con el slug `url`.

### Parámetros de entrada
Ninguno. No lee body, query ni params (`controllers/fundadores.js:21-36`).

### Ejemplo de request
```http
GET /api/usuarios/fundadores/grupo
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
- Cabecera: `Cache-Control: no-store` (`middlewares/sin-cache.js:9` y repetida en `controllers/fundadores.js:31`).
- Cuerpo (tomado del test de integración `test/integration/grupo-fundadores.test.js:104-116`; forma producida por `responder` en `controllers/fundadores.js:32-35`):
```json
{
  "success": true,
  "msg": "Enlace del grupo de fundadores",
  "data": {
    "url": "https://chat.whatsapp.com/AbCdEfGhIjK123",
    "plataforma": "whatsapp"
  }
}
```
Variante con Telegram (`test/integration/grupo-fundadores.test.js:222-233`): `{ "url": "https://t.me/+AbCdEf", "plataforma": "telegram" }`.

**Validación y normalización de `url`** (`helpers/grupo-fundadores.js:37-63`; `resolverGrupoFundadores(process.env.FUNDADORES_GRUPO_URL)` en `controllers/fundadores.js:22`):
- `typeof valor === 'string'` y `trim()`; vacío o ausente → `{ estado: 'sin_configurar' }` → `404` (`helpers/grupo-fundadores.js:38-39`), sin aviso en el log.
- `length > 2048` → inválido, motivo `'demasiado larga'` (`:11,40`).
- Debe parsear como URL (`:42-47`), ser `https:` (`:48`), no traer `username`/`password` (`:49`) ni `port` (`:50`).
- `hostname` (tras normalizar con WHATWG `URL`) debe ser exactamente `chat.whatsapp.com` → `plataforma: 'whatsapp'` o `t.me` → `plataforma: 'telegram'` (`:14-17,52-53`).
- `pathname` debe tener al menos un segmento no vacío tras `decodeURIComponent` y `trim` (`:20-27,54-60`); se conservan query y fragmento (`:56-57,62`).
- La `url` devuelta es `parsed.href` normalizado (sin espacios exteriores, host en minúsculas, puerto default `:443` eliminado si venía).
- Un valor inválido se registra con `console.warn('[FUNDADORES] FUNDADORES_GRUPO_URL inválida (<motivo>); se responde 404')` sin incluir el valor (`controllers/fundadores.js:24-26`); el valor nunca aparece en la respuesta de error.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` (mensaje `:275`) |
| 429 | `CUENTA_BLOCKED` | Rate Limit Exceeded | "Demasiadas operaciones de cuenta, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:381-386` (mensaje `:384`) |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" | `middlewares/validar-jwt-cookies-sesion.js:60` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido" (access vencido, firma inválida o algoritmo ≠ HS256) | `middlewares/validar-jwt-cookies-sesion.js:34` |
| 401 | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." (access sin `sid`, sesión cerrada o vencida) | `middlewares/validar-jwt-cookies-sesion.js:38,46` (clase `errors/error-classes.js:59-63`) |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido - usuario no existe" (usuario inexistente o `estatus: 4`) | `helpers/estado-cuenta-sesion.js:20` vía `middlewares/validar-jwt-cookies-sesion.js:48-49` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" (`estatus: 0` o `email_validated: false`) | `helpers/estado-cuenta-sesion.js:23` vía `middlewares/validar-jwt-cookies-sesion.js:48-49` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" (`estatus` 2 o 3; la sesión no se borra) | `helpers/estado-cuenta-sesion.js:26` vía `middlewares/validar-jwt-cookies-sesion.js:48-49` (clase `errors/error-classes.js:78-82`) |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión expirada - inicia sesión nuevamente" (`tokenVersion` distinto con la sesión viva) | `middlewares/validar-jwt-cookies-sesion.js:51-53` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (con `insignia: "fundador"` en el cuerpo) | `middlewares/requiere-insignia.js:47` (clase `errors/error-classes.js:91-95`) |
| 404 | `NOT_FOUND` | Resource Not Found | "El grupo de fundadores aún no está disponible" (`FUNDADORES_GRUPO_URL` ausente/vacía o inválida; el mismo `detail` para ambos casos) | `controllers/fundadores.js:28` (validación en `helpers/grupo-fundadores.js:37-63`) |
| 500 | `INTERNAL_ERROR` | Internal Server Error | `"requiereInsignia requiere verificarTokenSesion antes"` en development; fuera de development `"Ocurrió un error inesperado. Por favor, intente más tarde."` (ruta mal cableada: falta `req.usuario`) | `middlewares/requiere-insignia.js:39` → `middlewares/error-handler.js:36-45,113-123` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | En development `error.message` de la BD; fuera de development `"Ocurrió un error inesperado. Por favor, intente más tarde."` (fallo de BD en `requiereInsignia`) | `middlewares/requiere-insignia.js:44-46` → `middlewares/error-handler.js:36-45,113-123` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | Genérico fuera de development (`"Ocurrió un error inesperado. Por favor, intente más tarde."`) — fallo de BD en `verificarTokenSesion` u otro error no contemplado | `middlewares/validar-jwt-cookies-sesion.js:67-68` → `middlewares/error-handler.js:113-123` |

**Sobre `Cache-Control: no-store`:** `sinCache` (`middlewares/sin-cache.js:8-11`) es el primer middleware de la ruta, así que todos los errores generados dentro de la cadena de esta ruta y en el `errorHandler` salen con `Cache-Control: no-store` (probado para `401`, `403` y `404` en `test/integration/grupo-fundadores.test.js:118-135,159-160,195`). Un rechazo anterior al enrutamiento (p. ej. CORS a nivel de `models/server.js`, que devuelve `500`) no pasa por `sinCache`.

### Notas para el Frontend
- Encabezados: cookies con `credentials: 'include'` (cookie `accessToken`, `httpOnly`, `secure`, `sameSite: none`). Sin body ni query; no requiere encabezados adicionales.
- **Decidir siempre por `code`, nunca por `detail`.**
  - `403 INSIGNIA_REQUIRED`: la cuenta no tiene la insignia `fundador`. **No es un error de sesión**: no llamar a `renovarSesion()` ni cerrar la sesión. Ocultar el bloque/botón sin mensaje de error (no debería ocurrir si la UI ya lo oculta con `tieneInsigniaFundador`; si llega, la insignia pudo retirarse por moderación).
  - `404 NOT_FOUND`: el grupo aún no está configurado (`FUNDADORES_GRUPO_URL` sin definir o inválida). Ocultar el botón «Unirme al grupo» y mostrar «Muy pronto»; el resto del bloque se ve igual (decisión D3). Por `no-store`, este `404` no queda cacheado tras configurarse la variable.
  - `429 CUENTA_BLOCKED` / `FLOOD_BLOCKED`: ocultar el botón y no reintentar en esa visita.
  - `500 INTERNAL_ERROR`: ocultar el botón; no reintentar en bucle.
- `plataforma`: `"whatsapp"` o `"telegram"` (hoy siempre `"whatsapp"`, decisión D1); úsala para el icono/texto y, ante un valor desconocido, muestra un texto genérico («Unirme al grupo»).
- `url` ya viene validada y normalizada por el servidor: úsala tal cual como `href` con `target="_blank"` y `rel="noopener noreferrer"`.
- **Reglas de privacidad del enlace:** no guardarlo en `localStorage`, `sessionStorage`, IndexedDB, caché del service worker ni en el código; solo en memoria mientras el perfil está abierto. No escribirlo en logs, analítica ni reportes de errores. Pedirlo **al montar el bloque** (no al tocar el botón): en iOS Safari `window.open` tras un `await` se bloquea; con el enlace ya cargado, el botón es un `<a href>` normal.
- **Cuota compartida:** `cuentaUsuarioLimiter` es el mismo cubo que `PUT /api/usuarios/update` y `DELETE /api/usuarios/delete` (10/15 min por usuario). Pedir el enlace **una sola vez por visita al perfil** (nunca en bucle ni con polling); agotar el cubo bloquea también la edición/baja de cuenta hasta que pase la ventana (decisión D4, aceptada en el code review C2).
- El enlace nunca viaja en `GET /api/auth/me` ni en ninguna otra respuesta (decisión D4).

---

## Error `403 INSIGNIA_REQUIRED` (Fase 8 T1)

Error de dominio para funciones reservadas a cuentas con una insignia. Clase `InsigniaRequiredError` en `errors/error-classes.js:91-95` (exportada en `errors/index.js:10`), emitido por el middleware `requiereInsignia(tipo)` (`middlewares/requiere-insignia.js:31-50`). Hoy **solo** está montado en `GET /api/usuarios/fundadores/grupo` con `tipo = 'fundador'` (decisión D5: ninguna otra función liberada primero para fundadores).

- Forma RFC 9457 (`helpers/app-error.js:40-51`): `status: 403`, `title: "Forbidden"`, `code: "INSIGNIA_REQUIRED"`, `detail` por defecto `"Esta función está disponible por ahora solo para Usuarios Fundadores."`, más `extras.insignia` con el tipo requerido (p. ej. `"fundador"`).
- **Decidir por `code`, nunca por `detail`.** No es un error de sesión: no debe disparar renovación de sesión ni cierre de sesión local.
- El middleware:
  - Valida `tipo` contra el enum real de `Usuario.insignias.tipo` al montar la ruta (`middlewares/requiere-insignia.js:21,31-34`); si no existe, lanza `Error` al cargar el router.
  - Se monta siempre **después** de `verificarTokenSesion`; usa `req.usuario`. Si falta `req.usuario` → `500 INTERNAL_ERROR` (`:37-40`).
  - Consulta `Usuario.exists({ _id: req.usuario, 'insignias.tipo': tipo })` en cada request sin caché (`:42-46`); si el `exists` falla → `500 INTERNAL_ERROR`, nunca `403` (`:44-46`).
  - Sin coincidencia → `next(new InsigniaRequiredError(undefined, { insignia: tipo }))` (`:47`).

Ejemplo de respuesta (`instance` y `trace_id` varían por petición):
```json
{
  "type": "about:blank",
  "title": "Forbidden",
  "status": 403,
  "detail": "Esta función está disponible por ahora solo para Usuarios Fundadores.",
  "instance": "/api/usuarios/fundadores/grupo",
  "code": "INSIGNIA_REQUIRED",
  "trace_id": "req_829a8f1b-be1",
  "insignia": "fundador"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN; los campos `status`, `code`, `title`, `detail` e `insignia` están verificados en `test/integration/grupo-fundadores.test.js:118-127`]

---

## Resumen del delta y archivos modificados

| Archivo | Cambio |
|---|---|
| `docs/api/usuarios.md` | Nueva sección `## [GET] /api/usuarios/fundadores/grupo` y nueva sección `## Error 403 INSIGNIA_REQUIRED (Fase 8 T1)`; nota de revisión 2026-12-18; re-baseline de todas las citas `routes/usuarios.js:*` (+14 líneas por la ruta nueva) y corrección de las líneas de los checks de `PUT /api/usuarios/update` que estaban desfasadas en 1 línea (`:103,:105,:107,:109,:111`). Sin cambios en el contrato de los demás endpoints de usuarios (sus citas de `controllers/usuarios.js` no se movieron). |
| `docs/api/README.md` | Encabezado: última revisión 2026-12-18, total **101** (67 + 34); entrada de revisión 2026-12-18; índice de archivos (`usuarios.md` = 7) y total; leyenda de auth con «Usuario + insignia»; tabla de endpoints con la fila #22 nueva y renumeración #22–100 → #23–101; conteo por dominio y §Totales a 101; tabla de clases de error con fila `InsigniaRequiredError` (`errors/error-classes.js:91-95`) y líneas re-baselizadas de las clases posteriores; nota sobre las clases `Campana*`; middleware `requiereInsignia` añadido a la lista de middlewares de sesión de usuario; fila de `cuentaUsuarioLimiter` actualizada (cubo compartido con el endpoint nuevo, D4); citas de `routes/usuarios.js` re-baselizadas en H13 (`:116-133`), H14 (`:67-68,127-131`) y H25 (`:120,141`); H13 además corrige la cita de `controllers/usuarios.js` a `:147-152`; nota de método «101 endpoints». |
| `docs/api/auth.md` | Re-baseline de una cita de `routes/usuarios.js` en `POST /api/auth/login` (política de contraseña: `:51-55` → `:65-69`). Sin cambio de contrato. |
| `docs/api/2026-12-18_10-42-44_documentacion-endpoints.md` | Este delta append-only (nuevo). |
| `docs/api/inventario-endpoints.json` | **No modificado por esta corrida.** Ya estaba sincronizado por el agente `sincronizador` (`"total": 101`, `"actualizado": "2026-12-18"`, 101 entradas). |

**Drift detectado y corregido in place:** `docs/api/usuarios.md` no incluía el endpoint nuevo ni el error `403 INSIGNIA_REQUIRED` (señalado por el code review de T1/T2); las citas de `routes/usuarios.js` quedaron desfasadas +14 líneas por la inserción de la ruta; en la tabla de errores del perfil (`GET /api/usuarios/:url`) permanecía la cita `middlewares/error-handler.js:108-118` del `500` (ya estaba desfasada antes de esta corrida; se re-baselinizó a `:113-123`).

**Nota de método:** no se levantó el servidor (requiere MongoDB, Cloudinary, SMTP y variables de entorno). Las líneas citadas se tomaron de los archivos leídos en esta corrida; los ejemplos de 200 y de `403 INSIGNIA_REQUIRED` se basan en aserciones reales de `test/integration/grupo-fundadores.test.js`.
