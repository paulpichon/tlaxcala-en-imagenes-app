# Panel — Eventos de Explorar (V2 + V2b + V2c + avisos V4/V4b) — [admin-eventos.md](admin-eventos.md)

Documentación de los **10 endpoints** del módulo «Eventos» de Explorar en el panel de administración, montados en `/api/v1/admin/eventos` desde `admin/routes/eventos.js` (wiring en `admin/routes/index.js:154`; base `/api/v1/admin` en `models/server.js:55,152`).

**Fuentes de verdad leídas:** `admin/routes/eventos.js` (113 líneas), `admin/controllers/eventos.js` (413 líneas), `admin/helpers/cuerpo-evento.js` (105 líneas), `admin/helpers/lugar-evento.js` (73 líneas), `models/Municipio.js` (78 líneas), `models/Evento.js` (200 líneas), `models/AsistenciaEvento.js` (78 líneas), `helpers/avisos-eventos.js` (268 líneas), `helpers/correos-eventos.js` (252 líneas), `email/plantilla-correo-aviso-evento.js` (56 líneas), `jobs/avisos-eventos.js` (11 líneas), `helpers/preferencias-notificaciones.js`, `helpers/notificar.js`, `admin/helpers/permisos.js`, `admin/middlewares/rate-limiter.js`, `admin/middlewares/verificar-sesion.js`, `admin/middlewares/verificar-permiso.js`, `errors/error-classes.js:205-233`, `middlewares/validar-campos.js`, `middlewares/validar-texto.js`, `middlewares/validar-imagen-posteo.js`, `helpers/multer.js`, `helpers/responder.js`, `helpers/subir-archivo.js`, `helpers/validar-rango-fechas.js`, `helpers/asistentes-evento.js`, `helpers/fecha-tlaxcala.js`. Contrastado con `test/admin-eventos-rutas.test.js`, `test/integration/admin-eventos.test.js`, `test/integration/avisos-eventos.test.js` y los tests de V4b (no se levantó el servidor).

**Generado:** 2026-12-28 17:36:36
**Última revisión:** 2026-12-30 (V2c eventos sin hora de fin; delta `2026-12-30_20-01-21_documentacion-endpoints.md`, rama `desarrollo`, HEAD `8962101`).
**Contrato frontend:** `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md`.

> **Revisión 2026-12-29 (V2b: endpoint nuevo `GET /api/v1/admin/eventos/municipios`).** Pasa de **9 a 10 endpoints** (total de la API 116 → 117; panel 45 → 46). Commit `bc3cfef` (catálogo de municipios para el panel) y `dd55bcf` (C1 del code review: `localidades ?? []` en `admin/helpers/lugar-evento.js:46`). El endpoint nuevo devuelve los 60 municipios con sus localidades (`_id`, `nombreMunicipio`, `localidades: [{ clave, nombre }]`) para los selectores del alta y la edición; cadena `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` (`admin/routes/eventos.js:63`), registrada **antes** de `GET /:id` (`:65`) para que «municipios» no se lea como ObjectId; sin parámetros, sin paginación, sin `idValido` ni `validarCampos`, sin caché de servidor; nunca lee `geometry` y ordena con `Intl.Collator('es')` (`admin/helpers/lugar-evento.js:30,37-51`). No hay rutas ni códigos de error nuevos para los 9 endpoints previos: solo se re-baselinizan las citas de `admin/routes/eventos.js` (109 → 113 líneas), `admin/controllers/eventos.js` (399 → 405 líneas) y `admin/helpers/lugar-evento.js` (49 → 73 líneas). La tabla de permisos suma `GET /municipios` a `eventos:leer`; el rate limiting suma `GET /municipios` a los lectores de `adminEventosLecturaLimiter` (sigue 15 min/300, `ADMIN_EVENTOS_BLOCKED`; 3 de lectura + 7 de escritura). `docs/api/inventario-endpoints.json` ya está en `"total": 117` y módulo `admin-eventos` con 10 entradas (corrida del `sincronizador`; esta corrida no lo tocó). Detalle con citas en `2026-12-29_23-30-33_documentacion-endpoints.md`.
>
> **Revisión 2026-12-29 (V4b: `avisoPorCorreo` en `PUT /:id`, `correoPorAvisar` y `correos` en `GET /:id`, correo al cancelar).** Los 9 endpoints conservan rutas, permisos, errores y códigos. Cambios aditivos y de efecto secundario: (1) **`GET /:id`** agrega `correoPorAvisar: { dia: { personas, aTiempo }, serie }` (a cuántas personas les llegaría el correo si se avisa ahora y a cuántas **antes de que empiece** el día más próximo; aproximado con la cola actual y la cuota de `info`; en development solo cuenta `CAMPANAS_DEV_URLS`; `helpers/correos-eventos.js:207-234`) y `correos: { dia, serie }` con `{ pendientes, enviados, omitidos, fallidos, inciertos }` (`pendientes` = `pendiente` + `enviando`; `helpers/correos-eventos.js:188-201`; `admin/controllers/eventos.js:151-181`). `personasPorAvisar` sigue igual. (2) **`PUT /:id`** agrega `avisoPorCorreo: true|false` a la respuesta 200 (`admin/controllers/eventos.js:197-236`): `true` si el cambio avisado incluye `inicio`/`lugar`/`punto`/`municipio`/`localidadClave` (**no** solo `fin`) y `min(inicio anterior, nuevo) − ahora < 24 h`; guarda `Evento.correoCambio` (`models/Evento.js:47-60,153`), **interno: nunca sale en la API**. (3) **`POST /:id/cancelar`**: la respuesta no cambia; **toda** cancelación manda además correo (además de `evento_cambio`), encolado en `AsistenciaEvento.correoAviso` al terminar el aviso in-app (`helpers/correos-eventos.js:107-183`, cron `jobs/avisos-eventos.js:10`). Re-baseline de todas las citas de `admin/controllers/eventos.js`, `helpers/avisos-eventos.js`, `models/Evento.js` y `models/AsistenciaEvento.js`.
>
> **Revisión 2026-12-29 (V4: `evento_cambio` tras responder).** Los 9 endpoints **no cambian de contrato de request/response ni de errores** (`PUT /:id` y `POST /:id/cancelar` responden igual). Cambia el efecto secundario: **después de responder**, cuando `PUT /:id` genera un cambio avisado en un evento aprobado y siempre en `POST /:id/cancelar`, se llama a `avisarCambios({ ids })` (`admin/controllers/eventos.js:235,375`) vía `trasResponder`, que manda `evento_cambio` (in-app + push, **no silenciable**, sin correo hasta V4b) a quienes tocaron «Voy a ir»; el cron de 5 minutos completa lo que falte. En una cancelación de serie se agrupa un solo aviso por persona por `(serie, aviso)` con el enlace al día más próximo. Re-baseline de todas las citas de `admin/controllers/eventos.js` (+1 por comentario/import, +1 en `actualizarEvento`, +1 en `cancelarEvento`).

> **Revisión 2026-12-30 (V2c: eventos sin hora de fin — delta del sincronizador).** Los 10 endpoints **conservan rutas, permisos, limiters y códigos de error** (sin códigos nuevos). Rama `desarrollo`, commits `7274c8e` (V2c) y `8962101` (code review: §3.1 del contrato aclara la excepción del aviso); refs: spec `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` §3, §3.1, §3.3, QA `engineering/working/qa/2026-12-30-qa-fin-opcional-v2c.md`, code review `engineering/working/code-reviews/2026-12-30-code-review-fin-opcional-eventos-v2c.md`. Cambios: (1) **`POST /`**: `fin` deja de ser obligatorio; sin `fin` o `fin: null` se guarda `fin = inicio + 4 h` con `finEstimado: true` (`models/Evento.js:22,90-92,173-175`; `admin/controllers/eventos.js:194`); `fin: ""` o tipo inválido → `422 VALIDATION_FAILED` en `field: "fin"`; `finEstimado` del body se ignora (`admin/helpers/cuerpo-evento.js:97-100`). (2) **`PUT /:id`**: `fin` opcional/`null` (null o quitar un fin real → `finEstimado: true`; una fecha → fin real; `finEstimado` del body se ignora; `""` → 422 en `fin`); `ajustarFin()` corre tras `evento.set` (`admin/controllers/eventos.js:210-211`); **excepción de `aviso`**: en un evento publicado con fin estimado, anunciar por primera vez una hora real **no** exige `aviso`, no entra en `cambiosPorAvisar`, no pasa a `modificado` ni sube `version` (`valorComparable.fin`, `:45`; filtro de `cambios`, `:213-214`); cambiar una hora real o volver a quitarla **sí** exige `aviso` (`:220-222`); `haTerminado` aplica a **todo** cambio de un publicado (aunque no haya aviso) → `422 FECHA_PASADA` `field: "fin"` (`:223-226`). (3) **Serialización** (lista, ficha, alta, edición, publicar, cartel, duplicar, cancelar): incluye `finEstimado: evento.finEstimado ?? false` (`serializar`, `:90`). En la ficha **`otrosDias`** ahora es `{ id, inicio, fin, finEstimado, revision, estado }` (`:170-172,181`; `finEstimado` normalizado con default `false`). (4) **`POST /:id/duplicar`**: `CAMPOS_DUPLICADOS` incluye `'finEstimado'` (`:299-302`); cada borrador hereda el marcador y `ajustarFin` recalcula `fin = su inicio + 4 h` si es estimado (`:337-349`, `models/Evento.js:173-175`). (5) **Sin migración:** los documentos anteriores a V2c no tienen el campo y salen en `false` en las serializaciones (`?? false`; test `test/integration/admin-eventos.test.js:982-991`). Detalle con citas en `2026-12-30_20-01-21_documentacion-endpoints.md`.

> **Ejemplos:** todos los ejemplos JSON son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (las formas y códigos están verificados por lectura de código y por los tests unitarios/integración del repo).

---

## Modelo de dominio (lo que hay que saber antes de llamar)

- **Un documento por día** (`models/Evento.js`). Los días de una feria comparten `serie` (`Schema.Types.ObjectId`, default `null`, `:94`), que asigna «Duplicar».
- **Dos ejes separados**:
  - `revision` (`REVISIONES_EVENTO = ['borrador', 'pendiente', 'aprobado', 'rechazado']`, `:24`; default `borrador`). Hoy el panel solo produce `borrador` y `aprobado`: `POST /:id/publicar` pasa de borrador a `aprobado` (`admin/controllers/eventos.js:254-260`); el alta siempre nace `borrador` (`:193-199`). `pendiente`/`rechazado` existen en el enum pero ninguna ruta los asigna.
  - `estado` (`ESTADOS_EVENTO = ['programado', 'modificado', 'cancelado']`, `:25`; default `programado`).
- **`finEstimado`** (V2c): `true` si el evento no anunció hora de fin. `fin` sigue obligatorio en la BD (`models/Evento.js:89`) y, si es estimado, se calcula como `inicio + 4 h` (`models/Evento.js:22,90-92,173-178`). Detalle en «Sin hora de fin (V2c)» abajo.
- **`version`** (entero ≥ 0, `:150-155`) sube en cada cambio «avisado» (edición importante de un aprobado o cancelación). **No confundir con `__v`** (control de concurrencia optimista de Mongoose, `optimisticConcurrency: true`, `:169`).
- **Reglas entre campos en `pre('validate')`** (`models/Evento.js:177-190`) — corren en `validate()`/`save()`/`create()`, **no** en `updateOne`/`findOneAndUpdate`:
  - `ajustarFin()` primero: si `finEstimado`, fija `fin = inicio + 4 h` (`:178`; método `:173-175`).
  - `fin` debe ser posterior a `inicio` y la duración no puede exceder 24 h (`DURACION_MAX_MS`, `:20,179-183`).
  - `revision: 'aprobado'` exige `fuente` no vacía (`:184-186`).
  - `estado !== 'programado'` exige `aviso` no vacío (`:187-189`).
