# Posteos (`/api/posteos`)

Volver al [índice](README.md). Convenciones globales: [README § Convenciones globales](README.md#convenciones-globales).

Montaje: `models/server.js:140`. Modelo: `models/Posteo.js`. Serialización (lista blanca, sin `secure_url`, `isDeleted`, `deleteReason`, `deletedAt`, `__v`): `helpers/serializar-posteo.js:6-41`.

**Reglas transversales de este dominio:**
- **Visibilidad:** `publico` (en el feed) o `perfil` (solo en el perfil del autor; el link directo exige sesión → 401).
- **Ocultamiento por moderación (`ocultoPorModeracion`):** para cualquiera que no sea el autor, el posteo responde `404` (`helpers/validar-id-posteo.js:26-32`) y no aparece en listados.
- **Reportados:** un posteo que el usuario autenticado reportó deja de aparecer en su feed y perfil (`controllers/posteos.js:106-115`, `:302-306`).
- **Texto:** regex Unicode y límite de 500 unidades UTF-16 (`middlewares/validar-texto.js`).
- **Coordenadas:** redondeadas a 3 decimales (`helpers/redondear-coordenadas.js`). **Solo las recibe el autor** (2026-12-31): a otra cuenta o sin sesión, `ubicacion.coordinates` llega como `null` y el resto de `ubicacion` no cambia (`helpers/serializar-posteo.js`).

> **Ejemplos:** todos los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.

---

> **Revisión 2026-12-31 (Asentamientos Fase 3: colonia o barrio en publicaciones — delta del sincronizador).** `POST` y `PUT` aceptan `asentamiento` y `ubicacion` devuelve `asentamiento` y `asentamientoNombre` (`null` o ausentes en publicaciones anteriores). Nunca se guarda si la persona no lo mandó. Al editar la ubicación sin `asentamiento`, la colonia se quita; un id solo, sin municipio ni localidad, da `400`. Mandar solo `asentamiento` vacío o `null` no la quita: hay que reenviar la ubicación. Tablas de error con los `400` de colonia, reglas de `PUT` y citas re-baselinizadas en este archivo. Contrato: [SPECS-MUNICIPIOS-LOCALIDADES §9](../specs/SPECS-MUNICIPIOS-LOCALIDADES.md); detalle con citas en `2026-12-31_19-44-51_documentacion-endpoints.md`.

## [GET] /api/posteos

**Descripción:** Feed de posteos públicos de otros usuarios: `visibilidad: 'publico'`, no eliminados, no ocultados por moderación, excluyendo los reportados por el visitante y los del propio usuario. Permite filtrar por municipio y localidad. Con `siguiendo=true` entra en el feed «Siguiendo»: solo posteos de las cuentas que sigue el usuario (`_idUsuario: { $in: seguidos }` en lugar del `$ne` del propio usuario), con los mismos filtros del feed. Orden: `fecha_creacion` descendente.
**Archivo de ruta:** `routes/posteos.js:32`
**Controlador:** `controllers/posteos.js` — `posteosGet` (línea 69)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `feedUsuarioLimiter` → validadores de query → `validarCampos` → `posteosGet`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / **3000** por IP (env `FLOOD_LECTURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `feedUsuarioLimiter` (`middlewares/rate-limiter.js:309-314`), 15 min / 200 por usuario, código `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `page` | number | No (default 1) | `optional().isInt({min:1, max:1000})`; `"El parametro PAGE debe ser un numero entre 1 y 1000"` → 422 |
| query | `limite` | number | No (default 15) | `optional().isInt({min:1, max:50})`; `"El parametro LIMITE debe ser un numero entre 1 y 50"` → 422. **Máx. 50** |
| query | `limit` | number | No | Alias de `limite`; `isInt({min:1, max:50})` (mensaje `"El parametro LIMIT debe ser un numero entre 1 y 50"`) |
| query | `municipio` | ObjectId | No | `optional({values:'falsy'}).isMongoId()`; `"El parametro MUNICIPIO debe ser un ID valido"` → 422 |
| query | `localidadClave` | string | No | `optional({values:'falsy'}).matches(/^\d{4}$/)`; `"El parametro LOCALIDADCLAVE debe ser una clave INEGI de 4 digitos"` → 422. **Requiere `municipio`** (400 si falta) |
| query | `siguiendo` | string | No | `optional({ values: 'falsy' }).isString().isIn(['true', 'false'])`; `"El parametro SIGUIENDO debe ser true o false"` → 422. Solo `'true'` o `'false'`; vacío/ausente da el feed «Todos». Parámetro repetido (`?siguiendo=true&siguiendo=true`, llega como array) → 422 (`isString()`) |

### Ejemplo de request
```http
GET /api/posteos?page=2&limite=15&municipio=6650c3…&localidadClave=0024&siguiendo=true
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
      "_id": "6650d4…",
      "_idUsuario": {
        "_id": "6650a1…",
        "nombre_completo": { "nombre": "Ana", "apellido": "López" },
        "imagen_perfil": { "public_id": "…" },
        "url": "ana-lopez-3f9a1",
        "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T06:10:00.000Z" }]
      },
      "public_id": "…",
      "texto": "Fiesta en Apizaco 🎉",
      "ubicacion": {
        "ciudad": null,
        "municipio": "6650c3…",
        "localidadClave": "0024",
        "localidadNombre": "Apizaco",
        "asentamiento": null,
        "asentamientoNombre": null,
        "estado": null,
        "pais": "México",
        "coordinates": null,
        "esExacta": true
      },
      "fecha_creacion": "2026-10-20T15:00:00.000Z",
      "comentariosActivos": true,
      "isFollowing": true,
      "isFavorito": false,
      "likesCount": 4,
      "hasLiked": false,
      "totalComentarios": 2
    }
  ],
  "pagination": {
    "page": 2, "limit": 15, "total": 31, "totalPages": 3,
    "next": "/api/posteos?page=3&limite=15&municipio=6650c3…&localidadClave=0024&siguiendo=true",
    "prev": "/api/posteos?page=1&limite=15&municipio=6650c3…&localidadClave=0024&siguiendo=true"
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:309-314` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" / "Sesión expirada - inicia sesión nuevamente" | `middlewares/validar-jwt-cookies-sesion.js:60,34,52` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[].message` con los mensajes de `routes/posteos.js:38-47`; p. ej. `errors[0].field = 'siguiendo'`, `"El parametro SIGUIENDO debe ser true o false"`) | `routes/posteos.js:38-47` + `middlewares/validar-campos.js:28` |
| 400 | `BAD_REQUEST` | Bad Request | "Para filtrar por localidad debe indicarse tambien el municipio" | `controllers/posteos.js:97` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al obtener los posteos de usuarios, contactar a soporte." (cualquier error de consulta; incluye `skip` negativo) | `controllers/posteos.js:228` |

### Notas para el Frontend
- **`ubicacion` incluye la colonia (2026-12-31):** el feed trae `ubicacion` completo (`select('ubicacion public_id texto fecha_creacion comentariosActivos')`, `controllers/posteos.js:137`), con `asentamiento` (id) y `asentamientoNombre` (o `null`/ausentes en publicaciones anteriores; tratar ambos igual). **No hay filtro del feed por colonia**: los únicos filtros de ubicación son `municipio` y `localidadClave` (`controllers/posteos.js:90-100`).
- **`ubicacion.coordinates` es siempre `null`**: el feed no trae posteos propios. `esExacta` sigue indicando si se publicó con GPS.
- `localidadClave` sin `municipio` → **400** (no 422). Envía siempre el par.
- **Tope de paginación:** `page` se limita a 1–1000 y `limite`/`limit` a 1–50 (`isInt`). Un valor fuera de rango responde `422 VALIDATION_FAILED`; nunca dispara una query masiva.
- ⚠ `limite=0` ya no llega a Mongo: lo rechaza el validador (mínimo 1).
- La respuesta no incluye `visibilidad` (no está en la proyección de esta ruta) ni `ocultoPorModeracion`. Todos los elementos son `publico` por construcción.
- `_idUsuario` viene poblado (`nombre_completo`, `imagen_perfil.public_id`, `url`, `insignias.tipo`, `insignias.otorgadaAt`) mediante `PROYECCION_AUTOR_POSTEO` (`controllers/posteos.js:26,136`). `insignias` contiene solo `{ tipo, otorgadaAt }`.
- Los enlaces `next`/`prev` son relativos y reconstruyen el query con `page`, `limite` **y los filtros de la petición**: conservan `municipio`, `localidadClave` y `siguiendo` cuando tienen valor (`extraQuery`, `controllers/posteos.js:118,219-226`; `helpers/responder.js:38-44` omite vacíos/null). **Síguelos tal cual, sin re-añadir filtros** (re-añadir `siguiendo` produciría un parámetro repetido → 422). Sin filtros, `next`/`prev` solo llevan `page` y `limite`.
- **Feed «Siguiendo» (`?siguiendo=true`):** solo posteos de las cuentas que el usuario sigue (`Follow` con `follower: req.usuario`, `isDeleted: false`; `controllers/posteos.js:106-129`). Conserva los filtros del feed: solo `visibilidad: 'publico'` (los `perfil` quedan fuera), sin eliminados, sin ocultos por moderación y sin los reportados por el lector; se combina con `municipio`/`localidadClave`. El filtro reemplaza al `_idUsuario: { $ne: req.usuario }` por `{ $in: seguidosIds }` (nadie se sigue a sí mismo, así que los posteos propios quedan fuera).
- **Sin cuentas seguidas** con `siguiendo=true`: responde `200` con `data: []`, `total: 0`, `totalPages: 0`, `next: null`, `prev: null` (no consulta `Posteo`; `controllers/posteos.js:122-127`). El `400` de `localidadClave` sin `municipio` se evalúa antes (`controllers/posteos.js:95-100`).
- Con `siguiendo=true`, `isFollowing` es siempre `true` (se omite la consulta de follows por autor; `controllers/posteos.js:158-163,211`). Con `siguiendo=false` o ausente el feed es el de siempre («Todos»: excluye los posteos propios e incluye los de las cuentas seguidas) y `isFollowing` se calcula por autor; `siguiendo=false` se omite de los links de paginación (equivale a ausente).
- Un `siguiendo` con otro valor (`'1'`, `'TRUE'`, `'si'`, etc.) responde `422 VALIDATION_FAILED` con `errors[0].field = 'siguiendo'`; un `siguiendo` repetido también responde `422`.

---

## [GET] /api/posteos/post/:id

**Descripción:** Detalle de un posteo, **público**: sin sesión funciona para posteos `publico`. Con sesión añade `isFollowing`, `isFavorito` y `hasLiked`. Para `visibilidad: 'perfil'` sin sesión responde 401.
**Archivo de ruta:** `routes/posteos.js:53`
**Controlador:** `controllers/posteos.js` — `posteoGet` (línea 232). Middleware de carga: `helpers/validar-id-posteo.js:14` (`validarIdPosteo`).

### Autenticación y permisos
- Requiere token: **No** (opcional). Si hay cookie `accessToken` válida, personaliza la respuesta.
- Cadena de middlewares: `posteoPublicoLimiter` → `verificarTokenSesionOpcional` → `check('id').isMongoId()` → `validarCampos` → `validarIdPosteo` → `posteoGet`.
- Rate limiter: `posteoPublicoLimiter` (`middlewares/rate-limiter.js:210`), 15 min / 100, código `POST_DETAIL_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID no es valido"` → 422 |

### Ejemplo de request
```http
GET /api/posteos/post/6650d4a1f0c2a3b4c5d6e7f8
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
- Con sesión (`controllers/posteos.js:245-280`):
```json
{
  "success": true,
  "data": {
    "posteo": {
      "_id": "6650d4…",
      "_idUsuario": { "_id": "6650a1…", "nombre_completo": { "nombre": "Ana", "apellido": "López" }, "imagen_perfil": { "public_id": "…" }, "url": "ana-lopez-3f9a1", "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T06:10:00.000Z" }] },
      "public_id": "…",
      "texto": "Fiesta en Apizaco 🎉",
      "ubicacion": null,
      "visibilidad": "publico",
      "fecha_creacion": "2026-10-20T15:00:00.000Z",
      "fecha_actualizacion": null,
      "comentariosActivos": true,
      "comentariosCount": 2,
      "ocultoPorModeracion": false,
      "likesCount": 4,
      "hasLiked": false
    },
    "isFollowing": true,
    "isFavorito": false
  }
}
```
- Sin sesión: `data` solo trae `posteo` (sin `isFollowing`, `isFavorito` ni `hasLiked`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `POST_DETAIL_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:213-218` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID no es valido" | `routes/posteos.js:56` + `middlewares/validar-campos.js:28` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Inicia sesión para ver este posteo" (`visibilidad: 'perfil'` sin sesión) | `controllers/posteos.js:239` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> ha sido eliminado` | `helpers/validar-id-posteo.js:19` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> no existe` | `helpers/validar-id-posteo.js:23` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> no existe` (oculto por moderación y el visitante no es el autor) | `helpers/validar-id-posteo.js:30` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al obtener el posteo por ID, contactar a soporte." | `controllers/posteos.js:282` |

