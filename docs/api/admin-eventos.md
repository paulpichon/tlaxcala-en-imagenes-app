# Panel — Eventos de Explorar (V2) — [admin-eventos.md](admin-eventos.md)

Documentación de los **9 endpoints** del módulo «Eventos» de Explorar en el panel de administración, montados en `/api/v1/admin/eventos` desde `admin/routes/eventos.js` (wiring en `admin/routes/index.js:154`; base `/api/v1/admin` en `models/server.js:55,152`).

**Fuentes de verdad leídas:** `admin/routes/eventos.js` (109 líneas), `admin/controllers/eventos.js` (374 líneas), `admin/helpers/cuerpo-evento.js` (101 líneas), `admin/helpers/lugar-evento.js` (49 líneas), `models/Evento.js` (171 líneas), `admin/helpers/permisos.js`, `admin/middlewares/rate-limiter.js`, `admin/middlewares/verificar-sesion.js`, `admin/middlewares/verificar-permiso.js`, `errors/error-classes.js:205-233`, `middlewares/validar-campos.js`, `middlewares/validar-texto.js`, `middlewares/validar-imagen-posteo.js`, `helpers/multer.js`, `helpers/responder.js`, `helpers/subir-archivo.js`, `helpers/validar-rango-fechas.js`, `helpers/asistentes-evento.js`, `helpers/fecha-tlaxcala.js`. Contrastado con `test/admin-eventos-rutas.test.js` y `test/integration/admin-eventos.test.js` (no se levantó el servidor).

**Generado:** 2026-12-28 17:36:36
**Última revisión:** 2026-12-28 (creación del dominio; delta `2026-12-28_17-36-36_documentacion-endpoints.md`, rama `desarrollo`, HEAD `bbe758b`).
**Contrato frontend:** `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md`.

> **Ejemplos:** todos los ejemplos JSON son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (las formas y códigos están verificados por lectura de código y por los tests unitarios/integración del repo).

---

## Modelo de dominio (lo que hay que saber antes de llamar)

- **Un documento por día** (`models/Evento.js`). Los días de una feria comparten `serie` (`Schema.Types.ObjectId`, default `null`, `:74`), que asigna «Duplicar».
- **Dos ejes separados**:
  - `revision` (`REVISIONES_EVENTO = ['borrador', 'pendiente', 'aprobado', 'rechazado']`, `:22`; default `borrador`). Hoy el panel solo produce `borrador` y `aprobado`: `POST /:id/publicar` pasa de borrador a `aprobado` (`admin/controllers/eventos.js:218-224`); el alta siempre nace `borrador` (`:174-180`). `pendiente`/`rechazado` existen en el enum pero ninguna ruta los asigna.
  - `estado` (`ESTADOS_EVENTO = ['programado', 'modificado', 'cancelado']`, `:23`; default `programado`).
- **`version`** (entero ≥ 0, `:130-135`) sube en cada cambio «avisado» (edición importante de un aprobado o cancelación). **No confundir con `__v`** (control de concurrencia optimista de Mongoose, `optimisticConcurrency: true`, `:146`).
- **Reglas entre campos en `pre('validate')`** (`models/Evento.js:149-161`) — corren en `validate()`/`save()`/`create()`, **no** en `updateOne`/`findOneAndUpdate`:
  - `fin` debe ser posterior a `inicio` y la duración no puede exceder 24 h (`DURACION_MAX_MS`, `:20,150-154`).
  - `revision: 'aprobado'` exige `fuente` no vacía (`:155-157`).
  - `estado !== 'programado'` exige `aviso` no vacío (`:158-160`).
- **Límites de texto** (`LIMITES_EVENTO`, `:25-32`; longitudes en **unidades UTF-16** tras `trim`): `titulo` 3-80, `descripcion` ≤1500, `lugar` 2-100, `costo` ≤60, `fuente` ≤300, `aviso` 5-200.
- **`punto`** es GeoJSON `{ type: 'Point', coordinates: [longitud, latitud] }` (`PuntoSchema`, `:37-45`); es la sede pública del evento y **no se redondea**. Ausente usa el punto de la localidad en la app.
- **`publicador`** (`PublicadorSchema`, `:47-54`): `{ tipo: 'tlaxapp'|'negocio'|'usuario' (default tlaxapp), usuario: ObjectId|null (default null) }`. El panel no permite fijarlo desde el body: el alta lo deja en el default.
- **`cartel`**: `public_id` de Cloudinary (string o `null`, `:102`). Se sube a la carpeta `carteles-eventos` (`admin/controllers/eventos.js:31`, vía `helpers/subir-archivo.js:24` ⇒ `${FOLDER_PRINCIPAL_IMAGENES}/carteles-eventos/<idEvento>/<uuid>`).
- **`creadoPor`/`actualizadoPor`** ref `Admin` (`:136-141`), se setean desde `req.admin._id`. Nunca salen en la serialización del panel.
- **Serialización del panel** (`serializar`, `admin/controllers/eventos.js:77-99`), lista abierta a propósito:
  `{ id, titulo, descripcion, inicio, fin, serie, lugar, localidad: { municipio, municipioNombre, clave, nombre }, punto: [lng,lat]|null, costo, cartel, fuente, publicador: { tipo, usuario }, revision, estado, aviso, version, asistentes (número real), createdAt, updatedAt }`.
  - `localidad` se arma en `nombresDeLugares` (`admin/helpers/lugar-evento.js:35-49`) con el nombre completo del catálogo (`nombreMunicipio`, `localidades[].nombre`); si el municipio o la localidad ya no existen en `Municipio`, los nombres son `null`.
  - `asistentes` es el **número real** de `AsistenciaEvento` (`contarAsistentes`, `helpers/asistentes-evento.js:14-21`); el mínimo de 5 (`asistentesVisibles`) es **solo de la app** (`:23`).
  - En JSON las `Date` salen como ISO 8601 UTC y los ObjectId como string.
- **`aviso`** (5-200, una línea, solo enlaces de Google Maps): motivo del cambio o de la cancelación (`estado !== 'programado'` lo exige en el modelo). **Sí se expone a la app** como campo `aviso` (`controllers/eventos.js:66`; ver [eventos.md](eventos.md)); nunca se exponen a la app `fuente`, `revision`, `version`, ids de admin ni quiénes asisten.
- **Transacción de «Duplicar»** (`admin/controllers/eventos.js:276-313`): `mongoose.connection.transaction` crea los borradores y escribe el primer día de la serie para serializar peticiones concurrentes (ver `POST /:id/duplicar`).
- **Regla de edición**: un evento se edita cargando el documento completo y con `save()` (`models/Evento.js:8-12`). La única escritura directa es `POST /:id/cancelar` (`updateMany` con `$inc: { version: 1, __v: 1 }`, `admin/controllers/eventos.js:337-341`).

### Errores de dominio propios del módulo (`errors/error-classes.js:205-233`)

| Status | Clase | `code` | `title` | `detail` default | Línea |
|---|---|---|---|---|---|
| 409 | `EventoCanceladoError` | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `:208-212` |
| 409 | `EventoTerminadoError` | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" (personalizable: la serie usa "La serie no tiene días por cancelar") | `:215-219` |
| 409 | `EventoEstadoInvalidoError` | `EVENTO_ESTADO_INVALIDO` | Conflict | "El evento no está en un estado que permita esta operación" (cada `throw` pasa un `detail` propio) | `:222-226` |
| 409 | `EventoDesactualizadoError` | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `:229-233` |

`EventoDesactualizadoError` se lanza desde el envoltorio `controlador` al capturar `mongoose.Error.VersionError` (concurrencia optimista, `admin/controllers/eventos.js:54`). Los `mongoose.Error.ValidationError` se mapean a `422 VALIDATION_FAILED` con `errors: [{ field, code: 'invalid', message }]` (`:55-58`).

### Códigos dentro de `422 VALIDATION_FAILED` (en `errors[].code`, con `errors[].field` y `errors[].message`)

| `code` | `field` | `detail` literal | `message` literal | Dónde |
|---|---|---|---|---|
| `AVISO_REQUIRED` | `aviso` | "Explica qué cambió: se avisará a quienes van a ir" | igual al detail | `admin/controllers/eventos.js:194-195` |
| `FUENTE_REQUIRED` | `fuente` | "La fuente es obligatoria para publicar" | igual al detail | `:219` |
| `FECHA_PASADA` | `fin` | "El fin debe ser una fecha futura" (PUT) / "No se puede publicar un evento que ya terminó" (publicar) | igual al detail | `:197`, `:220` |
| `FECHA_PASADA` | `fechas` | `` `La fecha ${fecha} ya pasó` `` (duplicar) | igual al detail | `:309` |
| `EVENTO_SIN_SERIE` | `alcance` | "Este evento no es parte de una serie" | igual al detail | `:330` |
| `MUNICIPIO_NO_EXISTE` | `municipio` | "El municipio indicado no existe" | igual al detail | `admin/helpers/lugar-evento.js:7,17` |
| `LOCALIDAD_FUERA_DEL_MUNICIPIO` | `localidadClave` | "La localidad no pertenece al municipio seleccionado" | igual al detail | `:7,19` |
| `PUNTO_FUERA_DEL_MUNICIPIO` | `punto` | "El punto está fuera del municipio seleccionado" | igual al detail | `:7,26` |
| `TEXTO_UNA_LINEA` | campo de texto de una línea | "La solicitud contiene errores de validación" | "El título / El lugar / El costo / La fuente / El aviso debe ir en una sola línea." | `admin/helpers/cuerpo-evento.js:35` |
| `URL_NOT_ALLOWED` | `titulo`, `descripcion`, `lugar`, `costo`, `aviso` | "La solicitud contiene errores de validación" | "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)." | `middlewares/validar-texto.js:24-27,78-81` (vía `crearValidadorTexto`, `admin/helpers/cuerpo-evento.js:32`) |
| `invalid` | campo de texto no string (arreglo/objeto/número) | "La solicitud contiene errores de validación" | "Debe ser texto" | `admin/helpers/cuerpo-evento.js:56-58` |
| `invalid` | `desde` (rango invertido) | "La fecha \"desde\" debe ser anterior o igual a \"hasta\"" | igual al detail | `admin/controllers/eventos.js:120-121` (helper `helpers/validar-rango-fechas.js:14-23`) |
| `invalid` | `fin`/`fuente`/`aviso` (validación de Mongoose) | "La solicitud contiene errores de validación" | "El fin debe ser posterior al inicio", "El evento no puede durar más de 24 horas", "La fuente es obligatoria para publicar", "El aviso es obligatorio si el evento cambia o se cancela" | `admin/controllers/eventos.js:55-58` |
| `field` | validadores `express-validator` | "La solicitud contiene errores de validación" | Ver tabla de cada endpoint (los mensajes en español se pasan en `admin/routes/eventos.js` y `admin/helpers/cuerpo-evento.js`) | `middlewares/validar-campos.js:23-28` |

