---
titulo: "Documentación de endpoints - categoría no_es_tlaxcala y nota de resolución (reportes y moderación)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-17"
completado: "2026-12-17"
autor: "API Documentation Agent"
---

# Delta de documentación — 2026-12-17 20:00:00 — categoría `no_es_tlaxcala` (catálogo de 8, prioridad 1–8) y `nota` de resolución obligatoria en `otro`

**Generado:** 2026-12-17 20:00:00
**Total de endpoints documentados:** 100 (red social: 66 · panel de administración: 34) — **sin cambio** (0 nuevos, 0 eliminados)
**Endpoints con cambio de contrato documentados en esta corrida (4):**
- `POST /api/reportes/:posteoId` (`docs/api/reportes.md`)
- `GET /api/v1/admin/moderacion/reportes/:id` (`docs/api/admin-moderacion.md`)
- `PUT /api/v1/admin/moderacion/reportes/:id/resolver` (`docs/api/admin-moderacion.md`)
- `PUT /api/v1/admin/moderacion/reportes/:id/recategorizar` (`docs/api/admin-moderacion.md`)

**Archivos de rutas explorados:** `routes/reportes.js` (45 líneas, completo), `admin/routes/moderacion.js` (121 líneas, completo), `admin/routes/index.js` (montaje `:138`), `models/server.js` (montaje `routes/reportes.js` `:147`).
**Controladores, middlewares y modelos leídos:** `controllers/reportes.js` (54 líneas, completo), `admin/controllers/moderacion.js` (713 líneas, completo), `middlewares/validar-texto.js` (110 líneas, completo), `middlewares/validar-campos.js` (35 líneas, completo), `helpers/categorias-reporte.js` (45 líneas, completo), `models/ReportePosteo.js` (`:1-110`), `helpers/aviso-eliminacion-moderacion.js` (56 líneas, completo), `email/servicio-correo-notificacion-eliminacion-moderacion.js` (`:1-70,197`), `middlewares/rate-limiter.js` (`:280-374`), `admin/middlewares/rate-limiter.js` (`:75-119`), `admin/helpers/proyeccion-posteo-moderacion.js` (31 líneas, completo), `errors/error-classes.js`, `errors/app-error.js`, `helpers/notificar.js` (`:170-249`), `middlewares/validar-jwt-cookies-sesion.js` (`:26-73`), `admin/middlewares/verificar-sesion.js`, `admin/middlewares/verificar-permiso.js`.
**Pruebas y evidencia de ejecución:** `test/reportes-ruta.test.js`, `test/admin-moderacion-rutas.test.js`, `test/admin-moderacion-resolver-nota.test.js`, `test/categorias-reporte-y-modelo.test.js`, `test/aviso-eliminacion-moderacion.test.js`, `test/integration/moderacion-cascadas.test.js` (`:230-359`). Se ejecutó además una comprobación directa con Node de la cadena de validaciones de `nota` (ver «Verificación en ejecución parcial»).

**Origen de la corrida:** delta del sincronizador (`engineering/archive/postman-sync/2026-12-17_delta-para-agente-api.md`), rama `desarrollo`, commits `36e0d45` (categoría `no_es_tlaxcala` + enums derivados), `574050f` (nota de resolución, obligatoria en `otro`), `c3df949` (topes de texto en unidades UTF-16), `4a152aa` (correcciones C1–C4 del code review) y `3b21bb4` (tildes en los mensajes de la nota y etiqueta `etiqueta: 'La nota'` en `crearValidadorTexto`, `middlewares/validar-texto.js:39-45`, `admin/routes/moderacion.js:67`).

**Endpoints no verificables completamente:**
- Ejecución HTTP completa contra MongoDB/Cloudinary/SMTP: no se levantó el servidor; los ejemplos de request/response siguen siendo **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.
- Envío real de correo por SMTP (Titan) y de Web Push (FCM/APNs/Mozilla) tras la eliminación por moderación → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Renderizado del mensaje multilínea in-app (`\n\n`) con `white-space: pre-line` en cada cliente → **[REQUIERE VERIFICACIÓN MANUAL]** (el contrato del backend es el texto literal).

### Formato global de errores (RFC 9457)

Todos los errores siguen RFC 9457 vía `middlewares/error-handler.js` (ver [`README.md` § Convenciones globales](README.md)). Los errores `422` de `express-validator` que llegan por `validarCampos` (`middlewares/validar-campos.js:28`) tienen `detail: "La solicitud contiene errores de validación"`, `title: "Validation Failed"`, `code: "VALIDATION_FAILED"` y el detalle específico en `errors[].{ field, code, message }`. El `code` de cada entrada es `e.msg?.code ?? (e.type || 'invalid')`: los mensajes string de `express-validator` producen `code: "field"` (`:23-27`); el error de enlace de `crearValidadorTexto` produce `code: "URL_NOT_ALLOWED"` (`middlewares/validar-texto.js:24-27,85-99`).

Errores nuevos o modificados en este delta:

| Status | `code` (top-level) | `errors[].code` | `detail` | `errors[].message` | Dónde se lanza |
|---|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | `NOTA_REQUIRED` | `La nota es obligatoria al resolver un reporte de categoría "otro"` | `Escribe el motivo que recibirá el autor de la publicación (mínimo 10 caracteres).` | `admin/controllers/moderacion.js:385-392` (evaluado en el claim atómico `:384,405-412`) |
| 422 | `VALIDATION_FAILED` | `URL_NOT_ALLOWED` | `La solicitud contiene errores de validación` | `Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...).` | `middlewares/validar-texto.js:24-27,79-81,85-99` |
| 422 | `VALIDATION_FAILED` | `field` | `La solicitud contiene errores de validación` | `La nota debe tener al menos 10 caracteres.` / `La nota no puede exceder 500 caracteres.` / `La nota contiene caracteres no permitidos.` | `middlewares/validar-texto.js:44-104,85-99` (`etiqueta: 'La nota'` en `admin/routes/moderacion.js:67`) |
| 422 | `VALIDATION_FAILED` | `invalid` | `La descripcion es obligatoria cuando la categoria es "otro"` | `La descripcion es obligatoria cuando la categoria es "otro"` | `admin/controllers/moderacion.js:594-600` (recategorizar; `field: 'descripcion'`) |

---

## [POST] /api/reportes/:posteoId

**Descripción:** Registra un reporte del usuario autenticado sobre un posteo ajeno. Guarda la categoría (8 valores del catálogo), su prioridad (1–8) denormalizada y una descripción opcional (obligatoria en `otro`). El posteo deja de aparecer en el feed del reportero.
**Archivo de ruta:** `routes/reportes.js:13`
**Controlador:** `controllers/reportes.js` — `reportarPosteo` (línea 12)

### Autenticación y permisos
- Requiere token: **Sí** (cookies `accessToken`, `verificarTokenSesion`).
- Cadena de middlewares, en orden: `floodEscrituraIpLimiter` (`:13`) → `verificarTokenSesion` (`:15`) → `reporteUsuarioLimiter` (`:17`) → `check('posteoId')` (`:19`) → `check('categoria')` (`:21-23`) → `check('descripcion')` long. 200 UTF-16 (`:27-31`) → `check('descripcion')` obligatoria en `otro` (`:32-38`) → `validarCampos` (`:40`) → `validarIdPosteo` (`:42`) → `reportarPosteo`.
- Roles permitidos: cualquier usuario con sesión activa (estatus 1).
- Rate limiters: `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`); `reporteUsuarioLimiter` (`:365-370`), 15 min / **10** por usuario.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `posteoId` | ObjectId | Sí | `isMongoId()`; mensaje `"El posteoId debe ser válido"` (`routes/reportes.js:19`) |
| body | `categoria` | string | Sí | `notEmpty()` + `isIn(CATEGORIAS_VALIDAS)` con las 8 claves del catálogo (`helpers/categorias-reporte.js:10-43`): `contenido_inapropiado` (1), `contenido_ofensivo` (2), `acoso_bullying` (3), `suplantacion_identidad` (4), `informacion_falsa` (5), `spam` (6), `no_es_tlaxcala` (7, label `No es una imagen de Tlaxcala`), `otro` (8, siempre último). Mensaje literal: `La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]` (`routes/reportes.js:21-23`) |
| body | `descripcion` | string | No (obligatoria si `categoria: 'otro'`) | `optional({ values: 'falsy' })`, `isString()`, `trim()`, longitud `<= 200` **unidades UTF-16** (`String.prototype.length`); mensaje `"La descripcion debe ser texto de maximo 200 caracteres"` (`routes/reportes.js:27-31`) |
| body | `descripcion` (regla `otro`) | string | Sí si `otro` | Si `categoria === 'otro'` y el valor queda vacío tras `trim()` → `La descripcion es obligatoria cuando la categoria es "otro"` (`routes/reportes.js:32-38`) |

Efecto del catálogo: `prioridad` se deriva en el servidor de la categoría (`controllers/reportes.js:25`); no se acepta del cliente. Los enums de `categoria` y `prioridad` de `models/ReportePosteo.js:36-47` se derivan del catálogo.

### Ejemplo de request
```http
POST /api/reportes/6650d4a1f0c2a3b4c5d6e7f8
Content-Type: application/json
Cookie: accessToken=…

{ "categoria": "no_es_tlaxcala" }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

Variante con descripción (obligatoria en `otro`):
```json
{ "categoria": "otro", "descripcion": "Publicidad no autorizada" }
```

### Ejemplo de response — éxito
- Código de estado: **`201`**
```json
{
  "success": true,
  "msg": "Reporte recibido. Esta publicación ya no aparecerá en tu feed.",
  "data": { "reporteId": "6651d9…" }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `REPORTE_BLOCKED` | Rate Limit Exceeded | "Demasiados reportes enviados, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:365-370` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión: ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'posteoId'`, `message = "El posteoId debe ser válido"`) | `routes/reportes.js:19` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'categoria'`, `message = "La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]"`) | `routes/reportes.js:21-23` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'descripcion'`, `message = "La descripcion debe ser texto de maximo 200 caracteres"`) | `routes/reportes.js:27-31` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'descripcion'`, `message = "La descripcion es obligatoria cuando la categoria es \"otro\""`) | `routes/reportes.js:32-38` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> ha sido eliminado` / `El posteo con ID: <id> no existe` / (oculto por moderación y no es el autor: mismo 404 de inexistencia) | `helpers/validar-id-posteo.js:19,23,30` |
