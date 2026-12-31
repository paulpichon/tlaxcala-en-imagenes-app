---
titulo: "Documentación de endpoints - Asentamientos (barrios y colonias en eventos y en el GPS)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-31"
completado: "2026-12-31"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-31 12:40:00 - Asentamientos (barrios y colonias)

**Generado:** 2026-12-31 12:40:00
**Total de endpoints documentados:** 118 (red social: 71 · panel de administración: 47) — **1 endpoint nuevo, 0 eliminados**; `eventos` sigue en 4 y `admin-eventos` pasa de 10 a **11**.
**Archivos de rutas explorados:** `admin/routes/eventos.js` (124 líneas; ruta nueva en `:69-74`, `GET /municipios` en `:66`, `GET /:id` en `:76`), `routes/eventos.js` (33 líneas, sin cambios), `routes/ubicacion.js` (30 líneas, sin cambios; `POST /reverse` en `:11`), `admin/routes/index.js` (`/eventos` → `eventos.js` en `:154`), `models/server.js` (`/api/eventos` en `:53,150`; `/api/v1/admin` en `:55,152`; `/api/ubicacion` en `:144`). Sin cambios en el total de la red social (71).
**Controladores, helpers, modelos, middlewares y errores leídos:** `models/Asentamiento.js` (70 líneas, nuevo), `helpers/asentamientos.js` (26 líneas, nuevo), `models/Evento.js` (203 líneas), `models/AsistenciaEvento.js` (79 líneas), `admin/controllers/eventos.js` (424 líneas), `admin/helpers/cuerpo-evento.js` (122 líneas), `admin/helpers/lugar-evento.js` (113 líneas), `controllers/eventos.js` (196 líneas), `helpers/localidades-eventos.js` (35 líneas), `controllers/ubicacion.js` (122 líneas), `middlewares/validar-texto.js` (110 líneas), `middlewares/error-handler.js`, `errors/error-classes.js`. Sin cambios en el manejo global de errores, limiters, permisos ni middlewares de sesión.
**Pruebas y evidencia leídas:** `test/integration/admin-eventos.test.js` (suite nueva `asentamientos: barrios y colonias`, `:1166-1322`), `test/integration/asentamientos.test.js` (229 líneas, nuevo: importación, archivo INEGI, índice único y `POST /api/ubicacion/reverse`), `test/integration/eventos-app.test.js` (suite nueva de asentamiento y coordenadas, `:309-364`). Se difearon los commits `89c100e` y `29cd94f` (`git diff 70b0ea2..HEAD`). No se levantó el servidor; los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** y las conductas citadas están contrastadas con lectura de código y tests del repo.
**Origen de la corrida:** delta del sincronizador; rama `desarrollo`, HEAD `29cd94f`; commits del contrato `89c100e` (`feat(explorar): barrios y colonias en eventos y en la localidad del GPS`) y `29cd94f` (`fix(explorar): correcciones del code review de asentamientos (C1-C4)`). Brief: `engineering/working/postman-sync/2026-12-31_delta-para-agente-api-asentamientos.md`. Refs: specs `docs/specs/SPECS-FRONTEND-PANEL-EVENTOS.md` (§1, §3, §3.2, §3.4, §4), `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md` (§2/§3), `docs/specs/SPECS-MUNICIPIOS-LOCALIDADES.md`; plan `engineering/working/implementation-plans/2026-12-31-plan-asentamientos.md`; QA `engineering/working/qa/2026-12-31-qa-asentamientos.md`; code review `engineering/working/code-reviews/2026-12-31-code-review-asentamientos.md`; `AGENTS.md` → «Municipios y Localidades». `docs/api/inventario-endpoints.json` (ya en `"total": 118`, `"actualizado": "2026-12-31"`) y `postman/` son propiedad del agente `sincronizador`: **no se tocaron en esta corrida**. Base de la documentación viva: el estado del 2026-12-30 (V2c); no se reescribieron dominios que no cambiaron.

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB/Atlas: no se levantó el servidor; los ejemplos de request/response son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.
- Importación real de los 460 asentamientos en cada BD de App Platform (ensayo y `--aplicar` desde la Console): pendiente de operación → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Índice 2dsphere y `$geoIntersects` sobre `Asentamiento.geometry` en Atlas: verificado en memoria por `test/integration/asentamientos.test.js` (`POST /api/ubicacion/reverse`); comportamiento con los datos reales de producción → **[REQUIERE VERIFICACIÓN MANUAL]**.