### Notas para el Frontend
- **`ubicacion.asentamiento` / `ubicacion.asentamientoNombre` (2026-12-31):** el detalle serializa el documento completo (`controllers/posteos.js:249`), así que incluye la colonia con su id y nombre si el posteo la tiene; en publicaciones anteriores pueden ser `null` o faltar (tratar ambos igual). La ve cualquiera que pueda ver el posteo, también sin sesión; `coordinates` sigue siendo solo para el autor (`helpers/serializar-posteo.js:51-53`).
- **`ubicacion.coordinates`:** solo si la sesión es la del autor; en cualquier otro caso, `null`. Como la sesión es opcional, un autor con el access token vencido recibe `200` como visitante y sin coordenadas: `esExacta: true` con `coordinates: null` en un posteo propio indica que hay que renovar la sesión y volver a pedirlo **antes de editar la ubicación**.
- Los 404 de moderación y de eliminación tienen el **mismo status** que "no existe" (es deliberado). Trata 404 como "no disponible".
- **401 significa "pide iniciar sesión"**, no sesión caducada del sistema: muestra el login y, al volver, repite la petición.
- Si la sesión existe pero el usuario tiene `estatus 0` o no verificado, el middleware lo trata como anónimo → 401 para `perfil`.
- El autor de un posteo oculto **sí** lo ve; su respuesta trae `ocultoPorModeracion: true` (badge "En revisión").
- `isFavorito`, `isFollowing` y `hasLiked` solo existen con sesión. No asumas `false` cuando faltan.
- `_idUsuario.insignias` se limita a `{ tipo, otorgadaAt }`; trátalo como `[]` si falta en una respuesta cacheada o de una versión anterior.
- Rate limit de 100 por 15 min por IP: afecta a páginas públicas compartidas.