- **Límites de texto** (`LIMITES_EVENTO`, `:27-34`; longitudes en **unidades UTF-16** tras `trim`): `titulo` 3-80, `descripcion` ≤1500, `lugar` 2-100, `costo` ≤60, `fuente` ≤300, `aviso` 5-200.
- **`punto`** es GeoJSON `{ type: 'Point', coordinates: [longitud, latitud] }` (`PuntoSchema`, `:39-47`); es la sede pública del evento y **no se redondea**. Ausente usa el punto de la localidad en la app.
- **`publicador`** (`PublicadorSchema`, `:64-71`): `{ tipo: 'tlaxapp'|'negocio'|'usuario' (default tlaxapp), usuario: ObjectId|null (default null) }`. El panel no permite fijarlo desde el body: el alta lo deja en el default.
- **`cartel`**: `public_id` de Cloudinary (string o `null`, `:122`). Se sube a la carpeta `carteles-eventos` (`admin/controllers/eventos.js:34`, vía `helpers/subir-archivo.js:24` ⇒ `${FOLDER_PRINCIPAL_IMAGENES}/carteles-eventos/<idEvento>/<uuid>`).
- **`creadoPor`/`actualizadoPor`** ref `Admin` (`:159-164`), se setean desde `req.admin._id`. Nunca salen en la serialización del panel.
- **Serialización del panel** (`serializar`, `admin/controllers/eventos.js:84-107`), lista abierta a propósito:
  `{ id, titulo, descripcion, inicio, fin, finEstimado, serie, lugar, localidad: { municipio, municipioNombre, clave, nombre }, punto: [lng,lat]|null, costo, cartel, fuente, publicador: { tipo, usuario }, revision, estado, aviso, version, asistentes (número real), createdAt, updatedAt }`.
  - `finEstimado` se agrega en V2c como `evento.finEstimado ?? false` (`admin/controllers/eventos.js:90`): siempre booleano en la lista, la ficha y las respuestas que devuelven un evento.
  - `localidad` se arma en `nombresDeLugares` (`admin/helpers/lugar-evento.js:59-73`) con el nombre completo del catálogo (`nombreMunicipio`, `localidades[].nombre`); si el municipio o la localidad ya no existen en `Municipio`, los nombres son `null`.
  - `asistentes` es el **número real** de `AsistenciaEvento` (`contarAsistentes`, `helpers/asistentes-evento.js:14-21`); el mínimo de 5 (`asistentesVisibles`) es **solo de la app** (`:23`).
  - En JSON las `Date` salen como ISO 8601 UTC y los ObjectId como string.
