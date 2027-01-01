---
titulo: "Documentación de endpoints - Asentamientos Fase 3 (colonia opcional en publicaciones)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-31"
completado: "2026-12-31"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-31 19:44:51 - Asentamientos Fase 3 (colonia en publicaciones)

**Generado:** 2026-12-31 19:44:51
**Total de endpoints documentados:** 118 (red social: 71 · panel de administración: 47) — **0 endpoints nuevos, 0 eliminados, 0 cambios de método/ruta**.
**Archivos de rutas explorados:** `routes/posteos.js` (161 líneas; `GET /` `:32`, `GET /post/:id` `:53`, `GET /usuario/:idUsuario` `:63`, `POST /` `:79` con `check('asentamiento')` `:102`, `PUT /:id` `:111` con `check('asentamiento')` `:127`, `DELETE /:id/ubicacion` `:138`, `DELETE /:id` `:150`), `routes/municipios.js` (22 líneas; `GET /:claveMunicipio/localidades` `:15`, validación `:18`), `routes/ubicacion.js` (30 líneas; `POST /reverse` `:11`, validaciones `:17-18`). Montaje: `models/server.js:140` (posteos), `:144` (municipios), `:146` (ubicación).
**Controladores, helpers, modelos y middlewares leídos:** `controllers/posteos.js` (656 líneas; `resolverLocalidad` `:31-42`, `resolverLugar` `:47-64`, `posteosGet` `:69`, `posteoGet` `:232`, `posteosUsuarioGet` `:286`, `posteosPost` `:398`, `posteosPut` `:508`, `posteosDelete` `:602`, `posteoUbicacionDelete` `:627`), `controllers/municipios.js` (71 líneas; `obtenerMunicipios` `:11`, `obtenerLocalidadesPorMunicipio` `:30`), `controllers/ubicacion.js` (98 líneas; `TIPOS_SIN_SUGERIR` `:10`, `asentamientosDelPunto` `:15-18`, `sugerirAsentamiento` `:21-26`, `obtenerMunicipioPorCoords` `:28`), `models/Posteo.js` (184 líneas; `ubicacion.asentamiento`/`asentamientoNombre` `:44-53`), `models/Asentamiento.js` (70 líneas; `TIPOS_ASENTAMIENTO` `:12-15`, 2dsphere `:68`), `helpers/asentamientos.js` (26 líneas; `repiteNombre` `:15`), `helpers/localidad-cercana.js` (37 líneas; `encontrarLocalidadCercana` `:20-37`), `helpers/serializar-posteo.js` (57 líneas), `helpers/validar-id-posteo.js` (40 líneas), `helpers/validar-id-usuario.js` (23 líneas), `middlewares/validar-texto.js` (110 líneas), `middlewares/validar-imagen-posteo.js` (38 líneas), `helpers/multer.js` (34 líneas), `middlewares/error-handler.js`, `middlewares/rate-limiter.js`, `middlewares/validar-jwt-cookies-sesion.js`. Sin cambios en el manejo global de errores, limiters, permisos ni middlewares de sesión.
**Pruebas y evidencia leídas:** `test/integration/colonia-posteos.test.js` (421 líneas), `test/localidad-cercana.test.js` (71 líneas), `test/posteos-asentamiento-ruta.test.js` (32 líneas), `engineering/working/qa/2026-12-31-qa-asentamientos-fase3.md`, `docs/specs/SPECS-MUNICIPIOS-LOCALIDADES.md` §9. Se difearon los commits `4693317` y `ea38480` (`git diff eab9ad8..HEAD`). No se levantó el servidor; los ejemplos de los dominios son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.
**Origen de la corrida:** delta del sincronizador; rama `desarrollo`, HEAD `ea38480`; commits del contrato `4693317` (`feat(posteos): colonia opcional en las publicaciones (asentamientos, Fase 3)`) y `ea38480` (`fix(posteos): correcciones del code review de la colonia en publicaciones (C1-C4)`). Brief: `engineering/working/postman-sync/2026-12-31_delta-para-agente-api-asentamientos-fase3.md`. Refs: spec `docs/specs/SPECS-MUNICIPIOS-LOCALIDADES.md` §9; `AGENTS.md` → «Asentamientos»; QA `engineering/working/qa/2026-12-31-qa-asentamientos-fase3.md`; code review `engineering/working/code-reviews/2026-12-31-code-review-colonia-posteos.md`; plan `engineering/working/implementation-plans/2026-12-31-plan-asentamientos.md`. `docs/api/inventario-endpoints.json` y `postman/` son propiedad del agente `sincronizador`: **no se tocaron en esta corrida**. Base de la documentación viva: el estado del 2026-12-31 (Asentamientos); no se reescribieron dominios que no cambiaron.

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB/Atlas/Cloudinary: no se levantó el servidor; todas las respuestas documentadas son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.
- Presencia real de los asentamientos y sus polígonos en la BD de producción (460 importados, 318 con `geometry`, 21 municipios sin ninguno) → **[REQUIERE VERIFICACIÓN MANUAL]**.