---

## [GET] /api/posteos/usuario/:idUsuario

**Descripción:** Posteos del perfil de un usuario, incluidos los de `visibilidad: 'perfil'` (comunidad abierta: cualquier visitante autenticado los ve). Excluye los ocultados por moderación para quien no es el dueño, y los reportados por el visitante. Devuelve solo `public_id`, `visibilidad` y `ocultoPorModeracion` además de los contadores de likes.
**Archivo de ruta:** `routes/posteos.js:63`
**Controlador:** `controllers/posteos.js` — `posteosUsuarioGet` (línea 286)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `feedUsuarioLimiter` → `check('idUsuario').isMongoId()` → `check('page'|'limite'|'limit').optional().isInt({min:1, max:50})` → `validarCampos` → `validarIdUsuario` (`helpers/validar-id-usuario.js:4`) → `posteosUsuarioGet`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / **3000** por IP (env `FLOOD_LECTURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `feedUsuarioLimiter` (`middlewares/rate-limiter.js:309-314`), 15 min / 200 por usuario, código `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `idUsuario` | ObjectId | Sí | `isMongoId()`; `"El ID no es valido"` → 422 |
| query | `page` | number | No (default 1) | `optional().isInt({min:1, max:1000})` → 422 |
| query | `limite` | number | No (default 15) | `optional().isInt({min:1, max:50})` → 422. **Máx. 50** |
| query | `limit` | number | No | Alias; `isInt({min:1, max:50})` |

### Ejemplo de request
```http
GET /api/posteos/usuario/6650a1f0c2a3b4c5d6e7f8a9?page=1&limite=15
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "data": [
    { "_id": "6650d4…", "public_id": "…", "visibilidad": "perfil", "ocultoPorModeracion": false, "likesCount": 1, "hasLiked": false, "totalComentarios": 0 }
  ],
  "pagination": { "page": 1, "limit": 15, "total": 1, "totalPages": 1, "next": null, "prev": null }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:309-314` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID no es valido" / "El parametro PAGE debe ser de tipo numerico" / … | `routes/posteos.js:69-73` + `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | `El ID <id> no existe en la BD` (usuario inexistente o `estatus: 4`) | `helpers/validar-id-usuario.js:10` |
| 404 | `NOT_FOUND` | Resource Not Found | `El usuario con ID <id> no está activo` (`estatus: 0` y no verificado) | `helpers/validar-id-usuario.js:14` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al obtener los Posteos, contactar a soporte." (incluye `page` ≤ 0 → `skip` negativo) | `controllers/posteos.js:391` |

### Notas para el Frontend
- Este listado **no** incluye `texto`, `ubicacion` ni `fecha_creacion`. La proyección es solo `public_id visibilidad ocultoPorModeracion` (`controllers/posteos.js:326`), así que tampoco trae `ubicacion.asentamiento`/`asentamientoNombre`. Para el detalle usa `GET /api/posteos/post/:id`.
- Usa `visibilidad` para ocultar la acción "compartir" cuando sea `perfil`.
- `ocultoPorModeracion` solo es `true` en tu propio perfil. Para otros perfiles, los ocultos no aparecen.
- `isDeleted` y `secure_url` no se devuelven.
- Tope de paginación igual que el feed: `page` 1–1000 y `limite`/`limit` 1–50.
- `next`/`prev` conservan la ruta del perfil (`basePath` con el id).

---

## [POST] /api/posteos

**Descripción:** Crea un posteo con imagen (obligatoria), texto opcional, visibilidad y ubicación opcional. La imagen se sube a Cloudinary sin transformaciones. Si la subida tiene éxito pero `save()` falla, se destruye la imagen huérfana en Cloudinary.
**Archivo de ruta:** `routes/posteos.js:79`
**Controlador:** `controllers/posteos.js` — `posteosPost` (línea 398)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena de middlewares, en orden:
  1. `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282`)
  2. `verificarTokenSesion`
  3. `posteoUsuarioLimiter` (`middlewares/rate-limiter.js:349`)
  4. `upload.single('img')` (`helpers/multer.js`)
  5. `validarCampoImg` (`middlewares/validar-imagen-posteo.js:16`)
  6. `validarImagenesMulter` (`:25`)
  7. `check('visibilidad').optional().isIn(['publico','perfil'])`
  8. `check('lat'|'lng').optional({values:'falsy'}).isFloat()`
  9. `check('municipio').optional({values:'falsy'}).isMongoId()`
  10. `check('localidadClave').optional({values:'falsy'}).matches(/^\d{4}$/)`
  11. `check('asentamiento').optional({values:'falsy'}).isString().isMongoId()` (`routes/posteos.js:102`)
  12. `validarCampos`
  13. `validarTexto` (`middlewares/validar-texto.js:107`) → `posteosPost`
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `posteoUsuarioLimiter`, 15 min / 20, código `POSTEO_BLOCKED`.