- **`aviso`** (5-200, una línea, solo enlaces de Google Maps): motivo del cambio o de la cancelación (`estado !== 'programado'` lo exige en el modelo). **Sí se expone a la app** como campo `aviso` (`controllers/eventos.js:48`; ver [eventos.md](eventos.md)); nunca se exponen a la app `fuente`, `revision`, `version`, ids de admin ni quiénes asisten.
- **Transacción de «Duplicar»** (`admin/controllers/eventos.js:313-350`): `mongoose.connection.transaction` crea los borradores y escribe el primer día de la serie para serializar peticiones concurrentes (ver `POST /:id/duplicar`).
- **Regla de edición**: un evento se edita cargando el documento completo y con `save()` (`models/Evento.js:8-12`). La única escritura directa es `POST /:id/cancelar` (`updateMany` con `$inc: { version: 1, __v: 1 }`, `admin/controllers/eventos.js:374-378`).
- **Avisos V4 (`evento_cambio`) y correo V4b**: cada `AsistenciaEvento` guarda `versionAvisada` (la última `version` ya avisada; nace con la vigente al apuntarse, `models/AsistenciaEvento.js:54-56`) y un lease `avisando` (`{ version, at }`, 2 min, `:58`). Cuando un evento aprobado sube `version` (cambio avisado con `aviso`) o se cancela, `avisarCambios` avisa a las asistencias con `versionAvisada < version` y sube `versionAvisada` **solo al final** (`helpers/avisos-eventos.js:210-246`); si el proceso cae, el cron retoma la asistencia apartada tras comprobar en `Notificacion` si el aviso ya salió. El aviso in-app + push **no silenciable** por preferencias; **V4b:** además, al terminar el aviso in-app se llena `AsistenciaEvento.correoAviso` (`{ version, limite, estado, at, antes? }`, `models/AsistenciaEvento.js:17-39,60`, índice parcial `:72-75`) con el correo de cancelación (siempre) o de cambio de última hora (`helpers/avisos-eventos.js:134-149`). El disparo de última hora lo decide `PUT /:id` y queda en `Evento.correoCambio` (`models/Evento.js:49-62,158`; interno: nunca sale en ninguna respuesta, tampoco en la lista ni en la ficha). Detalle en [notificaciones.md § Avisos de eventos (V4 + V4b)](notificaciones.md#avisos-de-eventos-v4--v4b-2026-12-29).

### Sin hora de fin (V2c, 2026-12-30)

Muchos carteles solo dicen a qué hora empieza. `fin` sigue siendo **obligatorio en la BD** (`models/Evento.js:89`), pero el panel puede crear el evento sin hora de fin:

- **Modelo:** `finEstimado: { type: Boolean, default: false }` (`models/Evento.js:90-92`) y `DURACION_ESTIMADA_MS = 4 * 60 * 60 * 1000` (`models/Evento.js:22`). El método `ajustarFin` (`models/Evento.js:173-175`) hace `if (this.finEstimado && this.inicio) this.fin = new Date(this.inicio.getTime() + DURACION_ESTIMADA_MS)`; corre en `pre('validate')` (`:178`, cubre `create()`/`save()`/`validate()`) y en `PUT /:id` tras `evento.set` (`admin/controllers/eventos.js:211`).
- **Alta y edición:** ver las secciones de `POST /` y `PUT /:id`. `finEstimado` enviado en el body **se ignora siempre** (`admin/helpers/cuerpo-evento.js:97-100`): solo `fin` (`null`/fecha) decide el marcador.
- **Estimado vs. real:** con `finEstimado: true`, `fin` (guardado) sirve para ordenar, rangos, cerrar (`haTerminado`), cerrar «Voy a ir» y expirar, pero **nunca se muestra a la gente**. Al cambiar `inicio` de un estimado, `fin` se recalcula solo; el de un `fin` real no se mueve.
- **Duplicar:** `CAMPOS_DUPLICADOS` incluye `finEstimado` (`admin/controllers/eventos.js:299-302`); cada copia conserva el marcador y `ajustarFin` recalcula `fin = su inicio + 4 h` si es estimado.
- **Sin migración:** los documentos anteriores a V2c no tienen el campo; las serializaciones (panel `admin/controllers/eventos.js:90`; app `controllers/eventos.js:40`) lo normalizan con `?? false`, así que salen en `false`.
- **En la app:** `finEstimado` se expone en la lista y la ficha; con `true`, la app no debe mostrar el fin ni poner `DTEND` en el `.ics` (ver [eventos.md § Sin hora de fin (V2c)](eventos.md#sin-hora-de-fin-v2c-2026-12-30)).
- **Aviso:** en un evento publicado con fin estimado, anunciar por primera vez una hora real **no** exige `aviso` ni sube `version` ni lo pasa a `modificado`; cambiar una hora real o volver a quitarla **sí**. Ver «Reglas de negocio de la edición» en `PUT /:id`.

### Errores de dominio propios del módulo (`errors/error-classes.js:205-233`)

| Status | Clase | `code` | `title` | `detail` default | Línea |
|---|---|---|---|---|---|
| 409 | `EventoCanceladoError` | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `:208-212` |
| 409 | `EventoTerminadoError` | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" (personalizable: la serie usa "La serie no tiene días por cancelar") | `:215-219` |
| 409 | `EventoEstadoInvalidoError` | `EVENTO_ESTADO_INVALIDO` | Conflict | "El evento no está en un estado que permita esta operación" (cada `throw` pasa un `detail` propio) | `:222-226` |
| 409 | `EventoDesactualizadoError` | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `:229-233` |

`EventoDesactualizadoError` se lanza desde el envoltorio `controlador` al capturar `mongoose.Error.VersionError` (concurrencia optimista, `admin/controllers/eventos.js:61`). Los `mongoose.Error.ValidationError` se mapean a `422 VALIDATION_FAILED` con `errors: [{ field, code: 'invalid', message }]` (`:62-65`).

> **V4 (2026-12-29):** `actualizarEvento` y `cancelarEvento` llaman a `avisarCambios` después de responder (ver «Revisión 2026-12-29» arriba y las notas de `PUT /:id` y `POST /:id/cancelar`). `POST /:id/publicar`, `PUT /:id/cartel`, `POST /:id/duplicar` y `DELETE /:id` no envían avisos. **V4b:** el correo de cancelación/cambio de última hora se encola dentro de `avisarCambios`, cuando el aviso in-app ya salió; lo envía el cron de `jobs/avisos-eventos.js:10`.

### Códigos dentro de `422 VALIDATION_FAILED` (en `errors[].code`, con `errors[].field` y `errors[].message`)

| `code` | `field` | `detail` literal | `message` literal | Dónde |
|---|---|---|---|---|
| `AVISO_REQUIRED` | `aviso` | "Explica qué cambió: se avisará a quienes van a ir" | igual al detail | `admin/controllers/eventos.js:220-222` |
| `FUENTE_REQUIRED` | `fuente` | "La fuente es obligatoria para publicar" | igual al detail | `:248` |
| `FECHA_PASADA` | `fin` | "El fin debe ser una fecha futura" (PUT) / "No se puede publicar un evento que ya terminó" (publicar) | igual al detail | `:220`, `:249` |
| `FECHA_PASADA` | `fechas` | `` `La fecha ${fecha} ya pasó` `` (duplicar) | igual al detail | `:338` |
| `EVENTO_SIN_SERIE` | `alcance` | "Este evento no es parte de una serie" | igual al detail | `:359` |
| `MUNICIPIO_NO_EXISTE` | `municipio` | "El municipio indicado no existe" | igual al detail | `admin/helpers/lugar-evento.js:7,17` |
| `LOCALIDAD_FUERA_DEL_MUNICIPIO` | `localidadClave` | "La localidad no pertenece al municipio seleccionado" | igual al detail | `:7,19` |
| `PUNTO_FUERA_DEL_MUNICIPIO` | `punto` | "El punto está fuera del municipio seleccionado" | igual al detail | `:7,26` |
| `TEXTO_UNA_LINEA` | campo de texto de una línea | "La solicitud contiene errores de validación" | "El título / El lugar / El costo / La fuente / El aviso debe ir en una sola línea." | `admin/helpers/cuerpo-evento.js:35` |
| `URL_NOT_ALLOWED` | `titulo`, `descripcion`, `lugar`, `costo`, `aviso` | "La solicitud contiene errores de validación" | "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)." | `middlewares/validar-texto.js:24-27,78-81` (vía `crearValidadorTexto`, `admin/helpers/cuerpo-evento.js:32`) |
| `invalid` | campo de texto no string (arreglo/objeto/número) | "La solicitud contiene errores de validación" | "Debe ser texto" | `admin/helpers/cuerpo-evento.js:56-58` |
| `invalid` | `desde` (rango invertido) | "La fecha \"desde\" debe ser anterior o igual a \"hasta\"" | igual al detail | `admin/controllers/eventos.js:133-134` (helper `helpers/validar-rango-fechas.js:14-23`) |
| `invalid` | `fin`/`fuente`/`aviso` (validación de Mongoose) | "La solicitud contiene errores de validación" | "El fin debe ser posterior al inicio", "El evento no puede durar más de 24 horas", "La fuente es obligatoria para publicar", "El aviso es obligatorio si el evento cambia o se cancela" | `admin/controllers/eventos.js:62-65` |
| `field` | validadores `express-validator` | "La solicitud contiene errores de validación" | Ver tabla de cada endpoint (los mensajes en español se pasan en `admin/routes/eventos.js` y `admin/helpers/cuerpo-evento.js`) | `middlewares/validar-campos.js:23-28` |

> **Nota sobre `detail`:** los errores lanzados por el controlador o por `comprobarLugar` con `new ValidationError(mensaje, [...])` llevan `detail` = el mensaje; los errores de `validarCampos` y los del validador de texto (`reunirErrores`) llevan el `detail` neutro `"La solicitud contiene errores de validación"` (`middlewares/validar-campos.js:28`; `middlewares/validar-texto.js:93-99` con `campo !== 'texto'`). El contrato son `errors[].field` / `errors[].code` / `errors[].message`.

### Permisos (`admin/helpers/permisos.js:45-50`)

| Permiso | Descripción (`PERMISOS`) | Endpoints que lo exigen |
|---|---|---|
| `eventos:leer` | "Ver eventos de Explorar" | `GET /`, `GET /municipios`, `GET /:id` |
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

- Lectura: `GET /`, `GET /municipios` y `GET /:id`. Escritura: los otros 7 endpoints (lo garantiza `test/admin-eventos-rutas.test.js:52-61`; `GET /municipios` usa un solo limiter, `test/admin-eventos-rutas.test.js:120-132`).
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
**Archivo de ruta:** `admin/routes/eventos.js:50-60`
**Controlador:** `admin/controllers/eventos.js` — `listarEventos` (`:131-156`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`, sesión completa del panel).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → validadores (`fechaDeFiltro('desde')`, `fechaDeFiltro('hasta')`, `query('revision')`, `query('estado')`, `entero('page',10000)`, `entero('limite',100)`, `entero('limit',100)`) → `validarCampos` → `listarEventos` (`admin/routes/eventos.js:33,50-60`).
- Roles/permisos: `eventos:leer` (`SUPERADMIN` vía `*`; `MODERADOR` no).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `desde` | string ISO 8601 | No | `optional({ values: 'falsy' })` (vacío = ausente) → `isString()` → `isISO8601({ strict: true })`; mensaje `"desde debe tener formato ISO 8601"` (`admin/routes/eventos.js:44-46,52`) |
| query | `hasta` | string ISO 8601 | No | igual que `desde`, mensaje `"hasta debe tener formato ISO 8601"` (`:53`) |
| query | `revision` | string | No | `optional({ values: 'falsy' })` → `isString()` → `isIn(['borrador','pendiente','aprobado','rechazado'])`; mensaje `"Revisión inválida"` (`:54`) |
| query | `estado` | string | No | `optional({ values: 'falsy' })` → `isString()` → `isIn(['programado','modificado','cancelado'])`; mensaje `"Estado inválido"` (`:55`) |
| query | `page` | entero (query string) | No | `optional({ values: 'falsy' })` → `isString().bail().isInt({ min: 1, max: 10000 })`; mensaje `"page debe ser un entero entre 1 y 10000"` (`:47-48,56`); default `1` en el controlador (`:134`) |
| query | `limite` | entero (query string) | No | `optional({ values: 'falsy' })` → `isString().bail().isInt({ min: 1, max: 100 })`; mensaje `"limite debe ser un entero entre 1 y 100"` (`:57`); default `20` (`:135`) |
| query | `limit` | entero (query string) | No | alias de `limite`: mismas reglas, mensaje `"limit debe ser un entero entre 1 y 100"` (`:58`); se usa solo si no viene `limite` (`:135`) |

Semántica de filtros y orden (`admin/controllers/eventos.js:132-147`):
- `desde` → `fin: { $gt: new Date(desde) }` (incluye eventos que **tocan** el rango aunque hayan empezado antes).
- `hasta` → `inicio: { $lt: new Date(hasta) }`.
- `revision` / `estado` → igualdad exacta.
- Si vienen `desde` y `hasta` con `desde > hasta` → `422` en el controlador (`:131-132`).
- Orden fijo `inicio: 1, _id: 1` (`:143`); `skip = (page - 1) * limite`, `limit = limite`.
- Valores `falsy` (`''`, ausente) se tratan como no enviados en todos los query params (`opcional = { values: 'falsy' }`, `admin/routes/eventos.js:44`).

### Ejemplo de request
```http
GET /api/v1/admin/eventos?revision=borrador&limite=20&page=1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responderPaginado`, sin `msg`; `admin/controllers/eventos.js:148-155`):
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
      "finEstimado": false,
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

Los links `next`/`prev` son rutas relativas `/api/v1/admin/eventos?page=…&limite=…` y conservan `desde`, `hasta`, `revision`, `estado` no vacíos (`basePath: '/api/v1/admin/eventos'`, `extraQuery`, `admin/controllers/eventos.js:153-154`; `helpers/responder.js:38-44,59-60`). Ejemplo: `/api/v1/admin/eventos?page=2&limite=1&revision=aprobado` (verificado en `test/integration/admin-eventos.test.js:496-498`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La solicitud contiene errores de validación"`; `errors[]` con `field` `desde`/`hasta`/`revision`/`estado`/`page`/`limite`/`limit`, `code: "field"`, `message` según la tabla de parámetros | `middlewares/validar-campos.js:28` (validadores en `admin/routes/eventos.js:45-58`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La fecha \"desde\" debe ser anterior o igual a \"hasta\""`; `errors[0] = { field: "desde", code: "invalid", message: ... }` | `admin/controllers/eventos.js:133-134` (`errorEnCampo`, `:53`; mensaje de `helpers/validar-rango-fechas.js:19`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:leer" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:195-199` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (en development, `error.message`; fuera, genérico) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Encabezados: `Cookie: adminAccessToken=<token>` (cookie `path: /api/v1/admin`, `sameSite: none`, `secure`), `credentials: 'include'`. `GET` no lo valida CSRF pero sí CORS.
- Es la lista del panel: muestra borradores, pendientes, aprobados, rechazados y cancelados según el filtro; no aplica ningún filtro de visibilidad de la app.
- `pagination.limit` refleja el `limite` efectivo (o `limit` si se usó el alias); los links usan siempre `limite`.
- `localidad.municipioNombre`/`nombre` pueden ser `null` si el catálogo cambió después del alta (`admin/helpers/lugar-evento.js:68-70`).
- `punto` es `[longitud, latitud]` o `null`; no confundir con el `coordenadas` de la app (que cae al punto de la localidad).
- **`finEstimado` (V2c):** cada evento de la lista trae `finEstimado` booleano (`?? false`, `admin/controllers/eventos.js:90`); si es `true`, el evento no tiene hora de fin anunciada y la UI debe mostrar «sin hora de fin», nunca el `fin` calculado (`inicio + 4 h`). Los eventos anteriores a V2c salen en `false`.

---

## [GET] /api/v1/admin/eventos/municipios

**Descripción:** Devuelve el catálogo completo de municipios con sus localidades para los selectores del alta y la edición de eventos (V2b). Sin parámetros ni paginación; nunca lee `geometry`.
**Archivo de ruta:** `admin/routes/eventos.js:63`
**Controlador:** `admin/controllers/eventos.js` — `listarMunicipios` (`:126-128`); helper `catalogoDeLugares` (`admin/helpers/lugar-evento.js:37-51`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → `listarMunicipios` (`admin/routes/eventos.js:33,63`). Sin `idValido`, sin `validarCampos` ni validadores de parámetros (verificado en `test/admin-eventos-rutas.test.js:134-144`).
- Registrada **antes** de `GET /:id` (`admin/routes/eventos.js:65`): después, «municipios» se leería como `:id` y respondería `422 VALIDATION_FAILED`.
- Permiso: `eventos:leer` (`SUPERADMIN` vía `*`; `MODERADOR` no).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| — | — | — | — | Sin parámetros de entrada: no se leen `req.body`, `req.query` ni `req.params`, y no hay paginación. El controlador solo llama a `catalogoDeLugares()` (`admin/controllers/eventos.js:126-128`). |

### Ejemplo de request
```http
GET /api/v1/admin/eventos/municipios
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responder(res, { msg: 'Municipios obtenidos', data: { municipios } })`, `admin/controllers/eventos.js:127`; sobre estándar de `helpers/responder.js:14-19`, **sin `pagination`**, `test/integration/admin-eventos.test.js:953-961`):
```json
{
  "success": true,
  "msg": "Municipios obtenidos",
  "data": {
    "municipios": [
      {
        "_id": "665f0c0a1b2c3d4e5f607182",
        "nombreMunicipio": "Atlangatepec",
        "localidades": [
          { "clave": "0019", "nombre": "Vista Hermosa" },
          { "clave": "0095", "nombre": "Vista Hermosa" }
        ]
      }
    ]
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- **Forma exacta de cada municipio** (`catalogoDeLugares`, `admin/helpers/lugar-evento.js:37-51`; `test/integration/admin-eventos.test.js:920-936` comprueba igualdad exacta):
  - `Municipio.find().select('nombreMunicipio localidades.clave localidades.nombre').lean()` (`:38-40`): **nunca** lee `geometry`, `location`, `altitud`, `claveEntidad` ni `claveMunicipio` (verificado en `test/integration/admin-eventos.test.js:946-951`).
  - Se re-mapea a `{ _id, nombreMunicipio, localidades: [{ clave, nombre }] }` (`:42-49`); en JSON `_id` es string (ObjectId serializado).
  - `localidades` es **siempre un arreglo**: `(localidades ?? [])` (`:46`), corregido en `dd55bcf` (C1 del code review: un municipio con `localidades: null` o ausente en BD entregaba `localidades` inexistente y dejaba a la UI sin poder iterar; ahora `[]` y no se pierden los demás municipios; `test/integration/admin-eventos.test.js:978-994`).
- **Orden:** alfabético **español**, resuelto en el servidor con `Intl.Collator('es')` (`:30`): municipios por `nombreMunicipio` ascendente (`:50`); localidades por `nombre` ascendente y, si el nombre se repite, desempate por `clave` (`:48`). MongoDB comparaba bytes y mandaba «Álvaro Obregón» después de la Z (`:29`; ejemplo con acentos y nombres repetidos en `test/integration/admin-eventos.test.js:910-937`).
- **Volumen:** catálogo real de INEGI de ~60 municipios y ~1,741 localidades, ~85 KB (spec `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` §3.2; `AGENTS.md` → «Municipios y Localidades»).
- **Sin caché de servidor:** cada petición consulta `Municipio` en Mongo (R1 del code review aceptado; la spec §3.2 pide al frontend pedirlo una vez y conservarlo durante la sesión).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" | `admin/middlewares/verificar-sesion.js:38` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión del panel no válida" (JWT inválido, firma/algoritmo ≠ HS256 o cuenta inexistente) | `admin/middlewares/verificar-sesion.js:42,49` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión del panel expirada - inicia sesión nuevamente" (`tokenVersion` distinto) | `admin/middlewares/verificar-sesion.js:57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" (`activo: false`) | `admin/middlewares/verificar-sesion.js:53` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: eventos:leer" | `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:190-205` (`detail` `:195-199`) |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (en development, `error.message`; fuera de development, genérico) | `middlewares/error-handler.js:115-125` (el `catch` del envoltorio `controlador`, `admin/controllers/eventos.js:57-68`, hace `next(error)`; `test/integration/admin-eventos.test.js:996-1001`) |

No hay `404` ni `422`: la ruta no tiene `:id` ni body/query validados. Un fallo de la BD en `verificarSesionAdmin` también responde `500`, nunca `401`/`403` (`admin/middlewares/verificar-sesion.js:61-63`).

### Notas para el Frontend
- Encabezados: `Cookie: adminAccessToken=<token>` (cookie `path: /api/v1/admin`, `sameSite: none`, `secure`), `credentials: 'include'`. `GET` no lo valida CSRF pero sí CORS.
- **Usar este endpoint, no `/api/municipios`**: el catálogo de la app exige la sesión de usuario y no acepta la cookie del panel (`401 UNAUTHORIZED`; `test/integration/admin-eventos.test.js:1003-1016`). Este endpoint es de solo lectura y del panel.
- **Orden ya resuelto:** no reordenar en el cliente; municipios y localidades vienen en orden alfabético español (`Intl.Collator('es')`).
- **`clave` es texto de 4 dígitos con ceros** (`"0019"`), no número; es única solo dentro de su municipio. Al guardar un evento: `municipio` = `_id` del municipio y `localidadClave` = `clave` (spec §3.2; el validador exige `^\d{4}$`, `admin/helpers/cuerpo-evento.js:85`). El catálogo se puede pasar tal cual al alta (verificado en `test/integration/admin-eventos.test.js:939-944`).
- **Nombres repetidos dentro de un mismo municipio** (p. ej. dos «Vista Hermosa» con claves `0019` y `0095`): mostrar también la clave para desambiguar («Vista Hermosa (0095)»); el desempate por `clave` es fijo (`admin/helpers/lugar-evento.js:48`).
- **Pedirlo una sola vez y conservarlo** mientras dure la sesión del panel (~85 KB, casi nunca cambia); no pedirlo cada vez que se abre un selector (spec §3.2).
- **Sin caché de servidor:** cada carga pega a la BD; guárdalo en memoria del lado del cliente. No comparte la caché de 60 s de la app (esa es solo de `GET /api/eventos`).
- `localidades: []` si un municipio no tiene localidades en el catálogo; nunca es `null` ni `undefined`. Nunca vienen `geometry`, `altitud` ni `location`.
- Consume el mismo cubo `adminEventosLecturaLimiter` (15 min/300 por cuenta de admin) que `GET /api/v1/admin/eventos` y `GET /api/v1/admin/eventos/:id`; un `429` trae `Retry-After` y `RateLimit-*` (expuestas por CORS).

---

## [GET] /api/v1/admin/eventos/:id

**Descripción:** Ficha completa de un evento del panel, con los demás días de su serie, cuántas personas distintas recibirían un aviso por sendos cambios y el estado de los correos de V4b (`correoPorAvisar`, `correos`).
**Archivo de ruta:** `admin/routes/eventos.js:65`
**Controlador:** `admin/controllers/eventos.js` — `obtenerEvento` (`:159-188`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → `param('id').isMongoId()` → `validarCampos` → `obtenerEvento` (`admin/routes/eventos.js:35,65`).
- Permiso: `eventos:leer`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El ID del evento no es válido').isMongoId()` (`admin/routes/eventos.js:35`) |

### Ejemplo de request
```http
GET /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:178-187`, sin `msg`): todos los campos de la lista + `otrosDias` + `personasPorAvisar` + `correoPorAvisar` + `correos` (V4b):
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "inicio": "2027-02-07T01:00:00.000Z",
    "fin": "2027-02-07T05:30:00.000Z",
    "finEstimado": false,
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
        "finEstimado": false,
        "revision": "aprobado",
        "estado": "programado"
      },
      {
        "id": "65f1c2a3b4d5e6f7a8b9c0d3",
        "inicio": "2027-02-09T01:00:00.000Z",
        "fin": "2027-02-09T05:30:00.000Z",
        "finEstimado": false,
        "revision": "borrador",
        "estado": "programado"
      }
    ],
    "personasPorAvisar": { "dia": 1, "serie": 2 },
    "correoPorAvisar": {
      "dia": { "personas": 1, "aTiempo": 1 },
      "serie": { "personas": 2, "aTiempo": 2 }
    },
    "correos": {
      "dia": { "pendientes": 0, "enviados": 0, "omitidos": 0, "fallidos": 0, "inciertos": 0 },
      "serie": { "pendientes": 1, "enviados": 2, "omitidos": 0, "fallidos": 0, "inciertos": 0 }
    }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `otrosDias`: **todos** los demás días de la misma `serie` (no excluye borradores ni cancelados ni terminados), ordenados por `inicio` (`admin/controllers/eventos.js:169-172,181`); `[]` si el evento no tiene serie (`:172`). Desde V2c cada día es `{ id, inicio, fin, finEstimado, revision, estado }` (`select('inicio fin finEstimado revision estado')`, `:171`; mapeo `({ _id, finEstimado = false, ...dias }) => ({ id: _id, ...dias, finEstimado })`, `:181`): `finEstimado` siempre booleano (los documentos anteriores a V2c salen en `false`; test `test/integration/admin-eventos.test.js:982-991`).
- `personasPorAvisar`: `{ dia, serie }` = número de **personas distintas** (`AsistenciaEvento.distinct('usuario')`) con asistencia en eventos `revision: 'aprobado'`, `estado != 'cancelado'` y `fin > ahora` (`filtroCancelables`, `:117-119,159-162`). `dia` cuenta las asistencias al evento `:id`; `serie` a todos los días de la serie; sin serie, `serie === dia` (`:181-183`). Quien va a varios días cuenta una vez.
- **`correoPorAvisar` (V4b)** (`admin/controllers/eventos.js:161-164,184`; `correoPorAvisar`, `helpers/correos-eventos.js:207-234`): `{ dia: { personas, aTiempo }, serie: { personas, aTiempo } }`; sin serie, `serie === dia`. `personas` = cuentas **elegibles** para correo (`estatus: 1`, `email_validated: true`, no eliminadas; en `NODE_ENV=development` solo cuentas de `CAMPANAS_DEV_URLS`) con asistencia en días vivos (aprobados, no cancelados, `fin > ahora`). `aTiempo` = cuántas alcanzarían a recibirlo **antes de que empiece** el día más próximo de ese filtro (`limite` = `inicio` del primer evento por fecha), según la cola actual (`pendiente` + `enviando`) y la cuota de `info` (40/h, 100/día con `uso: 'aviso'`); es **aproximado** (búsqueda binaria sobre la estimación de `helpers/estimacion-correo.js`). Si no hay usuarios, `{ personas: 0, aTiempo: 0 }`.
- **`correos` (V4b)** (`admin/controllers/eventos.js:166,175-176,185`; `resumenCorreos`, `helpers/correos-eventos.js:188-201`): `{ dia, serie }` con `{ pendientes, enviados, omitidos, fallidos, inciertos }` contando `AsistenciaEvento.correoAviso` por `estado`. `pendientes` suma `pendiente` + `enviando`. Sin serie, `serie === dia`. Son solo conteos: nunca sale quién ni el contenido.
- **`Evento.correoCambio` nunca sale** en esta respuesta (ni en la lista ni en la ficha): `serializar` (`admin/controllers/eventos.js:84-107`) no lo incluye (hay tests que lo verifican).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El ID del evento no es válido" }` | `admin/routes/eventos.js:35,65` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:72` (vía `:160`, `buscarEvento`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:leer" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:195-199` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- `personasPorAvisar` sirve para advertir antes de editar/cancelar cuánta gente sería notificada; solo cuenta a quien tiene «Voy a ir» en días aún vivos (aprobados, no cancelados, `fin > ahora`). No incluye terminados.
- `correoPorAvisar` y `correos` (V4b) se muestran junto a `personasPorAvisar`: `correoPorAvisar.aTiempo` avisa si el correo alcanzará antes de que empiece el evento; `correos` es el estado de la cola de correos de esos días. Son aproximados por diseño; no los presentes como una garantía exacta.
- `otrosDias` incluye borradores: úsalo para navegar la serie, no como sinónimo de «publicados». Desde V2c trae `finEstimado`; si es `true`, el día no tiene hora de fin anunciada (mostrar «sin hora de fin», nunca el `fin` estimado; puede arrastrarlo también «Duplicar»).
- La ficha (`data.finEstimado`) y la lista (`data[].finEstimado`) también traen el marcador; los eventos anteriores a V2c salen con `false`.
- La ficha expone `fuente` (solo visible en el panel) y **no** expone `creadoPor`, `actualizadoPor`, `__v` ni `ocultadoPor` (`test/integration/admin-eventos.test.js:787-794`).

---

## [POST] /api/v1/admin/eventos

**Descripción:** Crea un evento. Siempre nace como **borrador** (`revision: "borrador"`, `estado: "programado"`, `version: 0`) con `creadoPor` = admin de la sesión. Responde **201**. Desde V2c `fin` es **opcional**: sin `fin` o con `fin: null` se guarda `fin = inicio + 4 h` con `finEstimado: true` (si se manda una fecha, es el fin real con `finEstimado: false`).
**Archivo de ruta:** `admin/routes/eventos.js:67-72`
**Controlador:** `admin/controllers/eventos.js` — `crearEvento` (`:193-199`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:crear')` → `adminEventosEscrituraLimiter` → `validarFechasYLugar()` (`inicio`, `fin`, `municipio`, `localidadClave`, `punto`) → `validarCampos` → `validarTextosEvento(['titulo','descripcion','lugar','costo','fuente'])` → `crearEvento` (`admin/routes/eventos.js:67-72`).
  - `validarTextosEvento` va **después** de `validarCampos` porque sus errores llevan `code` propio y `validarCampos` no los sabe leer (`test/admin-eventos-rutas.test.js:175-192`).
- Permiso: `eventos:crear`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `titulo` | string | Sí | `trim()`; regex Unicode `TEXTO_PERMITIDO_REGEX` (`/^[\p{L}\p{N}\p{P}\p{S}\p{M}\p{Z}\t\n\r\u200D\uFE0F\uFE0E]*$/u`); no vacío ("El título no puede ir en blanco."); `min 3` / `max 80` unidades UTF-16; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`) (`admin/helpers/cuerpo-evento.js:15-36`; `models/Evento.js:27-34`) |
| body | `descripcion` | string | No | igual que `titulo` pero **multilínea** (`\r\n`/`\r` → `\n`, `admin/helpers/cuerpo-evento.js:59`), `max 1500`, sin mínimo; enlaces solo Google Maps (`URL_NOT_ALLOWED`) |
| body | `inicio` | string ISO 8601 **con zona horaria** | Sí | `isString().bail().isISO8601({ strict: true, strictSeparator: true }).bail().matches(/T.*(Z|[+-]\d{2}:\d{2})$/)`; mensaje `"El inicio debe ser una fecha y hora con zona horaria (por ejemplo 2027-02-06T11:00:00-06:00)"` (`admin/helpers/cuerpo-evento.js:12-13,75-78`). Rechaza fecha sin zona, fecha irreal (`2027-02-30`), número, arreglo, `null` (`test/integration/admin-eventos.test.js:157-171`) |
| body | `fin` | string ISO 8601 con zona horaria, o `null`, u omitido | **No** (V2c) | `body('fin', mensaje('fin')).optional({ values: 'null' })` + `isString().bail().isISO8601({ strict: true, strictSeparator: true }).bail().matches(/T.*(Z|[+-]\d{2}:\d{2})$/)` (`admin/helpers/cuerpo-evento.js:75-83`); mensaje `"El fin debe ser una fecha y hora con zona horaria (por ejemplo 2027-02-06T11:00:00-06:00)"` (`:79`). **Ausente u omitido, o `null`** → `datosDeEvento` marca `finEstimado: true` y `ajustarFin` calcula `fin = inicio + 4 h` (`admin/helpers/cuerpo-evento.js:97-100`; `models/Evento.js:173-175`). **Una fecha** → fin real y `finEstimado: false`; además el modelo exige `fin > inicio` y duración ≤ 24 h (`models/Evento.js:179-183`). `""`, un número/arreglo/objeto o una fecha sin zona → `422 VALIDATION_FAILED` en `field: "fin"` (`code: "field"`; test `test/integration/admin-eventos.test.js:914-921`). `finEstimado` enviado en el body **se ignora** |
| body | `municipio` | MongoId (string) | Sí | `isString().bail().isMongoId()`; mensaje `"El municipio debe ser un ID válido"` (`admin/helpers/cuerpo-evento.js:84`). Debe existir en `Municipio` (`MUNICIPIO_NO_EXISTE`, `admin/helpers/lugar-evento.js:16-17`) |
| body | `localidadClave` | string | Sí | `isString().bail().matches(/^\d{4}$/)`; mensaje `"La localidad debe ser una clave INEGI de 4 dígitos"` (`admin/helpers/cuerpo-evento.js:85`). Debe pertenecer al municipio (`LOCALIDAD_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:18-20`) |
| body | `lugar` | string | Sí | `trim()`; regex Unicode; no vacío; `min 2` / `max 100`; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`) |
| body | `punto` | arreglo `[lng, lat]` o `null` | No | `optional().custom(esPunto)`: `null` o arreglo de 2 números finitos con `|lng| ≤ 180`, `|lat| ≤ 90`; mensaje `"El punto debe ser [longitud, latitud] o null"` (`admin/helpers/cuerpo-evento.js:68-69,86`). Si viene, debe estar **dentro** del polígono del municipio (`PUNTO_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:21-26`) |
| body | `costo` | string | No | `trim()`; regex Unicode; `max 60`; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`). Ausente/`null` guarda `''` (`test/integration/admin-eventos.test.js:188-190`) |
| body | `fuente` | string | No (obligatoria para publicar) | `trim()`; `matches(TEXTO_PERMITIDO_REGEX)` ("La fuente contiene caracteres no permitidos."); `length ≤ 300` ("La fuente no puede exceder 300 caracteres."); **una línea** (`TEXTO_UNA_LINEA`); **admite enlaces de cualquier sitio** (no pasa por `crearValidadorTexto`, `admin/helpers/cuerpo-evento.js:27-31`). Ausente/`null` guarda `''` |

- **Campos ignorados en el alta:** `aviso`, `revision`, `estado`, `version`, `serie`, `publicador`, `cartel`, `creadoPor` y **`finEstimado`** enviados en el body no se usan (`datosDeEvento`, `admin/helpers/cuerpo-evento.js:91-105`; `crearEvento`, `admin/controllers/eventos.js:194`; verificado en `test/integration/admin-eventos.test.js:130-143,546-550,914-921`). El marcador solo lo decide `fin`: con `fin` fecha → `false`; sin `fin`/`null` → `true`.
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

Para crear un evento **sin hora de fin** (V2c), omitir `fin` o enviar `"fin": null`; el ejemplo de respuesta de abajo muestra el caso con fin real (`finEstimado: false`); con fin estimado, `fin` sería `inicio + 4 h` y `finEstimado: true`.

### Ejemplo de response — éxito
- Código de estado: **201** (`admin/controllers/eventos.js:198`; `responder(res, { status: 201, msg: 'Evento creado como borrador', data })`)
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
    "finEstimado": false,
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

`msg` es literal `"Evento creado como borrador"` (`admin/controllers/eventos.js:198`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` `field: inicio`/`fin`/`municipio`/`localidadClave`/`punto`, `code: "field"`, mensajes en español de la tabla. `fin` opcional/null (V2c): `fin: ""`, tipo inválido o fecha sin zona → `field: "fin"`, `code: "field"` | `admin/helpers/cuerpo-evento.js:72-88` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` `code: TEXTO_UNA_LINEA` (campo de una línea con salto) / `URL_NOT_ALLOWED` (enlace no Google Maps en `titulo`/`descripcion`/`lugar`/`costo`) / `field` (longitud, vacío, caracteres) / `invalid` (`Debe ser texto`) | `admin/routes/eventos.js:71` → `admin/helpers/cuerpo-evento.js:49-66` → `middlewares/validar-texto.js:85-102` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "fin", code: "invalid", message: "El fin debe ser posterior al inicio" }` o `"El evento no puede durar más de 24 horas"` | `models/Evento.js:181-182` → `admin/controllers/eventos.js:195` → `:62-65` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El municipio indicado no existe" (`field: municipio`, `code: MUNICIPIO_NO_EXISTE`) | `admin/helpers/lugar-evento.js:7,17` (vía `admin/controllers/eventos.js:196`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La localidad no pertenece al municipio seleccionado" (`field: localidadClave`, `code: LOCALIDAD_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:7,19` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El punto está fuera del municipio seleccionado" (`field: punto`, `code: PUNTO_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:7,26` |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:crear" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado (BD/Cloudinary) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`, `Cookie: adminAccessToken=…`, `credentials: 'include'`; el `Origin` debe estar en la allow-list (CSRF).
- El evento creado **no se publica** en este paso: llamar a `POST /:id/publicar` después. Sin `fuente` el borrador se crea igual (`fuente: ''`) pero no se podrá publicar (`FUENTE_REQUIRED`).
- **Sin hora de fin (V2c):** para crear un evento que solo anuncia a qué hora empieza, **omitir `fin` o mandar `null`** (no `""`: da 422). La respuesta 201 trae `fin` (calculado, `inicio + 4 h`) y `finEstimado: true`. Mostrar «sin hora de fin», nunca la hora calculada, y advertir en el formulario que a las 4 h el evento se da por terminado (sale de la lista de la app y ya no se edita ni se cancela; si dura más, como una feria, hay que escribir `fin`). `finEstimado` en el body se ignora: el marcador lo decide `fin`.
- Si la UI muestra el error de `fin` como "fecha inválida", distinguir: los errores de validación de formato salen en `errors[]` con `field: "fin"` y `code: "field"` (`admin/routes/eventos.js:74-80`; validador en `admin/helpers/cuerpo-evento.js:75-83`), los de duración llegan del modelo con `code: "invalid"` (`"El fin debe ser posterior al inicio"`, `"El evento no puede durar más de 24 horas"`). Un `fin: ""` es error de formato en `field: "fin"` (no equivale a «sin fin»; hay que omitirlo o mandar `null`).
- `inicio` (y `fin` si se manda) deben enviarse **con zona horaria** (p. ej. `-06:00`): sin ella el backend rechaza con 422 para evitar que el servidor asuma UTC.
- Los textos de una línea (`titulo`, `lugar`, `costo`, `fuente`) rechazan saltos de línea (`TEXTO_UNA_LINEA`); `descripcion` sí es multilínea.
- `fuente` es el único campo que admite URLs arbitrarias (Facebook, página municipal): solo se ve en el panel. En el resto de textos solo se permiten enlaces de Google Maps.
- El `punto` debe estar dentro del municipio; para cambiar de municipio sin punto, enviar `punto: null` en la edición.

---

## [PUT] /api/v1/admin/eventos/:id

**Descripción:** Edición **parcial** de un evento. Solo cambia los campos enviados. En un evento `aprobado`, cambiar `inicio`, `fin`, `lugar`, `punto`, `municipio` o `localidadClave` exige `aviso`; cuando lo exige, marca el evento como `modificado`, sube `version` y guarda el `aviso`. **V2c:** `fin` es opcional/`null` (sin él o con `null` el evento pasa a fin estimado `inicio + 4 h`, con `finEstimado: true`; una fecha lo deja real); **anunciar por primera vez una hora real en un evento publicado con fin estimado NO exige `aviso`** (no sale en `cambiosPorAvisar` ni sube `version`); cambiar una hora real o volver a quitarla sí exige `aviso`. Un borrador se edita sin aviso. La respuesta 200 informa `cambiosPorAvisar` y, desde V4b, `avisoPorCorreo` (si el cambio es de última hora y manda correo además del aviso in-app).
**Archivo de ruta:** `admin/routes/eventos.js:74-80`
**Controlador:** `admin/controllers/eventos.js` — `actualizarEvento` (`:202-248`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarFechasYLugar({ parcial: true })` (`inicio`, `fin`, `municipio`, `localidadClave`, `punto` opcionales) → `validarCampos` → `validarTextosEvento(['titulo','descripcion','lugar','costo','fuente','aviso'], { parcial: true })` → `actualizarEvento` (`admin/routes/eventos.js:74-80`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El ID del evento no es válido').isMongoId()` (`admin/routes/eventos.js:35`) |
| body | `titulo` | string | No | Igual que en el alta (`3-80`, una línea, regex Unicode, sin URLs ajenas). No se puede vaciar: `''` → "El título no puede ir en blanco." (`admin/helpers/cuerpo-evento.js:15-16,32`) |
| body | `descripcion` | string | No | Igual que en el alta (`≤1500`, multilínea); `''` o `null` la vacían (`admin/helpers/cuerpo-evento.js:59,93-94`) |
| body | `inicio` | string ISO 8601 con zona horaria | No | Mismo validador que el alta (`parcial: true` ⇒ `.optional()`, `admin/helpers/cuerpo-evento.js:74-78`). El modelo exige `fin > inicio` y duración ≤ 24 h (`models/Evento.js:179-183`, `test/integration/admin-eventos.test.js:564-573`). Si el evento tiene `finEstimado: true`, cambiar `inicio` **recorre el `fin` estimado solo** (`evento.ajustarFin()`, `admin/controllers/eventos.js:211`; `models/Evento.js:173-175`); si tiene fin real, `fin` no se mueve (test `test/integration/admin-eventos.test.js:1014-1023`) |
| body | `fin` | string ISO 8601 con zona horaria, `null`, u omitido | No | Mismo validador que el alta (opcional también aquí; `null` aceptado: `body('fin').optional({ values: 'null' })`, `admin/helpers/cuerpo-evento.js:83`). Regla V2c (`admin/helpers/cuerpo-evento.js:97-100`): **una fecha** → fin real, `finEstimado: false`; **`null`** → fin estimado, `finEstimado: true`, `fin = inicio + 4 h`; **omitido** → no cambia nada (si ya era estimado, `ajustarFin` lo recorre con el `inicio` vigente o nuevo). `finEstimado` enviado en el body **se ignora** (ni se pone ni se quita; test `test/integration/admin-eventos.test.js:994-1002`). `""` o fecha sin zona/inválida → `422 VALIDATION_FAILED` en `field: "fin"` (`code: "field"`). El modelo valida `fin > inicio` y duración ≤ 24 h (`models/Evento.js:179-183`); poner un `fin` explícito inválido a un estimado → 422 en `fin` y no toca la BD (test `:1006-1012`) |
| body | `municipio` | MongoId | No | `isMongoId()`; si se envía, debe existir (`MUNICIPIO_NO_EXISTE`) y la localidad/punto vigentes deben seguir siendo válidos (`admin/controllers/eventos.js:240`; `test/integration/admin-eventos.test.js:273-276`) |
| body | `localidadClave` | string `^\d{4}$` | No | Debe pertenecer al municipio vigente (`LOCALIDAD_FUERA_DEL_MUNICIPIO`) |
| body | `lugar` | string | No | Igual que el alta (`2-100`, una línea, sin URLs ajenas); no se puede vaciar |
| body | `punto` | `[lng, lat]` o `null` | No | `optional().custom(esPunto)`; `null` lo quita (`datosDeEvento` lo traduce a `undefined`, `admin/helpers/cuerpo-evento.js:101-103`); si viene, debe estar dentro del municipio (el vigente o el nuevo) |
| body | `costo` | string | No | Igual que el alta (`≤60`, una línea); `''` o `null` lo vacían |
| body | `fuente` | string | No | Igual que el alta (`≤300`, una línea, cualquier enlace). En un aprobado no puede quedar vacía: `''` → error de modelo en `fuente` (`"La fuente es obligatoria para publicar"`, `models/Evento.js:184-186`; `test/integration/admin-eventos.test.js:265-267`) |
| body | `aviso` | string | Condicional | Mismo validador de texto que el alta: `5-200`, una línea, sin URLs ajenas, `trim` (`admin/helpers/cuerpo-evento.js:20,32-35`). **Obligatorio** solo si en un evento `aprobado` hay un cambio importante **que no sea «pasar de fin estimado a una hora real»**: cambiar `inicio`, `lugar`, `punto`, `municipio`, `localidadClave`, cambiar `fin` real o quitar un fin real exigen `aviso`; anunciar por primera vez una hora real sobre un fin estimado **no** (V2c, `admin/controllers/eventos.js:213-215,220-222`). Si no hay cambios importantes, el controlador lo **ignora** (`:220-236`), pero el validador de texto corre igual cuando viene presente (`admin/helpers/cuerpo-evento.js:52-60`) |

- **Campos ignorados:** `revision`, `estado`, `version`, `serie`, `publicador`, `cartel`, `creadoPor` y **`finEstimado`** no se tocan desde el body (`datosDeEvento`, `admin/helpers/cuerpo-evento.js:91-105`). El marcador solo cambia según `fin` (fecha → `false`; `null` → `true`; omitido → igual).
- **Sin cuerpo** (`PUT` sin body/vacío): `req.body ??= {}` en `validarTextosEvento` (`admin/helpers/cuerpo-evento.js:51`) → responde `200` sin cambios (`test/integration/admin-eventos.test.js:290-293`).

**Reglas de negocio de la edición** (`admin/controllers/eventos.js:203-248`):
1. Si el evento `estado === 'cancelado'` → `409 EVENTO_CANCELADO` (`exigirEditable`, `:78`).
2. Si está `aprobado` y `fin <= ahora` → `409 EVENTO_TERMINADO` (`:79`). Un **borrador** con fecha pasada **sí** se edita (`test/integration/admin-eventos.test.js:278-288`).
3. Se aplica `evento.set(datosDeEvento(req.body))` y luego `evento.ajustarFin()` (`:210-211`): si quedó `finEstimado`, el `fin` se recalcula como `inicio + 4 h`.
4. Se compara la «foto» de los 6 campos importantes antes/después (`CAMPOS_IMPORTANTES`, `:37`; `fotoDe`, `:52`); la comparación de `punto` usa `coordinates.join(',')` o `''` (`:48`); la de `fin` usa `valorComparable.fin = (e) => (e.finEstimado ? null : e.fin.getTime())` (`:43-45`), así que un fin estimado vale `null`. `cambios = CAMPOS_IMPORTANTES.filter((c) => antes[c] !== despues[c] && !(c === 'fin' && antes.fin === null))` (`:213-214`): **pasar de fin estimado (`null`) a una hora real no cuenta como cambio**. Cambiar una hora real por otra, o quitar una hora real (pasa a `null`), **sí**. `porAvisar = evento.revision === 'aprobado' ? cambios : []` (`:215`).
5. Validaciones de la edición:
   - si `porAvisar.length > 0` y no viene `aviso` (ausente o cadena vacía) → `422` con `field: "aviso"`, `code: "AVISO_REQUIRED"`, `"Explica qué cambió: se avisará a quienes van a ir"` (`:220-222`);
   - **para todo cambio en un evento `aprobado` (aunque `porAvisar` esté vacío)**, si el evento quedó terminado (`fin <= ahora`, posible con un `fin` real en el pasado o con un `inicio` movido que deje el fin estimado en el pasado) → `422` con `field: "fin"`, `code: "FECHA_PASADA"`, `"El fin debe ser una fecha futura"` (`:223-226`; p. ej. mover un aprobado a fechas pasadas, `test/integration/admin-eventos.test.js:268-270`; `fin` real que lo deja terminado, `:944-951`);
   - si hay `porAvisar.length > 0`: `estado = 'modificado'`, `version += 1`, `aviso = req.body.aviso` y, si `porCorreo`, `correoCambio` (`:227-236`). Si `porAvisar` está vacío (incluido anunciar la hora real de un estimado), el evento no pasa a `modificado` ni sube `version` (`test/integration/admin-eventos.test.js:931-941,1027-1038`).
6. Solo si el documento quedó modificado se guarda (`:237-242`): `actualizadoPor = req.admin._id`, `validate()`, `comprobarLugar` si cambió alguno de `punto`/`municipio`/`localidadClave` (`CAMPOS_LUGAR`, `:41`), `save()`. Reenviar el formulario completo igual no cambia nada ni toca `updatedAt` (`test/integration/admin-eventos.test.js:258-263`).
7. Concurrencia: `save()` con `optimisticConcurrency`; si otra petición guardó antes → `VersionError` → `409 EVENTO_DESACTUALIZADO` (`admin/controllers/eventos.js:61`; `test/integration/admin-eventos.test.js:295-311`).
8. Cambiar `titulo`, `descripcion`, `costo` o `fuente` **no** exige aviso ni sube `version` (`test/integration/admin-eventos.test.js:230-235,598-606`).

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
- Cuerpo (`admin/controllers/eventos.js:243-246`): evento serializado + `cambiosPorAvisar` (arreglo con los campos importantes efectivamente modificados, en el orden de `CAMPOS_IMPORTANTES`: `inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`; `[]` si no hubo cambios importantes o el evento no estaba aprobado) + `avisoPorCorreo` (V4b):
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
    "finEstimado": false,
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
    "cambiosPorAvisar": ["inicio", "fin", "lugar"],
    "avisoPorCorreo": true
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

`msg` es literal `"Evento actualizado"` (`admin/controllers/eventos.js:244`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"`, `"El ID del evento no es válido"` | `admin/routes/eventos.js:35,76` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` de `inicio`/`fin`/`municipio`/`localidadClave`/`punto` (`code: "field"`; `fin: ""`, tipo inválido o fecha sin zona → `field: "fin"`) y de texto/aviso (`TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `field`, `invalid`) | `admin/helpers/cuerpo-evento.js:49-66,72-88`; `middlewares/validar-campos.js:28`; `middlewares/validar-texto.js:85-102` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Explica qué cambió: se avisará a quienes van a ir"; `errors[0] = { field: "aviso", code: "AVISO_REQUIRED", message }` | `admin/controllers/eventos.js:220-222` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El fin debe ser una fecha futura"; `field: "fin"`, `code: "FECHA_PASADA"` (aplica a **todo** cambio de un evento publicado que lo deje terminado, con o sin `aviso`; V2c) | `admin/controllers/eventos.js:224-225` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; errores de modelo (`code: "invalid"`): `fin` (`"El fin debe ser posterior al inicio"`, `"El evento no puede durar más de 24 horas"`), `fuente` (`"La fuente es obligatoria para publicar"`), `aviso` (`"El aviso es obligatorio si el evento cambia o se cancela"`), `titulo`/`lugar` (longitud) | `models/Evento.js:78-79,107-108,177-190` → `admin/controllers/eventos.js:239` → `:62-65` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El municipio indicado no existe" / "La localidad no pertenece al municipio seleccionado" / "El punto está fuera del municipio seleccionado" (`MUNICIPIO_NO_EXISTE`, `LOCALIDAD_FUERA_DEL_MUNICIPIO`, `PUNTO_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:7,17,19,26` (vía `admin/controllers/eventos.js:240`) |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:72` (vía `buscarEvento`, `:203`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:78` (`exigirEditable`, vía `:204`; clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `admin/controllers/eventos.js:79` (clase `:215-219`) |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `admin/controllers/eventos.js:61` (`VersionError` en `save`, `:241`; clase `:229-233`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Para el `409 EVENTO_DESACTUALIZADO`: recargar con `GET /:id` y pedir al admin repetir la edición (el `detail` lo indica). No reintentar a ciegas.
- La comparación de `inicio`/`fin` es por `getTime()`: reenviar la misma fecha en otro formato ISO equivalente no cuenta como cambio (`admin/controllers/eventos.js:43,45`).
- `cambiosPorAvisar` es útil para mostrar un resumen de lo que se avisará a quienes van a ir. En V4 (implementado): cuando no está vacío, tras enviar la respuesta se llama a `trasResponder('cambio de evento', () => avisarCambios({ ids: [evento._id] }))` (`admin/controllers/eventos.js:247`), que manda `evento_cambio` (in-app + push, no silenciable) a quienes tocaron «Voy a ir» y tienen `versionAvisada < version` (`helpers/avisos-eventos.js:210-246`). El cron de 5 minutos (`jobs/avisos-eventos.js:7`) completa lo que falte. La respuesta HTTP no espera al envío; un fallo del aviso no cambia el `200`.
- **`avisoPorCorreo` (V4b)**: `true` si el cambio avisado incluye alguno de `inicio`/`lugar`/`punto`/`municipio`/`localidadClave` (**no** solo `fin`) y `Math.min(previo.inicio, nuevo inicio) − ahora < 24 h` (`CAMPOS_CORREO`, `ULTIMA_HORA_MS`, `admin/controllers/eventos.js:39-40,217-218`). Cuando es `true`, `PUT` guarda `Evento.correoCambio` (`{ version, limite, antes: { inicio, lugar, municipio, localidadClave } }`, `models/Evento.js:49-62,158`, interno que **nunca sale en la API**). El correo no se manda en este endpoint: se **encola** en `AsistenciaEvento.correoAviso` al terminar el aviso in-app (`helpers/avisos-eventos.js:134-149`) y lo envía el cron cada 5 min (`jobs/avisos-eventos.js:10`; 10 por corrida, 40/h desde `info`, `incierto` no se reenvía). Con `avisoPorCorreo: false`, un cambio que no cumple la regla (p. ej. solo `fin` o con más de 24 h) no manda correo aunque sí mande `evento_cambio` in-app + push. No se puede cancelar el correo desde el panel hasta quitar «Voy a ir» (no mira `correo.sistema`).
- Si se cambia `municipio` sin enviar `punto: null` o un punto nuevo, el `punto` anterior se conserva y se valida contra el municipio nuevo → `PUNTO_FUERA_DEL_MUNICIPIO` (`test/integration/admin-eventos.test.js:273-276`). Enviar `punto: null` para quitarlo; en un borrador se acepta sin aviso (`:626-632`).
- `aviso` solo se tiene en cuenta cuando hay cambio importante en un aprobado; en otro caso se ignora aunque sea inválido… **Ojo:** el validador de texto corre siempre que `aviso` venga presente (`validarTextosEvento`, `admin/helpers/cuerpo-evento.js:52-60`), así que un `aviso` con longitud/URL inválida igual da 422 aunque no haya cambios importantes. Enviar `aviso` solo cuando se requiere.
- Tras editar un aprobado con aviso, `estado` queda en `modificado` (incluso si antes ya estaba `modificado`); futuras ediciones con aviso vuelven a incrementar `version`.
- **Sin hora de fin (V2c):** mandar `fin: null` (o quitar un fin real) deja el evento con `fin` estimado (`inicio + 4 h`, `finEstimado: true` en la respuesta); mandar una fecha en `fin` lo deja con hora real (`finEstimado: false`); no mandar `fin` no cambia el marcador. `finEstimado` en el cuerpo se ignora. En un **publicado con fin estimado**, anunciar por primera vez la hora real **no exige `aviso`** y devuelve `cambiosPorAvisar: []` (no pasa a `modificado`, no sube `version`, no dispara `evento_cambio` ni `avisoPorCorreo`); en cambio, **cambiar** esa hora real o **quitarla** sí exige `aviso`. Si el `PUT` deja el evento publicado terminado (`fin <= ahora`), aunque no haya aviso, responde `422 FECHA_PASADA` en `field: "fin"`. Cambiar el `inicio` de un estimado recorre el `fin` solo; en el formulario de edición, si el evento es estimado, dejar el campo `fin` vacío y advertir que a las 4 h se da por terminado (spec panel §3.3).

---

## [POST] /api/v1/admin/eventos/:id/publicar

**Descripción:** Publica (aprueba) un borrador: pasa `revision` de `borrador` a `aprobado`. Exige `fuente` y que el `fin` sea futuro (en un evento con fin estimado, el `fin` calculado `inicio + 4 h` debe ser futuro: si a las 4 h ya terminó, no se publica). **Idempotente**: repetirlo sobre un evento ya `aprobado` no cambia nada. Sin body.
**Archivo de ruta:** `admin/routes/eventos.js:82`
**Controlador:** `admin/controllers/eventos.js` — `publicarEvento` (`:251-262`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `publicarEvento` (`admin/routes/eventos.js:82`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; mensaje `"El ID del evento no es válido"` (`admin/routes/eventos.js:35`) |

Sin body (se ignora cualquier campo).

### Ejemplo de request
```http
POST /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1/publicar
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:261`):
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
    "finEstimado": false,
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

`msg` es literal `"Evento publicado"` (`admin/controllers/eventos.js:261`). Repetido sobre un aprobado: `200` con el mismo `data`, sin tocar `updatedAt` ni `version` (`test/integration/admin-eventos.test.js:203-210`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:35,82` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:72` (vía `:252`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:78` (vía `exigirEditable`, `:253`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" (aprobado con `fin <= ahora`) | `admin/controllers/eventos.js:79` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La fuente es obligatoria para publicar"; `errors[0] = { field: "fuente", code: "FUENTE_REQUIRED", message }` | `admin/controllers/eventos.js:255` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "No se puede publicar un evento que ya terminó"; `errors[0] = { field: "fin", code: "FECHA_PASADA", message }` | `admin/controllers/eventos.js:256` |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." (`VersionError` en `save`) | `admin/controllers/eventos.js:61` (vía `:259`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- No cambia `estado` (`programado` se conserva) ni `version`; solo `revision: "aprobado"` y `actualizadoPor` (`admin/controllers/eventos.js:257-259`).
- Un evento `aprobado` que ya terminó responde `409 EVENTO_TERMINADO` incluso al repetir publicar (lo corta `exigirEditable` antes de la idempotencia).
- La respuesta trae `finEstimado` (V2c), igual que el resto de respuestas con evento; un evento sin hora de fin se publica con normalidad mientras su `fin` calculado sea futuro.
- Para publicar en lote los días de una serie: duplicar una vez (crea borradores en la misma `serie`) y llamar a publicar por cada día; cada respuesta es un evento independiente.

---

## [PUT] /api/v1/admin/eventos/:id/cartel

**Descripción:** Sube (o reemplaza) el cartel del evento: `multipart/form-data` con el archivo en el campo `img`. Lo sube a Cloudinary (carpeta `carteles-eventos`) y guarda el `public_id` en `cartel`. El cartel anterior se borra de Cloudinary **solo si ningún otro evento lo usa** (los días duplicados comparten `public_id`). No exige `aviso` ni sube `version`.
**Archivo de ruta:** `admin/routes/eventos.js:84-92`
**Controlador:** `admin/controllers/eventos.js` — `actualizarCartel` (`:271-296`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `upload.single('img')` (multer en memoria, `helpers/multer.js`) → `validarImagenesMulter` (manejador de error de multer) → `rechazarArchivo` (normaliza a `BadRequestError`) → `validarCampoImg` → `actualizarCartel` (`admin/routes/eventos.js:84-92`).
  - Orden verificado: `validarCampos` va **antes** de multer; los manejadores del archivo van **antes** del controlador (`test/admin-eventos-rutas.test.js:140-149`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:35`) |
| multipart (`form-data`) | `img` | archivo | Sí | Un solo archivo (`upload.single('img')`); extensión permitida `.jpg`, `.jpeg`, `.png`, `.webp` (`helpers/multer.js:17-23`); MIME permitido `image/jpeg`, `image/png`, `image/webp` (`:25-28`); tamaño máx. **8 MB** en memoria (`:7-13`). Ausente → `404 NOT_FOUND` "No hay ninguna imagen para subir" (`middlewares/validar-imagen-posteo.js:16-22`) |

- Errores de multer mapeados a `400 BAD_REQUEST` (`middlewares/validar-imagen-posteo.js:5-14,25-32`):
  - `LIMIT_FILE_SIZE` → `"La imagen excede el tamaño máximo permitido (8 MB)"`
  - `LIMIT_UNEXPECTED_FILE` → `"Campo de archivo no esperado: \"img\""` (campo distinto de `img`)
  - `LIMIT_PART_COUNT`, `LIMIT_FILE_COUNT`, `LIMIT_FIELD_KEY`, `LIMIT_FIELD_VALUE`, `LIMIT_FIELD_COUNT`, `MISSING_FIELD_NAME` → mensajes propios (`:5-14`).
- Errores del `fileFilter` (extensión o MIME) llegan como `Error` simple y `rechazarArchivo` los convierte a `400 BAD_REQUEST` con `detail` = mensaje del filtro (`admin/routes/eventos.js:42`): `"Extensiones permitidas: .jpg, .jpeg, .png, .webp"` o `"Tipo de archivo no permitido"`.

**Comportamiento del controlador** (`admin/controllers/eventos.js:271-296`):
1. `buscarEvento` (`:266`) → `404 NOT_FOUND` si no existe; `exigirEditable` (`:267`) → `409 EVENTO_CANCELADO` / `EVENTO_TERMINADO`. Esto ocurre **antes** de llamar a Cloudinary (el archivo ya fue recibido en memoria por multer).
2. `subirArchivo(req.file.buffer, 'carteles-eventos', evento._id)` (`:271`; `helpers/subir-archivo.js:13-50`) → sube a `${FOLDER_PRINCIPAL_IMAGENES}/carteles-eventos/<idEvento>/<uuid>` con `resource_type: 'image'`, sin transformaciones. Si Cloudinary responde con `http_code === 400` → `400 BAD_REQUEST` `"El archivo no es una imagen válida"` (`:273`); otro error sube como `500`. El buffer se libera en `finally` (`:275-276`).
3. Guarda `evento.cartel = subida.public_id` y `actualizadoPor`, con `save()` (`:278-282`). Si el `save()` falla (p. ej. validación del modelo), borra el cartel recién subido (`trasResponder`, `:284`) y propaga el error (el anterior se conserva; `test/integration/admin-eventos.test.js:720-733`).
4. Responde `200` con `msg: "Cartel actualizado"` y luego borra el cartel anterior si ningún evento lo referencia (`limpiarCartel`, `:257-261`; llamado en `trasResponder` tras responder, `:288`).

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
- Cuerpo (`admin/controllers/eventos.js:294`):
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
    "finEstimado": false,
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
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:35,86` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "No hay ninguna imagen para subir" (falta `req.file`) | `middlewares/validar-imagen-posteo.js:19` (vía `admin/routes/eventos.js:91`) |
| 400 | `BAD_REQUEST` | Bad Request | `"La imagen excede el tamaño máximo permitido (8 MB)"` / `"Campo de archivo no esperado: \"img\""` / etc. (`LIMIT_FILE_SIZE` u otro código de multer mapeado) | `middlewares/validar-imagen-posteo.js:26-27` |
| 400 | `BAD_REQUEST` | Bad Request | `"Extensiones permitidas: .jpg, .jpeg, .png, .webp"` o `"Tipo de archivo no permitido"` (del `fileFilter`) | `helpers/multer.js:22,27` → `rechazarArchivo` `admin/routes/eventos.js:42` |
| 400 | `BAD_REQUEST` | Bad Request | "El archivo no es una imagen válida" (Cloudinary respondió `http_code: 400`) | `admin/controllers/eventos.js:280` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:72` (vía `:273`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:78` (vía `:274`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `admin/controllers/eventos.js:79` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `code: "invalid"`; p. ej. `field: "fuente"` `"La fuente es obligatoria para publicar"` (si el documento quedó inválido en BD) | `admin/controllers/eventos.js:62-65` (en `save`, `:289`; test `:720-733`) |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `admin/controllers/eventos.js:61` (en `save`, `:289`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado de Cloudinary (p. ej. `http_code: 500`) o BD | `admin/controllers/eventos.js:279-281` → `middlewares/error-handler.js:115-125` (test `:713-718`) |

### Notas para el Frontend
- Enviar `multipart/form-data` con el campo exactamente `img`; **no** fijar manualmente `Content-Type` con boundary (que lo ponga el navegador). `credentials: 'include'`.
- El `public_id` del cartel comparte `folder` con el `id` del evento (`carteles-eventos/<idEvento>/…`); para pintarlo, construir la URL de entrega desde el `public_id` como en posteos/usuarios.
- Reemplazar el cartel en un día de una serie **no** cambia los demás días aunque compartan `public_id` hasta el siguiente duplicado; borrar una copia no destruye el cartel compartido hasta borrar la última (`test/integration/admin-eventos.test.js:735-747`).
- El borrado del cartel anterior y del cartel recién subido (en caso de fallo del `save`) corre en `trasResponder`, después de responder: no depende de la respuesta HTTP.
- Un `400` por extension/MIME trae `detail` textual; para distinguir el motivo, leer `detail` (no hay `code` específico más allá de `BAD_REQUEST`).
- El cartel no exige `aviso` ni sube `version` (no cuenta como cambio importante para la app).

---

## [POST] /api/v1/admin/eventos/:id/duplicar

**Descripción:** Duplica un evento en una o más fechas (`YYYY-MM-DD`), creando **borradores** a la misma hora de Tlaxcala y en la misma `serie`. Las fechas ya ocupadas por la serie (incluidos días cancelados) se omiten. Todo ocurre en una transacción; si alguna fecha ya pasó no se crea ninguna. Desde V2c cada borrador copia `finEstimado`: si el origen no tiene hora de fin, el `fin` de cada copia se recalcula como su `inicio + 4 h`.
**Archivo de ruta:** `admin/routes/eventos.js:94-100`
**Controlador:** `admin/controllers/eventos.js` — `duplicarEvento` (`:305-357`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:crear')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `body('fechas').custom(...)` → `validarCampos` → `duplicarEvento` (`admin/routes/eventos.js:94-100`).
- Permiso: `eventos:crear` (el mismo que crear).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:35`) |
| body | `fechas` | arreglo de strings `YYYY-MM-DD` | Sí | `custom`: `Array.isArray(v)` y `v.length` entre 1 y 31 (`MAX_FECHAS`, `admin/routes/eventos.js:31,97-98`) y cada elemento `esFecha` (`:38-39`: regex `^\d{4}-\d{2}-\d{2}$`, `Date.parse` válido y `new Date(f).toISOString().slice(0,10) === f`, rechaza `2027-02-30`); mensaje `"fechas debe ser una lista de 1 a 31 días con formato YYYY-MM-DD"` (`:97`). Los duplicados se deduplican y ordenan en el controlador (`:306`) |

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
- Código de estado: **201** si `creados.length > 0`; **200** si no se creó ninguno (`admin/controllers/eventos.js:353-357`).
- `msg`: `${creados.length} borrador creado` (singular) o `${creados.length} borradores creados` (también `"0 borradores creados"` si todas las fechas estaban ocupadas) (`:346`).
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
        "finEstimado": false,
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

**Comportamiento exacto** (`admin/controllers/eventos.js:305-357`):
- `fechas` se deduplica y ordena (`[...new Set(req.body.fechas)].sort()`, `:306`).
- Transacción (`mongoose.connection.transaction`, `:313`):
  - `:id` inexistente → `404 NOT_FOUND` "Evento no encontrado" (`:315`).
  - `dias` = todos los eventos de la `serie` del origen, o solo `[origen]` si no tiene (`:317-319`); `ocupadas` = conjunto de días de Tlaxcala (`diaTlaxcala(d.inicio)`, `helpers/fecha-tlaxcala.js:7`) de esos días (`:320`). `omitidas` = fechas pedidas que ya están ocupadas; `nuevas` = el resto (`:321-323`). Si no hay nuevas, termina sin escribir nada (`:324`) y responde `200` con `creados: []`.
  - **Serie:** si el origen no tiene `serie`, se le crea un `ObjectId` y se guarda (`:330-331`); si ya tiene, se incrementa `__v` del **primer día de la serie** (`sort({ _id: 1 })`) con `timestamps: false` y sin tocar `version` (`:326-328`). Así, peticiones simultáneas a la misma serie chocan en ese documento y la segunda se repite viendo ya las fechas creadas (`:310-313`; `test/integration/admin-eventos.test.js:348-364,797-827`).
  - **Copia:** mismos `titulo`, `descripcion`, `municipio`, `localidadClave`, `lugar`, `punto`, `costo`, `cartel`, `fuente`, `publicador` y **`finEstimado`** (`CAMPOS_DUPLICADOS`, `:299-302`); `inicio`/`fin` desplazados por días completos de 24 h (`DIA_MS`, Tlaxcala es UTC-6 fijo ⇒ conserva la hora; `:334-344`); `serie` la del origen; `creadoPor` = admin de la sesión (`:344`). Si el origen es estimado, la copia hereda `finEstimado: true` y `Evento.create` → `pre('validate')` llama a `ajustarFin`: el `fin` de cada borrador se recalcula como `su inicio + 4 h` (`models/Evento.js:173-178`; test `test/integration/admin-eventos.test.js:953-959`). Si es real, conserva el fin no estimado desplazado con la fecha (test `:1040-1044`). **No** copia `aviso`, `estado`, `version`, asistentes ni `actualizadoPor` (nacen `programado`, `null`, `0`, `0`, `null`; test `:652-668,372-377`).
  - Si alguna copia ya terminó (`fin <= ahora`) → `422` con `field: "fechas"`, `code: "FECHA_PASADA"`, `message: "La fecha ${fecha} ya pasó"` (`:346`), lo que aborta la transacción completa (no crea ninguna; test `:379-388`).
  - `Evento.create(copias, { session, ordered: true })` (`:349`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "fechas", code: "field", message: "fechas debe ser una lista de 1 a 31 días con formato YYYY-MM-DD" }` (también `undefined`, `[]`, `'x'`, `['2027-02-30']`, fecha con hora, >31) | `admin/routes/eventos.js:97-99` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El ID del evento no es válido" }` | `admin/routes/eventos.js:35,96` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La fecha <YYYY-MM-DD> ya pasó"`; `errors[0] = { field: "fechas", code: "FECHA_PASADA", message }` (aborta la transacción; no crea ninguno) | `admin/controllers/eventos.js:346` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:315` |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:crear" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | fallo no controlado (BD; requiere replica set para la transacción) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Las fechas son **días de Tlaxcala** (`YYYY-MM-DD`), no ISO con hora: la hora del día se copia del evento origen (`:326-336`).
- Los días `omitidas` son los que ya tienen un evento en la misma serie, **aunque esté cancelado o sea borrador** (`test/integration/admin-eventos.test.js:336-346,639-650`).
- El primer «Duplicar» de un evento sin serie la crea y se la asigna al origen; a partir de ahí todos comparten `serie` y `otrosDias`.
- Si un día de la serie se borra (solo posible si es borrador, `DELETE /:id`), su fecha queda libre de nuevo para duplicar (no hay índice único sobre fecha: la protección es la comprobación dentro de la transacción).
- Es normal recibir `200` con `creados: []` y `omitidas` lleno cuando todas las fechas pedidas ya existen; no es un error.
- Cada borrador se publica por separado con `POST /:id/publicar`. El tope de escritura del limiter (120/15 min) da margen para 31 días.
- **Sin hora de fin (V2c):** si el origen tiene `finEstimado: true`, los borradores creados también lo traen (`true` y `fin = su inicio + 4 h`); si es real, lo conservan no estimado desplazado con la fecha. La respuesta incluye `finEstimado` en cada elemento de `creados` (`serializar`, `admin/controllers/eventos.js:90`).
- Con `NODE_ENV` sin replica set (transacciones no soportadas) la operación fallaría con 500; en producción (Atlas) está soportado.

---

## [POST] /api/v1/admin/eventos/:id/cancelar

**Descripción:** Cancela un evento publicado (o todos los días publicados que faltan de su serie). **No se deshace.** Exige `alcance` (`dia` o `serie`) y `aviso` (motivo). La cancelación se refleja en la app marcando el evento como `cancelado` y guardando el `aviso` para mostrarlo.
**Archivo de ruta:** `admin/routes/eventos.js:102-109`
**Controlador:** `admin/controllers/eventos.js` — `cancelarEvento` (`:360-389`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:cancelar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `body('alcance').isString().bail().isIn(['dia','serie'])` → `body('aviso').isString().bail().trim().notEmpty()` → `validarCampos` → `validarTextosEvento(['aviso'])` → `cancelarEvento` (`admin/routes/eventos.js:102-109`).
- Permiso: `eventos:cancelar` (separado de `eventos:editar`).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:35`) |
| body | `alcance` | string | Sí | `isString().bail().isIn(['dia','serie'])`; mensaje `"alcance debe ser \"dia\" o \"serie\""` (`admin/routes/eventos.js:105`) |
| body | `aviso` | string | Sí | `isString().bail().trim().notEmpty()`; mensaje `"Explica por qué se cancela"` (`:106`) (rechaza ausente, vacío o solo espacios; test `:422-425`). Después `validarTextosEvento(['aviso'])`: `5-200` unidades UTF-16 tras `trim`, regex Unicode, una línea (`TEXTO_UNA_LINEA`), solo enlaces Google Maps (`URL_NOT_ALLOWED`) (`admin/routes/eventos.js:108`; `admin/helpers/cuerpo-evento.js:20,32-35`) |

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
- `msg`: `"Evento cancelado"` si `modifiedCount === 1`; `"<N> eventos cancelados"` si son más (`admin/controllers/eventos.js:385`).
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
      "finEstimado": false,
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

**Comportamiento exacto** (`admin/controllers/eventos.js:360-389`):
1. `buscarEvento` (`:362`) → `404` si no existe.
2. Si `revision !== 'aprobado'` → `409 EVENTO_ESTADO_INVALIDO` con `detail: "Solo se cancela un evento publicado; un borrador se elimina"` (`:363-365`). Un `aprobado` terminado sí pasa este paso.
3. Si `alcance === 'serie'` y el evento no tiene `serie` → `422` `EVENTO_SIN_SERIE` (`field: "alcance"`, `:366-368`).
4. `objetivo` = `{ serie }` o `{ _id }`; `ids` = `Evento.distinct('_id', filtroCancelables(objetivo))`, donde `filtroCancelables` = `revision: 'aprobado'`, `estado != 'cancelado'`, `fin > ahora` (`:119-121,369-370`). Es decir: **solo días publicados, no cancelados y aún no terminados**. Un borrador nunca se cancela; un día terminado no se toca, pero `alcance: 'serie'` desde un día terminado sí cancela los demás días vivos de su serie (`test/integration/admin-eventos.test.js:413-420`).
5. `updateMany` directo sobre esos ids: `$set: { estado: 'cancelado', aviso, actualizadoPor }`, `$inc: { version: 1, __v: 1 }`, `runValidators: true` (`:374-378`). El `$inc` de `__v` hace que una edición concurrente falle con `EVENTO_DESACTUALIZADO` en lugar de pisar la cancelación (`:372-373`).
6. Si `modifiedCount === 0` (`:379-383`): relee `:id`; si `alcance === 'dia'` y el evento ya estaba `cancelado` → `409 EVENTO_CANCELADO`; en otro caso → `409 EVENTO_TERMINADO` (con `detail: "La serie no tiene días por cancelar"` para `serie`; default `"El evento ya terminó"` para `dia`).
7. Responde `200` con `data: { cancelados: ids, evento: serializar(buscarEvento(:id)) }` (`:384-387`). Para `alcance: 'serie'`, `cancelados` son los ids efectivamente cancelados (no incluye el `:id` si estaba terminado o cancelado) y `evento` es el `:id` pedido tal como quedó.

- `aviso` se aplica con `trim` (el validador lo recorta, `middlewares/validar-texto.js:53`; test `:682-689`) a **todos** los días cancelados.
- **Aviso de V4 (implementado):** después de responder, `trasResponder('cancelación de evento', () => avisarCambios({ ids }))` (`admin/controllers/eventos.js:388`) manda `evento_cambio` (in-app + push, **no silenciable**) a quienes tocaron «Voy a ir» en los días cancelados (`helpers/avisos-eventos.js:210-246`), y, **desde V4b, encola además el correo en toda cancelación** (`AsistenciaEvento.correoAviso`, al terminar el aviso in-app; `helpers/avisos-eventos.js:134-149`). La respuesta HTTP no espera al envío; el cron de 5 minutos (`jobs/avisos-eventos.js:7`) completa lo que falte y el de correos (`jobs/avisos-eventos.js:10`) envía la cola (10 por corrida, 40/h desde `info` con `uso: 'aviso'`; `incierto` no se reenvía; `helpers/correos-eventos.js:107-183`). En una cancelación de `alcance: 'serie'`, un solo aviso in-app por persona agrupado por `(serie, aviso)` con el enlace al día más próximo (`claveDeGrupo`, `avisarGrupo`, `helpers/avisos-eventos.js:110-112,152-201`), y **un solo correo por persona**, por su día más próximo; si los motivos (`aviso`) difieren, hay un aviso (y correo) por motivo. Los avisos se envían a quienes tengan la asistencia con `versionAvisada < version` (la cancelación sube `version` en 1). Para dejar de recibirlo, el usuario debe quitar «Voy a ir» (`DELETE /api/eventos/:id/asistencia`). Ver [notificaciones.md § Avisos de eventos (V4 + V4b)](notificaciones.md#avisos-de-eventos-v4--v4b-2026-12-29).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`; `field: "alcance"` `"alcance debe ser \"dia\" o \"serie\""`; `field: "aviso"` `"Explica por qué se cancela"` (ausente/vacío/solo espacios) | `admin/routes/eventos.js:35,104-107` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "aviso"` con `code: TEXTO_UNA_LINEA` / `URL_NOT_ALLOWED` / `field` (5-200, caracteres) | `admin/routes/eventos.js:108` → `admin/helpers/cuerpo-evento.js:49-66` → `middlewares/validar-texto.js:85-102` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:72` (vía `:362`, `:380`) |
| 409 | `EVENTO_ESTADO_INVALIDO` | Conflict | "Solo se cancela un evento publicado; un borrador se elimina" | `admin/controllers/eventos.js:364` (clase `errors/error-classes.js:222-226`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Este evento no es parte de una serie"; `errors[0] = { field: "alcance", code: "EVENTO_SIN_SERIE", message }` | `admin/controllers/eventos.js:367` |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" (alcance `dia` sobre un evento ya cancelado) | `admin/controllers/eventos.js:381` (clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "La serie no tiene días por cancelar" (alcance `serie`) / "El evento ya terminó" (alcance `dia`, evento terminado) | `admin/controllers/eventos.js:382` (clase `errors/error-classes.js:215-219`) |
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
- Al responder `200`, el endpoint **dispara** `evento_cambio` (`trasResponder` → `avisarCambios({ ids })`, ver arriba) y el **correo de cancelación** (V4b, siempre; un correo por persona en alcance serie); si se quiere comprobar el alcance antes de cancelar, `GET /:id` expone `personasPorAvisar`, `correoPorAvisar` y `correos`.

---

## [DELETE] /api/v1/admin/eventos/:id

**Descripción:** Elimina **físicamente** un evento solo si es **borrador** (`revision: "borrador"`). Un evento publicado o cancelado no se elimina: se cancela. Limpia el cartel de Cloudinary si ningún evento lo usa.
**Archivo de ruta:** `admin/routes/eventos.js:111`
**Controlador:** `admin/controllers/eventos.js` — `eliminarEvento` (`:392-400`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `eliminarEvento` (`admin/routes/eventos.js:111`).
- Permiso: `eventos:editar` (no `eventos:crear` ni `eventos:cancelar`).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:35`) |

Sin body.

### Ejemplo de request
```http
DELETE /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:398`):
```json
{
  "success": true,
  "msg": "Borrador eliminado",
  "data": { "id": "65f1c2a3b4d5e6f7a8b9c0d1" }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `findOneAndDelete({ _id: req.params.id, revision: 'borrador' })` (`:393`): borrado físico sin soft delete.
- Si no se encontró (`!evento`, `:394-397`): `buscarEvento` → `404 NOT_FOUND` "Evento no encontrado" si no existe; si existe pero no es borrador → `409 EVENTO_ESTADO_INVALIDO` con `detail: "Solo se eliminan borradores; un evento publicado se cancela"` (`:396`).
- Tras responder, `limpiarCartel(evento.cartel)` (`trasResponder`, `:399`): destruye el `public_id` en Cloudinary solo si `Evento.exists({ cartel })` es falso (`:264-268`). Los días duplicados comparten cartel: se destruye al borrar la última copia (`test/integration/admin-eventos.test.js:735-747`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:35,111` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:72` (vía `:395`) |
| 409 | `EVENTO_ESTADO_INVALIDO` | Conflict | "Solo se eliminan borradores; un evento publicado se cancela" | `admin/controllers/eventos.js:396` (clase `errors/error-classes.js:222-226`) |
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