---

## Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js`, `errors/error-classes.js`, `errors/app-error.js` no se modificaron). **No hay clases de error ni códigos nuevos**: se reutilizan `BadRequestError` (`400 BAD_REQUEST`), `ValidationError` (`422 VALIDATION_FAILED`) y `InternalError` (`500 INTERNAL_ERROR`). Ver [README § Formato de error (RFC 9457)](README.md#formato-de-error-rfc-9457).

---

## Cambios (verificados en el código)

### 1. Modelo `Posteo` — colonia en `ubicacion`

- `models/Posteo.js:44-53`: `ubicacion.asentamiento` (`Schema.Types.ObjectId`, ref `'Asentamiento'`, default `null`) y `ubicacion.asentamientoNombre` (`String`, default `null`). La colonia es opcional; solo se guarda si la persona la manda (el GPS la sugiere, nunca la guarda sola).
- `helpers/serializar-posteo.js` (sin cambios en la lista blanca, `:6-30`): `ubicacion` viaja tal cual (salvo `coordinates: null` para no-autores, `:51-53`), así que las respuestas nuevas incluyen `asentamiento` y `asentamientoNombre`; las publicaciones anteriores salen con `null` o sin los campos (tratar ambos igual).

### 2. `POST /api/posteos` y `PUT /api/posteos/:id`

- **Validación de ruta** (`routes/posteos.js:102` en POST y `:127` en PUT): `check('asentamiento', 'La colonia debe ser un ID valido').optional({ values: 'falsy' }).isString().isMongoId()`; `''`/`null`/omitido se ignora (no es error); otro tipo, array/repetido o id no MongoId → `422 VALIDATION_FAILED` con `errors[0].field = 'asentamiento'`.
- **`resolverLocalidad`** (`controllers/posteos.js:31-42`): `Municipio.findById(...).select('localidades').lean()`; municipio inexistente → `400 BAD_REQUEST` `"El municipio indicado no existe"` (`:35`); `localidadClave` que no está en el municipio → `400 BAD_REQUEST` `"La localidad no pertenece al municipio seleccionado"` (`:40`).
- **`resolverLugar({ municipio, localidadClave, asentamiento })`** (`controllers/posteos.js:47-64`):
  - localidad = `municipio && localidadClave ? resolverLocalidad(...) : { clave: null, nombre: null }` (`:48-50`).
  - sin `asentamiento` (falsy) → `{ localidadClave, localidadNombre, asentamiento: null, asentamientoNombre: null }` (`:51-57`).
  - con `asentamiento` → `Asentamiento.findOne({ _id: asentamiento, municipio, localidadClave }).select('nombre').lean()` (`:58-59`); si no hay (no existe, es de otra localidad o faltan municipio/localidad) → `BadRequestError('La colonia no pertenece a la localidad seleccionada')` → **`400 BAD_REQUEST`** (`:61`); si existe → `asentamiento: colonia._id`, `asentamientoNombre: colonia.nombre` (`:63`). El nombre lo pone el backend.