### Parámetros de entrada
Formato: **`multipart/form-data`**.

| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body (archivo) | `img` | archivo | **Sí** | Campo exacto `img`; `.jpg/.jpeg/.png/.webp`; MIME `image/jpeg\|png\|webp`; máx. 8 MB |
| body | `texto` | string | No | `validarTexto`: `optional({checkFalsy, nullable})`, `trim()`, regex `^[\p{L}\p{N}\p{P}\p{S}\p{M}\p{Z}\t\n\r\u200D\uFE0F\uFE0E]*$` (flag `u`), tope de 500 unidades UTF-16 (`String.prototype.length`, `middlewares/validar-texto.js:72-77`), **solo enlaces de Google Maps** (`errors[].code: "URL_NOT_ALLOWED"`, `helpers/enlaces-permitidos.js`). Mensajes por campo: `"El campo de texto contiene caracteres no permitidos."`, `"El texto no puede exceder 500 caracteres."`, `"Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)."` |
| body | `visibilidad` | string | No (default `publico`) | `optional().isIn(['publico','perfil'])`; `'La visibilidad debe ser "publico" o "perfil"'` |
| body | `lat` | number | No | `optional({values:'falsy'}).isFloat()`; `"La latitud debe ser un número"` |
| body | `lng` | number | No | `optional({values:'falsy'}).isFloat()`; `"La longitud debe ser un número"` |
| body | `municipio` | ObjectId | No | `optional({values:'falsy'}).isMongoId()`; `"El campo municipio debe ser un ID valido"` |
| body | `localidadClave` | string | No | `optional({values:'falsy'}).matches(/^\d{4}$/)`; `"La clave de la localidad debe ser una clave INEGI de 4 digitos"` |
| body | `asentamiento` | string | No | Id de la colonia o barrio. `optional({values:'falsy'}).isString().isMongoId()` (`routes/posteos.js:102`); `"La colonia debe ser un ID valido"` → 422. Requiere `municipio` y `localidadClave`; si no es de esa localidad → **400** |
| body | `ciudad`, `estado`, `pais` | string | No | **Sin validación**. `pais` se guarda como `"México"` si no viene |