---

## Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js`, `errors/error-classes.js`, `errors/app-error.js` no se modificaron). **No hay clases de error ni códigos nuevos**: se reutilizan `ValidationError` (`422 VALIDATION_FAILED`) para `ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD`, `MUNICIPIO_NO_EXISTE`, `LOCALIDAD_FUERA_DEL_MUNICIPIO`, `PUNTO_FUERA_DEL_MUNICIPIO`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `AVISO_REQUIRED` y `field`/`invalid`; `ConflictError` (`409 CONFLICT`) para el nombre repetido. Ver [README § Formato de error (RFC 9457)](README.md#formato-de-error-rfc-9457).

---

## Cambios (verificados en el código)

### 1. Modelo nuevo `models/Asentamiento.js`

- `TIPOS_ASENTAMIENTO = ['barrio', 'colonia', 'pueblo', 'sección', 'fraccionamiento', 'unidad habitacional', 'conjunto habitacional', 'ejido', 'otro']` (`models/Asentamiento.js:12-15`).
- `LIMITES_NOMBRE_ASENTAMIENTO = { min: 2, max: 80 }` (`:16`); `COLACION_NOMBRE = { locale: 'es', strength: 1 }` (`:18`, sin distinguir acentos ni mayúsculas).
- Esquema (`:20-55`): `municipio` (ref `Municipio`, requerido), `localidadClave` (`^\d{4}$`, requerido), `clave` (opcional, `^\d{13}$`, solo INEGI), `nombre` (trim, 2-80, requerido), `tipo` (enum `TIPOS_ASENTAMIENTO`, requerido), `location` (`Point`, `coordinates` requerido dentro del subdocumento; opcional en el documento), `geometry` (`Polygon|MultiPolygon`, opcional; solo INEGI), `origen` (enum `['inegi','tlaxapp']`, requerido), `creadoPor` (ref `Admin`, default `null`); `timestamps: true`.
- Índices (`:57-68`): `clave` único parcial (`clave: { $type: 'string' }`, `:57`); `(municipio, localidadClave, nombre, tipo)` único con `collation: COLACION_NOMBRE` (`:59-62`, INEGI tiene colonia y barrio «Los Pinos»); `(municipio, localidadClave, nombre)` único con `collation: COLACION_NOMBRE` y `partialFilterExpression: { origen: 'tlaxapp' }` (`:64-67`, C3 del code review: cierra la carrera entre dos altas simultáneas del panel con distinto `tipo`); `geometry` 2dsphere (`:68`).
- **Datos:** 460 asentamientos de INEGI (`data/asentamientos_tlaxcala.json`), 318 con polígono; 21 municipios sin ninguno. Los de INEGI se cargan con `scripts/importar-asentamientos.js` (ensayo por defecto, `--aplicar`, todo o nada en transacción — C1 del review); nunca toca los `origen: 'tlaxapp'` (test `test/integration/asentamientos.test.js`).
- `Evento.asentamiento`: `{ type: Schema.Types.ObjectId, ref: 'Asentamiento', default: null }` (`models/Evento.js:107-108`). `Evento.correoCambio.antes.asentamiento` (`models/Evento.js:59`) y `AsistenciaEvento.correoAviso.antes.asentamiento` (`models/AsistenciaEvento.js:36`) son internos y no salen en la API.

### 2. Endpoint nuevo `POST /api/v1/admin/eventos/asentamientos`