- **`posteosPost`** (`controllers/posteos.js:398`): `const lugar = await resolverLugar({ municipio, localidadClave, asentamiento })` (`:417`) **antes** de subir la imagen a Cloudinary (`:428`), así una colonia inválida falla rápido sin tocar Cloudinary; `...lugar` va dentro de `ubicacion` (`:442-459`). La respuesta `201` serializa el posteo con `serializarPosteo` (`:482`) e incluye la colonia.
- **`posteosPut`** (`controllers/posteos.js:508`): `hayDatosUbicacion = [municipio, ciudad, estado, lat, lng].some(el => el !== undefined && el !== null && el !== '')` (`:542`); la ubicación se reemplaza si `hayDatosUbicacion || asentamiento` (`:545`) y dentro del bloque llama a `resolverLugar` (`:549`). Sin `asentamiento` en el body al editar la ubicación, la colonia guardada **se quita**, igual que la localidad (`:548-549`). Mandar solo `{ asentamiento: null }`/`''` (sin datos de ubicación) no entra al bloque → `200` sin quitar. Un `asentamiento` con valor sin `municipio`/`localidadClave` → `400` (`:61` vía `:549`).
- Errores nuevos: ninguno en el handler; se reutilizan `400 BAD_REQUEST` y `422 VALIDATION_FAILED`.

### 3. `GET /api/posteos`, `GET /api/posteos/post/:id`, `GET /api/posteos/usuario/:idUsuario` y `DELETE /api/posteos/:id/ubicacion`

- **`GET /api/posteos`** (`posteosGet`, `controllers/posteos.js:69`): `select('ubicacion public_id texto fecha_creacion comentariosActivos')` (`:137`) → el feed trae `ubicacion.asentamiento` y `ubicacion.asentamientoNombre`. Filtros sin cambios (solo `municipio` y `localidadClave`, `:90-100`): **no hay filtro por colonia**.
- **`GET /api/posteos/post/:id`** (`posteoGet`, `:232`): `serializarPosteo` del documento completo (`:249`) → incluye `ubicacion.asentamiento`/`asentamientoNombre`; visible también sin sesión, mientras `coordinates` sigue oculto a no-autores (`helpers/serializar-posteo.js:51-53`).
- **`GET /api/posteos/usuario/:idUsuario`** (`posteosUsuarioGet`, `:286`): la proyección es solo `public_id visibilidad ocultoPorModeracion` (`:326`) → **no devuelve `ubicacion`**, por lo que tampoco trae `asentamiento`/`asentamientoNombre`.
- **`DELETE /api/posteos/:id/ubicacion`** (`posteoUbicacionDelete`, `:627`): `$set: { ubicacion: null }` (`:633`), que quita también la colonia.

### 4. `GET /api/municipios/:claveMunicipio/localidades`

- Cadena sin cambios (`floodLecturaIpLimiter → verificarTokenSesion → catalogoUsuarioLimiter → check('claveMunicipio').isInt({min:1, max:60}) → validarCampos`; `routes/municipios.js:15-20`, check `:18`); fuera de 1-60 → `422 VALIDATION_FAILED` `"La clave del municipio debe ser un numero entre 1 y 60"`.
- `controllers/municipios.js:45-54`: `Asentamiento.find({ municipio: municipio._id }).select('localidadClave nombre tipo').lean()` (`:45-46`), `Map.groupBy(asentamientos, a => a.localidadClave)` (`:47`); por localidad: filtra `!repiteNombre(a.nombre, l.nombre, municipio.nombreMunicipio)` (`:51`; `helpers/asentamientos.js:15`, compara con `Intl.Collator('es', { sensitivity: 'base' })`, o sea sin acentos ni mayúsculas), ordena por `nombre` (`:52`; collator en `controllers/municipios.js:8`) y mapea `{ id: _id, nombre, tipo }` (`:53`). Nunca `geometry`, `origen` ni `location` del asentamiento.
- Respuesta `200`: `{ success: true, msg: 'Localidades obtenidas correctamente', data: { municipio: <nombreMunicipio>, localidades: [{ clave, nombre, altitud, location, asentamientos: [{ id, nombre, tipo }] }] } }` (`asentamientos: []` si no tiene; `localidades` siempre arreglo, `:48`). `404 NOT_FOUND` `"Municipio no encontrado"` (`:41`); `500 INTERNAL_ERROR` `"Error al obtener las localidades"` (`:65`).
- Dos asentamientos pueden compartir nombre con distinto `tipo` en la misma localidad (colonia y barrio «Los Pinos»): el frontend debe mostrar el `tipo` en la opción.