Reglas de ubicación (`controllers/posteos.js:415-459`):
- Se crea `ubicacion` solo si hay `municipio` o `lat && lng`.
- `localidadClave` se resuelve contra el catálogo del municipio (`controllers/posteos.js:31-42`). **Sin `municipio` se ignora sin error.**
- `asentamiento` se valida en `resolverLugar` (`controllers/posteos.js:47-64`): si viene con valor, debe existir y pertenecer a `municipio` + `localidadClave`; si no → **400** (`:61`). El nombre se resuelve del catálogo (`asentamientoNombre`); nunca se toma del body. Si no viene (o viene vacío/null), queda `null`. Esta resolución corre **antes** de subir la imagen a Cloudinary (`:417`).
- `coordinates` solo si `lat && lng`, redondeadas a 3 decimales: `[lng, lat]`. Si no, `null`.
- `esExacta = !!(lat && lng)`.

### Ejemplo de request
```http
POST /api/posteos
Content-Type: multipart/form-data; boundary=----X
Cookie: accessToken=…

------X
Content-Disposition: form-data; name="img"; filename="foto.jpg"
Content-Type: image/jpeg

<bytes>
------X
Content-Disposition: form-data; name="texto"

Fiesta en Apizaco 🎉
------X
Content-Disposition: form-data; name="visibilidad"

publico
------X
Content-Disposition: form-data; name="municipio"

6650c3f0c2a3b4c5d6e7f8a9
------X
Content-Disposition: form-data; name="localidadClave"

0024
------X
Content-Disposition: form-data; name="asentamiento"

6650c3f0c2a3b4c5d6e7f8a9
------X--
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **`201`**
```json
{
  "success": true,
  "msg": "Posteo creado correctamente",
  "data": {
    "posteo": {
      "_id": "6650d4…",
      "_idUsuario": { "_id": "6650a1…", "nombre_completo": { "nombre": "Ana", "apellido": "López" }, "imagen_perfil": { "public_id": "…" }, "url": "ana-lopez-3f9a1", "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T06:10:00.000Z" }] },
      "public_id": "…",
      "texto": "Fiesta en Apizaco 🎉",
      "ubicacion": {
        "ciudad": null,
        "municipio": "6650c3f0c2a3b4c5d6e7f8a9",
        "localidadClave": "0024",
        "localidadNombre": "Apizaco",
        "asentamiento": null,
        "asentamientoNombre": null,
        "estado": null,
        "pais": "México",
        "coordinates": null,
        "esExacta": false
      },
      "visibilidad": "publico",
      "fecha_creacion": "2026-10-27T19:10:34.000Z",
      "comentariosActivos": true,
      "comentariosCount": 0,
      "ocultoPorModeracion": false
    }
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `POSTEO_BLOCKED` | Rate Limit Exceeded | "Demasiadas publicaciones, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:349-354` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 404 | `NOT_FOUND` | Resource Not Found | "No hay ninguna imagen para subir" | `middlewares/validar-imagen-posteo.js:19` |
| 400 | `BAD_REQUEST` | Bad Request | "La imagen excede el tamaño máximo permitido (8 MB)" | `middlewares/validar-imagen-posteo.js:7,27` |
| 400 | `BAD_REQUEST` | Bad Request | `Campo de archivo no esperado: "img"` | `middlewares/validar-imagen-posteo.js:12,27` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Ocurrió un error inesperado…" (extensión o MIME no permitidos) | `helpers/multer.js:22,27` → `middlewares/error-handler.js:114-125` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El campo de texto contiene caracteres no permitidos" (`errors[].message`: texto no permitido, longitud > 500, o "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)." con `errors[].code: "URL_NOT_ALLOWED"`) | `middlewares/validar-texto.js:99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La visibilidad debe ser "publico" o "perfil"` | `routes/posteos.js:93` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La latitud debe ser un número" / "La longitud debe ser un número" | `routes/posteos.js:97-98` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El campo municipio debe ser un ID valido" / "La clave de la localidad debe ser una clave INEGI de 4 digitos" | `routes/posteos.js:100-101` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La colonia debe ser un ID valido" (`errors[0].field = 'asentamiento'`; también si no es string o es un id no MongoId) | `routes/posteos.js:102` + `middlewares/validar-campos.js:28` |
| 400 | `BAD_REQUEST` | Bad Request | "El municipio indicado no existe" | `controllers/posteos.js:35` |
| 400 | `BAD_REQUEST` | Bad Request | "La localidad no pertenece al municipio seleccionado" | `controllers/posteos.js:40` |
| 400 | `BAD_REQUEST` | Bad Request | "La colonia no pertenece a la localidad seleccionada" (colonia inexistente, de otra localidad o sin `municipio`/`localidadClave`; se lanza en `resolverLugar` `:47-64`, antes de subir la imagen) | `controllers/posteos.js:61` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error interno al procesar la publicación" (incluye Cloudinary y `save()`) | `controllers/posteos.js:504` |

