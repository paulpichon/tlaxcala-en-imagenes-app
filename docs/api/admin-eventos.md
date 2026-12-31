# Panel — Eventos de Explorar (V2 + V2b + V2c + avisos V4/V4b + asentamientos) — [admin-eventos.md](admin-eventos.md)

Documentación de los **11 endpoints** del módulo «Eventos» de Explorar en el panel de administración, montados en `/api/v1/admin/eventos` desde `admin/routes/eventos.js` (wiring en `admin/routes/index.js:154`; base `/api/v1/admin` en `models/server.js:55,152`).

**Fuentes de verdad leídas:** `admin/routes/eventos.js` (124 líneas), `admin/controllers/eventos.js` (424 líneas), `admin/helpers/cuerpo-evento.js` (122 líneas), `admin/helpers/lugar-evento.js` (113 líneas), `models/Municipio.js` (78 líneas), `models/Evento.js` (203 líneas), `models/AsistenciaEvento.js` (79 líneas), `models/Asentamiento.js` (70 líneas), `helpers/asentamientos.js` (26 líneas), `helpers/avisos-eventos.js` (268 líneas), `helpers/correos-eventos.js` (252 líneas), `email/plantilla-correo-aviso-evento.js` (56 líneas), `jobs/avisos-eventos.js` (11 líneas), `helpers/preferencias-notificaciones.js`, `helpers/notificar.js`, `admin/helpers/permisos.js`, `admin/middlewares/rate-limiter.js`, `admin/middlewares/verificar-sesion.js`, `admin/middlewares/verificar-permiso.js`, `errors/error-classes.js:205-233`, `middlewares/validar-campos.js`, `middlewares/validar-texto.js`, `middlewares/validar-imagen-posteo.js`, `helpers/multer.js`, `helpers/responder.js`, `helpers/subir-archivo.js`, `helpers/validar-rango-fechas.js`, `helpers/asistentes-evento.js`, `helpers/fecha-tlaxcala.js`. Contrastado con `test/admin-eventos-rutas.test.js`, `test/integration/admin-eventos.test.js`, `test/integration/avisos-eventos.test.js` y los tests de V4b (no se levantó el servidor).

**Generado:** 2026-12-28 17:36:36
**Última revisión:** 2026-12-31 (Asentamientos: barrios y colonias; delta `2026-12-31_12-40-00_documentacion-endpoints.md`, rama `desarrollo`, HEAD `29cd94f`).
**Contrato frontend:** `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md`.

> **Revisión 2026-12-29 (V2b: endpoint nuevo `GET /api/v1/admin/eventos/municipios`).** Pasa de **9 a 10 endpoints** (total de la API 116 → 117; panel 45 → 46). Commit `bc3cfef` (catálogo de municipios para el panel) y `dd55bcf` (C1 del code review: `localidades ?? []` en `admin/helpers/lugar-evento.js:46`). El endpoint nuevo devuelve los 60 municipios con sus localidades (`_id`, `nombreMunicipio`, `localidades: [{ clave, nombre }]`) para los selectores del alta y la edición; cadena `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` (`admin/routes/eventos.js:63`), registrada **antes** de `GET /:id` (`:65`) para que «municipios» no se lea como ObjectId; sin parámetros, sin paginación, sin `idValido` ni `validarCampos`, sin caché de servidor; nunca lee `geometry` y ordena con `Intl.Collator('es')` (`admin/helpers/lugar-evento.js:30,37-51`). No hay rutas ni códigos de error nuevos para los 9 endpoints previos: solo se re-baselinizan las citas de `admin/routes/eventos.js` (109 → 113 líneas), `admin/controllers/eventos.js` (399 → 405 líneas) y `admin/helpers/lugar-evento.js` (49 → 73 líneas). La tabla de permisos suma `GET /municipios` a `eventos:leer`; el rate limiting suma `GET /municipios` a los lectores de `adminEventosLecturaLimiter` (sigue 15 min/300, `ADMIN_EVENTOS_BLOCKED`; 3 de lectura + 7 de escritura). `docs/api/inventario-endpoints.json` ya está en `"total": 117` y módulo `admin-eventos` con 10 entradas (corrida del `sincronizador`; esta corrida no lo tocó). Detalle con citas en `2026-12-29_23-30-33_documentacion-endpoints.md`.
>
> **Revisión 2026-12-29 (V4b: `avisoPorCorreo` en `PUT /:id`, `correoPorAvisar` y `correos` en `GET /:id`, correo al cancelar).** Los 9 endpoints conservan rutas, permisos, errores y códigos. Cambios aditivos y de efecto secundario: (1) **`GET /:id`** agrega `correoPorAvisar: { dia: { personas, aTiempo }, serie }` (a cuántas personas les llegaría el correo si se avisa ahora y a cuántas **antes de que empiece** el día más próximo; aproximado con la cola actual y la cuota de `info`; en development solo cuenta `CAMPANAS_DEV_URLS`; `helpers/correos-eventos.js:207-234`) y `correos: { dia, serie }` con `{ pendientes, enviados, omitidos, fallidos, inciertos }` (`pendientes` = `pendiente` + `enviando`; `helpers/correos-eventos.js:188-201`; `admin/controllers/eventos.js:151-181`). `personasPorAvisar` sigue igual. (2) **`PUT /:id`** agrega `avisoPorCorreo: true|false` a la respuesta 200 (`admin/controllers/eventos.js:197-236`): `true` si el cambio avisado incluye `inicio`/`lugar`/`punto`/`municipio`/`localidadClave` (**no** solo `fin`) y `min(inicio anterior, nuevo) − ahora < 24 h`; guarda `Evento.correoCambio` (`models/Evento.js:47-60,153`), **interno: nunca sale en la API**. (3) **`POST /:id/cancelar`**: la respuesta no cambia; **toda** cancelación manda además correo (además de `evento_cambio`), encolado en `AsistenciaEvento.correoAviso` al terminar el aviso in-app (`helpers/correos-eventos.js:107-183`, cron `jobs/avisos-eventos.js:10`). Re-baseline de todas las citas de `admin/controllers/eventos.js`, `helpers/avisos-eventos.js`, `models/Evento.js` y `models/AsistenciaEvento.js`.
>
> **Revisión 2026-12-29 (V4: `evento_cambio` tras responder).** Los 9 endpoints **no cambian de contrato de request/response ni de errores** (`PUT /:id` y `POST /:id/cancelar` responden igual). Cambia el efecto secundario: **después de responder**, cuando `PUT /:id` genera un cambio avisado en un evento aprobado y siempre en `POST /:id/cancelar`, se llama a `avisarCambios({ ids })` (`admin/controllers/eventos.js:235,375`) vía `trasResponder`, que manda `evento_cambio` (in-app + push, **no silenciable**, sin correo hasta V4b) a quienes tocaron «Voy a ir»; el cron de 5 minutos completa lo que falte. En una cancelación de serie se agrupa un solo aviso por persona por `(serie, aviso)` con el enlace al día más próximo. Re-baseline de todas las citas de `admin/controllers/eventos.js` (+1 por comentario/import, +1 en `actualizarEvento`, +1 en `cancelarEvento`).

> **Revisión 2026-12-30 (V2c: eventos sin hora de fin — delta del sincronizador).** Los 10 endpoints **conservan rutas, permisos, limiters y códigos de error** (sin códigos nuevos). Rama `desarrollo`, commits `7274c8e` (V2c) y `8962101` (code review: §3.1 del contrato aclara la excepción del aviso); refs: spec `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` §3, §3.1, §3.3, QA `engineering/working/qa/2026-12-30-qa-fin-opcional-v2c.md`, code review `engineering/working/code-reviews/2026-12-30-code-review-fin-opcional-eventos-v2c.md`. Cambios: (1) **`POST /`**: `fin` deja de ser obligatorio; sin `fin` o `fin: null` se guarda `fin = inicio + 4 h` con `finEstimado: true` (`models/Evento.js:22,90-92,173-175`; `admin/controllers/eventos.js:194`); `fin: ""` o tipo inválido → `422 VALIDATION_FAILED` en `field: "fin"`; `finEstimado` del body se ignora (`admin/helpers/cuerpo-evento.js:97-100`). (2) **`PUT /:id`**: `fin` opcional/`null` (null o quitar un fin real → `finEstimado: true`; una fecha → fin real; `finEstimado` del body se ignora; `""` → 422 en `fin`); `ajustarFin()` corre tras `evento.set` (`admin/controllers/eventos.js:210-211`); **excepción de `aviso`**: en un evento publicado con fin estimado, anunciar por primera vez una hora real **no** exige `aviso`, no entra en `cambiosPorAvisar`, no pasa a `modificado` ni sube `version` (`valorComparable.fin`, `:45`; filtro de `cambios`, `:213-214`); cambiar una hora real o volver a quitarla **sí** exige `aviso` (`:220-222`); `haTerminado` aplica a **todo** cambio de un publicado (aunque no haya aviso) → `422 FECHA_PASADA` `field: "fin"` (`:223-226`). (3) **Serialización** (lista, ficha, alta, edición, publicar, cartel, duplicar, cancelar): incluye `finEstimado: evento.finEstimado ?? false` (`serializar`, `:90`). En la ficha **`otrosDias`** ahora es `{ id, inicio, fin, finEstimado, revision, estado }` (`:170-172,181`; `finEstimado` normalizado con default `false`). (4) **`POST /:id/duplicar`**: `CAMPOS_DUPLICADOS` incluye `'finEstimado'` (`:299-302`); cada borrador hereda el marcador y `ajustarFin` recalcula `fin = su inicio + 4 h` si es estimado (`:337-349`, `models/Evento.js:173-175`). (5) **Sin migración:** los documentos anteriores a V2c no tienen el campo y salen en `false` en las serializaciones (`?? false`; test `test/integration/admin-eventos.test.js:982-991`). Detalle con citas en `2026-12-30_20-01-21_documentacion-endpoints.md`.

> **Revisión 2026-12-31 (Asentamientos: barrios y colonias — delta del sincronizador).** **1 endpoint nuevo, 0 eliminados; el dominio pasa de 10 a 11 endpoints** (total de la API 117 → 118; panel 46 → 47). Rama `desarrollo`, HEAD `29cd94f`; commits `89c100e` (`feat(explorar): barrios y colonias en eventos y en la localidad del GPS`) y `29cd94f` (`fix(explorar): correcciones del code review de asentamientos (C1-C4)`). Refs: plan `engineering/working/implementation-plans/2026-12-31-plan-asentamientos.md`, QA `engineering/working/qa/2026-12-31-qa-asentamientos.md`, code review `engineering/working/code-reviews/2026-12-31-code-review-asentamientos.md`, spec `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` (§1, §3, §3.2, §3.4, §4), `AGENTS.md` → «Municipios y Localidades». (1) **Nuevo** `POST /api/v1/admin/eventos/asentamientos` (`admin/routes/eventos.js:69-74`; controlador `crearAsentamiento` `admin/controllers/eventos.js:132-136`): permiso `eventos:crear`, `adminEventosEscrituraLimiter` (15 min/120, `ADMIN_EVENTOS_BLOCKED`), body `{ municipio, localidadClave, nombre, tipo, punto }`, `201 { success: true, msg: "Asentamiento agregado", data: { id, nombre, tipo, localidadClave } }`; guarda con `origen: 'tlaxapp'`, `creadoPor: req.admin._id`, `location` del `punto`, sin `clave` ni `geometry`; duplicado por nombre en la localidad sin distinguir acentos → `409 CONFLICT` "Ese barrio o colonia ya existe en la localidad"; `422` `MUNICIPIO_NO_EXISTE`, `LOCALIDAD_FUERA_DEL_MUNICIPIO`, `PUNTO_FUERA_DEL_MUNICIPIO`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `invalid` y `field`. No se edita ni se elimina desde la API. (2) **`GET /municipios`** agrega `asentamientos: [{ id, nombre, tipo, localidadClave }]` por municipio (hasta 460 en total, ~130 KB; `[]` si no tiene; 21 municipios sin ninguno; orden `Intl.Collator('es')` por nombre con desempate por `localidadClave`; nunca `geometry`, `location`, `origen` ni `clave`; nombres repetidos de distinto `tipo` en la misma localidad). (3) **Serialización**: `localidad` agrega `asentamiento: { id, nombre, tipo } | null` en la lista, la ficha y las respuestas con evento (`nombresDeLugares`, `admin/helpers/lugar-evento.js:94-113`); `otrosDias` de la ficha no lo trae. El panel no deduplica el nombre del asentamiento contra `localidad.nombre` (mostrarlo una sola vez si coincide sin acentos ni mayúsculas). (4) **`POST /` y `PUT /:id`**: campo opcional `asentamiento` (MongoId de la misma localidad; `null` lo quita; `''` o id no MongoId → 422 `field: "asentamiento"`; de otra localidad o inexistente → `422 ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD`). `asentamiento` entra en `CAMPOS_IMPORTANTES`, `CAMPOS_CORREO`, `CAMPOS_LUGAR` y `CAMPOS_DUPLICADOS` (`admin/controllers/eventos.js:37,39,41,50,309-312`). **Regla de `aviso`**: en un evento aprobado **sin** asentamiento (`null`), indicarlo por primera vez **no** exige `aviso`, no aparece en `cambiosPorAvisar`, no pasa a `modificado` ni sube `version` (`seAnuncia`, `:223-225`); cambiarlo a otro o quitarlo (`null`) sí exige `aviso` (`422 AVISO_REQUIRED`). Con `aviso` y a menos de 24 h, `avisoPorCorreo: true` si el cambio incluye `asentamiento` (está en `CAMPOS_CORREO`). `comprobarLugar` re-valida si cambia `punto`/`municipio`/`localidadClave`/`asentamiento` (`CAMPOS_LUGAR`, `:250`). (5) **`POST /:id/duplicar`** copia `asentamiento` (`CAMPOS_DUPLICADOS`, `:309-312`); el borrador creado lo devuelve en `localidad.asentamiento`. **Modelo nuevo** `models/Asentamiento.js` (`TIPOS_ASENTAMIENTO` `:12-15`; `LIMITES_NOMBRE_ASENTAMIENTO = { min: 2, max: 80 }` `:16`; `COLACION_NOMBRE = { locale: 'es', strength: 1 }` `:18`; esquema `:20-55`; índices `:57-68`: `clave` único parcial, `(municipio, localidadClave, nombre, tipo)` único con collation, `(municipio, localidadClave, nombre)` único parcial `origen: 'tlaxapp'` y `geometry` 2dsphere); `Evento.asentamiento` (`models/Evento.js:108`, ref `Asentamiento`, default `null`) y `Evento.correoCambio.antes.asentamiento` (`:59`). Re-baseline de citas: `admin/routes/eventos.js` 113 → 124 (las rutas antes de `GET /municipios` corren +3; las posteriores a `POST /asentamientos`, +11), `admin/controllers/eventos.js` 413 → 424 (todo lo posterior a `listarMunicipios` corre +8), `admin/helpers/cuerpo-evento.js` 105 → 122, `admin/helpers/lugar-evento.js` 73 → 113, `models/Evento.js` 200 → 203, `models/AsistenciaEvento.js` 78 → 79. Sin cambios en limiters ni clases de error. Detalle con citas en `2026-12-31_12-40-00_documentacion-endpoints.md`.