> **Nota sobre `detail`:** los errores lanzados por el controlador o por `comprobarLugar` con `new ValidationError(mensaje, [...])` llevan `detail` = el mensaje; los errores de `validarCampos` y los del validador de texto (`reunirErrores`) llevan el `detail` neutro `"La solicitud contiene errores de validación"` (`middlewares/validar-campos.js:28`; `middlewares/validar-texto.js:93-99` con `campo !== 'texto'`). El contrato son `errors[].field` / `errors[].code` / `errors[].message`.

### Permisos (`admin/helpers/permisos.js:45-50`)

| Permiso | Descripción (`PERMISOS`) | Endpoints que lo exigen |
|---|---|---|
| `eventos:leer` | "Ver eventos de Explorar" | `GET /`, `GET /:id` |
| `eventos:crear` | "Crear y duplicar eventos (como borrador)" | `POST /`, `POST /:id/duplicar` |
| `eventos:editar` | "Editar, publicar y poner cartel a eventos, y eliminar borradores" | `PUT /:id`, `POST /:id/publicar`, `PUT /:id/cartel`, `DELETE /:id` |
| `eventos:cancelar` | "Cancelar eventos publicados (no se puede deshacer)" | `POST /:id/cancelar` |

- `SUPERADMIN` los tiene todos por `'*'` (`ROLES.SUPERADMIN = ['*']`, `:63`). `MODERADOR` **no tiene ninguno** (`ROLES.MODERADOR`, `:68-75`).
- El permiso vive en la BD (`Admin.permisos`, snapshot por cuenta) y se evalúa en cada request (`admin/middlewares/verificar-permiso.js:18-29`). `GET /api/v1/admin/auth/me` los expone en `permisos` (solo `*` para `SUPERADMIN`).
- `verificarPermisoAdmin` responde `403 FORBIDDEN` con `detail: "No tienes el permiso requerido: <permiso>"` (`admin/middlewares/verificar-permiso.js:26`).

### Rate limiting del módulo (`admin/middlewares/rate-limiter.js:189-225`)

| Limiter | Archivo:línea | Ventana | Máximo | Clave | Código | `detail` del 429 |
|---|---|---|---|---|---|---|
| `adminEventosLecturaLimiter` | `admin/middlewares/rate-limiter.js:190-205` | 15 min | 300 | `Admin._id` (fallback `claveIp(req)`) | `ADMIN_EVENTOS_BLOCKED` | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" |
| `adminEventosEscrituraLimiter` | `admin/middlewares/rate-limiter.js:210-225` | 15 min | 120 | `Admin._id` (fallback `claveIp(req)`) | `ADMIN_EVENTOS_BLOCKED` | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" |

- Lectura: `GET /` y `GET /:id`. Escritura: los otros 7 endpoints (lo garantiza `test/admin-eventos-rutas.test.js:52-61`).
- El tope de escritura es **120** (no 60) a propósito: «Duplicar» crea hasta 31 borradores y cada uno se revisa y publica por separado (`:207-209`).
- El cuerpo del 429 **no** trae `retry_after`; leer la cabecera `Retry-After` y `RateLimit-*` (expuestas por CORS, ver README). `title: "Rate Limit Exceeded"`, `type: "about:blank"`, `trace_id` presente.

### Errores comunes de sesión/permiso/limiter (panel)

Todos los endpoints de este archivo pueden responder, **antes** de llegar al controlador:

| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" | `admin/middlewares/verificar-sesion.js:38` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión del panel no válida" (JWT inválido, firma/algoritmo ≠ HS256, o cuenta inexistente) | `admin/middlewares/verificar-sesion.js:42,49` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión del panel expirada - inicia sesión nuevamente" (`tokenVersion` distinto) | `admin/middlewares/verificar-sesion.js:57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" (`activo: false`) | `admin/middlewares/verificar-sesion.js:53` |
| 403 | `FORBIDDEN` | Forbidden | `` `No tienes el permiso requerido: <permiso>` `` | `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" (lectura) / "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" (escritura) | `admin/middlewares/rate-limiter.js:195-199` / `:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | `error.message` en development; genérico fuera de development | `middlewares/error-handler.js:115-125` (p. ej. fallo de BD en `verificarSesionAdmin` `admin/middlewares/verificar-sesion.js:61-63`) |

Los endpoints mutantes (`POST`/`PUT`/`DELETE`) también pasan por el `validarOrigen` global (CSRF): sin `Origin`/`Referer` válido en producción → `403` `"Origen no permitido"` (`middlewares/validar-origen.js:49-59`), y un JSON malformado → `400 INVALID_JSON` (`middlewares/error-handler.js:87-97`).

---

## [GET] /api/v1/admin/eventos