### Notas para el Frontend
- Respuesta **`201`** (es el único alta de posteo con 201).
- Errores de texto: el `detail` es siempre "El campo de texto contiene caracteres no permitidos", incluso cuando el problema es la longitud. Usa `errors[].message` para mostrar el motivo exacto.
- Enlaces: solo se aceptan URLs de Google Maps en `texto` (misma regla que comentarios, `helpers/enlaces-permitidos.js`); otra URL → 422 con `errors[].code: "URL_NOT_ALLOWED"`.
- ⚠ **Archivo de tipo no permitido → 500**, no 400 (ver [uploads.md](uploads.md) para el detalle). Valida extensión y tamaño en el cliente.
- Envía `municipio` y `localidadClave` **juntos**. `localidadClave` sin `municipio` se ignora en silencio (no hay error).
- Envía `lat` y `lng` solo cuando la ubicación venga de GPS. Si mandas ambos junto con `municipio`, el backend guarda `coordinates` (no aplica automáticamente la "Regla de Oro" de AGENTS.md: depende del cliente).
- `coordinates` se guarda redondeado a 3 decimales (~110 m).
- `visibilidad` por defecto es `publico`.
- Si la subida a Cloudinary ocurre pero el guardado falla, el backend borra la imagen huérfana; el cliente recibe 500 y no debe reintentar sin cambios.
- **Colonia o barrio (2026-12-31):** `asentamiento` es opcional y solo se guarda si la persona lo manda; el GPS no la rellena en el alta (`POST /api/ubicacion/reverse` solo la sugiere). El backend resuelve `asentamientoNombre` del catálogo e ignora cualquier nombre que venga en el body (`controllers/posteos.js:47-64`). Mandar `asentamiento` con valor sin `municipio`/`localidadClave` → **400** (no se ignora); `''`, `null` u omitido = sin colonia. La respuesta 201 lo devuelve en `ubicacion.asentamiento` / `ubicacion.asentamientoNombre`.
- **Difusión `nueva_publicacion` (2026-11-25, Fase 6):** si el posteo se crea con `visibilidad: "publico"`, **después de responder** se notifica a los seguidores que activaron `push.nueva_publicacion` (in-app + push, **sin correo**), best-effort y por lotes (`controllers/posteos.js:483-487`; `helpers/difundir-publicacion.js:134-205`). **No cambia el contrato de la respuesta** ni puede hacerla fallar (`trasResponder`). Topes: una difusión cada 60 min por autor y 10 avisos de este tipo en 24 h por receptor. Un posteo `visibilidad: "perfil"` **no** difunde, y editar de `perfil` a `publico` (`PUT /api/posteos/:id`) tampoco difunde.
- La respuesta puebla `_idUsuario` con la proyección pública de insignias (`controllers/posteos.js:480`; `helpers/usuarios-fundadores.js:23`): `insignias` solo contiene `{ tipo, otorgadaAt }`.

---

## [PUT] /api/posteos/:id

**Descripción:** Edición parcial del texto, la visibilidad y la ubicación de un posteo propio. **No cambia la imagen.** Los campos de ubicación, si se envían, reemplazan la ubicación completa. Para quitarla usa `DELETE /api/posteos/:id/ubicacion`.
**Archivo de ruta:** `routes/posteos.js:111`
**Controlador:** `controllers/posteos.js` — `posteosPut` (línea 508)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `posteoUsuarioLimiter` → `check('id').isMongoId()` → `visibilidad` → `lat`/`lng` → `municipio`/`localidadClave`/`asentamiento` → `validarCampos` → `validarTexto` → `validarIdPosteo` → `posteosPut`.
- La propiedad se verifica en la consulta (`findOneAndUpdate` con `_idUsuario`), no en un middleware (`controllers/posteos.js:572-579`).
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `posteoUsuarioLimiter`, 15 min / 20, código `POSTEO_BLOCKED`.