| 409 | `CONFLICT` | Conflict | "No puedes reportar tu propia publicación" | `controllers/reportes.js:21` |
| 409 | `CONFLICT` | Conflict | "Ya reportaste esta publicación" (`E11000` del índice único parcial) | `controllers/reportes.js:47` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al enviar el reporte, contactar a soporte." | `controllers/reportes.js:50` |

### Notas para el Frontend
- Encabezados requeridos: `Content-Type: application/json`; cookie `accessToken` (same-origin/cross-site credenciales según la convención de cookies `httpOnly`, `sameSite: 'none'`).
- **`categoria`:** envía uno de los 8 slugs. `no_es_tlaxcala` (prioridad 7, label `No es una imagen de Tlaxcala`) se reporta **sin** `descripcion`; solo `otro` (prioridad 8) la exige. Un slug fuera del catálogo da 422.
- **`descripcion`:** máximo 200 **unidades UTF-16** (`String.prototype.length`): 100 emojis simples = 200 unidades pasan; 101 = 202 unidades se rechazan con 422. No hay coerción: números, objetos o arreglos dan 422.
- **Orden de validación:** cuerpo (422) → posteo (404) → autor (409). Un 409 "propia publicación" solo aparece si el posteo existe y es visible para ti.
- **Efecto secundario:** tras el 201, quita el posteo de la vista actual (feed, perfil y favoritos); no lo vuelvas a pedir en esas listas. El enlace directo `/api/posteos/post/:id` sigue funcionando para ese posteo.
- Repetir el reporte devuelve 409: trátalo como "ya reportado".
- **Anonimato:** el backend nunca expone al reportero fuera de la moderación.
- **Aviso al reportante:** este endpoint no notifica. Cuando un moderador resuelve o descarta el reporte, todos los reportantes reciben `reporte_resuelto` o `reporte_descartado` (in-app + push, sin correo, mensaje genérico, sin `referencia`; `admin/controllers/moderacion.js:348-361,487,564`).
- **Aviso al autor (2026-12-17):** si el posteo se elimina por moderación, el aviso `posteo_eliminado_moderacion` que recibe el autor incluye la categoría y, si el moderador la escribió, una `nota` (obligatoria en `otro`). Nunca es la `descripcion` del reportante (`admin/controllers/moderacion.js:455-488`).

---

## [GET] /api/v1/admin/moderacion/reportes/:id