- Ruta (`admin/routes/eventos.js:69-74`): `router.post('/asentamientos', [...escribir('eventos:crear'), ...validarAsentamiento, validarCampos, ...validarNombreAsentamiento], crearAsentamiento)`. Va **después** de `GET /municipios` (`:66`) y **antes** de `GET /:id` (`:76`) para que «asentamientos» no se lea como `:id`. `escribir(permiso)` = `verificarSesionAdmin → verificarPermisoAdmin(permiso) → adminEventosEscrituraLimiter` (`:37`); permiso `eventos:crear`, limiter `adminEventosEscrituraLimiter` (15 min/120, `ADMIN_EVENTOS_BLOCKED`).
- Validación (`admin/helpers/cuerpo-evento.js:94-100`): `municipio` string MongoId; `localidadClave` `^\d{4}$`; `tipo` ∈ `TIPOS_ASENTAMIENTO`; `punto` obligatorio (`v !== null && esPunto(v)`, arreglo de 2 números finitos en rango); `nombre` isString. Mensajes: `"El municipio debe ser un ID válido"`, `"La localidad debe ser una clave INEGI de 4 dígitos"`, `"Tipo de asentamiento inválido"`, `"El punto debe ser [longitud, latitud]"`, `"El nombre debe ser texto"`.
- `validarNombreAsentamiento` (`:102-105`, **después** de `validarCampos` porque sus errores llevan `code`): `cadenaDe({ campo: 'nombre', etiqueta: 'El nombre', obligatorio: true, limites: LIMITES_NOMBRE_ASENTAMIENTO })` → `crearValidadorTexto` (`min: 2`, `max: 80` en unidades UTF-16, `trim`, `TEXTO_PERMITIDO_REGEX`, solo enlaces Google Maps → `URL_NOT_ALLOWED`, no vacío) + `not matches REGEX_SALTO` (`TEXTO_UNA_LINEA`, `admin/helpers/cuerpo-evento.js:36`).
- Controlador (`admin/controllers/eventos.js:132-136`): `crearAsentamiento` llama a `guardarAsentamiento({ municipio, localidadClave, nombre, tipo, punto, creadoPor: req.admin._id })` y responde `201 { success: true, msg: "Asentamiento agregado", data: { id, nombre, tipo, localidadClave } }` (`:135`; `serializarAsentamiento`, `admin/helpers/lugar-evento.js:35`).
- `guardarAsentamiento` (`admin/helpers/lugar-evento.js:44-57`): `location = { type: 'Point', coordinates: punto }` (`:45`); `comprobarLugar` (`:46`) valida municipio/localidad/punto; duplicado por nombre en la localidad con collation (`Asentamiento.exists({ municipio, localidadClave, nombre }).collation(COLACION_NOMBRE)`, `:50`) → `ConflictError('Ese barrio o colonia ya existe en la localidad')` (`:49`, `409 CONFLICT`); `Asentamiento.create({ ...datos, location, origen: 'tlaxapp' })` (`:52`) y un `E11000` → mismo `409` (`:54`); cualquier otro error sube (test «un fallo de la BD al guardar responde 500 INTERNAL_ERROR, no 409»).
- Reglas: sin `clave` ni `geometry`, `origen: 'tlaxapp'`, `creadoPor` = admin de la sesión; queda disponible de inmediato en `GET /municipios` y para eventos; **no se edita ni se elimina** por API.
- Documentado en `admin-eventos.md` (sección completa y fila en la tabla de permisos/limiter).

### 3. `GET /api/v1/admin/eventos/municipios` (V2b, actualizado)

- Controlador `listarMunicipios` (`admin/controllers/eventos.js:127-129`, `admin/routes/eventos.js:66`), helper `catalogoDeLugares` (`admin/helpers/lugar-evento.js:67-86`, 113 líneas el archivo).
- Dos consultas en paralelo (`:68-71`): `Municipio.find().select('nombreMunicipio localidades.clave localidades.nombre')` y `Asentamiento.find().select('municipio localidadClave nombre tipo')` — **nunca** lee `geometry` ni `location` de `Asentamiento` (test «GET /municipios no lee geometry ni location de Asentamiento»: proyección exacta `['localidadClave','municipio','nombre','tipo']`).
- Agrupa con `Map.groupBy(asentamientos, a => String(a.municipio))` (`:72`); cada municipio suma `asentamientos: [{ id, nombre, tipo, localidadClave }]` (`:81-83`; `serializarAsentamiento` `:35`), `[]` si no tiene.
- Orden: asentamientos por `nombre` (`Intl.Collator('es')`) con desempate por `localidadClave` (`:83`); municipios y localidades siguen igual (`:80,85`).
- Volumen ~60 municipios + ~1,741 localidades + hasta 460 asentamientos ⇒ ~130 KB (antes ~85 KB). Sin parámetros ni paginación, sin caché de servidor.
- Documentado in place en `admin-eventos.md`: ejemplo JSON con `asentamientos`, forma exacta, orden, tamaño, notas de selector por nombre, completar `localidadClave`, `tipo` y nombres repetidos con distinto `tipo`.

### 4. Panel — `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `POST /:id/duplicar`