**Descripción:** Lista eventos del panel con filtros opcionales por rango de fechas, revisión y estado; ordenados por `inicio` ascendente y paginados.
**Archivo de ruta:** `admin/routes/eventos.js:49-59`
**Controlador:** `admin/controllers/eventos.js` — `listarEventos` (`:118-143`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`, sesión completa del panel).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → validadores (`fechaDeFiltro('desde')`, `fechaDeFiltro('hasta')`, `query('revision')`, `query('estado')`, `entero('page',10000)`, `entero('limite',100)`, `entero('limit',100)`) → `validarCampos` → `listarEventos` (`admin/routes/eventos.js:32,49-59`).
- Roles/permisos: `eventos:leer` (`SUPERADMIN` vía `*`; `MODERADOR` no).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `desde` | string ISO 8601 | No | `optional({ values: 'falsy' })` (vacío = ausente) → `isString()` → `isISO8601({ strict: true })`; mensaje `"desde debe tener formato ISO 8601"` (`admin/routes/eventos.js:43-45,51`) |
| query | `hasta` | string ISO 8601 | No | igual que `desde`, mensaje `"hasta debe tener formato ISO 8601"` (`:52`) |
| query | `revision` | string | No | `optional({ values: 'falsy' })` → `isString()` → `isIn(['borrador','pendiente','aprobado','rechazado'])`; mensaje `"Revisión inválida"` (`:53`) |
| query | `estado` | string | No | `optional({ values: 'falsy' })` → `isString()` → `isIn(['programado','modificado','cancelado'])`; mensaje `"Estado inválido"` (`:54`) |
| query | `page` | entero (query string) | No | `optional({ values: 'falsy' })` → `isString().bail().isInt({ min: 1, max: 10000 })`; mensaje `"page debe ser un entero entre 1 y 10000"` (`:46-47,55`); default `1` en el controlador (`:123`) |
| query | `limite` | entero (query string) | No | `optional({ values: 'falsy' })` → `isString().bail().isInt({ min: 1, max: 100 })`; mensaje `"limite debe ser un entero entre 1 y 100"` (`:56`); default `20` (`:124`) |
| query | `limit` | entero (query string) | No | alias de `limite`: mismas reglas, mensaje `"limit debe ser un entero entre 1 y 100"` (`:57`); se usa solo si no viene `limite` (`:124`) |

Semántica de filtros y orden (`admin/controllers/eventos.js:119-134`):
- `desde` → `fin: { $gt: new Date(desde) }` (incluye eventos que **tocan** el rango aunque hayan empezado antes).
- `hasta` → `inicio: { $lt: new Date(hasta) }`.
- `revision` / `estado` → igualdad exacta.
- Si vienen `desde` y `hasta` con `desde > hasta` → `422` en el controlador (`:120-121`).
- Orden fijo `inicio: 1, _id: 1` (`:132`); `skip = (page - 1) * limite`, `limit = limite`.
- Valores `falsy` (`''`, ausente) se tratan como no enviados en todos los query params (`opcional = { values: 'falsy' }`, `admin/routes/eventos.js:43`).

### Ejemplo de request
```http
GET /api/v1/admin/eventos?revision=borrador&limite=20&page=1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responderPaginado`, sin `msg`; `admin/controllers/eventos.js:135-142`):
```json
{
  "success": true,
  "data": [
    {
      "id": "65f1c2a3b4d5e6f7a8b9c0d1",
      "titulo": "Feria del pan",
      "descripcion": "Día 1\nPrograma completo en el atrio.",
      "inicio": "2027-02-07T01:00:00.000Z",
      "fin": "2027-02-07T05:30:00.000Z",
      "serie": null,
      "lugar": "Explanada municipal",
      "localidad": {
        "municipio": "65f1c2a3b4d5e6f7a8b9c001",
        "municipioNombre": "Tlaxcala",
        "clave": "0001",
        "nombre": "Tlaxcala de Xicohténcatl"
      },
      "punto": [-98.25, 19.35],
      "costo": "$80",
      "cartel": null,
      "fuente": "https://www.facebook.com/municipio/posts/123",
      "publicador": { "tipo": "tlaxapp", "usuario": null },
      "revision": "borrador",
      "estado": "programado",
      "aviso": null,
      "version": 0,
      "asistentes": 0,
      "createdAt": "2026-12-28T17:00:00.000Z",
      "updatedAt": "2026-12-28T17:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "next": null,
    "prev": null
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

Los links `next`/`prev` son rutas relativas `/api/v1/admin/eventos?page=…&limite=…` y conservan `desde`, `hasta`, `revision`, `estado` no vacíos (`basePath: '/api/v1/admin/eventos'`, `extraQuery`, `admin/controllers/eventos.js:140-141`; `helpers/responder.js:38-44,59-60`). Ejemplo: `/api/v1/admin/eventos?page=2&limite=1&revision=aprobado` (verificado en `test/integration/admin-eventos.test.js:496-498`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La solicitud contiene errores de validación"`; `errors[]` con `field` `desde`/`hasta`/`revision`/`estado`/`page`/`limite`/`limit`, `code: "field"`, `message` según la tabla de parámetros | `middlewares/validar-campos.js:28` (validadores en `admin/routes/eventos.js:44-57`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La fecha \"desde\" debe ser anterior o igual a \"hasta\""`; `errors[0] = { field: "desde", code: "invalid", message: ... }` | `admin/controllers/eventos.js:120-121` (`errorEnCampo`, `:46`; mensaje de `helpers/validar-rango-fechas.js:19`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:leer" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:195-199` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (en development, `error.message`; fuera, genérico) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Encabezados: `Cookie: adminAccessToken=<token>` (cookie `path: /api/v1/admin`, `sameSite: none`, `secure`), `credentials: 'include'`. `GET` no lo valida CSRF pero sí CORS.
- Es la lista del panel: muestra borradores, pendientes, aprobados, rechazados y cancelados según el filtro; no aplica ningún filtro de visibilidad de la app.
- `pagination.limit` refleja el `limite` efectivo (o `limit` si se usó el alias); los links usan siempre `limite`.
- `localidad.municipioNombre`/`nombre` pueden ser `null` si el catálogo cambió después del alta (`admin/helpers/lugar-evento.js:44-46`).
- `punto` es `[longitud, latitud]` o `null`; no confundir con el `coordenadas` de la app (que cae al punto de la localidad).

---

## [GET] /api/v1/admin/eventos/:id

**Descripción:** Ficha completa de un evento del panel, con los demás días de su serie y cuántas personas distintas recibirían un aviso por sendos cambios.
**Archivo de ruta:** `admin/routes/eventos.js:61`
**Controlador:** `admin/controllers/eventos.js` — `obtenerEvento` (`:146-169`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → `param('id').isMongoId()` → `validarCampos` → `obtenerEvento` (`admin/routes/eventos.js:34,61`).
- Permiso: `eventos:leer`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El ID del evento no es válido').isMongoId()` (`admin/routes/eventos.js:34`) |

### Ejemplo de request
```http
GET /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:161-168`, sin `msg`): todos los campos de la lista + `otrosDias` + `personasPorAvisar`:
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "inicio": "2027-02-07T01:00:00.000Z",
    "fin": "2027-02-07T05:30:00.000Z",
    "serie": "65f1c2a3b4d5e6f7a8b9c0aa",
    "lugar": "Explanada municipal",
    "localidad": {
      "municipio": "65f1c2a3b4d5e6f7a8b9c001",
      "municipioNombre": "Tlaxcala",
      "clave": "0001",
      "nombre": "Tlaxcala de Xicohténcatl"
    },
    "punto": [-98.25, 19.35],
    "costo": "$80",
    "cartel": "TlaxApp/carteles-eventos/65f1c2a3b4d5e6f7a8b9c0d1/9f8e7d6c-5b4a-4321-9876-0fedcba98765",
    "fuente": "https://www.facebook.com/municipio/posts/123",
    "publicador": { "tipo": "tlaxapp", "usuario": null },
    "revision": "aprobado",
    "estado": "programado",
    "aviso": null,
    "version": 0,
    "asistentes": 1,
    "createdAt": "2026-12-28T17:00:00.000Z",
    "updatedAt": "2026-12-28T17:05:00.000Z",
    "otrosDias": [
      {
        "id": "65f1c2a3b4d5e6f7a8b9c0d2",
        "inicio": "2027-02-08T01:00:00.000Z",
        "fin": "2027-02-08T05:30:00.000Z",
        "revision": "aprobado",
        "estado": "programado"
      },
      {
        "id": "65f1c2a3b4d5e6f7a8b9c0d3",
        "inicio": "2027-02-09T01:00:00.000Z",
        "fin": "2027-02-09T05:30:00.000Z",
        "revision": "borrador",
        "estado": "programado"
      }
    ],
    "personasPorAvisar": { "dia": 1, "serie": 2 }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `otrosDias`: **todos** los demás días de la misma `serie` (no excluye borradores ni cancelados ni terminados), ordenados por `inicio` (`admin/controllers/eventos.js:154-157,164`); `[]` si el evento no tiene serie (`:157`).
- `personasPorAvisar`: `{ dia, serie }` = número de **personas distintas** (`AsistenciaEvento.distinct('usuario')`) con asistencia en eventos `revision: 'aprobado'`, `estado != 'cancelado'` y `fin > ahora` (`filtroCancelables`, `:111-113,148-151`). `dia` cuenta las asistencias al evento `:id`; `serie` a todos los días de la serie; sin serie, `serie === dia` (`:166`). Quien va a varios días cuenta una vez.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El ID del evento no es válido" }` | `admin/routes/eventos.js:34,61` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:65` (vía `:147`, `buscarEvento`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:leer" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:195-199` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- `personasPorAvisar` sirve para advertir antes de editar/cancelar cuánta gente sería notificada; solo cuenta a quien tiene «Voy a ir» en días aún vivos (aprobados, no cancelados, `fin > ahora`). No incluye terminados.
- `otrosDias` incluye borradores: úsalo para navegar la serie, no como sinónimo de «publicados».
- La ficha expone `fuente` (solo visible en el panel) y **no** expone `creadoPor`, `actualizadoPor`, `__v` ni `ocultadoPor` (`test/integration/admin-eventos.test.js:787-794`).

---

## [POST] /api/v1/admin/eventos

**Descripción:** Crea un evento. Siempre nace como **borrador** (`revision: "borrador"`, `estado: "programado"`, `version: 0`) con `creadoPor` = admin de la sesión. Responde **201**.
**Archivo de ruta:** `admin/routes/eventos.js:63-68`
**Controlador:** `admin/controllers/eventos.js` — `crearEvento` (`:174-180`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:crear')` → `adminEventosEscrituraLimiter` → `validarFechasYLugar()` (`inicio`, `fin`, `municipio`, `localidadClave`, `punto`) → `validarCampos` → `validarTextosEvento(['titulo','descripcion','lugar','costo','fuente'])` → `crearEvento` (`admin/routes/eventos.js:63-68`).
  - `validarTextosEvento` va **después** de `validarCampos` porque sus errores llevan `code` propio y `validarCampos` no los sabe leer (`test/admin-eventos-rutas.test.js:175-192`).
- Permiso: `eventos:crear`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `titulo` | string | Sí | `trim()`; regex Unicode `TEXTO_PERMITIDO_REGEX` (`/^[\p{L}\p{N}\p{P}\p{S}\p{M}\p{Z}\t\n\r\u200D\uFE0F\uFE0E]*$/u`); no vacío ("El título no puede ir en blanco."); `min 3` / `max 80` unidades UTF-16; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`) (`admin/helpers/cuerpo-evento.js:15-36`; `models/Evento.js:25-32`) |
| body | `descripcion` | string | No | igual que `titulo` pero **multilínea** (`\r\n`/`\r` → `\n`, `admin/helpers/cuerpo-evento.js:59`), `max 1500`, sin mínimo; enlaces solo Google Maps (`URL_NOT_ALLOWED`) |
| body | `inicio` | string ISO 8601 **con zona horaria** | Sí | `isString().bail().isISO8601({ strict: true, strictSeparator: true }).bail().matches(/T.*(Z|[+-]\d{2}:\d{2})$/)`; mensaje `"El inicio debe ser una fecha y hora con zona horaria (por ejemplo 2027-02-06T11:00:00-06:00)"` (`admin/helpers/cuerpo-evento.js:12-13,75-78`). Rechaza fecha sin zona, fecha irreal (`2027-02-30`), número, arreglo, `null` (`test/integration/admin-eventos.test.js:157-171`) |
| body | `fin` | string ISO 8601 con zona horaria | Sí | igual que `inicio`; mensaje `"El fin debe ser una fecha y hora con zona horaria (por ejemplo 2027-02-06T11:00:00-06:00)"`. **Además** el modelo exige `fin > inicio` y duración ≤ 24 h (`models/Evento.js:149-154`) |
| body | `municipio` | MongoId (string) | Sí | `isString().bail().isMongoId()`; mensaje `"El municipio debe ser un ID válido"` (`admin/helpers/cuerpo-evento.js:82`). Debe existir en `Municipio` (`MUNICIPIO_NO_EXISTE`, `admin/helpers/lugar-evento.js:16-17`) |
| body | `localidadClave` | string | Sí | `isString().bail().matches(/^\d{4}$/)`; mensaje `"La localidad debe ser una clave INEGI de 4 dígitos"` (`admin/helpers/cuerpo-evento.js:83`). Debe pertenecer al municipio (`LOCALIDAD_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:18-20`) |
| body | `lugar` | string | Sí | `trim()`; regex Unicode; no vacío; `min 2` / `max 100`; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`) |
| body | `punto` | arreglo `[lng, lat]` o `null` | No | `optional().custom(esPunto)`: `null` o arreglo de 2 números finitos con `|lng| ≤ 180`, `|lat| ≤ 90`; mensaje `"El punto debe ser [longitud, latitud] o null"` (`admin/helpers/cuerpo-evento.js:68-69,84`). Si viene, debe estar **dentro** del polígono del municipio (`PUNTO_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:21-26`) |
| body | `costo` | string | No | `trim()`; regex Unicode; `max 60`; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`). Ausente/`null` guarda `''` (`test/integration/admin-eventos.test.js:188-190`) |
| body | `fuente` | string | No (obligatoria para publicar) | `trim()`; `matches(TEXTO_PERMITIDO_REGEX)` ("La fuente contiene caracteres no permitidos."); `length ≤ 300` ("La fuente no puede exceder 300 caracteres."); **una línea** (`TEXTO_UNA_LINEA`); **admite enlaces de cualquier sitio** (no pasa por `crearValidadorTexto`, `admin/helpers/cuerpo-evento.js:27-31`). Ausente/`null` guarda `''` |

- **Campos ignorados en el alta:** `aviso`, `revision`, `estado`, `version`, `serie`, `publicador`, `cartel`, `creadoPor` enviados en el body no se usan (`datosDeEvento`, `admin/helpers/cuerpo-evento.js:89-101`; `crearEvento`, `admin/controllers/eventos.js:175`; verificado en `test/integration/admin-eventos.test.js:130-143,546-550`).
- **Orden de precedencia de errores:** un campo inválido de `validarFechasYLugar` (p. ej. `inicio`) gana al error de texto (`test/admin-eventos-rutas.test.js:175-186`).

### Ejemplo de request
```http
POST /api/v1/admin/eventos
Content-Type: application/json
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…

{
  "titulo": "Feria del pan",
  "descripcion": "Día 1\nPrograma completo en el atrio.",
  "inicio": "2027-02-06T19:00:00-06:00",
  "fin": "2027-02-06T23:30:00-06:00",
  "municipio": "65f1c2a3b4d5e6f7a8b9c001",
  "localidadClave": "0001",
  "lugar": "Explanada municipal",
  "punto": [-98.25, 19.35],
  "costo": "$80",
  "fuente": "https://www.facebook.com/municipio/posts/123"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **201** (`admin/controllers/eventos.js:179`; `responder(res, { status: 201, msg: 'Evento creado como borrador', data })`)
- Cuerpo:
```json
{
  "success": true,
  "msg": "Evento creado como borrador",
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "inicio": "2027-02-07T01:00:00.000Z",
    "fin": "2027-02-07T05:30:00.000Z",
    "serie": null,
    "lugar": "Explanada municipal",
    "localidad": {
      "municipio": "65f1c2a3b4d5e6f7a8b9c001",
      "municipioNombre": "Tlaxcala",
      "clave": "0001",
      "nombre": "Tlaxcala de Xicohténcatl"
    },
    "punto": [-98.25, 19.35],
    "costo": "$80",
    "cartel": null,
    "fuente": "https://www.facebook.com/municipio/posts/123",
    "publicador": { "tipo": "tlaxapp", "usuario": null },
    "revision": "borrador",
    "estado": "programado",
    "aviso": null,
    "version": 0,
    "asistentes": 0,
    "createdAt": "2026-12-28T17:00:00.000Z",
    "updatedAt": "2026-12-28T17:00:00.000Z"
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

`msg` es literal `"Evento creado como borrador"` (`admin/controllers/eventos.js:179`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` `field: inicio`/`fin`/`municipio`/`localidadClave`/`punto`, `code: "field"`, mensajes en español de la tabla | `admin/helpers/cuerpo-evento.js:72-86` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` `code: TEXTO_UNA_LINEA` (campo de una línea con salto) / `URL_NOT_ALLOWED` (enlace no Google Maps en `titulo`/`descripcion`/`lugar`/`costo`) / `field` (longitud, vacío, caracteres) / `invalid` (`Debe ser texto`) | `admin/routes/eventos.js:67` → `admin/helpers/cuerpo-evento.js:49-66` → `middlewares/validar-texto.js:85-102` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "fin", code: "invalid", message: "El fin debe ser posterior al inicio" }` o `"El evento no puede durar más de 24 horas"` | `models/Evento.js:152-153` → `admin/controllers/eventos.js:176` → `:55-58` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El municipio indicado no existe" (`field: municipio`, `code: MUNICIPIO_NO_EXISTE`) | `admin/helpers/lugar-evento.js:7,17` (vía `admin/controllers/eventos.js:177`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La localidad no pertenece al municipio seleccionado" (`field: localidadClave`, `code: LOCALIDAD_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:7,19` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El punto está fuera del municipio seleccionado" (`field: punto`, `code: PUNTO_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:7,26` |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:crear" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado (BD/Cloudinary) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`, `Cookie: adminAccessToken=…`, `credentials: 'include'`; el `Origin` debe estar en la allow-list (CSRF).
- El evento creado **no se publica** en este paso: llamar a `POST /:id/publicar` después. Sin `fuente` el borrador se crea igual (`fuente: ''`) pero no se podrá publicar (`FUENTE_REQUIRED`).
- Si la UI muestra el error de `fin` como "fecha inválida", distinguir: los errores de validación de formato salen en `errors[]` con `field: "fin"` y `code: "field"` (`admin/routes/eventos.js:75-78`), los de duración llegan del modelo con `code: "invalid"` (`"El fin debe ser posterior al inicio"`, `"El evento no puede durar más de 24 horas"`).
- `inicio`/`fin` deben enviarse **con zona horaria** (p. ej. `-06:00`): sin ella el backend rechaza con 422 para evitar que el servidor asuma UTC.
- Los textos de una línea (`titulo`, `lugar`, `costo`, `fuente`) rechazan saltos de línea (`TEXTO_UNA_LINEA`); `descripcion` sí es multilínea.
- `fuente` es el único campo que admite URLs arbitrarias (Facebook, página municipal): solo se ve en el panel. En el resto de textos solo se permiten enlaces de Google Maps.
- El `punto` debe estar dentro del municipio; para cambiar de municipio sin punto, enviar `punto: null` en la edición.

---

## [PUT] /api/v1/admin/eventos/:id

**Descripción:** Edición **parcial** de un evento. Solo cambia los campos enviados. En un evento `aprobado`, cambiar `inicio`, `fin`, `lugar`, `punto`, `municipio` o `localidadClave` exige `aviso`; cuando lo exige, marca el evento como `modificado`, sube `version` y guarda el `aviso`. Un borrador se edita sin aviso.
**Archivo de ruta:** `admin/routes/eventos.js:70-76`
**Controlador:** `admin/controllers/eventos.js` — `actualizarEvento` (`:183-212`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarFechasYLugar({ parcial: true })` (`inicio`, `fin`, `municipio`, `localidadClave`, `punto` opcionales) → `validarCampos` → `validarTextosEvento(['titulo','descripcion','lugar','costo','fuente','aviso'], { parcial: true })` → `actualizarEvento` (`admin/routes/eventos.js:70-76`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El ID del evento no es válido').isMongoId()` (`admin/routes/eventos.js:34`) |
| body | `titulo` | string | No | Igual que en el alta (`3-80`, una línea, regex Unicode, sin URLs ajenas). No se puede vaciar: `''` → "El título no puede ir en blanco." (`admin/controllers/eventos.js:187-189,202-206`) |
| body | `descripcion` | string | No | Igual que en el alta (`≤1500`, multilínea); `''` o `null` la vacían (`admin/helpers/cuerpo-evento.js:59,91-92`) |
| body | `inicio` | string ISO 8601 con zona horaria | No | Mismo validador que el alta (`parcial: true` ⇒ `.optional()`, `admin/helpers/cuerpo-evento.js:74-78`). El modelo exige `fin > inicio` y duración ≤ 24 h (`models/Evento.js:149-154`, `test/integration/admin-eventos.test.js:564-573`) |
| body | `fin` | string ISO 8601 con zona horaria | No | Igual que el alta; el modelo valida duración |
| body | `municipio` | MongoId | No | `isMongoId()`; si se envía, debe existir (`MUNICIPIO_NO_EXISTE`) y la localidad/punto vigentes deben seguir siendo válidos (`admin/controllers/eventos.js:205`; `test/integration/admin-eventos.test.js:273-276`) |
| body | `localidadClave` | string `^\d{4}$` | No | Debe pertenecer al municipio vigente (`LOCALIDAD_FUERA_DEL_MUNICIPIO`) |
| body | `lugar` | string | No | Igual que el alta (`2-100`, una línea, sin URLs ajenas); no se puede vaciar |
| body | `punto` | `[lng, lat]` o `null` | No | `optional().custom(esPunto)`; `null` lo quita (`datosDeEvento` lo traduce a `undefined`, `admin/helpers/cuerpo-evento.js:97-99`); si viene, debe estar dentro del municipio (el vigente o el nuevo) |
| body | `costo` | string | No | Igual que el alta (`≤60`, una línea); `''` o `null` lo vacían |
| body | `fuente` | string | No | Igual que el alta (`≤300`, una línea, cualquier enlace). En un aprobado no puede quedar vacía: `''` → error de modelo en `fuente` (`"La fuente es obligatoria para publicar"`, `models/Evento.js:155-157`; `test/integration/admin-eventos.test.js:265-267`) |
| body | `aviso` | string | Condicional | Mismo validador de texto que el alta: `5-200`, una línea, sin URLs ajenas, `trim` (`admin/helpers/cuerpo-evento.js:20,32-35`). **Obligatorio** solo si en un evento `aprobado` cambia alguno de `inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`; si no hay cambios importantes, el controlador lo **ignora** (`admin/controllers/eventos.js:190-201`), pero el validador de texto corre igual cuando viene presente (`admin/helpers/cuerpo-evento.js:52-60`) |

- **Campos ignorados:** `revision`, `estado`, `version`, `serie`, `publicador`, `cartel`, `creadoPor` no se tocan desde el body (`datosDeEvento`, `admin/helpers/cuerpo-evento.js:89-101`).
- **Sin cuerpo** (`PUT` sin body/vacío): `req.body ??= {}` en `validarTextosEvento` (`admin/helpers/cuerpo-evento.js:51`) → responde `200` sin cambios (`test/integration/admin-eventos.test.js:290-293`).

**Reglas de negocio de la edición** (`admin/controllers/eventos.js:184-207`):
1. Si el evento `estado === 'cancelado'` → `409 EVENTO_CANCELADO` (`exigirEditable`, `:71`).
2. Si está `aprobado` y `fin <= ahora` → `409 EVENTO_TERMINADO` (`:72`). Un **borrador** con fecha pasada **sí** se edita (`test/integration/admin-eventos.test.js:278-288`).
3. Se compara la «foto» de los 6 campos importantes antes/después (`CAMPOS_IMPORTANTES`, `:34`; `fotoDe`, `:44`); la comparación de `punto` usa `coordinates.join(',')` o `''` (`:40`).
4. Si hay cambios importantes y el evento está `aprobado`:
   - sin `aviso` (ausente o cadena vacía) → `422` con `field: "aviso"`, `code: "AVISO_REQUIRED"` (`:193-195`);
   - si el evento ya terminó (`fin <= ahora`) → `422` con `field: "fin"`, `code: "FECHA_PASADA"`, `"El fin debe ser una fecha futura"` (`:197`) — p. ej. mover un aprobado a fechas pasadas (`test/integration/admin-eventos.test.js:268-270`);
   - si todo es válido: `estado = 'modificado'`, `version += 1`, `aviso = req.body.aviso` (`:198-200`).
5. Solo si el documento quedó modificado se guarda (`:202-207`): `actualizadoPor = req.admin._id`, `validate()`, `comprobarLugar` si cambió alguno de `punto`/`municipio`/`localidadClave` (`CAMPOS_LUGAR`, `:35`), `save()`. Reenviar el formulario completo igual no cambia nada ni toca `updatedAt` (`test/integration/admin-eventos.test.js:258-263`).
6. Concurrencia: `save()` con `optimisticConcurrency`; si otra petición guardó antes → `VersionError` → `409 EVENTO_DESACTUALIZADO` (`admin/controllers/eventos.js:54`; `test/integration/admin-eventos.test.js:295-311`).
7. Cambiar `titulo`, `descripcion`, `costo` o `fuente` **no** exige aviso ni sube `version` (`test/integration/admin-eventos.test.js:230-235,598-606`).

### Ejemplo de request
```http
PUT /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Content-Type: application/json
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…

{
  "lugar": "Plaza de la Constitución",
  "inicio": "2027-02-06T18:00:00-06:00",
  "fin": "2027-02-06T23:00:00-06:00",
  "aviso": "La feria se adelantó una hora"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:208-211`): evento serializado + `cambiosPorAvisar` (arreglo con los campos importantes efectivamente modificados, en el orden de `CAMPOS_IMPORTANTES`: `inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`; `[]` si no hubo cambios importantes o el evento no estaba aprobado):
```json
{
  "success": true,
  "msg": "Evento actualizado",
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "inicio": "2027-02-07T00:00:00.000Z",
    "fin": "2027-02-07T05:00:00.000Z",
    "serie": null,
    "lugar": "Plaza de la Constitución",
    "localidad": {
      "municipio": "65f1c2a3b4d5e6f7a8b9c001",
      "municipioNombre": "Tlaxcala",
      "clave": "0001",
      "nombre": "Tlaxcala de Xicohténcatl"
    },
    "punto": [-98.25, 19.35],
    "costo": "$80",
    "cartel": null,
    "fuente": "https://www.facebook.com/municipio/posts/123",
    "publicador": { "tipo": "tlaxapp", "usuario": null },
    "revision": "aprobado",
    "estado": "modificado",
    "aviso": "La feria se adelantó una hora",
    "version": 1,
    "asistentes": 1,
    "createdAt": "2026-12-28T17:00:00.000Z",
    "updatedAt": "2026-12-28T17:10:00.000Z",
    "cambiosPorAvisar": ["inicio", "fin", "lugar"]
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

`msg` es literal `"Evento actualizado"` (`admin/controllers/eventos.js:209`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"`, `"El ID del evento no es válido"` | `admin/routes/eventos.js:34,72` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` de `inicio`/`fin`/`municipio`/`localidadClave`/`punto` (`code: "field"`) y de texto/aviso (`TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `field`, `invalid`) | `admin/helpers/cuerpo-evento.js:49-66,72-86`; `middlewares/validar-campos.js:28`; `middlewares/validar-texto.js:85-102` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Explica qué cambió: se avisará a quienes van a ir"; `errors[0] = { field: "aviso", code: "AVISO_REQUIRED", message }` | `admin/controllers/eventos.js:193-195` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El fin debe ser una fecha futura"; `field: "fin"`, `code: "FECHA_PASADA"` | `admin/controllers/eventos.js:197` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; errores de modelo (`code: "invalid"`): `fin` (`"El fin debe ser posterior al inicio"`, `"El evento no puede durar más de 24 horas"`), `fuente` (`"La fuente es obligatoria para publicar"`), `aviso` (`"El aviso es obligatorio si el evento cambia o se cancela"`), `titulo`/`lugar` (longitud) | `models/Evento.js:61-62,90-91,149-161` → `admin/controllers/eventos.js:204` → `:55-58` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El municipio indicado no existe" / "La localidad no pertenece al municipio seleccionado" / "El punto está fuera del municipio seleccionado" (`MUNICIPIO_NO_EXISTE`, `LOCALIDAD_FUERA_DEL_MUNICIPIO`, `PUNTO_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:7,17,19,26` (vía `admin/controllers/eventos.js:205`) |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:65` (vía `buscarEvento`, `:184`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:71` (`exigirEditable`, vía `:185`; clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `admin/controllers/eventos.js:72` (clase `:215-219`) |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `admin/controllers/eventos.js:54` (`VersionError` en `save`, `:206`; clase `:229-233`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Para el `409 EVENTO_DESACTUALIZADO`: recargar con `GET /:id` y pedir al admin repetir la edición (el `detail` lo indica). No reintentar a ciegas.
- La comparación de `inicio`/`fin` es por `getTime()`: reenviar la misma fecha en otro formato ISO equivalente no cuenta como cambio (`admin/controllers/eventos.js:37-38`).
- `cambiosPorAvisar` es útil para mostrar un resumen de lo que se avisará a quienes van a ir (V4 usará `version`/`versionAvisada`).
- Si se cambia `municipio` sin enviar `punto: null` o un punto nuevo, el `punto` anterior se conserva y se valida contra el municipio nuevo → `PUNTO_FUERA_DEL_MUNICIPIO` (`test/integration/admin-eventos.test.js:273-276`). Enviar `punto: null` para quitarlo; en un borrador se acepta sin aviso (`:626-632`).
- `aviso` solo se tiene en cuenta cuando hay cambio importante en un aprobado; en otro caso se ignora aunque sea inválido… **Ojo:** el validador de texto corre siempre que `aviso` venga presente (`validarTextosEvento`, `admin/helpers/cuerpo-evento.js:52-60`), así que un `aviso` con longitud/URL inválida igual da 422 aunque no haya cambios importantes. Enviar `aviso` solo cuando se requiere.
- Tras editar un aprobado con aviso, `estado` queda en `modificado` (incluso si antes ya estaba `modificado`); futuras ediciones con aviso vuelven a incrementar `version`.

---

## [POST] /api/v1/admin/eventos/:id/publicar

**Descripción:** Publica (aprueba) un borrador: pasa `revision` de `borrador` a `aprobado`. Exige `fuente` y que el `fin` sea futuro. **Idempotente**: repetirlo sobre un evento ya `aprobado` no cambia nada. Sin body.
**Archivo de ruta:** `admin/routes/eventos.js:78`
**Controlador:** `admin/controllers/eventos.js` — `publicarEvento` (`:215-226`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `publicarEvento` (`admin/routes/eventos.js:78`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; mensaje `"El ID del evento no es válido"` (`admin/routes/eventos.js:34`) |

Sin body (se ignora cualquier campo).

### Ejemplo de request
```http
POST /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1/publicar
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:225`):
```json
{
  "success": true,
  "msg": "Evento publicado",
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "inicio": "2027-02-07T01:00:00.000Z",
    "fin": "2027-02-07T05:30:00.000Z",
    "serie": null,
    "lugar": "Explanada municipal",
    "localidad": {
      "municipio": "65f1c2a3b4d5e6f7a8b9c001",
      "municipioNombre": "Tlaxcala",
      "clave": "0001",
      "nombre": "Tlaxcala de Xicohténcatl"
    },
    "punto": [-98.25, 19.35],
    "costo": "$80",
    "cartel": null,
    "fuente": "https://www.facebook.com/municipio/posts/123",
    "publicador": { "tipo": "tlaxapp", "usuario": null },
    "revision": "aprobado",
    "estado": "programado",
    "aviso": null,
    "version": 0,
    "asistentes": 0,
    "createdAt": "2026-12-28T17:00:00.000Z",
    "updatedAt": "2026-12-28T17:05:00.000Z"
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

`msg` es literal `"Evento publicado"` (`admin/controllers/eventos.js:225`). Repetido sobre un aprobado: `200` con el mismo `data`, sin tocar `updatedAt` ni `version` (`test/integration/admin-eventos.test.js:203-210`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:34,78` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:65` (vía `:216`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:71` (vía `exigirEditable`, `:217`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" (aprobado con `fin <= ahora`) | `admin/controllers/eventos.js:72` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La fuente es obligatoria para publicar"; `errors[0] = { field: "fuente", code: "FUENTE_REQUIRED", message }` | `admin/controllers/eventos.js:219` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "No se puede publicar un evento que ya terminó"; `errors[0] = { field: "fin", code: "FECHA_PASADA", message }` | `admin/controllers/eventos.js:220` |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." (`VersionError` en `save`) | `admin/controllers/eventos.js:54` (vía `:223`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- No cambia `estado` (`programado` se conserva) ni `version`; solo `revision: "aprobado"` y `actualizadoPor` (`admin/controllers/eventos.js:221-223`).
- Un evento `aprobado` que ya terminó responde `409 EVENTO_TERMINADO` incluso al repetir publicar (lo corta `exigirEditable` antes de la idempotencia).
- Para publicar en lote los días de una serie: duplicar una vez (crea borradores en la misma `serie`) y llamar a publicar por cada día; cada respuesta es un evento independiente.

---

## [PUT] /api/v1/admin/eventos/:id/cartel

**Descripción:** Sube (o reemplaza) el cartel del evento: `multipart/form-data` con el archivo en el campo `img`. Lo sube a Cloudinary (carpeta `carteles-eventos`) y guarda el `public_id` en `cartel`. El cartel anterior se borra de Cloudinary **solo si ningún otro evento lo usa** (los días duplicados comparten `public_id`). No exige `aviso` ni sube `version`.
**Archivo de ruta:** `admin/routes/eventos.js:80-88`
**Controlador:** `admin/controllers/eventos.js` — `actualizarCartel` (`:235-260`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `upload.single('img')` (multer en memoria, `helpers/multer.js`) → `validarImagenesMulter` (manejador de error de multer) → `rechazarArchivo` (normaliza a `BadRequestError`) → `validarCampoImg` → `actualizarCartel` (`admin/routes/eventos.js:80-88`).
  - Orden verificado: `validarCampos` va **antes** de multer; los manejadores del archivo van **antes** del controlador (`test/admin-eventos-rutas.test.js:140-149`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:34`) |
| multipart (`form-data`) | `img` | archivo | Sí | Un solo archivo (`upload.single('img')`); extensión permitida `.jpg`, `.jpeg`, `.png`, `.webp` (`helpers/multer.js:17-23`); MIME permitido `image/jpeg`, `image/png`, `image/webp` (`:25-28`); tamaño máx. **8 MB** en memoria (`:7-13`). Ausente → `404 NOT_FOUND` "No hay ninguna imagen para subir" (`middlewares/validar-imagen-posteo.js:16-22`) |

- Errores de multer mapeados a `400 BAD_REQUEST` (`middlewares/validar-imagen-posteo.js:5-14,25-32`):
  - `LIMIT_FILE_SIZE` → `"La imagen excede el tamaño máximo permitido (8 MB)"`
  - `LIMIT_UNEXPECTED_FILE` → `"Campo de archivo no esperado: \"img\""` (campo distinto de `img`)
  - `LIMIT_PART_COUNT`, `LIMIT_FILE_COUNT`, `LIMIT_FIELD_KEY`, `LIMIT_FIELD_VALUE`, `LIMIT_FIELD_COUNT`, `MISSING_FIELD_NAME` → mensajes propios (`:5-14`).
- Errores del `fileFilter` (extensión o MIME) llegan como `Error` simple y `rechazarArchivo` los convierte a `400 BAD_REQUEST` con `detail` = mensaje del filtro (`admin/routes/eventos.js:41`): `"Extensiones permitidas: .jpg, .jpeg, .png, .webp"` o `"Tipo de archivo no permitido"`.

**Comportamiento del controlador** (`admin/controllers/eventos.js:235-260`):
1. `buscarEvento` (`:237`) → `404 NOT_FOUND` si no existe; `exigirEditable` (`:238`) → `409 EVENTO_CANCELADO` / `EVENTO_TERMINADO`. Esto ocurre **antes** de llamar a Cloudinary (el archivo ya fue recibido en memoria por multer).
2. `subirArchivo(req.file.buffer, 'carteles-eventos', evento._id)` (`:242`; `helpers/subir-archivo.js:13-50`) → sube a `${FOLDER_PRINCIPAL_IMAGENES}/carteles-eventos/<idEvento>/<uuid>` con `resource_type: 'image'`, sin transformaciones. Si Cloudinary responde con `http_code === 400` → `400 BAD_REQUEST` `"El archivo no es una imagen válida"` (`:244`); otro error sube como `500`. El buffer se libera en `finally` (`:247`).
3. Guarda `evento.cartel = subida.public_id` y `actualizadoPor`, con `save()` (`:249-253`). Si el `save()` falla (p. ej. validación del modelo), borra el cartel recién subido (`trasResponder`, `:255`) y propaga el error (el anterior se conserva; `test/integration/admin-eventos.test.js:720-733`).
4. Responde `200` con `msg: "Cartel actualizado"` y luego borra el cartel anterior si ningún evento lo referencia (`limpiarCartel`, `:229-232`; llamado en `trasResponder` tras responder, `:259`).

### Ejemplo de request
```http
PUT /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1/cartel
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary

------WebKitFormBoundary
Content-Disposition: form-data; name="img"; filename="cartel.jpg"
Content-Type: image/jpeg

<contenido binario de la imagen>
------WebKitFormBoundary--
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:258`):
```json
{
  "success": true,
  "msg": "Cartel actualizado",
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "inicio": "2027-02-07T01:00:00.000Z",
    "fin": "2027-02-07T05:30:00.000Z",
    "serie": null,
    "lugar": "Explanada municipal",
    "localidad": {
      "municipio": "65f1c2a3b4d5e6f7a8b9c001",
      "municipioNombre": "Tlaxcala",
      "clave": "0001",
      "nombre": "Tlaxcala de Xicohténcatl"
    },
    "punto": [-98.25, 19.35],
    "costo": "$80",
    "cartel": "TlaxApp/carteles-eventos/65f1c2a3b4d5e6f7a8b9c0d1/9f8e7d6c-5b4a-4321-9876-0fedcba98765",
    "fuente": "https://www.facebook.com/municipio/posts/123",
    "publicador": { "tipo": "tlaxapp", "usuario": null },
    "revision": "aprobado",
    "estado": "programado",
    "aviso": null,
    "version": 0,
    "asistentes": 0,
    "createdAt": "2026-12-28T17:00:00.000Z",
    "updatedAt": "2026-12-28T17:05:00.000Z"
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:34,82` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "No hay ninguna imagen para subir" (falta `req.file`) | `middlewares/validar-imagen-posteo.js:19` (vía `admin/routes/eventos.js:87`) |
| 400 | `BAD_REQUEST` | Bad Request | `"La imagen excede el tamaño máximo permitido (8 MB)"` / `"Campo de archivo no esperado: \"img\""` / etc. (`LIMIT_FILE_SIZE` u otro código de multer mapeado) | `middlewares/validar-imagen-posteo.js:26-27` |
| 400 | `BAD_REQUEST` | Bad Request | `"Extensiones permitidas: .jpg, .jpeg, .png, .webp"` o `"Tipo de archivo no permitido"` (del `fileFilter`) | `helpers/multer.js:22,27` → `rechazarArchivo` `admin/routes/eventos.js:41` |
| 400 | `BAD_REQUEST` | Bad Request | "El archivo no es una imagen válida" (Cloudinary respondió `http_code: 400`) | `admin/controllers/eventos.js:244` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:65` (vía `:237`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:71` (vía `:238`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `admin/controllers/eventos.js:72` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `code: "invalid"`; p. ej. `field: "fuente"` `"La fuente es obligatoria para publicar"` (si el documento quedó inválido en BD) | `admin/controllers/eventos.js:55-58` (en `save`, `:253`; test `:720-733`) |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `admin/controllers/eventos.js:54` (en `save`, `:253`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado de Cloudinary (p. ej. `http_code: 500`) o BD | `admin/controllers/eventos.js:243-245` → `middlewares/error-handler.js:115-125` (test `:713-718`) |

### Notas para el Frontend
- Enviar `multipart/form-data` con el campo exactamente `img`; **no** fijar manualmente `Content-Type` con boundary (que lo ponga el navegador). `credentials: 'include'`.
- El `public_id` del cartel comparte `folder` con el `id` del evento (`carteles-eventos/<idEvento>/…`); para pintarlo, construir la URL de entrega desde el `public_id` como en posteos/usuarios.
- Reemplazar el cartel en un día de una serie **no** cambia los demás días aunque compartan `public_id` hasta el siguiente duplicado; borrar una copia no destruye el cartel compartido hasta borrar la última (`test/integration/admin-eventos.test.js:735-747`).
- El borrado del cartel anterior y del cartel recién subido (en caso de fallo del `save`) corre en `trasResponder`, después de responder: no depende de la respuesta HTTP.
- Un `400` por extension/MIME trae `detail` textual; para distinguir el motivo, leer `detail` (no hay `code` específico más allá de `BAD_REQUEST`).
- El cartel no exige `aviso` ni sube `version` (no cuenta como cambio importante para la app).

---

## [POST] /api/v1/admin/eventos/:id/duplicar

**Descripción:** Duplica un evento en una o más fechas (`YYYY-MM-DD`), creando **borradores** a la misma hora de Tlaxcala y en la misma `serie`. Las fechas ya ocupadas por la serie (incluidos días cancelados) se omiten. Todo ocurre en una transacción; si alguna fecha ya pasó no se crea ninguna.
**Archivo de ruta:** `admin/routes/eventos.js:90-96`
**Controlador:** `admin/controllers/eventos.js` — `duplicarEvento` (`:268-320`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:crear')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `body('fechas').custom(...)` → `validarCampos` → `duplicarEvento` (`admin/routes/eventos.js:90-96`).
- Permiso: `eventos:crear` (el mismo que crear).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:34`) |
| body | `fechas` | arreglo de strings `YYYY-MM-DD` | Sí | `custom`: `Array.isArray(v)` y `v.length` entre 1 y 31 (`MAX_FECHAS`, `admin/routes/eventos.js:30,93-94`) y cada elemento `esFecha` (`:37-38`: regex `^\d{4}-\d{2}-\d{2}$`, `Date.parse` válido y `new Date(f).toISOString().slice(0,10) === f`, rechaza `2027-02-30`); mensaje `"fechas debe ser una lista de 1 a 31 días con formato YYYY-MM-DD"` (`:93`). Los duplicados se deduplican y ordenan en el controlador (`:269`) |

### Ejemplo de request
```http
POST /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1/duplicar
Content-Type: application/json
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…

{
  "fechas": ["2027-02-11", "2027-02-12"]
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **201** si `creados.length > 0`; **200** si no se creó ninguno (`admin/controllers/eventos.js:315-319`).
- `msg`: `${creados.length} borrador creado` (singular) o `${creados.length} borradores creados` (también `"0 borradores creados"` si todas las fechas estaban ocupadas) (`:317`).
- Cuerpo:
```json
{
  "success": true,
  "msg": "2 borradores creados",
  "data": {
    "creados": [
      {
        "id": "65f1c2a3b4d5e6f7a8b9c0d2",
        "titulo": "Feria del pan",
        "descripcion": "Día 1\nPrograma completo en el atrio.",
        "inicio": "2027-02-12T01:00:00.000Z",
        "fin": "2027-02-12T05:30:00.000Z",
        "serie": "65f1c2a3b4d5e6f7a8b9c0aa",
        "lugar": "Explanada municipal",
        "localidad": {
          "municipio": "65f1c2a3b4d5e6f7a8b9c001",
          "municipioNombre": "Tlaxcala",
          "clave": "0001",
          "nombre": "Tlaxcala de Xicohténcatl"
        },
        "punto": [-98.25, 19.35],
        "costo": "$80",
        "cartel": "TlaxApp/carteles-eventos/65f1c2a3b4d5e6f7a8b9c0d1/9f8e7d6c-5b4a-4321-9876-0fedcba98765",
        "fuente": "https://www.facebook.com/municipio/posts/123",
        "publicador": { "tipo": "tlaxapp", "usuario": null },
        "revision": "borrador",
        "estado": "programado",
        "aviso": null,
        "version": 0,
        "asistentes": 0,
        "createdAt": "2026-12-28T17:20:00.000Z",
        "updatedAt": "2026-12-28T17:20:00.000Z"
      }
    ],
    "omitidas": ["2027-02-11"]
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

**Comportamiento exacto** (`admin/controllers/eventos.js:268-320`):
- `fechas` se deduplica y ordena (`[...new Set(req.body.fechas)].sort()`, `:269`).
- Transacción (`mongoose.connection.transaction`, `:276`):
  - `:id` inexistente → `404 NOT_FOUND` "Evento no encontrado" (`:278`).
  - `dias` = todos los eventos de la `serie` del origen, o solo `[origen]` si no tiene (`:280-282`); `ocupadas` = conjunto de días de Tlaxcala (`diaTlaxcala(d.inicio)`, `helpers/fecha-tlaxcala.js:7`) de esos días (`:283`). `omitidas` = fechas pedidas que ya están ocupadas; `nuevas` = el resto (`:284-286`). Si no hay nuevas, termina sin escribir nada (`:287`) y responde `200` con `creados: []`.
  - **Serie:** si el origen no tiene `serie`, se le crea un `ObjectId` y se guarda (`:293-294`); si ya tiene, se incrementa `__v` del **primer día de la serie** (`sort({ _id: 1 })`) con `timestamps: false` y sin tocar `version` (`:289-291`). Así, peticiones simultáneas a la misma serie chocan en ese documento y la segunda se repite viendo ya las fechas creadas (`:273-275`; `test/integration/admin-eventos.test.js:348-364,797-827`).
  - **Copia:** mismos `titulo`, `descripcion`, `municipio`, `localidadClave`, `lugar`, `punto`, `costo`, `cartel`, `fuente`, `publicador` (`CAMPOS_DUPLICADOS`, `:263-265`); `inicio`/`fin` desplazados por días completos de 24 h (`DIA_MS`, Tlaxcala es UTC-6 fijo ⇒ conserva la hora; `:297-306`); `serie` la del origen; `creadoPor` = admin de la sesión (`:307`). **No** copia `aviso`, `estado`, `version`, asistentes ni `actualizadoPor` (nacen `programado`, `null`, `0`, `0`, `null`; test `:652-668,372-377`).
  - Si alguna copia ya terminó (`fin <= ahora`) → `422` con `field: "fechas"`, `code: "FECHA_PASADA"`, `message: "La fecha ${fecha} ya pasó"` (`:309`), lo que aborta la transacción completa (no crea ninguna; test `:379-388`).
  - `Evento.create(copias, { session, ordered: true })` (`:312`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "fechas", code: "field", message: "fechas debe ser una lista de 1 a 31 días con formato YYYY-MM-DD" }` (también `undefined`, `[]`, `'x'`, `['2027-02-30']`, fecha con hora, >31) | `admin/routes/eventos.js:93-95` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El ID del evento no es válido" }` | `admin/routes/eventos.js:34,92` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La fecha <YYYY-MM-DD> ya pasó"`; `errors[0] = { field: "fechas", code: "FECHA_PASADA", message }` (aborta la transacción; no crea ninguno) | `admin/controllers/eventos.js:309` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:278` |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:crear" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | fallo no controlado (BD; requiere replica set para la transacción) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Las fechas son **días de Tlaxcala** (`YYYY-MM-DD`), no ISO con hora: la hora del día se copia del evento origen (`:297-306`).
- Los días `omitidas` son los que ya tienen un evento en la misma serie, **aunque esté cancelado o sea borrador** (`test/integration/admin-eventos.test.js:336-346,639-650`).
- El primer «Duplicar» de un evento sin serie la crea y se la asigna al origen; a partir de ahí todos comparten `serie` y `otrosDias`.
- Si un día de la serie se borra (solo posible si es borrador, `DELETE /:id`), su fecha queda libre de nuevo para duplicar (no hay índice único sobre fecha: la protección es la comprobación dentro de la transacción).
- Es normal recibir `200` con `creados: []` y `omitidas` lleno cuando todas las fechas pedidas ya existen; no es un error.
- Cada borrador se publica por separado con `POST /:id/publicar`. El tope de escritura del limiter (120/15 min) da margen para 31 días.
- Con `NODE_ENV` sin replica set (transacciones no soportadas) la operación fallaría con 500; en producción (Atlas) está soportado.

---

## [POST] /api/v1/admin/eventos/:id/cancelar

**Descripción:** Cancela un evento publicado (o todos los días publicados que faltan de su serie). **No se deshace.** Exige `alcance` (`dia` o `serie`) y `aviso` (motivo). La cancelación se refleja en la app marcando el evento como `cancelado` y guardando el `aviso` para mostrarlo.
**Archivo de ruta:** `admin/routes/eventos.js:98-105`
**Controlador:** `admin/controllers/eventos.js` — `cancelarEvento` (`:323-351`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:cancelar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `body('alcance').isString().bail().isIn(['dia','serie'])` → `body('aviso').isString().bail().trim().notEmpty()` → `validarCampos` → `validarTextosEvento(['aviso'])` → `cancelarEvento` (`admin/routes/eventos.js:98-105`).
- Permiso: `eventos:cancelar` (separado de `eventos:editar`).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:34`) |
| body | `alcance` | string | Sí | `isString().bail().isIn(['dia','serie'])`; mensaje `"alcance debe ser \"dia\" o \"serie\""` (`admin/routes/eventos.js:101`) |
| body | `aviso` | string | Sí | `isString().bail().trim().notEmpty()`; mensaje `"Explica por qué se cancela"` (`:102`) (rechaza ausente, vacío o solo espacios; test `:422-425`). Después `validarTextosEvento(['aviso'])`: `5-200` unidades UTF-16 tras `trim`, regex Unicode, una línea (`TEXTO_UNA_LINEA`), solo enlaces Google Maps (`URL_NOT_ALLOWED`) (`admin/routes/eventos.js:104`; `admin/helpers/cuerpo-evento.js:20,32-35`) |

### Ejemplo de request
```http
POST /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1/cancelar
Content-Type: application/json
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…

{
  "alcance": "dia",
  "aviso": "Se canceló por lluvia"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- `msg`: `"Evento cancelado"` si `modifiedCount === 1`; `"<N> eventos cancelados"` si son más (`admin/controllers/eventos.js:348`).
- Cuerpo:
```json
{
  "success": true,
  "msg": "Evento cancelado",
  "data": {
    "cancelados": ["65f1c2a3b4d5e6f7a8b9c0d1"],
    "evento": {
      "id": "65f1c2a3b4d5e6f7a8b9c0d1",
      "titulo": "Feria del pan",
      "descripcion": "Día 1\nPrograma completo en el atrio.",
      "inicio": "2027-02-07T01:00:00.000Z",
      "fin": "2027-02-07T05:30:00.000Z",
      "serie": null,
      "lugar": "Explanada municipal",
      "localidad": {
        "municipio": "65f1c2a3b4d5e6f7a8b9c001",
        "municipioNombre": "Tlaxcala",
        "clave": "0001",
        "nombre": "Tlaxcala de Xicohténcatl"
      },
      "punto": [-98.25, 19.35],
      "costo": "$80",
      "cartel": null,
      "fuente": "https://www.facebook.com/municipio/posts/123",
      "publicador": { "tipo": "tlaxapp", "usuario": null },
      "revision": "aprobado",
      "estado": "cancelado",
      "aviso": "Se canceló por lluvia",
      "version": 1,
      "asistentes": 1,
      "createdAt": "2026-12-28T17:00:00.000Z",
      "updatedAt": "2026-12-28T17:25:00.000Z"
    }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

**Comportamiento exacto** (`admin/controllers/eventos.js:323-351`):
1. `buscarEvento` (`:325`) → `404` si no existe.
2. Si `revision !== 'aprobado'` → `409 EVENTO_ESTADO_INVALIDO` con `detail: "Solo se cancela un evento publicado; un borrador se elimina"` (`:326-328`). Un `aprobado` terminado sí pasa este paso.
3. Si `alcance === 'serie'` y el evento no tiene `serie` → `422` `EVENTO_SIN_SERIE` (`field: "alcance"`, `:329-331`).
4. `objetivo` = `{ serie }` o `{ _id }`; `ids` = `Evento.distinct('_id', filtroCancelables(objetivo))`, donde `filtroCancelables` = `revision: 'aprobado'`, `estado != 'cancelado'`, `fin > ahora` (`:111-113,332-333`). Es decir: **solo días publicados, no cancelados y aún no terminados**. Un borrador nunca se cancela; un día terminado no se toca, pero `alcance: 'serie'` desde un día terminado sí cancela los demás días vivos de su serie (`test/integration/admin-eventos.test.js:413-420`).
5. `updateMany` directo sobre esos ids: `$set: { estado: 'cancelado', aviso, actualizadoPor }`, `$inc: { version: 1, __v: 1 }`, `runValidators: true` (`:337-341`). El `$inc` de `__v` hace que una edición concurrente falle con `EVENTO_DESACTUALIZADO` en lugar de pisar la cancelación (`:335-336`).
6. Si `modifiedCount === 0` (`:342-346`): relee `:id`; si `alcance === 'dia'` y el evento ya estaba `cancelado` → `409 EVENTO_CANCELADO`; en otro caso → `409 EVENTO_TERMINADO` (con `detail: "La serie no tiene días por cancelar"` para `serie`; default `"El evento ya terminó"` para `dia`).
7. Responde `200` con `data: { cancelados: ids, evento: serializar(buscarEvento(:id)) }` (`:347-350`). Para `alcance: 'serie'`, `cancelados` son los ids efectivamente cancelados (no incluye el `:id` si estaba terminado o cancelado) y `evento` es el `:id` pedido tal como quedó.

- `aviso` se aplica con `trim` (el validador lo recorta, `middlewares/validar-texto.js:53`; test `:682-689`) a **todos** los días cancelados.
- No se envía notificación desde este endpoint en V2: el aviso a quienes tocaron «Voy a ir» queda para V4 (ver comentario `admin/controllers/eventos.js:3-4`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`; `field: "alcance"` `"alcance debe ser \"dia\" o \"serie\""`; `field: "aviso"` `"Explica por qué se cancela"` (ausente/vacío/solo espacios) | `admin/routes/eventos.js:34,100-103` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "aviso"` con `code: TEXTO_UNA_LINEA` / `URL_NOT_ALLOWED` / `field` (5-200, caracteres) | `admin/routes/eventos.js:104` → `admin/helpers/cuerpo-evento.js:49-66` → `middlewares/validar-texto.js:85-102` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:65` (vía `:325`, `:343`) |
| 409 | `EVENTO_ESTADO_INVALIDO` | Conflict | "Solo se cancela un evento publicado; un borrador se elimina" | `admin/controllers/eventos.js:327` (clase `errors/error-classes.js:222-226`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Este evento no es parte de una serie"; `errors[0] = { field: "alcance", code: "EVENTO_SIN_SERIE", message }` | `admin/controllers/eventos.js:330` |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" (alcance `dia` sobre un evento ya cancelado) | `admin/controllers/eventos.js:344` (clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "La serie no tiene días por cancelar" (alcance `serie`) / "El evento ya terminó" (alcance `dia`, evento terminado) | `admin/controllers/eventos.js:345` (clase `errors/error-classes.js:215-219`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:cancelar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- **Irreversible:** no hay endpoint para restaurar un evento cancelado. Un borrador se elimina con `DELETE /:id`; un evento publicado se cancela.
- Es una operación sensible a carreras: dos cancelaciones simultáneas del mismo día dan una `200` y otra `409 EVENTO_CANCELADO` (`test/integration/admin-eventos.test.js:428-431`).
- En `alcance: 'serie'`, los días terminados y los borradores no se modifican; `cancelados` solo trae los ids que cambiaron. Si el evento `:id` estaba terminado, `evento.estado` seguirá `programado` (o `modificado`) mientras los demás días pasan a `cancelado`.
- El `aviso` es el texto que verá la app como motivo de cancelación (`estado: 'cancelado'` + `aviso`); mantenerlo corto (≤200) y en una línea.
- El `estado` y `aviso` en la app pueden tardar hasta 60 s en reflejar la cancelación en la **lista** (`GET /api/eventos` usa caché de vuelo único de 60 s), aunque el recordatorio se anula de inmediato; la **ficha** (`GET /api/eventos/:id`) no usa caché. Ver [eventos.md](eventos.md).
- No dispara notificaciones en V2.

---

## [DELETE] /api/v1/admin/eventos/:id

**Descripción:** Elimina **físicamente** un evento solo si es **borrador** (`revision: "borrador"`). Un evento publicado o cancelado no se elimina: se cancela. Limpia el cartel de Cloudinary si ningún evento lo usa.
**Archivo de ruta:** `admin/routes/eventos.js:107`
**Controlador:** `admin/controllers/eventos.js` — `eliminarEvento` (`:354-362`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `eliminarEvento` (`admin/routes/eventos.js:107`).
- Permiso: `eventos:editar` (no `eventos:crear` ni `eventos:cancelar`).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:34`) |

Sin body.

### Ejemplo de request
```http
DELETE /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:360`):
```json
{
  "success": true,
  "msg": "Borrador eliminado",
  "data": { "id": "65f1c2a3b4d5e6f7a8b9c0d1" }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `findOneAndDelete({ _id: req.params.id, revision: 'borrador' })` (`:355`): borrado físico sin soft delete.
- Si no se encontró (`!evento`, `:356-359`): `buscarEvento` → `404 NOT_FOUND` "Evento no encontrado" si no existe; si existe pero no es borrador → `409 EVENTO_ESTADO_INVALIDO` con `detail: "Solo se eliminan borradores; un evento publicado se cancela"` (`:358`).
- Tras responder, `limpiarCartel(evento.cartel)` (`trasResponder`, `:361`): destruye el `public_id` en Cloudinary solo si `Evento.exists({ cartel })` es falso (`:229-232`). Los días duplicados comparten cartel: se destruye al borrar la última copia (`test/integration/admin-eventos.test.js:735-747`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:34,107` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:65` (vía `:357`) |
| 409 | `EVENTO_ESTADO_INVALIDO` | Conflict | "Solo se eliminan borradores; un evento publicado se cancela" | `admin/controllers/eventos.js:358` (clase `errors/error-classes.js:222-226`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Solo borradores: en el panel, ocultar/deshabilitar «Eliminar» para eventos con `revision !== 'borrador'` (mostrar «Cancelar» en su lugar). Un `aprobado` devuelve `409 EVENTO_ESTADO_INVALIDO`.
- Borrar un borrador que ya era el único día con una serie deja la serie sin uso (no se limpia la serie; no afecta, porque queda vacía).
- En eventos de una serie, borrar un borrador libera su fecha para futuros «Duplicar».
- El cartel se borra de Cloudinary en `trasResponder`: no depende de la respuesta HTTP y no bloquea el `200`.
- `DELETE` es un método mutante: pasa por `validarOrigen` (CSRF) y requiere `credentials: 'include'`.