### Parámetros de entrada
Formato: **JSON** (`Content-Type: application/json`); no acepta archivos.

| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID no es valido"` → 422 |
| body | `texto` | string | No | Igual que en `POST /api/posteos` (incluida la regla de **solo enlaces de Google Maps**: otra URL → 422 `URL_NOT_ALLOWED`). `""` es válido y **borra** el texto |
| body | `visibilidad` | string | No | `isIn(['publico','perfil'])` |
| body | `municipio` | ObjectId | No | `optional({values:'falsy'}).isMongoId()` |
| body | `localidadClave` | string | No | `optional({values:'falsy'}).matches(/^\d{4}$/)` |
| body | `asentamiento` | string | No | Id de la colonia o barrio. `optional({values:'falsy'}).isString().isMongoId()` (`routes/posteos.js:127`); `"La colonia debe ser un ID valido"` → 422. Requiere `municipio` y `localidadClave`; si no es de esa localidad → **400** |
| body | `lat`, `lng` | number | No | `optional({values:'falsy'}).isFloat()` |
| body | `ciudad`, `estado`, `pais` | string | No | Sin validación |

Reglas de ubicación (`controllers/posteos.js:542-568`):
- `hayDatosUbicacion` = alguno de `municipio`, `ciudad`, `estado`, `lat`, `lng` con valor no vacío (`!== undefined && !== null && !== ''`; `:542`). `localidadClave` solo no basta.
- La ubicación se reemplaza si `hayDatosUbicacion || asentamiento` (`:545`); es un reemplazo completo del subdocumento (`:550-567`).
- **Colonia:** si se reemplaza la ubicación y **no** llega `asentamiento` en el body (o llega `''`/`null`), la colonia guardada **se quita**, igual que la localidad (`:548-549`). Si llega un `asentamiento` con valor, `resolverLugar` (`:47-64`) lo valida contra `municipio` + `localidadClave` y resuelve el nombre del catálogo (`asentamientoNombre`); si no pertenece a esa localidad, no existe o faltan `municipio`/`localidadClave` → **400** «La colonia no pertenece a la localidad seleccionada» (`:61`), no se ignora.
- Mandar solo `{ asentamiento: null }` o `''` (sin datos de ubicación) **no entra** al bloque de reemplazo (`:545`) → responde `200` y **no quita** la colonia.
- Una edición de solo texto o visibilidad (sin datos de ubicación ni `asentamiento`) no toca la ubicación ni la colonia.

### Ejemplo de request
```http
PUT /api/posteos/6650d4a1f0c2a3b4c5d6e7f8
Content-Type: application/json
Cookie: accessToken=…

{ "texto": "Fiesta en Apizaco, ¡gracias a todos!", "visibilidad": "perfil" }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Posteo actualizado correctamente",
  "data": {
    "posteo": {
      "_id": "6650d4…",
      "_idUsuario": { "_id": "6650a1…", "nombre_completo": { "nombre": "Ana", "apellido": "López" }, "imagen_perfil": { "public_id": "…" }, "url": "ana-lopez-3f9a1", "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T06:10:00.000Z" }] },
      "public_id": "…",
      "texto": "Fiesta en Apizaco, ¡gracias a todos!",
      "ubicacion": null,
      "visibilidad": "perfil",
      "fecha_creacion": "2026-10-20T15:00:00.000Z",
      "fecha_actualizacion": "2026-10-27T19:10:34.000Z",
      "comentariosActivos": true,
      "comentariosCount": 2,
      "ocultoPorModeracion": false
    }
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `POSTEO_BLOCKED` | Rate Limit Exceeded | "Demasiadas publicaciones, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:349-354` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El campo de texto contiene caracteres no permitidos" (`errors[].message` detalla; incluye "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)." con `errors[].code: "URL_NOT_ALLOWED"` si `texto` trae un enlace fuera de Google Maps) | `middlewares/validar-texto.js:99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La visibilidad debe ser "publico" o "perfil"` · "La latitud…" · "La longitud…" · "El campo municipio…" · "La clave de la localidad…" · "La colonia debe ser un ID valido" (`errors[0].field = 'asentamiento'`) | `routes/posteos.js:119-127` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> ha sido eliminado` | `helpers/validar-id-posteo.js:19` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> no existe` | `helpers/validar-id-posteo.js:23,30` |
| 400 | `BAD_REQUEST` | Bad Request | "El municipio indicado no existe" / "La localidad no pertenece al municipio seleccionado" / "La colonia no pertenece a la localidad seleccionada" | `controllers/posteos.js:35,40,61` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes permiso para modificar este posteo." (no es el autor o el posteo se eliminó en el intervalo) | `controllers/posteos.js:583` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al actualizar el posteo. Verifica los datos enviados." | `controllers/posteos.js:598` |