- **Serialización** (`admin/controllers/eventos.js:85-108`): `localidad` (de `nombresDeLugares`, `admin/helpers/lugar-evento.js:94-113`) agrega `asentamiento: { id, nombre, tipo } | null` (`:110`; `null` si el evento no tiene o el asentamiento ya no existe). `otrosDias` de la ficha no lo trae (`admin/controllers/eventos.js:177-180,189`: `{ id, inicio, fin, finEstimado, revision, estado }`). El panel **no deduplica** contra `localidad.nombre` (la app sí). `serializar` mismo campo `asentamiento` no sale como campo de primer nivel.
- **`POST /`** (`admin/routes/eventos.js:78-83`; `crearEvento` `admin/controllers/eventos.js:201-207`): `validarFechasYLugar()` (`admin/helpers/cuerpo-evento.js:73-91`) incluye `body('asentamiento', 'El asentamiento debe ser un ID válido').optional({ values: 'null' }).isString().bail().isMongoId()` (`:88`); `null`/omitido = sin asentamiento; `""` o id no MongoId → `422` en `field: "asentamiento"`; de otra localidad o inexistente → `422 ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` en `comprobarLugar` (`admin/helpers/lugar-evento.js:24-26`, llamada `admin/controllers/eventos.js:204`). `datosDeEvento` copia `asentamiento` si viene (`admin/helpers/cuerpo-evento.js:110-111`).
- **`PUT /:id`** (`admin/routes/eventos.js:85-91`; `actualizarEvento` `admin/controllers/eventos.js:210-258`):
  - `CAMPOS_IMPORTANTES` (`:37`) = `['inicio','fin','lugar','punto','municipio','localidadClave','asentamiento']`; `CAMPOS_CORREO` (`:39`) = todos menos `fin` (incluye `asentamiento`); `CAMPOS_LUGAR` (`:41`) = `['punto','municipio','localidadClave','asentamiento']`; `valorComparable.asentamiento = (e) => (e.asentamiento ? String(e.asentamiento) : null)` (`:50`).
  - `previo` incluye `asentamiento` (`:217`); `seAnuncia = (c) => ['fin','asentamiento'].includes(c) && antes[c] === null` (`:223`); `cambios = CAMPOS_IMPORTANTES.filter((c) => antes[c] !== despues[c])` (`:224`); `porAvisar = evento.revision === 'aprobado' ? cambios.filter((c) => !seAnuncia(c)) : []` (`:225`). **Indicar por primera vez un asentamiento en un evento aprobado sin asentamiento (`null`) no exige `aviso`**, no sale en `cambiosPorAvisar`, no pasa a `modificado` ni sube `version` (test «publicado: precisar la colonia por primera vez no avisa; cambiarla o quitarla, sí»); cambiarlo a otro o quitarlo (`null`) sí exige `aviso` (`422 AVISO_REQUIRED`, `:230-232`).
  - `AVISO_REQUIRED` si `porAvisar.length > 0 && !req.body.aviso` (`:230-232`); `porCorreo` (`:227-228`): si `porAvisar` incluye alguno de `CAMPOS_CORREO` (incluido `asentamiento`) y faltan < 24 h ⇒ `avisoPorCorreo: true` y `Evento.correoCambio` con `antes.asentamiento` (`:241-245`; `models/Evento.js:49-63,161`; test «a menos de 24 horas, el correo guarda la colonia anterior»).
  - `comprobarLugar` corre si `cambios.some(c => CAMPOS_LUGAR.includes(c))` (`:250`): cambiar `municipio`/`localidadClave` sin mandar `asentamiento` nuevo o `null` → `422 ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` (test).
  - Respuesta 200 con evento serializado + `cambiosPorAvisar` + `avisoPorCorreo` (`:253-256`).
- **`POST /:id/duplicar`** (`admin/controllers/eventos.js:309-312`): `CAMPOS_DUPLICADOS` incluye `'asentamiento'`; los borradores creados lo heredan y lo devuelven en `localidad.asentamiento` (`:347-359`; test «duplicar lo conserva»).
- Errores nuevos del panel: `ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD` (`field: "asentamiento"`, `admin/helpers/lugar-evento.js:25`) en `POST /` y `PUT /:id`; `invalid`/`field` por `asentamiento` mal formado. En `PUT /:id` la tabla de errores suma la fila y los `422` de modelo; `cambiosPorAvisar` ahora puede incluir `"asentamiento"`.
- Re-baseline de citas en `admin-eventos.md`: `admin/routes/eventos.js` 113 → 124 (rutas antes de `GET /municipios`: +3; posteriores a `POST /asentamientos`: +11), `admin/controllers/eventos.js` 413 → 424 (todo lo posterior a `listarMunicipios`: +8), `admin/helpers/cuerpo-evento.js` 105 → 122, `admin/helpers/lugar-evento.js` 73 → 113, `models/Evento.js` 200 → 203, `models/AsistenciaEvento.js` 78 → 79.