**Descripción:** Detalle de un reporte: posteo (lista blanca), autor, reportero, `notaResolucion` (si existe) y hasta 10 reportes **pendientes** adicionales sobre el mismo posteo (`otrosPendientes`) con su total (`otrosPendientesTotal`).
**Archivo de ruta:** `admin/routes/moderacion.js:47`
**Controlador:** `admin/controllers/moderacion.js` — `obtenerDetalleReporte` (línea 175)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa del panel (cookie `adminAccessToken`, `path: /api/v1/admin`).
- Middleware de auth: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:leer')` → `adminModeracionLecturaLimiter` → `check('id').isMongoId()` → `validarCampos` → `obtenerDetalleReporte` (`admin/routes/moderacion.js:47-53`).
- Permiso: **`moderacion:leer`** (lo tienen `SUPERADMIN` por `*` y `MODERADOR`).
- Rate limiter: `adminModeracionLecturaLimiter` (`admin/middlewares/rate-limiter.js:80-95`), 15 min / **300**, clave `Admin._id` (fallback IP), código `ADMIN_MODERACION_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; mensaje `"El ID del reporte no es valido"` (`admin/routes/moderacion.js:51`) |

### Ejemplo de request
```http
GET /api/v1/admin/moderacion/reportes/6654c1a0f0c2a3b4c5d6e7f8
Cookie: adminAccessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "data": {
    "reporte": {
      "_id": "6654c1a0f0c2a3b4c5d6e7f8",
      "categoria": "no_es_tlaxcala",
      "prioridad": 7,
      "descripcion": null,
      "estatus": "resuelto",
      "createdAt": "2026-10-27T18:00:00.000Z",
      "resueltoPor": null,
      "resueltoPorAdmin": "6651aa…",
      "resueltoAt": "2026-10-28T12:00:00.000Z",
      "notaResolucion": "La imagen no es de Tlaxcala.\nTlaxApp es solo para imágenes del estado.",
      "posteo": { "_id": "6650d4…", "public_id": "…", "texto": "…", "visibilidad": "publico", "ocultoPorModeracion": false, "fecha_creacion": "…" },
      "autorPosteo": { "_id": "6650a1…", "nombre_completo": { "nombre": "Ana", "apellido": "López" }, "url": "ana-lopez-3f9a1" },
      "reportero": { "_id": "6650b2…", "nombre_completo": { "nombre": "Luis", "apellido": "Pérez" }, "url": "luis-perez-9d4e0" },
      "otrosPendientes": [],
      "otrosPendientesTotal": 0
    }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

Sin `msg`. `posteo` está en lista blanca: no incluye `secure_url`, `ubicacion` ni `_idUsuario` (`admin/helpers/proyeccion-posteo-moderacion.js:11-18`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a la moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:86-88` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:leer" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'id'`, `errors[0].message = "El ID del reporte no es valido"`) | `admin/routes/moderacion.js:51` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "El reporte no existe" (inexistente o eliminado) | `admin/controllers/moderacion.js:279` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al obtener el detalle del reporte" | `admin/controllers/moderacion.js:286` |

### Notas para el Frontend
- Encabezados requeridos: cookie `adminAccessToken` (la cookie del panel tiene `path: /api/v1/admin`); el permiso se lee de la BD en cada request.
- **`notaResolucion` (campo aditivo, `admin/controllers/moderacion.js:268`; `models/ReportePosteo.js:87-91`):** string o `null`. Es la `nota` que el moderador envió al autor al resolver; `null` si no se escribió, si el reporte sigue pendiente o si la resolución **no** eliminó el posteo (solo se guarda cuando esa llamada eliminó la publicación: `admin/controllers/moderacion.js:432-442`). Nunca es la `descripcion` del reportante. Los reportes de la cascada resueltos en la misma transacción reciben la misma nota.
- Usa `otrosPendientesTotal` para mostrar "y N reportes más".
- `resueltoPor` es **legado** (cuenta de usuario). Usa `resueltoPorAdmin` para la trazabilidad actual.
- `reportero` solo existe dentro de este módulo; no lo muestres fuera de la moderación.

---

## [PUT] /api/v1/admin/moderacion/reportes/:id/resolver

**Descripción:** Confirma la infracción. Acepta una `nota` opcional del moderador (obligatoria si la categoría del reporte es `otro`). En **una transacción**: marca este reporte y todos los pendientes del mismo posteo como `resuelto`, elimina el posteo (`isDeleted: true`, `deleteReason: 'moderation'`) y, si esa llamada lo eliminó y hay `nota`, la guarda en `notaResolucion` de los reportes resueltos. **Después de responder** (best-effort): (a) notifica al autor por correo y por notificación in-app `posteo_eliminado_moderacion` (con categoría y `nota` en el mensaje; el push sigue genérico) y (b) avisa a **todos los reportantes** del posteo con `reporte_resuelto` (in-app + push, sin correo, mensaje genérico, sin `referencia`).
**Archivo de ruta:** `admin/routes/moderacion.js:60`
**Controlador:** `admin/controllers/moderacion.js` — `resolverReporte` (línea 366); reclamo atómico en `reclamarReportePendiente` (línea 297)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa del panel.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:resolver')` → `adminModeracionEscrituraLimiter` → `check('id').isMongoId()` → `check('nota').optional({ values: 'null' }).isString()` → `validarCampos` → `crearValidadorTexto({ campo: 'nota', etiqueta: 'La nota', opcional: true, max: 500, min: 10 })` → `resolverReporte` (`admin/routes/moderacion.js:60-68`). El validador de texto va **después** de `validarCampos` (su error de enlace es un objeto `{ code, message }` que `validarCampos` no sabe leer).
- Permiso: **`moderacion:resolver`**.
- Rate limiter: `adminModeracionEscrituraLimiter` (`admin/middlewares/rate-limiter.js:98-111`), 15 min / **60**, clave `Admin._id`, código `ADMIN_MODERACION_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID del reporte no es valido"` → 422 (`admin/routes/moderacion.js:64`) |
| body | `nota` | string | No (obligatoria si la categoría del reporte es `otro`) | Ausente, `null`, `""` o solo espacios → sin nota (válido en categorías normales; en `otro` lo rechaza el controlador). Si viene con valor: `isString()` (`"La nota debe ser texto"` → 422, `admin/routes/moderacion.js:65`); luego `crearValidadorTexto({ campo: 'nota', etiqueta: 'La nota', opcional: true, max: 500, min: 10 })` (`admin/routes/moderacion.js:67`; `middlewares/validar-texto.js:44-104`): `trim()`, longitud **10–500 unidades UTF-16 tras `trim`** (`String.prototype.length`; 250 emojis = 500 unidades pasan, 251 se rechazan; mensajes `La nota debe tener al menos 10 caracteres.` / `La nota no puede exceder 500 caracteres.` / `La nota contiene caracteres no permitidos.`), regex Unicode permitido (`middlewares/validar-texto.js:20`: letras, números, puntuación, símbolos/emojis, marcas combinantes, espacios, `\t\n\r`, ZWJ y selectores de variación; sin controles, zero-width spaces ni bidi), y **solo enlaces de Google Maps** (`URL_NOT_ALLOWED`; `middlewares/validar-texto.js:24-27,79-81`). Falla → 422 con `detail: "La solicitud contiene errores de validación"` y `errors[0].field = 'nota'` |

Cuerpo vacío permitido en categorías distintas de `otro`. En `otro`, sin `nota` → 422 con `errors[0].code = 'NOTA_REQUIRED'` desde el controlador (`admin/controllers/moderacion.js:384-392`).

### Ejemplo de request
```http
PUT /api/v1/admin/moderacion/reportes/6654c1a0f0c2a3b4c5d6e7f8/resolver
Content-Type: application/json
Cookie: adminAccessToken=…
Origin: https://admin.tlaxapp.example

{ "nota": "La imagen no es de Tlaxcala.\nTlaxApp es solo para imágenes del estado." }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Reporte resuelto. La publicacion fue eliminada por moderacion." }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:103-107` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:resolver" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'id'`, `errors[0].message = "El ID del reporte no es valido"`, `code: "field"`) | `admin/routes/moderacion.js:64` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'nota'`, `errors[0].message = "La nota debe ser texto"`, `code: "field"`) | `admin/routes/moderacion.js:65` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'nota'`; `errors[0].code`: `URL_NOT_ALLOWED` para enlaces fuera de Google Maps, `field` para longitud `<10` o `>500` UTF-16 tras `trim` o caracteres no permitidos; `errors[0].message` con el detalle, ej. "La nota debe tener al menos 10 caracteres." / "La nota no puede exceder 500 caracteres." / "La nota contiene caracteres no permitidos.") | `middlewares/validar-texto.js:85-99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La nota es obligatoria al resolver un reporte de categoría "otro"` (`errors[0].field = 'nota'`, `errors[0].code = 'NOTA_REQUIRED'`, `errors[0].message = "Escribe el motivo que recibirá el autor de la publicación (mínimo 10 caracteres)."`); se evalúa dentro del claim atómico para que una recategorización concurrente a `otro` no la salte | `admin/controllers/moderacion.js:384-392,405-412` |
| 404 | `NOT_FOUND` | Resource Not Found | "El reporte no existe" | `admin/controllers/moderacion.js:314,412,492` |
| 400 | `BAD_REQUEST` | Bad Request | "Este reporte ya fue atendido (resuelto o descartado)" | `admin/controllers/moderacion.js:317,412,492` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al resolver el reporte" (incluye fallo de transacción) | `admin/controllers/moderacion.js:494` |

### Notas para el Frontend
- Encabezados requeridos: `Content-Type: application/json` (con body); cookie `adminAccessToken`; `Origin` permitido por CSRF (el panel se agrega vía `ADMIN_FRONTEND_URL`).
- Es **irreversible desde el panel**: el posteo queda eliminado. Pide confirmación explícita.
- **`nota`:** opcional en categorías normales; **obligatoria cuando la categoría del reporte es `otro`** (422 `NOTA_REQUIRED`). Envía el motivo que verá el autor: 10–500 unidades UTF-16 tras `trim()`, sin caracteres de control/bidi y solo con enlaces de Google Maps si incluye URLs. Se envía al autor en el correo y en el mensaje in-app; **nunca** se usa la `descripcion` del reportante. Si no la envías en `otro`, no se elimina nada ni se cambia el reporte.
- La `nota` se guarda en `ReportePosteo.notaResolucion` **solo si esa llamada eliminó el posteo** (`admin/controllers/moderacion.js:432-442`): si el posteo ya estaba eliminado (p. ej. por un borrado manual), la nota no queda guardada en los reportes, aunque la respuesta sigue siendo 200.
- Si el posteo ya estaba eliminado, la respuesta sigue siendo 200 con el mismo mensaje y **no se vuelve a avisar al autor**; aun así los reportantes **sí** reciben `reporte_resuelto`.
- Los demás reportes pendientes del mismo posteo quedan resueltos en cascada y **sus reporteros también reciben `reporte_resuelto`** (conjunto calculado antes de la cascada: `admin/controllers/moderacion.js:328-335,415`).
- **Los efectos externos ocurren después de la respuesta** (`responder` `:449`; `trasResponder` `:451`): un fallo de SMTP o de push no cambia el `200`, no revierte la moderación y no llega al `catch`.
- **Aviso al autor (`posteo_eliminado_moderacion`):** correo vía `envioCorreoEliminacionModeracion(nombre, correo, { categoria, nota })` (`admin/controllers/moderacion.js:458-462`; `email/servicio-correo-notificacion-eliminacion-moderacion.js:197`; escapa HTML de `nombre` y `nota`). Mensaje in-app vía `mensajeAvisoEliminacion({ categoria, nota })` (`admin/controllers/moderacion.js:474`; `helpers/aviso-eliminacion-moderacion.js:43-54`): incluye la etiqueta de la categoría; con `nota` agrega `\n\nDetalle del equipo de moderación: <nota>`; en `otro`, la nota **es** el motivo (`\n\nMotivo, según el equipo de moderación: <nota>`) y no aparece la etiqueta «Otro». Los saltos de línea (`\n\n`) son intencionales: renderiza con `white-space: pre-line`. El **push** sigue genérico (`title: 'TlaxApp | Aviso de moderación'`, `body: 'Tu publicación fue eliminada por infringir nuestras normas de contenido.'`, `url: '/notificaciones'`, `tag: 'moderacion-<posteoId>'`; `admin/controllers/moderacion.js:476-481`). Se envía con `soloActivos: false` (también a cuentas en estatus 2/3).
- **Aviso al reportante (`notificarResultadoReporte`, `admin/controllers/moderacion.js:348-361`):** `type = 'reporte_resuelto'`, `mensaje = "Gracias por tu reporte. Revisamos la publicación y tomamos medidas."`, push genérico con `tag: 'reporte'`, **sin correo**, **sin `referencia`**, sin categoría ni datos del autor ni de otros reporteros. No es silenciable.
- Tras el 200, refresca la cola: el reporte ya no aparece.

---

## [PUT] /api/v1/admin/moderacion/reportes/:id/recategorizar

**Descripción:** Cambia la categoría de un reporte **pendiente** a una de las 8 categorías del catálogo (`contenido_inapropiado`, `contenido_ofensivo`, `acoso_bullying`, `suplantacion_identidad`, `informacion_falsa`, `spam`, `no_es_tlaxcala`, `otro`) y recalcula su prioridad (1–8). Si la nueva categoría es `otro`, exige una descripción: la enviada en el body o una ya existente. La comprobación es atómica en la propia actualización.
**Archivo de ruta:** `admin/routes/moderacion.js:81`
**Controlador:** `admin/controllers/moderacion.js` — `recategorizarReporte` (línea 579)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa del panel.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:recategorizar')` → `adminModeracionEscrituraLimiter` → `check('id').isMongoId()` → `check('categoria').notEmpty().isIn(CATEGORIAS_VALIDAS)` → `check('descripcion')` opcional → `validarCampos` → `recategorizarReporte` (`admin/routes/moderacion.js:81-95`).
- Permiso: **`moderacion:recategorizar`**.
- Rate limiter: `adminModeracionEscrituraLimiter`, 15 min / **60**, código `ADMIN_MODERACION_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID del reporte no es valido"` → 422 (`admin/routes/moderacion.js:85`) |
| body | `categoria` | string (enum) | Sí | `notEmpty()` + `isIn(...)` con las 8 claves del catálogo (`admin/routes/moderacion.js:86`); mensaje `La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]`. `no_es_tlaxcala` tiene prioridad 7 y `otro` 8 (`helpers/categorias-reporte.js:10-43`) |
| body | `descripcion` | string | No | `optional({ values: 'falsy' })`, `isString()`, `trim()`, máximo 200 **unidades UTF-16** (`String.prototype.length`); `"La descripcion debe ser texto de maximo 200 caracteres"` → 422 (`admin/routes/moderacion.js:89-93`) |

### Ejemplo de request
```http
PUT /api/v1/admin/moderacion/reportes/6654c1a0f0c2a3b4c5d6e7f8/recategorizar
Content-Type: application/json
Cookie: adminAccessToken=…

{ "categoria": "no_es_tlaxcala" }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

Variante a `otro` (requiere descripción previa o en el body):
```json
{ "categoria": "otro", "descripcion": "Contenido con datos personales de terceros" }
```

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Reporte recategorizado",
  "data": { "categoria": "otro", "prioridad": 8, "descripcion": "Contenido con datos personales de terceros" }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

Si no se envió `descripcion`, `data` solo trae `categoria` y `prioridad`.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:103-107` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:recategorizar" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field`/`message` del validador: `id` → `"El ID del reporte no es valido"`; `categoria` → `La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]`; `descripcion` → `"La descripcion debe ser texto de maximo 200 caracteres"`) | `admin/routes/moderacion.js:85-93` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La descripcion es obligatoria cuando la categoria es "otro"` (`errors[0].field = 'descripcion'`, `errors[0].code = 'invalid'`, `errors[0].message` igual al detail; **no** es `NOTA_REQUIRED`; sin descripción previa ni enviada) | `admin/controllers/moderacion.js:594-600` |
| 404 | `NOT_FOUND` | Resource Not Found | "El reporte no existe" | `admin/controllers/moderacion.js:314,604-605` |
| 400 | `BAD_REQUEST` | Bad Request | "Este reporte ya fue atendido (resuelto o descartado)" | `admin/controllers/moderacion.js:317,604-605` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al recategorizar el reporte" | `admin/controllers/moderacion.js:614` |

### Notas para el Frontend
- Encabezados requeridos: `Content-Type: application/json`; cookie `adminAccessToken`; `Origin` permitido por CSRF.
- **Diferencia de código:** el 422 de "descripción obligatoria" viene del controlador (`errors[0].field = 'descripcion'`, `code: 'invalid'`, `detail` con el texto), no del validador. No uses `NOTA_REQUIRED` aquí: ese código es solo de `PUT /resolver`.
- Para `otro` sin descripción previa, envía una `descripcion` en la misma petición. La regla se evalúa dentro del `findOneAndUpdate` atómico (`admin/controllers/moderacion.js:594-604`).
- `no_es_tlaxcala` (prioridad 7) no exige descripción; puedes recategorizar a ella sin enviar `descripcion`.
- Solo funciona sobre reportes pendientes.
- **No genera notificaciones** ni avisa al reportero ni al autor (`admin/controllers/moderacion.js:579-616`, sin llamadas a `notificar`).

---

## Drift corregido en Layer 1 (in place)

| Archivo | Drift anterior | Estado ahora (anclado al código) |
|---|---|---|
| `docs/api/reportes.md` | Catálogo de 7 categorías, prioridad 1–7, mensaje del enum sin `no_es_tlaxcala`; `descripcion` «length <= 200 (UTF-16)» indefinido | 8 categorías con prioridades 1–8 (`no_es_tlaxcala` 7, `otro` 8); mensaje literal actualizado; `optional({ values: 'falsy' })` + `String.prototype.length` (unidades UTF-16) (`routes/reportes.js:21-38`); citas `:19/:21-23/:27-31/:32-38`; detalle real de `REPORTE_BLOCKED` (`middlewares/rate-limiter.js:368`: "intenta de nuevo más tarde"); nota del aviso al autor con categoría y nota (`admin/controllers/moderacion.js:455-488`) |
| `docs/api/admin-moderacion.md` (detalle) | Sin `notaResolucion`; citas `:45/:172/:49/:275/:282` | Campo `notaResolucion` en descripción, ejemplo y notas (`admin/controllers/moderacion.js:268`; `models/ReportePosteo.js:87-91`); citas `:47/:175/:51/:279/:286`; 422 con `detail` neutro y `errors[0]` (`middlewares/validar-campos.js:28`) |
| `docs/api/admin-moderacion.md` (resolver) | «Sin body»; cadena sin `nota`; sin `NOTA_REQUIRED`; citas `:54/:361/:293/:58/:310/:313/:458/:449-451/:323-330/:390/:414/:416/:343-356` | Body opcional `{ nota }` con validación 10–500 UTF-16, `isString`, regex permitido, solo Google Maps y `etiqueta: 'La nota'` (mensajes «La nota …», con tildes en `NOTA_REQUIRED`); cadena `admin/routes/moderacion.js:60-68`; `NOTA_REQUIRED` en claim atómico `:384-392`; guardado condicional `:432-442`; efecto en correo/in-app/push `:455-488`; citas `:60/:366/:297/:64/:314/:317/:494/:449/:451/:328-335/:415/:348-361` |
| `docs/api/admin-moderacion.md` (recategorizar) | Enum truncado «[contenido_inapropiado, …, otro]»; prioridad de `otro` = 7 en ejemplo; citas `:73/:543/:77-85/:560/:310/:313/:578/:543-580` | Enum completo de 8 categorías (`admin/routes/moderacion.js:86`); ejemplo con prioridad 8; `errors[0].code = 'invalid'` (no `NOTA_REQUIRED`); citas `:81/:579/:85-93/:594-600/:314/:317/:614/:579-616` |
| `docs/api/admin-moderacion.md` (cola, descartar, ocultar, restaurar y cabecera) | Citas desfasadas por inserción de `nota` en la ruta y controlador; score de ejemplo 7100; montaje `admin/routes/index.js:137`; `PRIORIDAD_MAX` implícito 7 | Montaje `:138`; fórmula `admin/controllers/moderacion.js:45-49,88-96` y score máximo 8100; ejemplo `score: 8100`; citas re-baselizadas (`:30/:57/:168/:34-42`, `:71/:503/:75/:314/:317/:570`, `:103/:621/:107-108/:638/:661/:668`, `:113/:675/:117/:694/:701`); `422` de `express-validator` con `detail` real neutro |
| `docs/api/notificaciones.md` | Fila `posteo_eliminado_moderacion` con productor `:433-446`; filas `reporte_resuelto`/`reporte_descartado` con citas `:343-356,451/:528`; sin mención del mensaje con categoría/nota | Filas actualizadas (`:455-488`, `:348-361,487`, `:348-361,564`), revisión nueva y párrafo de composición del mensaje in-app (`helpers/aviso-eliminacion-moderacion.js:43-54`) y del correo (`email/servicio-correo-notificacion-eliminacion-moderacion.js:197`); push genérico |
| `docs/api/README.md` | `última revisión: 2026-12-14`; inventario citado con `"actualizado": "2026-12-10"` | `última revisión: 2026-12-17`; bloque «Revisión 2026-12-17» apendido al registro; referencias del inventario a `"actualizado": "2026-12-17"` |

Sin drift detectado en el resto del dominio `admin-moderacion`: `descartar`, `ocultar` y `restaurar` no cambiaron de contrato (solo se re-baselizaron citas). Los limiters no cambiaron (31 + 7 en `middlewares/rate-limiter.js` y `admin/middlewares/rate-limiter.js`; `adminModeracionEscrituraLimiter` 15 min/60, `ADMIN_MODERACION_BLOCKED`).

## Verificación en ejecución parcial

- Se ejecutó `node --test test/admin-moderacion-resolver-nota.test.js` sobre el HEAD `3b21bb4` (2026-12-17): **10/10 en verde**, incluido el test `los mensajes que muestra el panel hablan de «La nota»` (`test/admin-moderacion-resolver-nota.test.js:70-74`), que confirma `La nota debe tener al menos 10 caracteres.` y `La nota no puede exceder 500 caracteres.`; el test de `URL_NOT_ALLOWED` confirma `Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...).`.
- La cadena real de validaciones de `PUT /api/v1/admin/moderacion/reportes/:id/resolver` (capas entre el limiter y el controlador) se había ejecutado antes del cambio de mensajes con dos entradas: `{ nota: "corta" }` → `422`, `detail: "La solicitud contiene errores de validación"`, `errors[0] = { field: "nota", code: "field" }` (hoy con el mensaje `La nota debe tener al menos 10 caracteres.`, cubierto por el test); `{ nota: "Revisa https://example.com para más detalle" }` → `422`, `errors[0] = { field: "nota", code: "URL_NOT_ALLOWED", message: "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)." }`. Confirma los `code` documentados en la tabla de errores y que `detail` es el neutro para `nota`.
- Resto de contratos verificados por lectura del código y por los tests del repositorio (`test/reportes-ruta.test.js`, `test/admin-moderacion-resolver-nota.test.js`, `test/integration/moderacion-cascadas.test.js:230-359`, `test/aviso-eliminacion-moderacion.test.js`, `test/categorias-reporte-y-modelo.test.js`) leídos en esta corrida. No se levantó el servidor.

## Archivos escritos (Layer 1 — living documentation)

| Archivo | Operación |
|---|---|
| `docs/api/reportes.md` | Actualizado in place: catálogo de 8 categorías, prioridad 1–8, validaciones exactas y citas de `routes/reportes.js`, nota del aviso al autor, 429 `REPORTE_BLOCKED` corregido |
| `docs/api/admin-moderacion.md` | Actualizado in place: `notaResolucion` en detalle; `{ nota }` y `NOTA_REQUIRED` en resolver; enum/prioridad 8 en recategorizar; re-baseline de citas; `422` con `detail` neutro; revisión 2026-12-17 en el encabezado |
| `docs/api/notificaciones.md` | Actualizado in place: revisión 2026-12-17, filas de productores y párrafo de composición del mensaje `posteo_eliminado_moderacion` |
| `docs/api/README.md` | Encabezado (última revisión 2026-12-17), referencia del inventario a `"actualizado": "2026-12-17"`, bloque «Revisión 2026-12-17» en el registro |

## Fuera de alcance de esta corrida (no modificados)

- `docs/api/inventario-endpoints.json` — propiedad del agente `sincronizador`; ya modificado en el working tree por su corrida (`"actualizado": "2026-12-17"`, `"total": 100`). Esta corrida no lo tocó.
- Colección de Postman (`postman/collections/…`) — ya modificada en el working tree por el `sincronizador` (archivos `.request.yaml` de moderación y reportes). Esta corrida no la tocó.
- `docs/specs/` — sin cambios.
- Código fuente de la aplicación — solo lectura.
- Otros dominios de `docs/api/` (`auth.md`, `usuarios.md`, `posteos.md`, etc.) — no afectados por este delta. **Observación para la próxima corrida:** `posteos.md:262` cita `validar-texto.js:81` y `posteos.md:366,459`/`comentarios.md:81` citan `validar-texto.js:73`; con el archivo actual (`middlewares/validar-texto.js`, 110 líneas) el export por defecto `validarTexto` está en `:107` y la emisión del 422 en `:85-99`. Esa re-baselización no se aplicó en esta corrida por estar fuera del delta de los 4 endpoints.

## Nota de método

No se levantó el servidor (requiere MongoDB, Cloudinary, SMTP y variables de entorno). Todos los ejemplos de request/response de este delta están etiquetados **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**. Los `detail` de los 422 de `express-validator` se verificaron en ejecución parcial contra la cadena real de middlewares; el resto de los valores (`status`, `code`, `title`, mensajes, transiciones y notificaciones) proviene de la lectura directa del código citado.