### 5. `POST /api/ubicacion/reverse`

- Cadena sin cambios (`floodEscrituraIpLimiter → verificarTokenSesion → catalogoUsuarioLimiter → check('lat') → check('lng') → validarCampos`; `routes/ubicacion.js:11-21`, checks `:17-18`).
- `controllers/ubicacion.js:15-18` `asentamientosDelPunto(municipio, latitude, longitude)`: `Asentamiento.find({ municipio: municipio._id, geometry: { $geoIntersects: { $geometry: { type: 'Point', coordinates: [longitude, latitude] } } } }).select('localidadClave nombre tipo').lean()`.
- Resolución (`:74-77`): `const asentamientos = await asentamientosDelPunto(...)`; `propia = municipio.localidades?.filter(l => l.clave === asentamientos[0]?.localidadClave)`; `localidadCercana = encontrarLocalidadCercana(propia, latitude, longitude) ?? encontrarLocalidadCercana(municipio.localidades, latitude, longitude)` (haversine en `helpers/localidad-cercana.js:20-37`, omite coordenadas no finitas). `distancia_metros` sigue midiéndose al `location` de la localidad.
- `sugerirAsentamiento` (`controllers/ubicacion.js:21-26`): primer asentamiento del punto con `localidadClave === localidad?.clave`, `tipo` fuera de `TIPOS_SIN_SUGERIR = ['fraccionamiento', 'unidad habitacional', 'conjunto habitacional']` (`:10`) y `!repiteNombre(a.nombre, localidad.nombre, municipio.nombreMunicipio)` (`helpers/asentamientos.js:15`); devuelve `{ id: _id, nombre, tipo }` o `null` (`:25`).
- Respuesta `200` (`:82-90`): `{ success: true, data: { municipio, localidad_cercana: { clave, nombre, distancia_metros } | null, asentamiento_sugerido: { id, nombre, tipo } | null, metodo, precision } }`. Siempre se resuelve respecto a `localidad_cercana`; es solo sugerencia y nunca se guarda sola.
- `404 NOT_FOUND` `"Ubicación fuera de la zona de cobertura (Tlaxcala)"` (`:71`); `500 INTERNAL_ERROR` `"Error interno al obtener la ubicación"` (`:94`).

### 6. Fuera de contrato HTTP (contexto, sin cambios de API)

- `scripts/corregir-localidad-posteos.js` (CLI, ensayo por defecto, `--aplicar`): corrige la localidad de publicaciones anteriores con GPS; no toca la colonia. No es un endpoint.
- `GET /api/municipios` y `GET /api/ubicacion` (`obtenerMunicipios`, `controllers/municipios.js:11`) no cambian.

---

## Archivos actualizados en esta corrida