### 5. App — `GET /api/eventos` y `GET /api/eventos/:id`

- `CAMPOS_LISTA` incluye `asentamiento` (`controllers/eventos.js:23`); `serializarComun` (`:28-54`) sigue con `localidad: datos` (`:43`) y `coordenadas: e.punto?.coordinates ?? coordenadas` (`:44`).
- `helpers/localidades-eventos.js` (35 líneas; `localidadesDe` `:11-35`): consulta `Municipio` y `Asentamientos` en paralelo (`:12-17`; `asentamientosDe`, `helpers/asentamientos.js:21-26`); `datos` (`:25-31`): `{ municipio, municipioNombre, clave, nombre, asentamiento: a && !repiteNombre(a.nombre, nombre, localidad?.nombre) ? a.nombre : null }` (`:30`); `coordenadas: a?.location?.coordinates ?? localidad?.location?.coordinates ?? null` (`:32`).
- `helpers/asentamientos.js` (26 líneas): `repiteNombre(nombre, ...otros)` (`:15`) con `Intl.Collator('es', { sensitivity: 'base' })`; `asentamientosDe` (`:21-26`) devuelve `Map` vacío sin consultar si ningún evento tiene asentamiento y proyecta solo `nombre tipo location` (nunca `geometry`).
- La app **nunca** recibe el `id` del asentamiento, `geometry` ni `origen`; el asentamiento lo elige el panel (test «el barrio o colonia no expone su id ni su geometría, y sin asentamientos no se consulta»).
- La ficha `eventoGet` (`controllers/eventos.js:130-152`) usa `serializarComun([evento])`; su `otrosDias` sigue `{ id, inicio, estado }` (`:145`). La caché de 60 s de la lista no cambia: la parte común incluye `localidad.asentamiento` y `coordenadas`.
- Sin cambios de request, errores ni limiters. Documentado in place en `eventos.md`: nota de revisión 2026-12-31, `localidad.asentamiento` en el modelo de dominio, `coordenadas` con el nuevo orden de caída, ejemplos JSON de lista y ficha, y notas de frontend (mostrar «asentamiento, localidad» y agrupar el mapa por `municipio` + `clave` + `asentamiento`).

### 6. `POST /api/ubicacion/reverse` — `controllers/ubicacion.js`

- `encontrarLocalidadPorAsentamiento(municipio, latitude, longitude)` (`controllers/ubicacion.js:24-32`): `Asentamiento.findOne({ municipio: municipio._id, geometry: { $geoIntersects: { $geometry: { type: 'Point', coordinates: [longitude, latitude] } } } }).select('localidadClave').lean()` (`:25-28`); si no hay → `null` (`:29`); si hay, filtra `municipio.localidades` por esa `localidadClave` (`:30`) y llama a `encontrarLocalidadCercana(propia, latitude, longitude)` (`:31`).
- Resolución (`:100-102`): `const localidadCercana = await encontrarLocalidadPorAsentamiento(municipio, latitude, longitude) ?? encontrarLocalidadCercana(municipio.localidades, latitude, longitude);` — primero el polígono del asentamiento, luego la localidad más cercana por haversine (comportamiento anterior).
- Respuesta **sin cambios**: `data: { municipio, localidad_cercana, metodo, precision }` (`:107-114`); `localidad_cercana` = `{ clave, nombre, distancia_metros }` (distancia al `location` de la localidad, redondeada) o `null`; el asentamiento no se devuelve; `municipio` sigue sin `localidades` (`:104`) ni `geometry` (`:74`).
- Límites: solo los asentamientos con `geometry` (318 de 460, los de INEGI; los `tlaxapp` del panel no tienen polígono) participan en `$geoIntersects`; si la localidad del asentamiento no está en el catálogo, `encontrarLocalidadCercana` devuelve `null` y `??` cae al respaldo por distancia (test «una colonia cuya localidad ya no está en el catálogo no rompe la respuesta»). Si la localidad es del asentamiento pero no tiene `location`, también cae al respaldo.
- Re-baseline de citas en `municipios-ubicacion.md`: `obtenerMunicipioPorCoords` `:41→:55`, `404` `:84→:98`, `500` `:103→:118`; se agregó nota de revisión 2026-12-31 y la explicación de la resolución; el `422` de `lat`/`lng` sigue documentado como `VALIDATION_FAILED`.