> **Ejemplos:** todos los ejemplos JSON son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (las formas y códigos están verificados por lectura de código y por los tests unitarios/integración del repo).

---

## Modelo de dominio (lo que hay que saber antes de llamar)

- **Un documento por día** (`models/Evento.js`). Los días de una feria comparten `serie` (`Schema.Types.ObjectId`, default `null`, `:94`), que asigna «Duplicar».
- **Dos ejes separados**:
  - `revision` (`REVISIONES_EVENTO = ['borrador', 'pendiente', 'aprobado', 'rechazado']`, `:24`; default `borrador`). Hoy el panel solo produce `borrador` y `aprobado`: `POST /:id/publicar` pasa de borrador a `aprobado` (`admin/controllers/eventos.js:264-270`); el alta siempre nace `borrador` (`:201-207`). `pendiente`/`rechazado` existen en el enum pero ninguna ruta los asigna.
  - `estado` (`ESTADOS_EVENTO = ['programado', 'modificado', 'cancelado']`, `:25`; default `programado`).
- **`finEstimado`** (V2c): `true` si el evento no anunció hora de fin. `fin` sigue obligatorio en la BD (`models/Evento.js:90`) y, si es estimado, se calcula como `inicio + 4 h` (`models/Evento.js:22,91-93,176-178`). Detalle en «Sin hora de fin (V2c)» abajo.
- **`version`** (entero ≥ 0, `:150-155`) sube en cada cambio «avisado» (edición importante de un aprobado o cancelación). **No confundir con `__v`** (control de concurrencia optimista de Mongoose, `optimisticConcurrency: true`, `:169`).
- **Reglas entre campos en `pre('validate')`** (`models/Evento.js:180-193`) — corren en `validate()`/`save()`/`create()`, **no** en `updateOne`/`findOneAndUpdate`:
  - `ajustarFin()` primero: si `finEstimado`, fija `fin = inicio + 4 h` (`:181`; método `:176-178`).
  - `fin` debe ser posterior a `inicio` y la duración no puede exceder 24 h (`DURACION_MAX_MS`, `:20,179-183`).
  - `revision: 'aprobado'` exige `fuente` no vacía (`:184-186`).
  - `estado !== 'programado'` exige `aviso` no vacío (`:187-189`).
- **Límites de texto** (`LIMITES_EVENTO`, `:27-34`; longitudes en **unidades UTF-16** tras `trim`): `titulo` 3-80, `descripcion` ≤1500, `lugar` 2-100, `costo` ≤60, `fuente` ≤300, `aviso` 5-200.
- **`punto`** es GeoJSON `{ type: 'Point', coordinates: [longitud, latitud] }` (`PuntoSchema`, `:39-47`); es la sede pública del evento y **no se redondea**. Ausente usa el punto de la localidad en la app.
- **`publicador`** (`PublicadorSchema`, `:64-71`): `{ tipo: 'tlaxapp'|'negocio'|'usuario' (default tlaxapp), usuario: ObjectId|null (default null) }`. El panel no permite fijarlo desde el body: el alta lo deja en el default.
- **`cartel`**: `public_id` de Cloudinary (string o `null`, `:122`). Se sube a la carpeta `carteles-eventos` (`admin/controllers/eventos.js:34`, vía `helpers/subir-archivo.js:24` ⇒ `${FOLDER_PRINCIPAL_IMAGENES}/carteles-eventos/<idEvento>/<uuid>`).
- **`creadoPor`/`actualizadoPor`** ref `Admin` (`:159-164`), se setean desde `req.admin._id`. Nunca salen en la serialización del panel.
- **Serialización del panel** (`serializar`, `admin/controllers/eventos.js:85-108`), lista abierta a propósito:
  `{ id, titulo, descripcion, inicio, fin, finEstimado, serie, lugar, localidad: { municipio, municipioNombre, clave, nombre, asentamiento }, punto: [lng,lat]|null, costo, cartel, fuente, publicador: { tipo, usuario }, revision, estado, aviso, version, asistentes (número real), createdAt, updatedAt }`.
  - `finEstimado` se agrega en V2c como `evento.finEstimado ?? false` (`admin/controllers/eventos.js:91`): siempre booleano en la lista, la ficha y las respuestas que devuelven un evento.
  - `localidad` se arma en `nombresDeLugares` (`admin/helpers/lugar-evento.js:94-113`) con el nombre completo del catálogo (`nombreMunicipio`, `localidades[].nombre`) y, desde 2026-12-31, `asentamiento: { id, nombre, tipo } | null` (`:110`; `null` si el evento no tiene o si el asentamiento ya no existe). Si el municipio o la localidad ya no existen en `Municipio`, los nombres son `null` (`:107,109`).
  - **Asentamientos (2026-12-31):** un barrio, colonia o sección dentro de una localidad (`models/Asentamiento.js:1-8`). Colección propia `Asentamiento` (no se embebe en `Municipio.localidades[]`): `{ municipio (ref Municipio), localidadClave (^\d{4}$, obligatorio), clave (^\d{13}$, opcional, solo INEGI), nombre (trim, 2-80), tipo (TIPOS_ASENTAMIENTO, obligatorio), location { type: 'Point', coordinates: [lng, lat] } (opcional; los de INEGI lo traen), geometry (Polygon|MultiPolygon, opcional; solo INEGI, 318 de 460), origen ('inegi'|'tlaxapp', obligatorio), creadoPor (ref Admin, default null) }` (`models/Asentamiento.js:20-55`). `TIPOS_ASENTAMIENTO` (`:12-15`): `barrio`, `colonia`, `pueblo`, `sección`, `fraccionamiento`, `unidad habitacional`, `conjunto habitacional`, `ejido`, `otro`. Índices (`:57-68`): `clave` único parcial (`$type: 'string'`), `(municipio, localidadClave, nombre, tipo)` único con `COLACION_NOMBRE = { locale: 'es', strength: 1 }` (sin distinguir acentos ni mayúsculas), `(municipio, localidadClave, nombre)` único parcial `origen: 'tlaxapp'` (los agregados desde el panel no se repiten ni con otro tipo; cierra la carrera de dos altas simultáneas), `geometry` 2dsphere. Los de INEGI (460; 21 municipios sin ninguno) se cargan con `scripts/importar-asentamientos.js` (ensayo por defecto, `--aplicar`; nunca toca los `tlaxapp`); los que faltan se agregan con `POST /asentamientos`. **No se editan ni se eliminan desde la API.** `Evento.asentamiento` es opcional (`models/Evento.js:107-108`, ref `Asentamiento`, default `null`), siempre de la `localidadClave` del evento (`comprobarLugar`, `admin/helpers/lugar-evento.js:24-26`).
  - `asistentes` es el **número real** de `AsistenciaEvento` (`contarAsistentes`, `helpers/asistentes-evento.js:14-21`); el mínimo de 5 (`asistentesVisibles`) es **solo de la app** (`:23`).
  - En JSON las `Date` salen como ISO 8601 UTC y los ObjectId como string.