| Archivo | Cambio |
|---|---|
| `docs/api/posteos.md` | `POST /api/posteos`: fila `400 BAD_REQUEST` "La colonia no pertenece a la localidad seleccionada" (`controllers/posteos.js:61`, vía `resolverLugar:47-64`), fila `422` "La colonia debe ser un ID valido" (`routes/posteos.js:102`), regla de resolución de colonia antes de Cloudinary, paso `check('asentamiento')` en la cadena y en el ejemplo de request. `PUT /api/posteos/:id`: reglas de reemplazo (`controllers/posteos.js:542-568`) con `asentamiento`, colonia que se quita sin reenvío, `{ asentamiento: null }`/`''` que no quita, `400` de colonia; cadena de middlewares corregida al orden real (`validarTexto` después de `validarCampos`); notas nuevas. `GET /api/posteos` y `GET /api/posteos/post/:id`: `ubicacion.asentamiento`/`asentamientoNombre` y sin filtro del feed por colonia. `GET /api/posteos/usuario/:idUsuario`: aclaración de que no trae `ubicacion` ni colonia (`:326`). `DELETE /api/posteos/:id/ubicacion`: quita también la colonia (`:633`). Re-baseline de citas de `routes/posteos.js` y `controllers/posteos.js` en todos los endpoints del archivo (incluido `DELETE /:id`, solo líneas). |
| `docs/api/municipios-ubicacion.md` | `GET /api/municipios/:claveMunicipio/localidades`: ejemplo con `asentamientos: [{ id, nombre, tipo }]`; notas de fuente, agrupación, deduplicación (`repiteNombre`), orden, `tipo` y "nunca `geometry`/`origen`"; re-baseline (`controllers/municipios.js:30,41,65`, `routes/municipios.js:18`). `POST /api/ubicacion/reverse`: descripción y citas actualizadas (`asentamientosDelPunto:15-18`, `sugerirAsentamiento:21-26`, `helpers/localidad-cercana.js:20-37`, `obtenerMunicipioPorCoords:28`, 404 `:71`, 500 `:94`, 422 `routes/ubicacion.js:17-18`); nota completa de `asentamiento_sugerido` (`{ id, nombre, tipo } | null`, siempre de `localidad_cercana`, excluye `TIPOS_SIN_SUGERIR` y nombres repetidos, solo sugerencia); forma no-nula en el ejemplo. Corrección de la nota histórica que citaba a `encontrarLocalidadPorAsentamiento` y afirmaba que el asentamiento no se devolvía. Re-baseline de `obtenerMunicipios` (`:11,25`) y montaje (`models/server.js:144,146`). |
| `docs/api/README.md` | Nueva nota de revisión 2026-12-31 (Asentamientos Fase 3: 0 endpoints nuevos, 0 eliminados; campos nuevos en posteos/municipios/ubicación; total sigue 118). Sin cambios en el índice ni en la tabla de endpoints. |
| `docs/api/2026-12-31_19-44-51_documentacion-endpoints.md` | Este delta (append-only). |

`docs/api/inventario-endpoints.json` **no se tocó** (propiedad del agente `sincronizador`; ya actualizado a 118).

---

## Drift corregido y observaciones

- **Citas re-baselinizadas:** los commits `4693317`/`ea38480` agregaron el `check('asentamiento')` y la lógica de `resolverLugar`, desplazando líneas de `routes/posteos.js`, `controllers/posteos.js`, `controllers/municipios.js` y `controllers/ubicacion.js`; se actualizaron en `posteos.md` y `municipios-ubicacion.md` (incluidas las de endpoints del mismo archivo que no cambiaron de contrato, como `DELETE /api/posteos/:id`). También se corrigieron citas arrastradas de commits anteriores (`models/server.js:140,144,146`, `controllers/posteos.js` de feed/detalle/perfil/altas, `middlewares/error-handler.js:114-125`).
- **Drift corregido en `municipios-ubicacion.md`:** la nota de revisión del sincronizador del 2026-12-31 12:40 citaba `encontrarLocalidadPorAsentamiento` (`controllers/ubicacion.js:24-32`) y afirmaba que `POST /api/ubicacion/reverse` no devolvía el asentamiento; con Fase 3 el código usa `asentamientosDelPunto` (`:15-18`) + `sugerirAsentamiento` (`:21-26`) y **sí** devuelve `asentamiento_sugerido`. Actualizada in place.
- **Orden de middlewares corregido en `PUT /api/posteos/:id`:** `validarTexto` va **después** de `validarCampos` en `routes/posteos.js:129-133`, no antes de los checks de visibilidad/ubicación como decía la cadena anterior; documentada la cadena real.
- **Para el frontend:** `asentamiento` es opcional y solo se guarda si se envía; el GPS solo lo sugiere (`POST /api/ubicacion/reverse` → `asentamiento_sugerido`, sin marcar por defecto). En `PUT`, reenviar la ubicación sin `asentamiento` quita la colonia; mandar solo `{ asentamiento: null }` no la quita. `GET /api/posteos/usuario/:idUsuario` no trae ubicación ni colonia: usar `GET /api/posteos/post/:id` o el feed para mostrarla. No hay filtro del feed por colonia.
- **Pendientes fuera de este delta (no se tocaron aquí):** `CHANGELOG.md`, sincronización de Postman (ya hecha por el `sincronizador`), frontends (spec §9), despliegue y ejecución del script `scripts/corregir-localidad-posteos.js` en producción (ensayo primero, Console de App Platform).