### 7. Fuera de contrato HTTP (contexto, sin cambios de API)

- `helpers/correos-eventos.js:52-58` y `helpers/resumen-semanal.js:51-58` usan `localidadesDe` y muestran el asentamiento (C4 corregido en `29cd94f`: el correo ya no repite el nombre contra la localidad completa).
- No hay endpoints para editar ni eliminar asentamientos; la importación de INEGI es un script (`scripts/importar-asentamientos.js`) y no forma parte de la API.

---

## Archivos actualizados en esta corrida

| Archivo | Cambio |
|---|---|
| `docs/api/admin-eventos.md` | Pasa a **11 endpoints**: sección nueva `POST /api/v1/admin/eventos/asentamientos`; `GET /municipios` con `asentamientos`; `localidad.asentamiento` en los 5 endpoints con evento; `POST /`/`PUT /:id` con el campo `asentamiento` y la regla de `aviso` (excepción primera indicación); `ASENTAMIENTO_FUERA_DE_LA_LOCALIDAD`; `duplicar` copia `asentamiento`; modelo `Asentamiento`; notas de revisión 2026-12-31 y re-baseline de citas; tabla de permisos (`eventos:crear` incluye `POST /asentamientos`) y rate limiting (8 escrituras). |
| `docs/api/eventos.md` | `localidad.asentamiento` (solo nombre, `null` si repite o no existe), `coordenadas` con caída al asentamiento, notas de mapa y ejemplos; modelo `Asentamiento`; re-baseline de `helpers/localidades-eventos.js` y `helpers/asentamientos.js`; nota de revisión 2026-12-31. Sin cambios de rutas, errores ni limiters. |
| `docs/api/municipios-ubicacion.md` | `POST /api/ubicacion/reverse`: nueva resolución de `localidad_cercana` (polígono del asentamiento → haversine), forma de respuesta sin cambios, citas re-baselinizadas (`controllers/ubicacion.js:24-32,100-102,98,118`) y notas. |
| `docs/api/README.md` | Encabezado a 118 (71 + 47), **Revisión 2026-12-31 (Asentamientos)**, índice (`admin-eventos` 11), tabla de endpoints (`POST /api/v1/admin/eventos/asentamientos` y renumeración 110–118), limiter de escritura (otras 8 rutas), conteo por dominio y totales, corrida 2026-12-31. |
| `docs/api/2026-12-31_12-40-00_documentacion-endpoints.md` | Este delta (append-only). |

`docs/api/inventario-endpoints.json` **no se tocó** (propiedad del agente `sincronizador`; ya actualizado a 118).

---

## Drift corregido y observaciones

- Las citas de línea de `admin/routes/eventos.js`, `admin/controllers/eventos.js`, `admin/helpers/cuerpo-evento.js`, `admin/helpers/lugar-evento.js`, `models/Evento.js`, `models/AsistenciaEvento.js` y `helpers/localidades-eventos.js` se re-baselizaron en los dominios tocados; no se encontró contradicción de contrato previa en `admin-eventos.md`, `eventos.md` ni `municipios-ubicacion.md`.
- **Nota para el frontend (panel):** el panel no deduplica `localidad.asentamiento.nombre` contra `localidad.nombre`; si coinciden (sin acentos ni mayúsculas), mostrarlo una sola vez (la app sí lo recibe en `null` en ese caso).
- **Nota para el frontend (panel):** en `PUT /:id`, al cambiar de municipio enviar `localidadClave`, `punto` y `asentamiento` (`null` si se quitan); al cambiar solo de localidad, enviar también `asentamiento`.
- **Nota operativa:** la importación de los 460 asentamientos de INEGI debe correrse en cada BD (Console de App Platform: ensayo y `--aplicar`) antes de esperar `asentamientos` en `GET /municipios` y la resolución por polígono en `POST /api/ubicacion/reverse`.
- **Pendientes fuera de este delta (no se tocaron aquí):** `CHANGELOG.md` (pendiente de `changelog-writer`, PR2 del code review); frontends (PR3: aplicar `SPECS-FRONTEND-PANEL-EVENTOS.md` §3.2/§3.4/§4/§6 y `SPECS-FRONTEND-APP-EVENTOS.md` §2/§3); importación y despliegue (`despliegue`/humano).