### Notas para el Frontend
- **403 vs 404:** 404 indica que el posteo no está disponible (eliminado u oculto para ti); 403 indica que existe pero no es tuyo.
- **Colonia al editar (2026-12-31):** al reemplazar la ubicación hay que **reenviar `asentamiento`** si se quiere conservar; si no llega, la colonia guardada se quita (igual que la localidad). Para quitarla: reenvía la ubicación (`municipio`, `localidadClave` y lo demás) sin `asentamiento` o con `''`/`null`; mandar **solo** `{ "asentamiento": null }` (o `''`) responde `200` pero **no la quita**. Un `asentamiento` con valor sin `municipio`/`localidadClave` → **400**. El nombre (`asentamientoNombre`) lo pone el backend.
- Enlaces: misma regla que `POST /api/posteos` — solo URLs de Google Maps en `texto` (`helpers/enlaces-permitidos.js`); otra URL → 422 con `errors[].code: "URL_NOT_ALLOWED"`.
- Un PUT sin campos devuelve `200` y solo actualiza `fecha_actualizacion`.
- Para borrar el texto envía `"texto": ""` (queda `""`).
- Para quitar la ubicación no envíes nulls: usa `DELETE /api/posteos/:id/ubicacion`.
- Un posteo oculto por moderación **sí** se puede editar (es el autor). La respuesta trae `ocultoPorModeracion: true`.
- La imagen no se cambia en este endpoint. Para una imagen distinta, elimina y crea un posteo nuevo.
- La respuesta conserva `_idUsuario.insignias` con solo `{ tipo, otorgadaAt }` (`controllers/posteos.js:572-579`).

---

## [DELETE] /api/posteos/:id/ubicacion

**Descripción:** Quita la ubicación de un posteo propio (`ubicacion: null`, incluida la colonia: `asentamiento` y `asentamientoNombre`). El posteo y su imagen permanecen.
**Archivo de ruta:** `routes/posteos.js:138`
**Controlador:** `controllers/posteos.js` — `posteoUbicacionDelete` (línea 627)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `posteoUsuarioLimiter` → `check('id').isMongoId()` → `validarCampos` → `validarIdPosteo` → `posteoUbicacionDelete`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `posteoUsuarioLimiter`, 15 min / 20, código `POSTEO_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID no es valido"` → 422 |

### Ejemplo de request
```http
DELETE /api/posteos/6650d4a1f0c2a3b4c5d6e7f8/ubicacion
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Ubicación eliminada correctamente",
  "data": { "posteo": { "_id": "6650d4…", "_idUsuario": { "_id": "6650a1…", "nombre_completo": { "nombre": "Ana", "apellido": "López" }, "imagen_perfil": { "public_id": "…" }, "url": "ana-lopez-3f9a1", "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T06:10:00.000Z" }] }, "ubicacion": null, "visibilidad": "publico", "texto": "…" } }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `POSTEO_BLOCKED` | Rate Limit Exceeded | "Demasiadas publicaciones, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:349-354` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID no es valido" | `routes/posteos.js:144` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> ha sido eliminado` / `no existe` | `helpers/validar-id-posteo.js:19,23,30` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes permiso para modificar este posteo." | `controllers/posteos.js:638` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al eliminar la ubicación del posteo, contactar a soporte." | `controllers/posteos.js:644` |

### Notas para el Frontend
- Endpoint dedicado: la intención de "quitar ubicación" es explícita. No se consigue enviando nulls en el `PUT`.
- La respuesta incluye el posteo completo, con `ubicacion: null` (quita también `asentamiento` y `asentamientoNombre`: es el subdocumento completo, `controllers/posteos.js:633`).
- La respuesta incluye el autor poblado con la proyección pública de `insignias` (`controllers/posteos.js:627-646`; solo `tipo` y `otorgadaAt`).

---

## [DELETE] /api/posteos/:id

**Descripción:** Eliminación lógica de un posteo propio (`isDeleted: true`, `deleteReason: 'manual'`, `deletedAt`). Un cron posterior puede hacer el borrado físico (**[REQUIERE VERIFICACIÓN MANUAL]**: no revisado en esta corrida).
**Archivo de ruta:** `routes/posteos.js:150`
**Controlador:** `controllers/posteos.js` — `posteosDelete` (línea 602)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `posteoUsuarioLimiter` → `check('id').isMongoId()` → `validarCampos` → `validarIdPosteo` → `posteosDelete`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `posteoUsuarioLimiter`, 15 min / 20, código `POSTEO_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID no es valido"` → 422 |

### Ejemplo de request
```http
DELETE /api/posteos/6650d4a1f0c2a3b4c5d6e7f8
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Posteo con imagen eliminado correctamente" }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `POSTEO_BLOCKED` | Rate Limit Exceeded | "Demasiadas publicaciones, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:349-354` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID no es valido" | `routes/posteos.js:156` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> ha sido eliminado` / `no existe` | `helpers/validar-id-posteo.js:19,23,30` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes permiso para eliminar este posteo." | `controllers/posteos.js:615` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al eliminar el Posteo, contactar a soporte." | `controllers/posteos.js:621` |

### Notas para el Frontend
- No devuelve `data`.
- Tras eliminar, la siguiente petición al mismo id devuelve 404 "ha sido eliminado".
- La imagen de Cloudinary no se borra en este endpoint (solo se marca el documento).
- Los comentarios, likes y favoritos ligados al posteo no se modifican aquí (**[REQUIERE VERIFICACIÓN MANUAL]** si el cron los limpia).