- **`aviso`** (5-200, una línea, solo enlaces de Google Maps): motivo del cambio o de la cancelación (`estado !== 'programado'` lo exige en el modelo). **Sí se expone a la app** como campo `aviso` (`controllers/eventos.js:48`; ver [eventos.md](eventos.md)); nunca se exponen a la app `fuente`, `revision`, `version`, ids de admin ni quiénes asisten.
- **Transacción de «Duplicar»** (`admin/controllers/eventos.js:323-360`): `mongoose.connection.transaction` crea los borradores y escribe el primer día de la serie para serializar peticiones concurrentes (ver `POST /:id/duplicar`).
- **Regla de edición**: un evento se edita cargando el documento completo y con `save()` (`models/Evento.js:8-12`). La única escritura directa es `POST /:id/cancelar` (`updateMany` con `$inc: { version: 1, __v: 1 }`, `admin/controllers/eventos.js:384-388`).
- **Avisos V4 (`evento_cambio`) y correo V4b**: cada `AsistenciaEvento` guarda `versionAvisada` (la última `version` ya avisada; nace con la vigente al apuntarse, `models/AsistenciaEvento.js:54-56`) y un lease `avisando` (`{ version, at }`, 2 min, `:58`). Cuando un evento aprobado sube `version` (cambio avisado con `aviso`) o se cancela, `avisarCambios` avisa a las asistencias con `versionAvisada < version` y sube `versionAvisada` **solo al final** (`helpers/avisos-eventos.js:210-246`); si el proceso cae, el cron retoma la asistencia apartada tras comprobar en `Notificacion` si el aviso ya salió. El aviso in-app + push **no silenciable** por preferencias; **V4b:** además, al terminar el aviso in-app se llena `AsistenciaEvento.correoAviso` (`{ version, limite, estado, at, antes? }`, `models/AsistenciaEvento.js:17-39,61`, índice parcial `:73-76`) con el correo de cancelación (siempre) o de cambio de última hora (`helpers/avisos-eventos.js:134-149`). El disparo de última hora lo decide `PUT /:id` y queda en `Evento.correoCambio` (`models/Evento.js:49-63,161`; interno: nunca sale en ninguna respuesta, tampoco en la lista ni en la ficha). Detalle en [notificaciones.md § Avisos de eventos (V4 + V4b)](notificaciones.md#avisos-de-eventos-v4--v4b-2026-12-29).

### Sin hora de fin (V2c, 2026-12-30)

Muchos carteles solo dicen a qué hora empieza. `fin` sigue siendo **obligatorio en la BD** (`models/Evento.js:90`), pero el panel puede crear el evento sin hora de fin:

- **Modelo:** `finEstimado: { type: Boolean, default: false }` (`models/Evento.js:93`) y `DURACION_ESTIMADA_MS = 4 * 60 * 60 * 1000` (`models/Evento.js:22`). El método `ajustarFin` (`models/Evento.js:176-178`) hace `if (this.finEstimado && this.inicio) this.fin = new Date(this.inicio.getTime() + DURACION_ESTIMADA_MS)`; corre en `pre('validate')` (`:181`, cubre `create()`/`save()`/`validate()`) y en `PUT /:id` tras `evento.set` (`admin/controllers/eventos.js:220`).
- **Alta y edición:** ver las secciones de `POST /` y `PUT /:id`. `finEstimado` enviado en el body **se ignora siempre** (`admin/helpers/cuerpo-evento.js:97-100`): solo `fin` (`null`/fecha) decide el marcador.
- **Estimado vs. real:** con `finEstimado: true`, `fin` (guardado) sirve para ordenar, rangos, cerrar (`haTerminado`), cerrar «Voy a ir» y expirar, pero **nunca se muestra a la gente**. Al cambiar `inicio` de un estimado, `fin` se recalcula solo; el de un `fin` real no se mueve.
- **Duplicar:** `CAMPOS_DUPLICADOS` incluye `finEstimado` y `asentamiento` (`admin/controllers/eventos.js:309-312`); cada copia conserva el marcador y `ajustarFin` recalcula `fin = su inicio + 4 h` si es estimado, y copia el asentamiento si lo tiene.
- **Sin migración:** los documentos anteriores a V2c no tienen el campo; las serializaciones (panel `admin/controllers/eventos.js:91`; app `controllers/eventos.js:40`) lo normalizan con `?? false`, así que salen en `false`.
- **En la app:** `finEstimado` se expone en la lista y la ficha; con `true`, la app no debe mostrar el fin ni poner `DTEND` en el `.ics` (ver [eventos.md § Sin hora de fin (V2c)](eventos.md#sin-hora-de-fin-v2c-2026-12-30)).
- **Asentamiento:** el panel elige el barrio/colonia (`localidad.asentamiento`); la app solo muestra su nombre (`helpers/localidades-eventos.js:30`). No hay migración: los eventos anteriores salen con `asentamiento: null` en `localidad`.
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
| `AVISO_REQUIRED` | `aviso` | "Explica qué cambió: se avisará a quienes van a ir" | igual al detail | `admin/controllers/eventos.js:230-232` |
| `FUENTE_REQUIRED` | `fuente` | "La fuente es obligatoria para publicar" | igual al detail | `:265` |
| `FECHA_PASADA` | `fin` | "El fin debe ser una fecha futura" (PUT) / "No se puede publicar un evento que ya terminó" (publicar) | igual al detail | `:234-236`, `:266` |
| `FECHA_PASADA` | `fechas` | `` `La fecha ${fecha} ya pasó` `` (duplicar) | igual al detail | `:356` |
| `EVENTO_SIN_SERIE` | `alcance` | "Este evento no es parte de una serie" | igual al detail | `:377` |
| `MUNICIPIO_NO_EXISTE` | `municipio` | "El municipio indicado no existe" | igual al detail | `admin/helpers/lugar-evento.js:9,20` |
| `LOCALIDAD_FUERA_DEL_MUNICIPIO` | `localidadClave` | "La localidad no pertenece al municipio seleccionado" | igual al detail | `:9,22` |
| `ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` | `asentamiento` | "El barrio o colonia no pertenece a la localidad seleccionada" | igual al detail | `:9,25` |
| `PUNTO_FUERA_DEL_MUNICIPIO` | `punto` | "El punto está fuera del municipio seleccionado" | igual al detail | `:9,32` |
| `TEXTO_UNA_LINEA` | campo de texto de una línea | "La solicitud contiene errores de validación" | "El título / El lugar / El costo / La fuente / El aviso / El nombre debe ir en una sola línea." | `admin/helpers/cuerpo-evento.js:36` |
| `URL_NOT_ALLOWED` | `titulo`, `descripcion`, `lugar`, `costo`, `aviso`, `nombre` (asentamiento) | "La solicitud contiene errores de validación" | "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)." | `middlewares/validar-texto.js:24-27,78-81` (vía `crearValidadorTexto`, `admin/helpers/cuerpo-evento.js:33`) |
| `invalid` | campo de texto no string (arreglo/objeto/número) | "La solicitud contiene errores de validación" | "Debe ser texto" | `admin/helpers/cuerpo-evento.js:57-59` |
| `invalid` | `desde` (rango invertido) | "La fecha \"desde\" debe ser anterior o igual a \"hasta\"" | igual al detail | `admin/controllers/eventos.js:141-142` (helper `helpers/validar-rango-fechas.js:14-23`) |
| `invalid` | `fin`/`fuente`/`aviso` (validación de Mongoose) | "La solicitud contiene errores de validación" | "El fin debe ser posterior al inicio", "El evento no puede durar más de 24 horas", "La fuente es obligatoria para publicar", "El aviso es obligatorio si el evento cambia o se cancela" | `admin/controllers/eventos.js:62-65` |
| `field` | validadores `express-validator` | "La solicitud contiene errores de validación" | Ver tabla de cada endpoint (los mensajes en español se pasan en `admin/routes/eventos.js` y `admin/helpers/cuerpo-evento.js`) | `middlewares/validar-campos.js:23-28` |

> **Nota sobre `detail`:** los errores lanzados por el controlador o por `comprobarLugar` con `new ValidationError(mensaje, [...])` llevan `detail` = el mensaje; los errores de `validarCampos` y los del validador de texto (`reunirErrores`) llevan el `detail` neutro `"La solicitud contiene errores de validación"` (`middlewares/validar-campos.js:28`; `middlewares/validar-texto.js:93-99` con `campo !== 'texto'`). El contrato son `errors[].field` / `errors[].code` / `errors[].message`.

### Permisos (`admin/helpers/permisos.js:45-50`)

| Permiso | Descripción (`PERMISOS`) | Endpoints que lo exigen |
|---|---|---|
| `eventos:leer` | "Ver eventos de Explorar" | `GET /`, `GET /municipios`, `GET /:id` |
| `eventos:crear` | "Crear y duplicar eventos (como borrador)" | `POST /`, `POST /:id/duplicar`, `POST /asentamientos` (2026-12-31; `test/integration/admin-eventos.test.js`: «POST /asentamientos exige eventos:crear») |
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

- Lectura: `GET /`, `GET /municipios` y `GET /:id` (3). Escritura: los otros 8 endpoints, incluido `POST /asentamientos` (lo garantiza `test/admin-eventos-rutas.test.js:52-61`; `GET /municipios` usa un solo limiter, `test/admin-eventos-rutas.test.js:120-132`).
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
**Archivo de ruta:** `admin/routes/eventos.js:53-63`
**Controlador:** `admin/controllers/eventos.js` — `listarEventos` (`:139-164`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`, sesión completa del panel).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → validadores (`fechaDeFiltro('desde')`, `fechaDeFiltro('hasta')`, `query('revision')`, `query('estado')`, `entero('page',10000)`, `entero('limite',100)`, `entero('limit',100)`) → `validarCampos` → `listarEventos` (`admin/routes/eventos.js:36,53-63`).
- Roles/permisos: `eventos:leer` (`SUPERADMIN` vía `*`; `MODERADOR` no).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `desde` | string ISO 8601 | No | `optional({ values: 'falsy' })` (vacío = ausente) → `isString()` → `isISO8601({ strict: true })`; mensaje `"desde debe tener formato ISO 8601"` (`admin/routes/eventos.js:48-49,55`) |
| query | `hasta` | string ISO 8601 | No | igual que `desde`, mensaje `"hasta debe tener formato ISO 8601"` (`:56`) |
| query | `revision` | string | No | `optional({ values: 'falsy' })` → `isString()` → `isIn(['borrador','pendiente','aprobado','rechazado'])`; mensaje `"Revisión inválida"` (`:57`) |
| query | `estado` | string | No | `optional({ values: 'falsy' })` → `isString()` → `isIn(['programado','modificado','cancelado'])`; mensaje `"Estado inválido"` (`:58`) |
| query | `page` | entero (query string) | No | `optional({ values: 'falsy' })` → `isString().bail().isInt({ min: 1, max: 10000 })`; mensaje `"page debe ser un entero entre 1 y 10000"` (`:50-51,59`); default `1` en el controlador (`:144`) |
| query | `limite` | entero (query string) | No | `optional({ values: 'falsy' })` → `isString().bail().isInt({ min: 1, max: 100 })`; mensaje `"limite debe ser un entero entre 1 y 100"` (`:60`); default `20` (`:145`) |
| query | `limit` | entero (query string) | No | alias de `limite`: mismas reglas, mensaje `"limit debe ser un entero entre 1 y 100"` (`:61`); se usa solo si no viene `limite` (`:145`) |

Semántica de filtros y orden (`admin/controllers/eventos.js:140-155`):
- `desde` → `fin: { $gt: new Date(desde) }` (incluye eventos que **tocan** el rango aunque hayan empezado antes).
- `hasta` → `inicio: { $lt: new Date(hasta) }`.
- `revision` / `estado` → igualdad exacta.
- Si vienen `desde` y `hasta` con `desde > hasta` → `422` en el controlador (`:141-142`).
- Orden fijo `inicio: 1, _id: 1` (`:152`); `skip = (page - 1) * limite`, `limit = limite`.
- Valores `falsy` (`''`, ausente) se tratan como no enviados en todos los query params (`opcional = { values: 'falsy' }`, `admin/routes/eventos.js:47`).

### Ejemplo de request
```http
GET /api/v1/admin/eventos?revision=borrador&limite=20&page=1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responderPaginado`, sin `msg`; `admin/controllers/eventos.js:156-163`):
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
        "nombre": "Tlaxcala de Xicohténcatl",
        "asentamiento": null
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

Los links `next`/`prev` son rutas relativas `/api/v1/admin/eventos?page=…&limite=…` y conservan `desde`, `hasta`, `revision`, `estado` no vacíos (`basePath: '/api/v1/admin/eventos'`, `extraQuery`, `admin/controllers/eventos.js:161-162`; `helpers/responder.js:38-44,59-60`). Ejemplo: `/api/v1/admin/eventos?page=2&limite=1&revision=aprobado` (verificado en `test/integration/admin-eventos.test.js:496-498`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La solicitud contiene errores de validación"`; `errors[]` con `field` `desde`/`hasta`/`revision`/`estado`/`page`/`limite`/`limit`, `code: "field"`, `message` según la tabla de parámetros | `middlewares/validar-campos.js:28` (validadores en `admin/routes/eventos.js:48-61`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La fecha \"desde\" debe ser anterior o igual a \"hasta\""`; `errors[0] = { field: "desde", code: "invalid", message: ... }` | `admin/controllers/eventos.js:141-142` (`errorEnCampo`, `:54`; mensaje de `helpers/validar-rango-fechas.js:19`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:leer" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:195-199` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (en development, `error.message`; fuera, genérico) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Encabezados: `Cookie: adminAccessToken=<token>` (cookie `path: /api/v1/admin`, `sameSite: none`, `secure`), `credentials: 'include'`. `GET` no lo valida CSRF pero sí CORS.
- Es la lista del panel: muestra borradores, pendientes, aprobados, rechazados y cancelados según el filtro; no aplica ningún filtro de visibilidad de la app.
- `pagination.limit` refleja el `limite` efectivo (o `limit` si se usó el alias); los links usan siempre `limite`.
- `localidad.municipioNombre`/`nombre` pueden ser `null` si el catálogo cambió después del alta (`admin/helpers/lugar-evento.js:107,109`).
- `localidad.asentamiento` (2026-12-31) es `{ id, nombre, tipo }` o `null` (`admin/helpers/lugar-evento.js:110`); mostrar «Mariano Matamoros, Tlaxcala de Xicohténcatl» (asentamiento antes de la localidad). Si su `nombre` coincide con `localidad.nombre` sin distinguir acentos ni mayúsculas, mostrarlo una sola vez: **el panel no deduplica** (la app sí; ver [eventos.md](eventos.md)). Nunca viene `geometry` ni `origen`.
- `punto` es `[longitud, latitud]` o `null`; no confundir con el `coordenadas` de la app (que cae al punto del asentamiento y luego al de la localidad).
- **`finEstimado` (V2c):** cada evento de la lista trae `finEstimado` booleano (`?? false`, `admin/controllers/eventos.js:91`); si es `true`, el evento no tiene hora de fin anunciada y la UI debe mostrar «sin hora de fin», nunca el `fin` calculado (`inicio + 4 h`). Los eventos anteriores a V2c salen en `false`.

---

## [GET] /api/v1/admin/eventos/municipios

**Descripción:** Devuelve el catálogo completo de municipios con sus localidades y sus asentamientos (barrios, colonias, secciones) para los selectores del alta y la edición de eventos (V2b + Asentamientos 2026-12-31). Sin parámetros ni paginación; nunca lee `geometry` ni `location` de `Asentamiento`.
**Archivo de ruta:** `admin/routes/eventos.js:66`
**Controlador:** `admin/controllers/eventos.js` — `listarMunicipios` (`:127-129`); helper `catalogoDeLugares` (`admin/helpers/lugar-evento.js:67-86`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → `listarMunicipios` (`admin/routes/eventos.js:36,66`). Sin `idValido`, sin `validarCampos` ni validadores de parámetros (verificado en `test/admin-eventos-rutas.test.js:134-144`).
- Registrada **antes** de `GET /:id` (`admin/routes/eventos.js:76`): después, «municipios» se leería como `:id` y respondería `422 VALIDATION_FAILED`.
- Permiso: `eventos:leer` (`SUPERADMIN` vía `*`; `MODERADOR` no).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| — | — | — | — | Sin parámetros de entrada: no se leen `req.body`, `req.query` ni `req.params`, y no hay paginación. El controlador solo llama a `catalogoDeLugares()` (`admin/controllers/eventos.js:127-129`). |

### Ejemplo de request
```http
GET /api/v1/admin/eventos/municipios
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responder(res, { msg: 'Municipios obtenidos', data: { municipios } })`, `admin/controllers/eventos.js:128`; sobre estándar de `helpers/responder.js:14-19`, **sin `pagination`**, `test/integration/admin-eventos.test.js:1070-1084`):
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
        ],
        "asentamientos": []
      },
      {
        "_id": "665f0c0a1b2c3d4e5f607183",
        "nombreMunicipio": "Huamantla",
        "localidades": [
          { "clave": "0001", "nombre": "Huamantla" },
          { "clave": "0010", "nombre": "Ignacio Zaragoza" }
        ],
        "asentamientos": [
          {
            "id": "6954a1b2c3d4e5f607182930",
            "nombre": "Mariano Matamoros",
            "tipo": "pueblo",
            "localidadClave": "0001"
          }
        ]
      }
    ]
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- **Forma exacta de cada municipio** (`catalogoDeLugares`, `admin/helpers/lugar-evento.js:67-86`; `test/integration/admin-eventos.test.js:1070-1084` comprueba igualdad exacta):
  - Dos consultas en paralelo (`:68-71`): `Municipio.find().select('nombreMunicipio localidades.clave localidades.nombre').lean()` (`:69`) y `Asentamiento.find().select('municipio localidadClave nombre tipo').lean()` (`:70`). **Nunca** lee `geometry`, `location`, `altitud`, `claveEntidad`, `claveMunicipio` ni `clave` (verificado en `test/integration/admin-eventos.test.js`: `GET /municipios no lee geometry ni location de Asentamiento`).
  - Cada municipio se re-mapea a `{ _id, nombreMunicipio, localidades: [{ clave, nombre }], asentamientos: [{ id, nombre, tipo, localidadClave }] }` (`:74-84`; `serializarAsentamiento`, `:35`); en JSON `_id` e `id` son string (ObjectId serializado).
  - `localidades` y `asentamientos` son **siempre arreglos**: `(localidades ?? [])` (`:78`) y `(porMunicipio.get(String(_id)) ?? [])` (`:81`). Un municipio sin localidades o sin asentamientos entrega `[]`.
  - `asentamientos` por municipio se agrupan con `Map.groupBy(asentamientos, a => String(a.municipio))` (`:72`) y **nunca** salen en otro municipio.
- **Orden:** alfabético **español**, resuelto en el servidor con `Intl.Collator('es')` (`:60`): municipios por `nombreMunicipio` ascendente (`:85`); localidades por `nombre` ascendente y, si el nombre se repite, desempate por `clave` (`:80`); asentamientos por `nombre` ascendente y, si el nombre se repite, desempate por `localidadClave` (`:83`). MongoDB comparaba bytes y mandaba «Álvaro Obregón» después de la Z (`:59`; ejemplo con acentos y nombres repetidos en `test/integration/admin-eventos.test.js:1050-1084`).
- **Volumen:** ~60 municipios, ~1,741 localidades y hasta **460 asentamientos** (`data/asentamientos_tlaxcala.json`: 460 de INEGI, 318 con polígono); **~130 KB** en total con los asentamientos (spec `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` §3.2; `AGENTS.md` → «Municipios y Localidades»). **21 municipios no tienen ningún asentamiento** (`asentamientos: []`).
- **Sin caché de servidor:** cada petición consulta `Municipio` y `Asentamiento` en Mongo (R1 del code review aceptado; la spec §3.2 pide al frontend pedirlo una vez y conservarlo durante la sesión).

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
- **`clave` es texto de 4 dígitos con ceros** (`"0019"`), no número; es única solo dentro de su municipio. Al guardar un evento: `municipio` = `_id` del municipio y `localidadClave` = `clave` (spec §3.2; el validador exige `^\d{4}$`, `admin/helpers/cuerpo-evento.js:86`). El catálogo se puede pasar tal cual al alta (verificado en `test/integration/admin-eventos.test.js:1086-1092`).
- **Nombres repetidos dentro de un mismo municipio** (p. ej. dos «Vista Hermosa» con claves `0019` y `0095`): mostrar también la clave para desambiguar («Vista Hermosa (0095)»); el desempate por `clave` es fijo (`admin/helpers/lugar-evento.js:80`). En asentamientos, el desempate es por `localidadClave` (`:83`).
- **Pedirlo una sola vez y conservarlo** mientras dure la sesión del panel (~130 KB con los asentamientos, casi nunca cambia); no pedirlo cada vez que se abre un selector (spec §3.2).
- **Sin caché de servidor:** cada carga pega a la BD; guárdalo en memoria del lado del cliente. No comparte la caché de 60 s de la app (esa es solo de `GET /api/eventos`).
- `localidades: []` y `asentamientos: []` si un municipio no tiene esos datos en el catálogo; nunca son `null` ni `undefined`. Nunca vienen `geometry`, `altitud`, `location`, `clave`, `origen` ni `creadoPor`.
- **Asentamientos (2026-12-31):** cada asentamiento es `{ id, nombre, tipo, localidadClave }` (`id` = ObjectId del `Asentamiento`; `tipo` ∈ `barrio`, `colonia`, `pueblo`, `sección`, `fraccionamiento`, `unidad habitacional`, `conjunto habitacional`, `ejido`, `otro`, `models/Asentamiento.js:12-15`). Puede haber **nombres repetidos con distinto `tipo`** en la misma localidad (INEGI tiene la colonia y el barrio «Los Pinos»): mostrar el `tipo` para distinguirlos. `localidadClave` dice a qué localidad pertenece el asentamiento (ulterior al catálogo de localidades): el selector puede buscar por nombre de colonia («Mariano Matamoros») sin saber la localidad y, al elegirlo, llenar `localidadClave` con la suya (spec §3.4). El asentamiento es opcional en el evento (`POST /` y `PUT /:id`). Si falta uno, `POST /api/v1/admin/eventos/asentamientos`.
- Consume el mismo cubo `adminEventosLecturaLimiter` (15 min/300 por cuenta de admin) que `GET /api/v1/admin/eventos` y `GET /api/v1/admin/eventos/:id`; un `429` trae `Retry-After` y `RateLimit-*` (expuestas por CORS).

---

## [POST] /api/v1/admin/eventos/asentamientos

**Descripción:** Agrega un barrio, colonia o sección que INEGI no tiene, dentro de una localidad existente (2026-12-31). El asentamiento queda disponible de inmediato para cualquier evento. Se guarda con `origen: 'tlaxapp'`, el `location` del `punto` indicado y `creadoPor` = admin de la sesión; no lleva `clave` ni `geometry` (esos solo los tienen los de INEGI) y **no se puede editar ni eliminar** desde la API. Responde **201**.
**Archivo de ruta:** `admin/routes/eventos.js:69-74`
**Controlador:** `admin/controllers/eventos.js` — `crearAsentamiento` (`:132-136`); helpers `guardarAsentamiento` (`admin/helpers/lugar-evento.js:44-57`), `comprobarLugar` (`:18-33`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`, sesión completa del panel).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:crear')` → `adminEventosEscrituraLimiter` → `validarAsentamiento` → `validarCampos` → `validarNombreAsentamiento` → `crearAsentamiento` (`admin/routes/eventos.js:69-74`; `escribir('eventos:crear')`, `:37`).
  - `validarNombreAsentamiento` va **después** de `validarCampos` porque sus errores llevan `code` propio y `validarCampos` no los sabe leer (`admin/helpers/cuerpo-evento.js:101`).
- Permiso: `eventos:crear` (`SUPERADMIN` vía `*`; `MODERADOR` no; probado en `test/integration/admin-eventos.test.js`: «POST /asentamientos exige eventos:crear»).
- Registrada **antes** de `GET /:id` (`admin/routes/eventos.js:76`) y después de `GET /municipios` (`:66`).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `municipio` | MongoId (string) | Sí | `isString().bail().isMongoId()`; mensaje `"El municipio debe ser un ID válido"` (`admin/helpers/cuerpo-evento.js:95`). Debe existir en `Municipio` (`MUNICIPIO_NO_EXISTE`, `admin/helpers/lugar-evento.js:20`) |
| body | `localidadClave` | string | Sí | `isString().bail().matches(/^\d{4}$/)`; mensaje `"La localidad debe ser una clave INEGI de 4 dígitos"` (`admin/helpers/cuerpo-evento.js:96`). Debe pertenecer al municipio (`LOCALIDAD_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:22`) |
| body | `nombre` | string | Sí | `isString()` (`"El nombre debe ser texto"`, `admin/helpers/cuerpo-evento.js:99`) → después `crearValidadorTexto({ campo: 'nombre', etiqueta: 'El nombre', opcional: false, min: 2, max: 80 })` (`admin/helpers/cuerpo-evento.js:103`; `LIMITES_NOMBRE_ASENTAMIENTO = { min: 2, max: 80 }`, `models/Asentamiento.js:16`): `trim`; no vacío (`"El nombre no puede ir en blanco."`); regex Unicode `TEXTO_PERMITIDO_REGEX` (`"El nombre contiene caracteres no permitidos."`); 2–80 unidades UTF-16 (`"El nombre debe tener al menos 2 caracteres."` / `"El nombre no puede exceder 80 caracteres."`); solo enlaces Google Maps (`URL_NOT_ALLOWED`); **una línea** (`TEXTO_UNA_LINEA`, `"El nombre debe ir en una sola línea."`, `admin/helpers/cuerpo-evento.js:36`) |
| body | `tipo` | string | Sí | `isString().bail().isIn(TIPOS_ASENTAMIENTO)`; mensaje `"Tipo de asentamiento inválido"` (`admin/helpers/cuerpo-evento.js:97`). Enum (`models/Asentamiento.js:12-15`): `barrio`, `colonia`, `pueblo`, `sección`, `fraccionamiento`, `unidad habitacional`, `conjunto habitacional`, `ejido`, `otro` |
| body | `punto` | arreglo `[lng, lat]` | Sí | `custom((v) => v !== null && esPunto(v))`: arreglo de 2 números finitos con `|lng| ≤ 180`, `|lat| ≤ 90`; `null`, ausente, `["a",1]` o arreglo de otra longitud → `"El punto debe ser [longitud, latitud]"` (`admin/helpers/cuerpo-evento.js:98`; `esPunto` `:69-70`). Además debe caer **dentro** del polígono del municipio (`PUNTO_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:28-32`, vía `guardarAsentamiento` `:46`) |

- **Campos ignorados:** `clave`, `geometry`, `origen`, `creadoPor`, `location` y `_id` enviados en el body no se usan: el controlador solo desestructura `{ municipio, localidadClave, nombre, tipo, punto }` (`admin/controllers/eventos.js:133`) y `guardarAsentamiento` fija `location = { type: 'Point', coordinates: punto }` (`admin/helpers/lugar-evento.js:45`), `origen: 'tlaxapp'` (`:52`) y `creadoPor: req.admin._id` (`admin/controllers/eventos.js:134`).
- **Orden de precedencia:** los errores de `validarAsentamiento` (`validarCampos`) ganan a los de `validarNombreAsentamiento`; con datos válidos en forma, `guardarAsentamiento` valida municipio/localidad/punto (`comprobarLugar`) **antes** de comprobar duplicados (`admin/helpers/lugar-evento.js:46-50`).

### Ejemplo de request
```http
POST /api/v1/admin/eventos/asentamientos
Content-Type: application/json
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…

{
  "municipio": "665f0c0a1b2c3d4e5f607183",
  "localidadClave": "0001",
  "nombre": "Colonia Nueva",
  "tipo": "colonia",
  "punto": [-97.92, 19.31]
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **201** (`admin/controllers/eventos.js:135`: `responder(res, { status: 201, msg: 'Asentamiento agregado', data })`)
- Cuerpo (`serializarAsentamiento`, `admin/helpers/lugar-evento.js:35`):
```json
{
  "success": true,
  "msg": "Asentamiento agregado",
  "data": {
    "id": "6954a1b2c3d4e5f607182930",
    "nombre": "Colonia Nueva",
    "tipo": "colonia",
    "localidadClave": "0001"
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `msg` es literal `"Asentamiento agregado"` (`admin/controllers/eventos.js:135`). `data` tiene **solo** esos 4 campos: `id` (ObjectId serializado a string), `nombre` (trim), `tipo`, `localidadClave`. No devuelve `location`, `geometry`, `origen`, `creadoPor` ni `municipio`.
- `nombre` se guarda con `trim` (`admin/helpers/lugar-evento.js:52` → `models/Asentamiento.js:31`); `"  Mariano Matamoros "` se guarda como `"Mariano Matamoros"` (test `test/integration/admin-eventos.test.js`).
- Ya queda disponible en `GET /municipios` y se puede usar en `POST /` y `PUT /:id` de eventos.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` con `field` y `code: "field"`: `municipio` (`"El municipio debe ser un ID válido"`), `localidadClave` (`"La localidad debe ser una clave INEGI de 4 dígitos"`), `tipo` (`"Tipo de asentamiento inválido"`), `punto` (`"El punto debe ser [longitud, latitud]"`), `nombre` (`"El nombre debe ser texto"`) | `admin/helpers/cuerpo-evento.js:94-100` → `admin/routes/eventos.js:72` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` con `field: "nombre"`, `code`: `field` (vacío, longitud 2-80, caracteres no permitidos), `TEXTO_UNA_LINEA` (salto de línea), `URL_NOT_ALLOWED` (enlace no Google Maps), `invalid` (`Debe ser texto`) | `admin/routes/eventos.js:73` → `admin/helpers/cuerpo-evento.js:49-66,102-105` → `middlewares/validar-texto.js:85-102` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El municipio indicado no existe" (`field: municipio`, `code: MUNICIPIO_NO_EXISTE`) | `admin/helpers/lugar-evento.js:9,20` (vía `guardarAsentamiento`, `:46`; `admin/controllers/eventos.js:134`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La localidad no pertenece al municipio seleccionado" (`field: localidadClave`, `code: LOCALIDAD_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:9,22` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El punto está fuera del municipio seleccionado" (`field: punto`, `code: PUNTO_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:9,32` |
| 409 | `CONFLICT` | Conflict | "Ese barrio o colonia ya existe en la localidad" | `admin/helpers/lugar-evento.js:49-54` (comprobación con `collation(COLACION_NOMBRE)` `:50`, y por el índice único ante `E11000` `:54`; clase `errors/error-classes.js:105`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:crear" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | fallo no controlado de BD (un `E11000` es 409; cualquier otro error de `Asentamiento.create` pasa al error handler; verificado en test) | `admin/helpers/lugar-evento.js:54-55` → `middlewares/error-handler.js:115-125` |

- **Duplicado (409):** la comprobación es por `(municipio, localidadClave, nombre)` **sin distinguir acentos ni mayúsculas** (`COLACION_NOMBRE = { locale: 'es', strength: 1 }`, `models/Asentamiento.js:18`) y **sin mirar `tipo`**: `"JESUS"` choca con `"Jesús"` aunque venga con otro `tipo` (test `test/integration/admin-eventos.test.js`: «un nombre repetido en la localidad → 409, sin distinguir acentos, tipo ni clics simultáneos»). El índice único parcial `(municipio, localidadClave, nombre)` con `origen: 'tlaxapp'` (`models/Asentamiento.js:64-67`) cierra la carrera de dos altas simultáneas con distinto `tipo` (C3 del code review; test «dos altas simultáneas con el mismo nombre y distinto tipo: solo entra una»). El **mismo nombre en otra localidad u otro municipio sí se permite** (test «el mismo nombre en otro municipio sí se puede»). Contra los de INEGI (`origen: 'inegi'`), la comprobación previa con collation también encuentra el repetido (`Asentamiento.exists(...).collation(...)`, `admin/helpers/lugar-evento.js:50`), aunque el índice separa por `tipo`.

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`, `Cookie: adminAccessToken=…`, `credentials: 'include'`; el `Origin` debe estar en la allow-list (CSRF).
- Es el alta para el «falta un barrio o colonia» del panel (spec `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` §3.4): todo es obligatorio; `punto` debe caer dentro del municipio (el del GPS o el centro de la localidad).
- Con `201`, agregar `data` al catálogo local de `GET /municipios` (campo `asentamientos` de su municipio) y seleccionarlo **sin volver a pedir todo el catálogo**. Los `201` devuelven el `id` para asignarlo como `asentamiento` del evento.
- **No se puede editar ni eliminar** por API: pedir confirmación antes de guardar (spec §3.4). Un `409 CONFLICT` es definitivo (salvo que el nombre sea distinto en otra localidad): no reintentar.
- `tipo` es enum cerrado: ofrece solo los 9 valores de `TIPOS_ASENTAMIENTO` (`barrio`, `colonia`, `pueblo`, `sección`, `fraccionamiento`, `unidad habitacional`, `conjunto habitacional`, `ejido`, `otro`); el valor debe coincidir tal cual (minúsculas, con acento en `sección`).
- `localidadClave` debe ser la clave de 4 dígitos del municipio elegido (p. ej. `"0001"`); si el catálogo la trae como texto, pasarla tal cual.
- Comparte limiter de escritura `adminEventosEscrituraLimiter` (15 min/120 por cuenta de admin, `ADMIN_EVENTOS_BLOCKED`) con el resto de escrituras de eventos (`PUT/POST`); un `429` trae `Retry-After` y `RateLimit-*`.
- Un fallo de BD que no sea duplicado devuelve `500 INTERNAL_ERROR` (nunca 409).

---

## [GET] /api/v1/admin/eventos/:id

**Descripción:** Ficha completa de un evento del panel, con los demás días de su serie, cuántas personas distintas recibirían un aviso por sendos cambios y el estado de los correos de V4b (`correoPorAvisar`, `correos`).
**Archivo de ruta:** `admin/routes/eventos.js:76`
**Controlador:** `admin/controllers/eventos.js` — `obtenerEvento` (`:167-196`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:leer')` → `adminEventosLecturaLimiter` → `param('id').isMongoId()` → `validarCampos` → `obtenerEvento` (`admin/routes/eventos.js:38,76`).
- Permiso: `eventos:leer`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El ID del evento no es válido').isMongoId()` (`admin/routes/eventos.js:38`) |

### Ejemplo de request
```http
GET /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:186-195`, sin `msg`): todos los campos de la lista + `otrosDias` + `personasPorAvisar` + `correoPorAvisar` + `correos` (V4b):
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
      "municipioNombre": "Huamantla",
      "clave": "0001",
      "nombre": "Huamantla",
      "asentamiento": { "id": "6954a1b2c3d4e5f607182930", "nombre": "Mariano Matamoros", "tipo": "pueblo" }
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

- `otrosDias`: **todos** los demás días de la misma `serie` (no excluye borradores ni cancelados ni terminados), ordenados por `inicio` (`admin/controllers/eventos.js:177-180,189`); `[]` si el evento no tiene serie (`:180`). Desde V2c cada día es `{ id, inicio, fin, finEstimado, revision, estado }` (`select('inicio fin finEstimado revision estado')`, `:179`; mapeo `({ _id, finEstimado = false, ...dias }) => ({ id: _id, ...dias, finEstimado })`, `:189`): `finEstimado` siempre booleano (los documentos anteriores a V2c salen en `false`; test `test/integration/admin-eventos.test.js:982-991`). **No trae localidad ni asentamiento** (si necesitas el asentamiento de otro día, abre su ficha).
- `localidad.asentamiento`: `{ id, nombre, tipo } | null` (`admin/helpers/lugar-evento.js:110`); `null` si el evento no tiene asentamiento o si el `Asentamiento` ya no existe.
- `personasPorAvisar`: `{ dia, serie }` = número de **personas distintas** (`AsistenciaEvento.distinct('usuario')`) con asistencia en eventos `revision: 'aprobado'`, `estado != 'cancelado'` y `fin > ahora` (`filtroCancelables`, `:120-122,169-172`). `dia` cuenta las asistencias al evento `:id`; `serie` a todos los días de la serie; sin serie, `serie === dia` (`:189-191`). Quien va a varios días cuenta una vez.
- **`correoPorAvisar` (V4b)** (`admin/controllers/eventos.js:169-172,192`; `correoPorAvisar`, `helpers/correos-eventos.js:207-234`): `{ dia: { personas, aTiempo }, serie: { personas, aTiempo } }`; sin serie, `serie === dia`. `personas` = cuentas **elegibles** para correo (`estatus: 1`, `email_validated: true`, no eliminadas; en `NODE_ENV=development` solo cuentas de `CAMPANAS_DEV_URLS`) con asistencia en días vivos (aprobados, no cancelados, `fin > ahora`). `aTiempo` = cuántas alcanzarían a recibirlo **antes de que empiece** el día más próximo de ese filtro (`limite` = `inicio` del primer evento por fecha), según la cola actual (`pendiente` + `enviando`) y la cuota de `info` (40/h, 100/día con `uso: 'aviso'`); es **aproximado** (búsqueda binaria sobre la estimación de `helpers/estimacion-correo.js`). Si no hay usuarios, `{ personas: 0, aTiempo: 0 }`.
- **`correos` (V4b)** (`admin/controllers/eventos.js:174,183-184,193`; `resumenCorreos`, `helpers/correos-eventos.js:188-201`): `{ dia, serie }` con `{ pendientes, enviados, omitidos, fallidos, inciertos }` contando `AsistenciaEvento.correoAviso` por `estado`. `pendientes` suma `pendiente` + `enviando`. Sin serie, `serie === dia`. Son solo conteos: nunca sale quién ni el contenido.
- **`Evento.correoCambio` nunca sale** en esta respuesta (ni en la lista ni en la ficha): `serializar` (`admin/controllers/eventos.js:85-108`) no lo incluye (hay tests que lo verifican). Tampoco sale `asentamiento` como campo de primer nivel del evento: solo dentro de `localidad`.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El ID del evento no es válido" }` | `admin/routes/eventos.js:38,76` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:73` (vía `:168`, `buscarEvento`) |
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
- **`localidad.asentamiento` (2026-12-31):** `{ id, nombre, tipo } | null` (`admin/helpers/lugar-evento.js:110`). Mostrar «Mariano Matamoros, Huamantla»; si su `nombre` es igual al de la localidad sin distinguir acentos ni mayúsculas, mostrarlo una sola vez. `otrosDias` **no** trae localidad ni asentamiento.

---

## [POST] /api/v1/admin/eventos

**Descripción:** Crea un evento. Siempre nace como **borrador** (`revision: "borrador"`, `estado: "programado"`, `version: 0`) con `creadoPor` = admin de la sesión. Responde **201**. Desde V2c `fin` es **opcional**: sin `fin` o con `fin: null` se guarda `fin = inicio + 4 h` con `finEstimado: true` (si se manda una fecha, es el fin real con `finEstimado: false`).
**Archivo de ruta:** `admin/routes/eventos.js:78-83`
**Controlador:** `admin/controllers/eventos.js` — `crearEvento` (`:201-207`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena de middlewares (en orden): `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:crear')` → `adminEventosEscrituraLimiter` → `validarFechasYLugar()` (`inicio`, `fin`, `municipio`, `localidadClave`, `asentamiento`, `punto`) → `validarCampos` → `validarTextosEvento(['titulo','descripcion','lugar','costo','fuente'])` → `crearEvento` (`admin/routes/eventos.js:78-83`).
  - `validarTextosEvento` va **después** de `validarCampos` porque sus errores llevan `code` propio y `validarCampos` no los sabe leer (`test/admin-eventos-rutas.test.js:175-192`).
- Permiso: `eventos:crear`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `titulo` | string | Sí | `trim()`; regex Unicode `TEXTO_PERMITIDO_REGEX` (`/^[\p{L}\p{N}\p{P}\p{S}\p{M}\p{Z}\t\n\r\u200D\uFE0F\uFE0E]*$/u`); no vacío ("El título no puede ir en blanco."); `min 3` / `max 80` unidades UTF-16; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`) (`admin/helpers/cuerpo-evento.js:15-36`; `models/Evento.js:27-34`) |
| body | `descripcion` | string | No | igual que `titulo` pero **multilínea** (`\r\n`/`\r` → `\n`, `admin/helpers/cuerpo-evento.js:59`), `max 1500`, sin mínimo; enlaces solo Google Maps (`URL_NOT_ALLOWED`) |
| body | `inicio` | string ISO 8601 **con zona horaria** | Sí | `isString().bail().isISO8601({ strict: true, strictSeparator: true }).bail().matches(/T.*(Z|[+-]\d{2}:\d{2})$/)`; mensaje `"El inicio debe ser una fecha y hora con zona horaria (por ejemplo 2027-02-06T11:00:00-06:00)"` (`admin/helpers/cuerpo-evento.js:12-13,76-79`). Rechaza fecha sin zona, fecha irreal (`2027-02-30`), número, arreglo, `null` (`test/integration/admin-eventos.test.js:157-171`) |
| body | `fin` | string ISO 8601 con zona horaria, o `null`, u omitido | **No** (V2c) | `body('fin', mensaje('fin')).optional({ values: 'null' })` + `isString().bail().isISO8601({ strict: true, strictSeparator: true }).bail().matches(/T.*(Z|[+-]\d{2}:\d{2})$/)` (`admin/helpers/cuerpo-evento.js:76-84`); mensaje `"El fin debe ser una fecha y hora con zona horaria (por ejemplo 2027-02-06T11:00:00-06:00)"` (`:80`). **Ausente u omitido, o `null`** → `datosDeEvento` marca `finEstimado: true` y `ajustarFin` calcula `fin = inicio + 4 h` (`admin/helpers/cuerpo-evento.js:114-117`; `models/Evento.js:176-178`). **Una fecha** → fin real y `finEstimado: false`; además el modelo exige `fin > inicio` y duración ≤ 24 h (`models/Evento.js:182-186`). `""`, un número/arreglo/objeto o una fecha sin zona → `422 VALIDATION_FAILED` en `field: "fin"` (`code: "field"`; test `test/integration/admin-eventos.test.js:914-921`). `finEstimado` enviado en el body **se ignora** |
| body | `municipio` | MongoId (string) | Sí | `isString().bail().isMongoId()`; mensaje `"El municipio debe ser un ID válido"` (`admin/helpers/cuerpo-evento.js:85`). Debe existir en `Municipio` (`MUNICIPIO_NO_EXISTE`, `admin/helpers/lugar-evento.js:20`) |
| body | `localidadClave` | string | Sí | `isString().bail().matches(/^\d{4}$/)`; mensaje `"La localidad debe ser una clave INEGI de 4 dígitos"` (`admin/helpers/cuerpo-evento.js:86`). Debe pertenecer al municipio (`LOCALIDAD_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:22`) |
| body | `asentamiento` | MongoId (string) o `null`, u omitido | No (2026-12-31) | `body('asentamiento', 'El asentamiento debe ser un ID válido').optional({ values: 'null' }).isString().bail().isMongoId()` (`admin/helpers/cuerpo-evento.js:88`): `null` u omitido = sin asentamiento; `""` o id no MongoId → `422 VALIDATION_FAILED` en `field: "asentamiento"` (`code: "field"`). Debe existir y ser **de la misma `localidadClave` y `municipio`** del evento: si no → `422 VALIDATION_FAILED` con `field: "asentamiento"`, `code: "ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD"`, `"El barrio o colonia no pertenece a la localidad seleccionada"` (`admin/helpers/lugar-evento.js:24-26`, vía `comprobarLugar`, `admin/controllers/eventos.js:204`) |
| body | `lugar` | string | Sí | `trim()`; regex Unicode; no vacío; `min 2` / `max 100`; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`) |
| body | `punto` | arreglo `[lng, lat]` o `null` | No | `optional().custom(esPunto)`: `null` o arreglo de 2 números finitos con `|lng| ≤ 180`, `|lat| ≤ 90`; mensaje `"El punto debe ser [longitud, latitud] o null"` (`admin/helpers/cuerpo-evento.js:69-70,89`). Si viene, debe estar **dentro** del polígono del municipio (`PUNTO_FUERA_DEL_MUNICIPIO`, `admin/helpers/lugar-evento.js:28-32`) |
| body | `costo` | string | No | `trim()`; regex Unicode; `max 60`; una línea (`TEXTO_UNA_LINEA`); solo enlaces Google Maps (`URL_NOT_ALLOWED`). Ausente/`null` guarda `''` (`test/integration/admin-eventos.test.js:188-190`) |
| body | `fuente` | string | No (obligatoria para publicar) | `trim()`; `matches(TEXTO_PERMITIDO_REGEX)` ("La fuente contiene caracteres no permitidos."); `length ≤ 300` ("La fuente no puede exceder 300 caracteres."); **una línea** (`TEXTO_UNA_LINEA`); **admite enlaces de cualquier sitio** (no pasa por `crearValidadorTexto`, `admin/helpers/cuerpo-evento.js:27-31`). Ausente/`null` guarda `''` |

- **Campos ignorados en el alta:** `aviso`, `revision`, `estado`, `version`, `serie`, `publicador`, `cartel`, `creadoPor` y **`finEstimado`** enviados en el body no se usan (`datosDeEvento`, `admin/helpers/cuerpo-evento.js:108-122`; `crearEvento`, `admin/controllers/eventos.js:202`; verificado en `test/integration/admin-eventos.test.js:130-143,546-550,914-921`). El marcador solo lo decide `fin`: con `fin` fecha → `false`; sin `fin`/`null` → `true`.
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
  "asentamiento": "6954a1b2c3d4e5f607182930",
  "lugar": "Explanada municipal",
  "punto": [-98.25, 19.35],
  "costo": "$80",
  "fuente": "https://www.facebook.com/municipio/posts/123"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

Para crear un evento **sin hora de fin** (V2c), omitir `fin` o enviar `"fin": null`; el ejemplo de respuesta de abajo muestra el caso con fin real (`finEstimado: false`); con fin estimado, `fin` sería `inicio + 4 h` y `finEstimado: true`. `asentamiento` es opcional: omitirlo o mandar `null` deja el evento sin barrio/colonia (o `""`/id inválido → 422).

### Ejemplo de response — éxito
- Código de estado: **201** (`admin/controllers/eventos.js:206`; `responder(res, { status: 201, msg: 'Evento creado como borrador', data })`)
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
      "municipioNombre": "Huamantla",
      "clave": "0001",
      "nombre": "Huamantla",
      "asentamiento": { "id": "6954a1b2c3d4e5f607182930", "nombre": "Mariano Matamoros", "tipo": "pueblo" }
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

`msg` es literal `"Evento creado como borrador"` (`admin/controllers/eventos.js:206`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` `field: inicio`/`fin`/`municipio`/`localidadClave`/`asentamiento`/`punto`, `code: "field"`, mensajes en español de la tabla. `fin` opcional/null (V2c): `fin: ""`, tipo inválido o fecha sin zona → `field: "fin"`, `code: "field"`. `asentamiento: ""` o no MongoId → `field: "asentamiento"`, `code: "field"` (`"El asentamiento debe ser un ID válido"`) | `admin/helpers/cuerpo-evento.js:74-90` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` `code: TEXTO_UNA_LINEA` (campo de una línea con salto) / `URL_NOT_ALLOWED` (enlace no Google Maps en `titulo`/`descripcion`/`lugar`/`costo`) / `field` (longitud, vacío, caracteres) / `invalid` (`Debe ser texto`) | `admin/routes/eventos.js:82` → `admin/helpers/cuerpo-evento.js:50-67` → `middlewares/validar-texto.js:85-102` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "fin", code: "invalid", message: "El fin debe ser posterior al inicio" }` o `"El evento no puede durar más de 24 horas"` | `models/Evento.js:184-185` → `admin/controllers/eventos.js:203` → `:62-65` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El municipio indicado no existe" (`field: municipio`, `code: MUNICIPIO_NO_EXISTE`) | `admin/helpers/lugar-evento.js:9,20` (vía `admin/controllers/eventos.js:204`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La localidad no pertenece al municipio seleccionado" (`field: localidadClave`, `code: LOCALIDAD_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:9,22` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El barrio o colonia no pertenece a la localidad seleccionada" (`field: asentamiento`, `code: ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD`) | `admin/helpers/lugar-evento.js:9,25` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El punto está fuera del municipio seleccionado" (`field: punto`, `code: PUNTO_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:9,32` |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:crear" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado (BD/Cloudinary) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`, `Cookie: adminAccessToken=…`, `credentials: 'include'`; el `Origin` debe estar en la allow-list (CSRF).
- El evento creado **no se publica** en este paso: llamar a `POST /:id/publicar` después. Sin `fuente` el borrador se crea igual (`fuente: ''`) pero no se podrá publicar (`FUENTE_REQUIRED`).
- **Sin hora de fin (V2c):** para crear un evento que solo anuncia a qué hora empieza, **omitir `fin` o mandar `null`** (no `""`: da 422). La respuesta 201 trae `fin` (calculado, `inicio + 4 h`) y `finEstimado: true`. Mostrar «sin hora de fin», nunca la hora calculada, y advertir en el formulario que a las 4 h el evento se da por terminado (sale de la lista de la app y ya no se edita ni se cancela; si dura más, como una feria, hay que escribir `fin`). `finEstimado` en el body se ignora: el marcador lo decide `fin`.
- **`asentamiento` (2026-12-31):** opcional; si se envía, debe ser el `id` de un asentamiento de la **misma localidad** (también del mismo municipio) del catálogo de `GET /municipios`; si queda fuera o no existe → `422 ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` en `field: "asentamiento"`. `null`/omitido = evento sin barrio/colonia. `""` es 422 en `field: "asentamiento"` (no equivale a «sin asentamiento»). La respuesta lo devuelve en `localidad.asentamiento` (`{ id, nombre, tipo } | null`).
- Si la UI muestra el error de `fin` como "fecha inválida", distinguir: los errores de validación de formato salen en `errors[]` con `field: "fin"` y `code: "field"` (`admin/routes/eventos.js:85-91`; validador en `admin/helpers/cuerpo-evento.js:76-84`), los de duración llegan del modelo con `code: "invalid"` (`"El fin debe ser posterior al inicio"`, `"El evento no puede durar más de 24 horas"`). Un `fin: ""` es error de formato en `field: "fin"` (no equivale a «sin fin»; hay que omitirlo o mandar `null`).
- `inicio` (y `fin` si se manda) deben enviarse **con zona horaria** (p. ej. `-06:00`): sin ella el backend rechaza con 422 para evitar que el servidor asuma UTC.
- Los textos de una línea (`titulo`, `lugar`, `costo`, `fuente`) rechazan saltos de línea (`TEXTO_UNA_LINEA`); `descripcion` sí es multilínea.
- `fuente` es el único campo que admite URLs arbitrarias (Facebook, página municipal): solo se ve en el panel. En el resto de textos solo se permiten enlaces de Google Maps.
- El `punto` debe estar dentro del municipio; para cambiar de municipio sin punto, enviar `punto: null` en la edición.

---

## [PUT] /api/v1/admin/eventos/:id

**Descripción:** Edición **parcial** de un evento. Solo cambia los campos enviados. En un evento `aprobado`, cambiar `inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave` o `asentamiento` exige `aviso`; cuando lo exige, marca el evento como `modificado`, sube `version` y guarda el `aviso`. **V2c:** `fin` es opcional/`null` (sin él o con `null` el evento pasa a fin estimado `inicio + 4 h`, con `finEstimado: true`; una fecha lo deja real); **anunciar por primera vez una hora real en un evento publicado con fin estimado NO exige `aviso`** (no sale en `cambiosPorAvisar` ni sube `version`); cambiar una hora real o volver a quitarla sí exige `aviso`. **Asentamientos (2026-12-31):** `asentamiento` opcional (MongoId de la misma localidad o `null` para quitarlo); en un evento aprobado **sin** asentamiento (`null`), indicarlo por primera vez **no exige `aviso`** (misma excepción que el fin estimado); cambiarlo a otro o quitarlo sí exige `aviso`. Un borrador se edita sin aviso. La respuesta 200 informa `cambiosPorAvisar` y, desde V4b, `avisoPorCorreo` (si el cambio es de última hora y manda correo además del aviso in-app).
**Archivo de ruta:** `admin/routes/eventos.js:85-91`
**Controlador:** `admin/controllers/eventos.js` — `actualizarEvento` (`:210-258`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarFechasYLugar({ parcial: true })` (`inicio`, `fin`, `municipio`, `localidadClave`, `asentamiento`, `punto` opcionales) → `validarCampos` → `validarTextosEvento(['titulo','descripcion','lugar','costo','fuente','aviso'], { parcial: true })` → `actualizarEvento` (`admin/routes/eventos.js:85-91`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El ID del evento no es válido').isMongoId()` (`admin/routes/eventos.js:38`) |
| body | `titulo` | string | No | Igual que en el alta (`3-80`, una línea, regex Unicode, sin URLs ajenas). No se puede vaciar: `''` → "El título no puede ir en blanco." (`admin/helpers/cuerpo-evento.js:16-17,33`) |
| body | `descripcion` | string | No | Igual que en el alta (`≤1500`, multilínea); `''` o `null` la vacían (`admin/helpers/cuerpo-evento.js:60,110-111`) |
| body | `inicio` | string ISO 8601 con zona horaria | No | Mismo validador que el alta (`parcial: true` ⇒ `.optional()`, `admin/helpers/cuerpo-evento.js:75-79`). El modelo exige `fin > inicio` y duración ≤ 24 h (`models/Evento.js:182-186`, `test/integration/admin-eventos.test.js:564-573`). Si el evento tiene `finEstimado: true`, cambiar `inicio` **recorre el `fin` estimado solo** (`evento.ajustarFin()`, `admin/controllers/eventos.js:220`; `models/Evento.js:176-178`); si tiene fin real, `fin` no se mueve (test `test/integration/admin-eventos.test.js:1014-1023`) |
| body | `fin` | string ISO 8601 con zona horaria, `null`, u omitido | No | Mismo validador que el alta (opcional también aquí; `null` aceptado: `body('fin').optional({ values: 'null' })`, `admin/helpers/cuerpo-evento.js:84`). Regla V2c (`admin/helpers/cuerpo-evento.js:114-117`): **una fecha** → fin real, `finEstimado: false`; **`null`** → fin estimado, `finEstimado: true`, `fin = inicio + 4 h`; **omitido** → no cambia nada (si ya era estimado, `ajustarFin` lo recorre con el `inicio` vigente o nuevo). `finEstimado` enviado en el body **se ignora** (ni se pone ni se quita; test `test/integration/admin-eventos.test.js:994-1002`). `""` o fecha sin zona/inválida → `422 VALIDATION_FAILED` en `field: "fin"` (`code: "field"`). El modelo valida `fin > inicio` y duración ≤ 24 h (`models/Evento.js:182-186`); poner un `fin` explícito inválido a un estimado → 422 en `fin` y no toca la BD (test `:1006-1012`) |
| body | `municipio` | MongoId | No | `isMongoId()`; si se envía, debe existir (`MUNICIPIO_NO_EXISTE`) y la localidad/punto/asentamiento vigentes deben seguir siendo válidos (`admin/controllers/eventos.js:250`; `test/integration/admin-eventos.test.js:273-276`). Al cambiar de municipio, mandar también `localidadClave`, `punto` y `asentamiento` (spec panel §3) |
| body | `localidadClave` | string `^\d{4}$` | No | Debe pertenecer al municipio vigente (`LOCALIDAD_FUERA_DEL_MUNICIPIO`). Al cambiar solo de localidad, mandar también `asentamiento` (o `null`): el asentamiento anterior quedaría fuera (`ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD`; spec §3) |
| body | `asentamiento` | MongoId o `null`, u omitido | No (2026-12-31) | Mismo validador que el alta (`admin/helpers/cuerpo-evento.js:88`): `optional({ values: 'null' })`; `null` lo quita (`datosDeEvento` lo copia tal cual, `:110-111`); `""` o id no MongoId → 422 en `field: "asentamiento"` (`code: "field"`); si no existe o es de otra localidad/municipio → `422 ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` en `field: "asentamiento"` cuando corresponda validar lugar (`admin/helpers/lugar-evento.js:24-26`; test «el del evento debe existir y ser de su localidad, también al editar»). Cambiar `localidadClave` sin mandar `asentamiento: null` ni uno de la nueva localidad → `ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` (test) |
| body | `lugar` | string | No | Igual que el alta (`2-100`, una línea, sin URLs ajenas); no se puede vaciar |
| body | `punto` | `[lng, lat]` o `null` | No | `optional().custom(esPunto)`; `null` lo quita (`datosDeEvento` lo traduce a `undefined`, `admin/helpers/cuerpo-evento.js:118-120`); si viene, debe estar dentro del municipio (el vigente o el nuevo) |
| body | `costo` | string | No | Igual que el alta (`≤60`, una línea); `''` o `null` lo vacían |
| body | `fuente` | string | No | Igual que el alta (`≤300`, una línea, cualquier enlace). En un aprobado no puede quedar vacía: `''` → error de modelo en `fuente` (`"La fuente es obligatoria para publicar"`, `models/Evento.js:187-189`; `test/integration/admin-eventos.test.js:265-267`) |
| body | `aviso` | string | Condicional | Mismo validador de texto que el alta: `5-200`, una línea, sin URLs ajenas, `trim` (`admin/helpers/cuerpo-evento.js:21,33-36`). **Obligatorio** solo si en un evento `aprobado` hay un cambio importante **que no sea «pasar de fin estimado a una hora real» ni «indicar el asentamiento por primera vez»**: cambiar `inicio`, `lugar`, `punto`, `municipio`, `localidadClave`, cambiar el asentamiento a otro o quitarlo, cambiar `fin` real o quitar un fin real exigen `aviso`; anunciar por primera vez una hora real sobre un fin estimado **no** (V2c) y poner un asentamiento donde había `null` **tampoco** (2026-12-31, `admin/controllers/eventos.js:223-225,230-232`). Si no hay cambios importantes, el controlador lo **ignora** (`:230-246`), pero el validador de texto corre igual cuando viene presente (`admin/helpers/cuerpo-evento.js:53-61`) |

- **Campos ignorados:** `revision`, `estado`, `version`, `serie`, `publicador`, `cartel`, `creadoPor` y **`finEstimado`** no se tocan desde el body (`datosDeEvento`, `admin/helpers/cuerpo-evento.js:108-122`). El marcador solo cambia según `fin` (fecha → `false`; `null` → `true`; omitido → igual).
- **Sin cuerpo** (`PUT` sin body/vacío): `req.body ??= {}` en `validarTextosEvento` (`admin/helpers/cuerpo-evento.js:52`) → responde `200` sin cambios (`test/integration/admin-eventos.test.js:290-293`).

**Reglas de negocio de la edición** (`admin/controllers/eventos.js:213-258`):
1. Si el evento `estado === 'cancelado'` → `409 EVENTO_CANCELADO` (`exigirEditable`, `:79`).
2. Si está `aprobado` y `fin <= ahora` → `409 EVENTO_TERMINADO` (`:80`). Un **borrador** con fecha pasada **sí** se edita (`test/integration/admin-eventos.test.js:278-288`).
3. Se aplica `evento.set(datosDeEvento(req.body))` y luego `evento.ajustarFin()` (`:219-220`): si quedó `finEstimado`, el `fin` se recalcula como `inicio + 4 h`.
4. Se compara la «foto» de los **7** campos importantes antes/después (`CAMPOS_IMPORTANTES`, `:37`; `fotoDe`, `:52`); la comparación de `punto` usa `coordinates.join(',')` o `''` (`:47`); la de `fin` usa `valorComparable.fin = (e) => (e.finEstimado ? null : e.fin.getTime())` (`:44-45`), así que un fin estimado vale `null`; la de `asentamiento` es `String(e.asentamiento)` o `null` (`:50`). `cambios = CAMPOS_IMPORTANTES.filter((c) => antes[c] !== despues[c])` (`:224`). `seAnuncia = (c) => ['fin', 'asentamiento'].includes(c) && antes[c] === null` (`:223`): **pasar de fin estimado (`null`) a una hora real** o **poner un asentamiento donde había `null`** no cuenta como cambio que se avisa. `porAvisar = evento.revision === 'aprobado' ? cambios.filter((c) => !seAnuncia(c)) : []` (`:225`). Quitar el asentamiento (`null`) o cambiarlo por otro **sí** se avisa.
5. Validaciones de la edición:
   - si `porAvisar.length > 0` y no viene `aviso` (ausente o cadena vacía) → `422` con `field: "aviso"`, `code: "AVISO_REQUIRED"`, `"Explica qué cambió: se avisará a quienes van a ir"` (`:230-232`);
   - **para todo cambio en un evento `aprobado` (aunque `porAvisar` esté vacío)**, si el evento quedó terminado (`fin <= ahora`, posible con un `fin` real en el pasado o con un `inicio` movido que deje el fin estimado en el pasado) → `422` con `field: "fin"`, `code: "FECHA_PASADA"`, `"El fin debe ser una fecha futura"` (`:234-236`; p. ej. mover un aprobado a fechas pasadas, `test/integration/admin-eventos.test.js:268-270`; `fin` real que lo deja terminado, `:944-951`);
   - si hay `porAvisar.length > 0`: `estado = 'modificado'`, `version += 1`, `aviso = req.body.aviso` y, si `porCorreo`, `correoCambio` (`:237-246`). Si `porAvisar` está vacío (incluido anunciar la hora real de un estimado o indicar la colonia por primera vez), el evento no pasa a `modificado` ni sube `version` (`test/integration/admin-eventos.test.js:931-941,1027-1038` y test «publicado: precisar la colonia por primera vez no avisa; cambiarla o quitarla, sí»).
   - `porCorreo` (`:227-228`): `porAvisar` contiene algún campo de `CAMPOS_CORREO` (**todos los importantes menos `fin`**; **incluye `asentamiento`** casualmente, `:39`) y `min(inicio anterior, inicio nuevo) − ahora < 24 h`.
6. Solo si el documento quedó modificado se guarda (`:247-252`): `actualizadoPor = req.admin._id`, `validate()`, `comprobarLugar` si cambió alguno de `punto`/`municipio`/`localidadClave`/`asentamiento` (`CAMPOS_LUGAR`, `:41`), `save()`. Reenviar el formulario completo igual no cambia nada ni toca `updatedAt` (`test/integration/admin-eventos.test.js:258-263`).
7. Concurrencia: `save()` con `optimisticConcurrency`; si otra petición guardó antes → `VersionError` → `409 EVENTO_DESACTUALIZADO` (`admin/controllers/eventos.js:62`; `test/integration/admin-eventos.test.js:295-311`).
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
- Cuerpo (`admin/controllers/eventos.js:253-256`): evento serializado + `cambiosPorAvisar` (arreglo con los campos importantes efectivamente modificados, en el orden de `CAMPOS_IMPORTANTES`: `inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`, `asentamiento`; `[]` si no hubo cambios importantes, si solo se anunció por primera vez fin real o asentamiento, o el evento no estaba aprobado) + `avisoPorCorreo` (V4b):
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
      "municipioNombre": "Huamantla",
      "clave": "0001",
      "nombre": "Huamantla",
      "asentamiento": { "id": "6954a1b2c3d4e5f607182930", "nombre": "Mariano Matamoros", "tipo": "pueblo" }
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

`msg` es literal `"Evento actualizado"` (`admin/controllers/eventos.js:254`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"`, `"El ID del evento no es válido"` | `admin/routes/eventos.js:38,87` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[]` de `inicio`/`fin`/`municipio`/`localidadClave`/`asentamiento`/`punto` (`code: "field"`; `fin: ""`, tipo inválido o fecha sin zona → `field: "fin"`; `asentamiento: ""` o no MongoId → `field: "asentamiento"`) y de texto/aviso (`TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `field`, `invalid`) | `admin/helpers/cuerpo-evento.js:50-67,74-90`; `middlewares/validar-campos.js:28`; `middlewares/validar-texto.js:85-102` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Explica qué cambió: se avisará a quienes van a ir"; `errors[0] = { field: "aviso", code: "AVISO_REQUIRED", message }` | `admin/controllers/eventos.js:230-232` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El fin debe ser una fecha futura"; `field: "fin"`, `code: "FECHA_PASADA"` (aplica a **todo** cambio de un evento publicado que lo deje terminado, con o sin `aviso`; V2c) | `admin/controllers/eventos.js:234-236` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; errores de modelo (`code: "invalid"`): `fin` (`"El fin debe ser posterior al inicio"`, `"El evento no puede durar más de 24 horas"`), `fuente` (`"La fuente es obligatoria para publicar"`), `aviso` (`"El aviso es obligatorio si el evento cambia o se cancela"`), `titulo`/`lugar` (longitud) | `models/Evento.js:80-81,112-115,180-193` → `admin/controllers/eventos.js:249` → `:62-65` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El municipio indicado no existe" / "La localidad no pertenece al municipio seleccionado" / "El barrio o colonia no pertenece a la localidad seleccionada" / "El punto está fuera del municipio seleccionado" (`MUNICIPIO_NO_EXISTE`, `LOCALIDAD_FUERA_DEL_MUNICIPIO`, `ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD`, `PUNTO_FUERA_DEL_MUNICIPIO`) | `admin/helpers/lugar-evento.js:9,20,22,25,32` (vía `admin/controllers/eventos.js:250`) |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:73` (vía `buscarEvento`, `:211`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:79` (`exigirEditable`, vía `:212`; clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `admin/controllers/eventos.js:80` (clase `:215-219`) |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `admin/controllers/eventos.js:62` (`VersionError` en `save`, `:251`; clase `:229-233`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Para el `409 EVENTO_DESACTUALIZADO`: recargar con `GET /:id` y pedir al admin repetir la edición (el `detail` lo indica). No reintentar a ciegas.
- La comparación de `inicio`/`fin` es por `getTime()`: reenviar la misma fecha en otro formato ISO equivalente no cuenta como cambio (`admin/controllers/eventos.js:44,46`). La de `asentamiento` es por ObjectId como string o `null` (`:50`).
- `cambiosPorAvisar` contiene los campos importantes efectivamente modificados, en el orden de `CAMPOS_IMPORTANTES` (`inicio`, `fin`, `lugar`, `punto`, `municipio`, `localidadClave`, `asentamiento`; `admin/controllers/eventos.js:37`). Es útil para mostrar un resumen de lo que se avisará a quienes van a ir. En V4 (implementado): cuando no está vacío, tras enviar la respuesta se llama a `trasResponder('cambio de evento', () => avisarCambios({ ids: [evento._id] }))` (`admin/controllers/eventos.js:257`), que manda `evento_cambio` (in-app + push, no silenciable) a quienes tocaron «Voy a ir» y tienen `versionAvisada < version` (`helpers/avisos-eventos.js:210-246`). El cron de 5 minutos (`jobs/avisos-eventos.js:7`) completa lo que falte. La respuesta HTTP no espera al envío; un fallo del aviso no cambia el `200`.
- **`avisoPorCorreo` (V4b)**: `true` si el cambio avisado incluye alguno de `inicio`/`lugar`/`punto`/`municipio`/`localidadClave`/`asentamiento` (**no** solo `fin`) y `Math.min(previo.inicio, nuevo inicio) − ahora < 24 h` (`CAMPOS_CORREO`, `ULTIMA_HORA_MS`, `admin/controllers/eventos.js:39-40,227-228`). Cuando es `true`, `PUT` guarda `Evento.correoCambio` (`{ version, limite, antes: { inicio, lugar, municipio, localidadClave, asentamiento } }`, `models/Evento.js:49-63,161`, interno que **nunca sale en la API**). El correo no se manda en este endpoint: se **encola** en `AsistenciaEvento.correoAviso` al terminar el aviso in-app (`helpers/avisos-eventos.js:134-149`) y lo envía el cron cada 5 min (`jobs/avisos-eventos.js:10`; 10 por corrida, 40/h desde `info`, `incierto` no se reenvía). Con `avisoPorCorreo: false`, un cambio que no cumple la regla (p. ej. solo `fin` o con más de 24 h) no manda correo aunque sí mande `evento_cambio` in-app + push. No se puede cancelar el correo desde el panel hasta quitar «Voy a ir» (no mira `correo.sistema`).
- Si se cambia `municipio` sin enviar `punto: null` o un punto nuevo, el `punto` anterior se conserva y se valida contra el municipio nuevo → `PUNTO_FUERA_DEL_MUNICIPIO` (`test/integration/admin-eventos.test.js:273-276`). Enviar `punto: null` para quitarlo; en un borrador se acepta sin aviso (`:626-632`). **Al cambiar de municipio, mandar también `localidadClave`, `punto` y `asentamiento`** (`null` si se quitan); al cambiar solo de localidad, mandar también `asentamiento` (spec panel §3): los anteriores quedarían fuera y se validan contra los nuevos → `ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD`.
- **`asentamiento` (2026-12-31):** en un evento aprobado **sin** asentamiento (`null`), mandar un asentamiento por primera vez **no exige `aviso`**, devuelve `cambiosPorAvisar: []`, no cambia `estado` ni `version` ni dispara `evento_cambio`/`avisoPorCorreo`; **cambiarlo a otro o quitarlo (`null`) sí exige `aviso`** y sale en `cambiosPorAvisar` como `"asentamiento"` (test «publicado: precisar la colonia por primera vez no avisa; cambiarla o quitarla, sí»). **Ojo:** cambiar la **localidad** (o el municipio) manteniendo el mismo asentamiento no es «primera vez»: el asentamiento cambia de una localidad a otra y `comprobarLugar` lo valida contra la nueva localidad → `422 ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` si no se manda uno nuevo o `null`. El modelo de correo guarda `correoCambio.antes.asentamiento` cuando a menos de 24 h se avisa un cambio de asentamiento (test «a menos de 24 horas, el correo guarda la colonia anterior»).
- `aviso` solo se tiene en cuenta cuando hay cambio importante en un aprobado; en otro caso se ignora aunque sea inválido… **Ojo:** el validador de texto corre siempre que `aviso` venga presente (`validarTextosEvento`, `admin/helpers/cuerpo-evento.js:53-61`), así que un `aviso` con longitud/URL inválida igual da 422 aunque no haya cambios importantes. Enviar `aviso` solo cuando se requiere.
- Tras editar un aprobado con aviso, `estado` queda en `modificado` (incluso si antes ya estaba `modificado`); futuras ediciones con aviso vuelven a incrementar `version`.
- **Sin hora de fin (V2c):** mandar `fin: null` (o quitar un fin real) deja el evento con `fin` estimado (`inicio + 4 h`, `finEstimado: true` en la respuesta); mandar una fecha en `fin` lo deja con hora real (`finEstimado: false`); no mandar `fin` no cambia el marcador. `finEstimado` en el cuerpo se ignora. En un **publicado con fin estimado**, anunciar por primera vez la hora real **no exige `aviso`** y devuelve `cambiosPorAvisar: []` (no pasa a `modificado`, no sube `version`, no dispara `evento_cambio` ni `avisoPorCorreo`); en cambio, **cambiar** esa hora real o **quitarla** sí exige `aviso`. Si el `PUT` deja el evento publicado terminado (`fin <= ahora`), aunque no haya aviso, responde `422 FECHA_PASADA` en `field: "fin"`. Cambiar el `inicio` de un estimado recorre el `fin` solo; en el formulario de edición, si el evento es estimado, dejar el campo `fin` vacío y advertir que a las 4 h se da por terminado (spec panel §3.3).

---

## [POST] /api/v1/admin/eventos/:id/publicar

**Descripción:** Publica (aprueba) un borrador: pasa `revision` de `borrador` a `aprobado`. Exige `fuente` y que el `fin` sea futuro (en un evento con fin estimado, el `fin` calculado `inicio + 4 h` debe ser futuro: si a las 4 h ya terminó, no se publica). **Idempotente**: repetirlo sobre un evento ya `aprobado` no cambia nada. Sin body.
**Archivo de ruta:** `admin/routes/eventos.js:93`
**Controlador:** `admin/controllers/eventos.js` — `publicarEvento` (`:261-272`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `publicarEvento` (`admin/routes/eventos.js:93`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; mensaje `"El ID del evento no es válido"` (`admin/routes/eventos.js:38`) |

Sin body (se ignora cualquier campo).

### Ejemplo de request
```http
POST /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1/publicar
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:271`):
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

`msg` es literal `"Evento publicado"` (`admin/controllers/eventos.js:271`). Repetido sobre un aprobado: `200` con el mismo `data`, sin tocar `updatedAt` ni `version` (`test/integration/admin-eventos.test.js:203-210`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:38,93` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:73` (vía `:262`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:79` (vía `exigirEditable`, `:263`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" (aprobado con `fin <= ahora`) | `admin/controllers/eventos.js:80` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La fuente es obligatoria para publicar"; `errors[0] = { field: "fuente", code: "FUENTE_REQUIRED", message }` | `admin/controllers/eventos.js:265` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "No se puede publicar un evento que ya terminó"; `errors[0] = { field: "fin", code: "FECHA_PASADA", message }` | `admin/controllers/eventos.js:266` |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." (`VersionError` en `save`) | `admin/controllers/eventos.js:62` (vía `:269`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- No cambia `estado` (`programado` se conserva) ni `version`; solo `revision: "aprobado"` y `actualizadoPor` (`admin/controllers/eventos.js:267-269`).
- Un evento `aprobado` que ya terminó responde `409 EVENTO_TERMINADO` incluso al repetir publicar (lo corta `exigirEditable` antes de la idempotencia).
- La respuesta trae `finEstimado` (V2c), igual que el resto de respuestas con evento; un evento sin hora de fin se publica con normalidad mientras su `fin` calculado sea futuro.
- Para publicar en lote los días de una serie: duplicar una vez (crea borradores en la misma `serie`) y llamar a publicar por cada día; cada respuesta es un evento independiente.

---

## [PUT] /api/v1/admin/eventos/:id/cartel

**Descripción:** Sube (o reemplaza) el cartel del evento: `multipart/form-data` con el archivo en el campo `img`. Lo sube a Cloudinary (carpeta `carteles-eventos`) y guarda el `public_id` en `cartel`. El cartel anterior se borra de Cloudinary **solo si ningún otro evento lo usa** (los días duplicados comparten `public_id`). No exige `aviso` ni sube `version`.
**Archivo de ruta:** `admin/routes/eventos.js:95-103`
**Controlador:** `admin/controllers/eventos.js` — `actualizarCartel` (`:281-306`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `upload.single('img')` (multer en memoria, `helpers/multer.js`) → `validarImagenesMulter` (manejador de error de multer) → `rechazarArchivo` (normaliza a `BadRequestError`) → `validarCampoImg` → `actualizarCartel` (`admin/routes/eventos.js:95-103`).
  - Orden verificado: `validarCampos` va **antes** de multer; los manejadores del archivo van **antes** del controlador (`test/admin-eventos-rutas.test.js:140-149`).
- Permiso: `eventos:editar`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:38`) |
| multipart (`form-data`) | `img` | archivo | Sí | Un solo archivo (`upload.single('img')`); extensión permitida `.jpg`, `.jpeg`, `.png`, `.webp` (`helpers/multer.js:17-23`); MIME permitido `image/jpeg`, `image/png`, `image/webp` (`:25-28`); tamaño máx. **8 MB** en memoria (`:7-13`). Ausente → `404 NOT_FOUND` "No hay ninguna imagen para subir" (`middlewares/validar-imagen-posteo.js:16-22`) |

- Errores de multer mapeados a `400 BAD_REQUEST` (`middlewares/validar-imagen-posteo.js:5-14,25-32`):
  - `LIMIT_FILE_SIZE` → `"La imagen excede el tamaño máximo permitido (8 MB)"`
  - `LIMIT_UNEXPECTED_FILE` → `"Campo de archivo no esperado: \"img\""` (campo distinto de `img`)
  - `LIMIT_PART_COUNT`, `LIMIT_FILE_COUNT`, `LIMIT_FIELD_KEY`, `LIMIT_FIELD_VALUE`, `LIMIT_FIELD_COUNT`, `MISSING_FIELD_NAME` → mensajes propios (`:5-14`).
- Errores del `fileFilter` (extensión o MIME) llegan como `Error` simple y `rechazarArchivo` los convierte a `400 BAD_REQUEST` con `detail` = mensaje del filtro (`admin/routes/eventos.js:45`): `"Extensiones permitidas: .jpg, .jpeg, .png, .webp"` o `"Tipo de archivo no permitido"`.

**Comportamiento del controlador** (`admin/controllers/eventos.js:281-306`):
1. `buscarEvento` (`:283`) → `404 NOT_FOUND` si no existe; `exigirEditable` (`:284`) → `409 EVENTO_CANCELADO` / `EVENTO_TERMINADO`. Esto ocurre **antes** de llamar a Cloudinary (el archivo ya fue recibido en memoria por multer).
2. `subirArchivo(req.file.buffer, 'carteles-eventos', evento._id)` (`:288`; `helpers/subir-archivo.js:13-50`) → sube a `${FOLDER_PRINCIPAL_IMAGENES}/carteles-eventos/<idEvento>/<uuid>` con `resource_type: 'image'`, sin transformaciones. Si Cloudinary responde con `http_code === 400` → `400 BAD_REQUEST` `"El archivo no es una imagen válida"` (`:290`); otro error sube como `500`. El buffer se libera en `finally` (`:293`).
3. Guarda `evento.cartel = subida.public_id` y `actualizadoPor`, con `save()` (`:296-304`). Si el `save()` falla (p. ej. validación del modelo), borra el cartel recién subido (`trasResponder`, `:301`) y propaga el error (el anterior se conserva; `test/integration/admin-eventos.test.js:720-733`).
4. Responde `200` con `msg: "Cartel actualizado"` y luego borra el cartel anterior si ningún evento lo referencia (`limpiarCartel`, `:275-278`; llamado en `trasResponder` tras responder, `:305`).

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
- Cuerpo (`admin/controllers/eventos.js:304`):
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
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:38,97` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "No hay ninguna imagen para subir" (falta `req.file`) | `middlewares/validar-imagen-posteo.js:19` (vía `admin/routes/eventos.js:102`) |
| 400 | `BAD_REQUEST` | Bad Request | `"La imagen excede el tamaño máximo permitido (8 MB)"` / `"Campo de archivo no esperado: \"img\""` / etc. (`LIMIT_FILE_SIZE` u otro código de multer mapeado) | `middlewares/validar-imagen-posteo.js:26-27` |
| 400 | `BAD_REQUEST` | Bad Request | `"Extensiones permitidas: .jpg, .jpeg, .png, .webp"` o `"Tipo de archivo no permitido"` (del `fileFilter`) | `helpers/multer.js:22,27` → `rechazarArchivo` `admin/routes/eventos.js:45` |
| 400 | `BAD_REQUEST` | Bad Request | "El archivo no es una imagen válida" (Cloudinary respondió `http_code: 400`) | `admin/controllers/eventos.js:290` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:73` (vía `:283`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `admin/controllers/eventos.js:79` (vía `:284`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `admin/controllers/eventos.js:80` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `code: "invalid"`; p. ej. `field: "fuente"` `"La fuente es obligatoria para publicar"` (si el documento quedó inválido en BD) | `admin/controllers/eventos.js:62-65` (en `save`, `:299`; test `:720-733`) |
| 409 | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `admin/controllers/eventos.js:62` (en `save`, `:299`) |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:editar" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error no controlado de Cloudinary (p. ej. `http_code: 500`) o BD | `admin/controllers/eventos.js:289-291` → `middlewares/error-handler.js:115-125` (test `:713-718`) |

### Notas para el Frontend
- Enviar `multipart/form-data` con el campo exactamente `img`; **no** fijar manualmente `Content-Type` con boundary (que lo ponga el navegador). `credentials: 'include'`.
- El `public_id` del cartel comparte `folder` con el `id` del evento (`carteles-eventos/<idEvento>/…`); para pintarlo, construir la URL de entrega desde el `public_id` como en posteos/usuarios.
- Reemplazar el cartel en un día de una serie **no** cambia los demás días aunque compartan `public_id` hasta el siguiente duplicado; borrar una copia no destruye el cartel compartido hasta borrar la última (`test/integration/admin-eventos.test.js:735-747`).
- El borrado del cartel anterior y del cartel recién subido (en caso de fallo del `save`) corre en `trasResponder`, después de responder: no depende de la respuesta HTTP.
- Un `400` por extension/MIME trae `detail` textual; para distinguir el motivo, leer `detail` (no hay `code` específico más allá de `BAD_REQUEST`).
- El cartel no exige `aviso` ni sube `version` (no cuenta como cambio importante para la app).

---

## [POST] /api/v1/admin/eventos/:id/duplicar

**Descripción:** Duplica un evento en una o más fechas (`YYYY-MM-DD`), creando **borradores** a la misma hora de Tlaxcala y en la misma `serie`. Las fechas ya ocupadas por la serie (incluidos días cancelados) se omiten. Todo ocurre en una transacción; si alguna fecha ya pasó no se crea ninguna. Desde V2c cada borrador copia `finEstimado`: si el origen no tiene hora de fin, el `fin` de cada copia se recalcula como su `inicio + 4 h`. Desde 2026-12-31 también copia `asentamiento` (`CAMPOS_DUPLICADOS`).
**Archivo de ruta:** `admin/routes/eventos.js:105-111`
**Controlador:** `admin/controllers/eventos.js` — `duplicarEvento` (`:315-367`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:crear')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `body('fechas').custom(...)` → `validarCampos` → `duplicarEvento` (`admin/routes/eventos.js:105-111`).
- Permiso: `eventos:crear` (el mismo que crear).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:38`) |
| body | `fechas` | arreglo de strings `YYYY-MM-DD` | Sí | `custom`: `Array.isArray(v)` y `v.length` entre 1 y 31 (`MAX_FECHAS`, `admin/routes/eventos.js:34,108-109`) y cada elemento `esFecha` (`:41-42`: regex `^\d{4}-\d{2}-\d{2}$`, `Date.parse` válido y `new Date(f).toISOString().slice(0,10) === f`, rechaza `2027-02-30`); mensaje `"fechas debe ser una lista de 1 a 31 días con formato YYYY-MM-DD"` (`:108`). Los duplicados se deduplican y ordenan en el controlador (`:316`) |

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
- Código de estado: **201** si `creados.length > 0`; **200** si no se creó ninguno (`admin/controllers/eventos.js:363-367`).
- `msg`: `${creados.length} borrador creado` (singular) o `${creados.length} borradores creados` (también `"0 borradores creados"` si todas las fechas estaban ocupadas) (`:356`).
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
          "municipioNombre": "Huamantla",
          "clave": "0001",
          "nombre": "Huamantla",
          "asentamiento": { "id": "6954a1b2c3d4e5f607182930", "nombre": "Mariano Matamoros", "tipo": "pueblo" }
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

**Comportamiento exacto** (`admin/controllers/eventos.js:315-367`):
- `fechas` se deduplica y ordena (`[...new Set(req.body.fechas)].sort()`, `:316`).
- Transacción (`mongoose.connection.transaction`, `:323`):
  - `:id` inexistente → `404 NOT_FOUND` "Evento no encontrado" (`:325`).
  - `dias` = todos los eventos de la `serie` del origen, o solo `[origen]` si no tiene (`:327-329`); `ocupadas` = conjunto de días de Tlaxcala (`diaTlaxcala(d.inicio)`, `helpers/fecha-tlaxcala.js:7`) de esos días (`:330`). `omitidas` = fechas pedidas que ya están ocupadas; `nuevas` = el resto (`:331-333`). Si no hay nuevas, termina sin escribir nada (`:334`) y responde `200` con `creados: []`.
  - **Serie:** si el origen no tiene `serie`, se le crea un `ObjectId` y se guarda (`:339-341`); si ya tiene, se incrementa `__v` del **primer día de la serie** (`sort({ _id: 1 })`) con `timestamps: false` y sin tocar `version` (`:336-338`). Así, peticiones simultáneas a la misma serie chocan en ese documento y la segunda se repite viendo ya las fechas creadas (`:320-323`; `test/integration/admin-eventos.test.js:348-364,797-827`).
  - **Copia:** mismos `titulo`, `descripcion`, `municipio`, `localidadClave`, **`asentamiento`**, `lugar`, `punto`, `costo`, `cartel`, `fuente`, `publicador` y **`finEstimado`** (`CAMPOS_DUPLICADOS`, `:309-312`); `inicio`/`fin` desplazados por días completos de 24 h (`DIA_MS`, Tlaxcala es UTC-6 fijo ⇒ conserva la hora; `:344-354`); `serie` la del origen; `creadoPor` = admin de la sesión (`:354`). Si el origen es estimado, la copia hereda `finEstimado: true` y `Evento.create` → `pre('validate')` llama a `ajustarFin`: el `fin` de cada borrador se recalcula como `su inicio + 4 h` (`models/Evento.js:176-181`; test `test/integration/admin-eventos.test.js:953-959`). Si es real, conserva el fin no estimado desplazado con la fecha (test `:1040-1044`). **No** copia `aviso`, `estado`, `version`, asistentes ni `actualizadoPor` (nacen `programado`, `null`, `0`, `0`, `null`; test `:652-668,372-377`). El `asentamiento` copiado se devuelve en `localidad.asentamiento` de cada borrador (test «duplicar lo conserva»).
  - Si alguna copia ya terminó (`fin <= ahora`) → `422` con `field: "fechas"`, `code: "FECHA_PASADA"`, `message: "La fecha ${fecha} ya pasó"` (`:356`), lo que aborta la transacción completa (no crea ninguna; test `:379-388`).
  - `Evento.create(copias, { session, ordered: true })` (`:359`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "fechas", code: "field", message: "fechas debe ser una lista de 1 a 31 días con formato YYYY-MM-DD" }` (también `undefined`, `[]`, `'x'`, `['2027-02-30']`, fecha con hora, >31) | `admin/routes/eventos.js:108-110` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El ID del evento no es válido" }` | `admin/routes/eventos.js:38,107` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `"La fecha <YYYY-MM-DD> ya pasó"`; `errors[0] = { field: "fechas", code: "FECHA_PASADA", message }` (aborta la transacción; no crea ninguno) | `admin/controllers/eventos.js:356` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:325` |
| 401 | `UNAUTHORIZED` | Authentication Required | Filas comunes de sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: eventos:crear" | `admin/middlewares/verificar-sesion.js:53`; `admin/middlewares/verificar-permiso.js:26` |
| 429 | `ADMIN_EVENTOS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de eventos, inténtalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:215-219` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | fallo no controlado (BD; requiere replica set para la transacción) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Las fechas son **días de Tlaxcala** (`YYYY-MM-DD`), no ISO con hora: la hora del día se copia del evento origen (`:344-354`).
- Los días `omitidas` son los que ya tienen un evento en la misma serie, **aunque esté cancelado o sea borrador** (`test/integration/admin-eventos.test.js:336-346,639-650`).
- El primer «Duplicar» de un evento sin serie la crea y se la asigna al origen; a partir de ahí todos comparten `serie` y `otrosDias`.
- Si un día de la serie se borra (solo posible si es borrador, `DELETE /:id`), su fecha queda libre de nuevo para duplicar (no hay índice único sobre fecha: la protección es la comprobación dentro de la transacción).
- Es normal recibir `200` con `creados: []` y `omitidas` lleno cuando todas las fechas pedidas ya existen; no es un error.
- Cada borrador se publica por separado con `POST /:id/publicar`. El tope de escritura del limiter (120/15 min) da margen para 31 días.
- **Sin hora de fin (V2c):** si el origen tiene `finEstimado: true`, los borradores creados también lo traen (`true` y `fin = su inicio + 4 h`); si es real, lo conservan no estimado desplazado con la fecha. La respuesta incluye `finEstimado` en cada elemento de `creados` (`serializar`, `admin/controllers/eventos.js:91`).
- **Asentamiento (2026-12-31):** si el origen tiene `asentamiento`, los borradores lo heredan y lo devuelven en `localidad.asentamiento` (`{ id, nombre, tipo }`); si el origen no tiene, los borradores tampoco.
- Con `NODE_ENV` sin replica set (transacciones no soportadas) la operación fallaría con 500; en producción (Atlas) está soportado.

---

## [POST] /api/v1/admin/eventos/:id/cancelar

**Descripción:** Cancela un evento publicado (o todos los días publicados que faltan de su serie). **No se deshace.** Exige `alcance` (`dia` o `serie`) y `aviso` (motivo). La cancelación se refleja en la app marcando el evento como `cancelado` y guardando el `aviso` para mostrarlo.
**Archivo de ruta:** `admin/routes/eventos.js:113-120`
**Controlador:** `admin/controllers/eventos.js` — `cancelarEvento` (`:370-399`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:cancelar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `body('alcance').isString().bail().isIn(['dia','serie'])` → `body('aviso').isString().bail().trim().notEmpty()` → `validarCampos` → `validarTextosEvento(['aviso'])` → `cancelarEvento` (`admin/routes/eventos.js:113-120`).
- Permiso: `eventos:cancelar` (separado de `eventos:editar`).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:38`) |
| body | `alcance` | string | Sí | `isString().bail().isIn(['dia','serie'])`; mensaje `"alcance debe ser \"dia\" o \"serie\""` (`admin/routes/eventos.js:116`) |
| body | `aviso` | string | Sí | `isString().bail().trim().notEmpty()`; mensaje `"Explica por qué se cancela"` (`:117`) (rechaza ausente, vacío o solo espacios; test `:422-425`). Después `validarTextosEvento(['aviso'])`: `5-200` unidades UTF-16 tras `trim`, regex Unicode, una línea (`TEXTO_UNA_LINEA`), solo enlaces Google Maps (`URL_NOT_ALLOWED`) (`admin/routes/eventos.js:119`; `admin/helpers/cuerpo-evento.js:21,33-36`) |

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
- `msg`: `"Evento cancelado"` si `modifiedCount === 1`; `"<N> eventos cancelados"` si son más (`admin/controllers/eventos.js:395`).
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
        "nombre": "Tlaxcala de Xicohténcatl",
        "asentamiento": null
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

**Comportamiento exacto** (`admin/controllers/eventos.js:370-399`):
1. `buscarEvento` (`:372`) → `404` si no existe.
2. Si `revision !== 'aprobado'` → `409 EVENTO_ESTADO_INVALIDO` con `detail: "Solo se cancela un evento publicado; un borrador se elimina"` (`:373-375`). Un `aprobado` terminado sí pasa este paso.
3. Si `alcance === 'serie'` y el evento no tiene `serie` → `422` `EVENTO_SIN_SERIE` (`field: "alcance"`, `:376-378`).
4. `objetivo` = `{ serie }` o `{ _id }`; `ids` = `Evento.distinct('_id', filtroCancelables(objetivo))`, donde `filtroCancelables` = `revision: 'aprobado'`, `estado != 'cancelado'`, `fin > ahora` (`:120-122,379-380`). Es decir: **solo días publicados, no cancelados y aún no terminados**. Un borrador nunca se cancela; un día terminado no se toca, pero `alcance: 'serie'` desde un día terminado sí cancela los demás días vivos de su serie (`test/integration/admin-eventos.test.js:413-420`).
5. `updateMany` directo sobre esos ids: `$set: { estado: 'cancelado', aviso, actualizadoPor }`, `$inc: { version: 1, __v: 1 }`, `runValidators: true` (`:384-388`). El `$inc` de `__v` hace que una edición concurrente falle con `EVENTO_DESACTUALIZADO` en lugar de pisar la cancelación (`:382-383`).
6. Si `modifiedCount === 0` (`:389-393`): relee `:id`; si `alcance === 'dia'` y el evento ya estaba `cancelado` → `409 EVENTO_CANCELADO`; en otro caso → `409 EVENTO_TERMINADO` (con `detail: "La serie no tiene días por cancelar"` para `serie`; default `"El evento ya terminó"` para `dia`).
7. Responde `200` con `data: { cancelados: ids, evento: serializar(buscarEvento(:id)) }` (`:394-397`). Para `alcance: 'serie'`, `cancelados` son los ids efectivamente cancelados (no incluye el `:id` si estaba terminado o cancelado) y `evento` es el `:id` pedido tal como quedó.

- `aviso` se aplica con `trim` (el validador lo recorta, `middlewares/validar-texto.js:53`; test `:682-689`) a **todos** los días cancelados.
- **Aviso de V4 (implementado):** después de responder, `trasResponder('cancelación de evento', () => avisarCambios({ ids }))` (`admin/controllers/eventos.js:398`) manda `evento_cambio` (in-app + push, **no silenciable**) a quienes tocaron «Voy a ir» en los días cancelados (`helpers/avisos-eventos.js:210-246`), y, **desde V4b, encola además el correo en toda cancelación** (`AsistenciaEvento.correoAviso`, al terminar el aviso in-app; `helpers/avisos-eventos.js:134-149`). La respuesta HTTP no espera al envío; el cron de 5 minutos (`jobs/avisos-eventos.js:7`) completa lo que falte y el de correos (`jobs/avisos-eventos.js:10`) envía la cola (10 por corrida, 40/h desde `info` con `uso: 'aviso'`; `incierto` no se reenvía; `helpers/correos-eventos.js:107-183`). En una cancelación de `alcance: 'serie'`, un solo aviso in-app por persona agrupado por `(serie, aviso)` con el enlace al día más próximo (`claveDeGrupo`, `avisarGrupo`, `helpers/avisos-eventos.js:110-112,152-201`), y **un solo correo por persona**, por su día más próximo; si los motivos (`aviso`) difieren, hay un aviso (y correo) por motivo. Los avisos se envían a quienes tengan la asistencia con `versionAvisada < version` (la cancelación sube `version` en 1). Para dejar de recibirlo, el usuario debe quitar «Voy a ir» (`DELETE /api/eventos/:id/asistencia`). Ver [notificaciones.md § Avisos de eventos (V4 + V4b)](notificaciones.md#avisos-de-eventos-v4--v4b-2026-12-29).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`; `field: "alcance"` `"alcance debe ser \"dia\" o \"serie\""`; `field: "aviso"` `"Explica por qué se cancela"` (ausente/vacío/solo espacios) | `admin/routes/eventos.js:38,115-118` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "aviso"` con `code: TEXTO_UNA_LINEA` / `URL_NOT_ALLOWED` / `field` (5-200, caracteres) | `admin/routes/eventos.js:119` → `admin/helpers/cuerpo-evento.js:50-67` → `middlewares/validar-texto.js:85-102` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:73` (vía `:372`, `:390`) |
| 409 | `EVENTO_ESTADO_INVALIDO` | Conflict | "Solo se cancela un evento publicado; un borrador se elimina" | `admin/controllers/eventos.js:374` (clase `errors/error-classes.js:222-226`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Este evento no es parte de una serie"; `errors[0] = { field: "alcance", code: "EVENTO_SIN_SERIE", message }` | `admin/controllers/eventos.js:377` |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" (alcance `dia` sobre un evento ya cancelado) | `admin/controllers/eventos.js:391` (clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "La serie no tiene días por cancelar" (alcance `serie`) / "El evento ya terminó" (alcance `dia`, evento terminado) | `admin/controllers/eventos.js:392` (clase `errors/error-classes.js:215-219`) |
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
**Archivo de ruta:** `admin/routes/eventos.js:122`
**Controlador:** `admin/controllers/eventos.js` — `eliminarEvento` (`:402-410`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`).
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('eventos:editar')` → `adminEventosEscrituraLimiter` → `param('id').isMongoId()` → `validarCampos` → `eliminarEvento` (`admin/routes/eventos.js:122`).
- Permiso: `eventos:editar` (no `eventos:crear` ni `eventos:cancelar`).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `isMongoId()`; `"El ID del evento no es válido"` (`admin/routes/eventos.js:38`) |

Sin body.

### Ejemplo de request
```http
DELETE /api/v1/admin/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: adminAccessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`admin/controllers/eventos.js:408`):
```json
{
  "success": true,
  "msg": "Borrador eliminado",
  "data": { "id": "65f1c2a3b4d5e6f7a8b9c0d1" }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `findOneAndDelete({ _id: req.params.id, revision: 'borrador' })` (`:403`): borrado físico sin soft delete.
- Si no se encontró (`!evento`, `:404-407`): `buscarEvento` → `404 NOT_FOUND` "Evento no encontrado" si no existe; si existe pero no es borrador → `409 EVENTO_ESTADO_INVALIDO` con `detail: "Solo se eliminan borradores; un evento publicado se cancela"` (`:406`).
- Tras responder, `limpiarCartel(evento.cartel)` (`trasResponder`, `:409`): destruye el `public_id` en Cloudinary solo si `Evento.exists({ cartel })` es falso (`:275-278`). Los días duplicados comparten cartel: se destruye al borrar la última copia (`test/integration/admin-eventos.test.js:735-747`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `field: "id"`, `code: "field"` | `admin/routes/eventos.js:38,122` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" | `admin/controllers/eventos.js:73` (vía `:405`) |
| 409 | `EVENTO_ESTADO_INVALIDO` | Conflict | "Solo se eliminan borradores; un evento publicado se cancela" | `admin/controllers/eventos.js:406` (clase `errors/error-classes.js:222-226`) |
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
