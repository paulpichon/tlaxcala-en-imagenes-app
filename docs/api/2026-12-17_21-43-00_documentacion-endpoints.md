---
titulo: "Documentación de endpoints - feed «Siguiendo» y filtros en la paginación de GET /api/posteos"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-17"
completado: "2026-12-17"
autor: "API Documentation Agent"
---

# Delta de documentación — 2026-12-17 21:43:00 — feed «Siguiendo» (`?siguiendo=`) y filtros en `pagination.next`/`pagination.prev` de `GET /api/posteos`

**Generado:** 2026-12-17 21:43:00
**Total de endpoints documentados:** 100 (red social: 66 · panel de administración: 34) — **sin cambio** (0 nuevos, 0 eliminados)
**Endpoints con cambio de contrato documentados en esta corrida (1):**
- `GET /api/posteos` (`docs/api/posteos.md`)

**Archivos de rutas explorados:** `routes/posteos.js` (156 líneas, completo; ruta `GET /` en `:32-50`), `models/server.js` (montaje de posteos, sin cambios), `middlewares/index.js` (re-exporta los middlewares usados).

**Controladores, helpers, middlewares y modelos leídos:** `controllers/posteos.js` (639 líneas, completo; `posteosGet` en `:47-208`), `helpers/responder.js` (65 líneas, completo), `middlewares/rate-limiter.js` (`:200-379`), `middlewares/validar-campos.js` (35 líneas, completo), `middlewares/validar-texto.js` (110 líneas, completo), `models/Follow.js` (referenciado por la consulta de seguidos), `models/Posteo.js` (filtros del feed ya documentados).

**Pruebas y evidencia leídas:** `test/posteos-feed-ruta.test.js` (93 líneas, completo: cableado de la cadena y validación de `siguiendo` ausente/vacío/`true`/`false`, otro valor → 422, repetido/array → 422, `field` y mensaje del contrato, combinación con filtros), `test/integration/feed-siguiendo.test.js` (464 líneas: filtros del feed, sin seguidos, `isFollowing` siempre `true`, `next`/`prev` con `siguiendo`/`municipio`/`localidadClave`, página 2 siguiendo el link tal cual). No se levantó el servidor.

**Origen de la corrida:** delta del sincronizador (`engineering/archive/postman-sync/2026-12-17_delta-para-agente-api-feed-siguiendo.md`), rama `desarrollo`, commits `95db74c` (feed «Siguiendo» y filtros en `next`/`prev`), `080ca43` (regla en `AGENTS.md` y plan), `604a19a` (tests y registro QA) y `fc4f509` (C1 del code review `engineering/working/code-reviews/2026-12-17-code-review-feed-siguiendo.md`: rechazar `siguiendo` repetido). También se atendió el arrastre de la corrida anterior: re-baseline de citas de `middlewares/validar-texto.js` en `docs/api/posteos.md:262,366,459` y `docs/api/comentarios.md:81`.

**Endpoints no verificables completamente:**
- Ejecución HTTP completa contra MongoDB/Cloudinary/SMTP: no se levantó el servidor; los ejemplos de request/response son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.
- Comportamiento real de la app al seguir los links `next`/`prev` (¿los usa tal cual o re-añade filtros?): fuera de este repo → **[REQUIERE VERIFICACIÓN MANUAL]** (nota C2 del code review; el contrato del backend es que los links ya traen `municipio`, `localidadClave` y `siguiendo`).
- Valores vigentes de `FLOOD_LECTURA_IP_MAX` en App Platform → **[REQUIERE VERIFICACIÓN MANUAL]**.

### Formato global de errores (RFC 9457)

Todos los errores siguen RFC 9457 vía `middlewares/error-handler.js` (ver [`README.md` § Convenciones globales](README.md)). Los `422` de `express-validator` que llegan por `validarCampos` (`middlewares/validar-campos.js:28`) tienen `detail: "La solicitud contiene errores de validación"`, `title: "Validation Failed"`, `code: "VALIDATION_FAILED"` y el detalle en `errors[].{ field, code, message }` (`errors[].code` es `e.type`, normalmente `"field"`). El error `400` de `localidadClave` sin `municipio` lo emite el controlador con `BadRequestError` (`controllers/posteos.js:75`). El `500` del `catch` genérico es `InternalError` (`controllers/posteos.js:206`); fuera de `NODE_ENV=development` su `detail` se sustituye por el mensaje neutro (`middlewares/error-handler.js`).

Errores nuevos o modificados en este delta:

| Status | `code` (top-level) | `errors[].code` | `detail` | `errors[].message` | Dónde se lanza |
|---|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | `field` | `La solicitud contiene errores de validación` | `El parametro SIGUIENDO debe ser true o false` (`errors[].field = 'siguiendo'`) | `routes/posteos.js:44-47` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | `field` | `La solicitud contiene errores de validación` | `El parametro SIGUIENDO debe ser true o false` también con `siguiendo` repetido (el array falla `isString()`; `errors[].field = 'siguiendo'`) | `routes/posteos.js:44-47` → `middlewares/validar-campos.js:28` |

---

## [GET] /api/posteos

**Descripción:** Feed de posteos públicos de otros usuarios: `visibilidad: 'publico'`, no eliminados, no ocultados por moderación, excluyendo los reportados por el visitante y los del propio usuario. Permite filtrar por municipio y localidad. Con `siguiendo=true` entra en el feed «Siguiendo»: solo posteos de las cuentas que sigue el usuario (`_idUsuario: { $in: seguidos }` en lugar del `$ne` del propio usuario), con los mismos filtros del feed. Orden: `fecha_creacion` descendente.
**Archivo de ruta:** `routes/posteos.js:32`
**Controlador:** `controllers/posteos.js` — `posteosGet` (línea 47)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Middleware de auth y cadena, en orden: `floodLecturaIpLimiter` → `verificarTokenSesion` → `feedUsuarioLimiter` → checks de query (`page`, `limite`, `limit`, `municipio`, `localidadClave`, `siguiendo`; `routes/posteos.js:38-47`) → `validarCampos` (`:49`) → `posteosGet` (`:50`).
- Roles permitidos: cualquier usuario con sesión activa (estatus 1).
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / **3000** por IP (env `FLOOD_LECTURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `feedUsuarioLimiter` (`middlewares/rate-limiter.js:309-314`), 15 min / 200 por usuario, código `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `page` | number | No (default 1) | `optional().isInt({min:1, max:1000})`; `"El parametro PAGE debe ser un numero entre 1 y 1000"` → 422 (`routes/posteos.js:38`) |
| query | `limite` | number | No (default 15) | `optional().isInt({min:1, max:50})`; `"El parametro LIMITE debe ser un numero entre 1 y 50"` → 422 (`:39`). **Máx. 50** |
| query | `limit` | number | No | Alias de `limite`; `isInt({min:1, max:50})`; `"El parametro LIMIT debe ser un numero entre 1 y 50"` → 422 (`:40`) |
| query | `municipio` | ObjectId | No | `optional({values:'falsy'}).isMongoId()`; `"El parametro MUNICIPIO debe ser un ID valido"` → 422 (`:42`) |
| query | `localidadClave` | string | No | `optional({values:'falsy'}).matches(/^\d{4}$/)`; `"El parametro LOCALIDADCLAVE debe ser una clave INEGI de 4 digitos"` → 422 (`:43`). **Requiere `municipio`** (400 en `controllers/posteos.js:75` si falta) |
| query | `siguiendo` | string | No | `optional({ values: 'falsy' }).isString().isIn(['true', 'false'])`; `"El parametro SIGUIENDO debe ser true o false"` → 422 (`routes/posteos.js:44-47`). Solo `'true'` o `'false'`; vacío/ausente da el feed «Todos». Parámetro repetido (`?siguiendo=true&siguiendo=true`, llega como array) → 422 (`isString()`, commit `fc4f509`) |

### Ejemplo de request
```http
GET /api/posteos?page=2&limite=15&municipio=6650c3…&localidadClave=0024&siguiendo=true
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
- Cuerpo de la respuesta (JSON construido a partir del esquema; `isFollowing` es `true` en modo «Siguiendo»):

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
        "estado": null,
        "pais": "México",
        "coordinates": { "type": "Point", "coordinates": [-98.147, 19.417] },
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

Sin cuentas seguidas con `siguiendo=true` (o con seguidos sin posteos visibles) la forma es la misma con `data: []`, `total: 0`, `totalPages: 0`, `next: null`, `prev: null` (`controllers/posteos.js:100-105`; `helpers/responder.js:46-63`). Sin filtros, `next`/`prev` solo llevan `page` y `limite` (p. ej. `/api/posteos?page=2&limite=15`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:309-314` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" / "Sesión expirada - inicia sesión nuevamente" | `middlewares/validar-jwt-cookies-sesion.js:60,34,52` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[].message` con los mensajes de `routes/posteos.js:38-47`; `errors[0].field = 'siguiendo'` y mensaje `"El parametro SIGUIENDO debe ser true o false"` para `siguiendo` inválido o repetido) | `routes/posteos.js:38-47` → `middlewares/validar-campos.js:28` |
| 400 | `BAD_REQUEST` | Bad Request | "Para filtrar por localidad debe indicarse tambien el municipio" | `controllers/posteos.js:75` (evaluado antes del atajo de «sin seguidos») |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al obtener los posteos de usuarios, contactar a soporte." (cualquier error de consulta; incluye `skip` negativo) | `controllers/posteos.js:206` |

### Notas para el Frontend
- Encabezados requeridos: cookie `accessToken` (credenciales incluidas; cookies `httpOnly`, `secure`, `sameSite: none`). `GET` sin `Content-Type`.
- **Feed «Siguiendo»:** `?siguiendo=true` devuelve solo posteos de las cuentas que el usuario sigue (`Follow` activo con `isDeleted: false`; `controllers/posteos.js:84-107`). Conserva los filtros del feed: solo `visibilidad: 'publico'` (los `perfil` quedan fuera), sin eliminados, sin ocultos por moderación y sin los reportados por el lector; se combina con `municipio`/`localidadClave`. El filtro reemplaza al `_idUsuario: { $ne: req.usuario }` por `{ $in: seguidosIds }` (nadie se sigue a sí mismo).
- `siguiendo` fuera de `'true'`/`'false'` → `422 VALIDATION_FAILED` con `errors[0].field = 'siguiendo'`; un `siguiendo` repetido (`?siguiendo=true&siguiendo=true`) también → `422`. `siguiendo=false` o ausente/vacío da el feed «Todos» de siempre (excluye los posteos propios e incluye los de las cuentas seguidas); `siguiendo=false` se omite en los links de paginación.
- **Sin cuentas seguidas** con `siguiendo=true`: `200` con `data: []`, `total: 0`, `totalPages: 0`, `next: null`, `prev: null` (no consulta `Posteo`). El `400` de `localidadClave` sin `municipio` se evalúa antes: si envías la clave sin municipio, recibes `400` aunque no sigas a nadie.
- Con `siguiendo=true`, `isFollowing` es siempre `true` (se omite la consulta de follows por autor; `controllers/posteos.js:136-141,189`). Con el feed «Todos», `isFollowing` indica si sigues al autor de cada posteo.
- **Paginación:** `pagination.next` y `pagination.prev` son relativos y **ya conservan `municipio`, `localidadClave` y `siguiendo`** cuando vienen con valor (`extraQuery`, `controllers/posteos.js:94-96,197-204`; `helpers/responder.js:38-44` omite vacíos/null). **Síguelos tal cual, sin re-añadir filtros** (re-añadir `siguiendo` produciría un parámetro repetido → `422`; nota C2 del code review). Sin filtros, los links solo llevan `page` y `limite`. El alias `limit` no viaja en los links: emiten `limite`.
- **Tope de paginación:** `page` 1–1000 y `limite`/`limit` 1–50 (`isInt`); fuera de rango → `422 VALIDATION_FAILED`. `limite=0` se rechaza (422), ya no llega a Mongo.
- `localidadClave` sin `municipio` → **400** (no 422). Envía siempre el par.
- La respuesta no incluye `visibilidad` (no está en la proyección de esta ruta) ni `ocultoPorModeracion`. Todos los elementos son `publico` por construcción.
- `_idUsuario` viene poblado (`nombre_completo`, `imagen_perfil.public_id`, `url`, `insignias.tipo`, `insignias.otorgadaAt`) mediante `PROYECCION_AUTOR_POSTEO` (`controllers/posteos.js:25,114`). `insignias` contiene solo `{ tipo, otorgadaAt }`.
- Sin campos nuevos en `data[]`: `isFollowing`, `isFavorito`, `likesCount`, `hasLiked`, `totalComentarios` (misma forma que antes).

---

## Drift corregido en Layer 1 (in place)

| Archivo | Drift anterior | Estado ahora (anclado al código) |
|---|---|---|
| `docs/api/posteos.md` — `[GET] /api/posteos` | Sin query `siguiendo`; descripción sin feed «Siguiendo»; nota «`next`/`prev` … solo conservan `page` y `limite`; conservar `municipio` y `localidadClave`»; citas `routes/posteos.js:38-43`, `controllers/posteos.js:73`, `controllers/posteos.js:179`, `controllers/posteos.js:25,91` | Fila `siguiendo` con validación exacta y 422 por valor inválido o repetido (`routes/posteos.js:44-47`); descripción y notas de feed «Siguiendo» (filtros conservados, sin seguidos → `data: []`, `isFollowing` siempre `true`, `perfil` fuera, «Todos» sin cambios); nota de paginación con `municipio`, `localidadClave` y `siguiendo` en `next`/`prev` y aviso de seguirlos tal cual (`controllers/posteos.js:94-96,197-204`; `helpers/responder.js:38-44`); ejemplo con `siguiendo=true` y `isFollowing: true`; citas re-baselizadas (`routes/posteos.js:38-47`, `controllers/posteos.js:75`, `:206`, `:25,114`) |
| `docs/api/posteos.md` — reglas transversales | «Reportados» citaba `controllers/posteos.js:77-84`, `:232-238` (la segunda es hoy `posteoGet`, no `posteosUsuarioGet`) | `controllers/posteos.js:79-93` (feed) y `:278-284` (perfil) |
| `docs/api/posteos.md` — `POST`/`PUT` (arrastre) | Citas de `middlewares/validar-texto.js:81` (default export) y `:73` (emisión del 422) | `middlewares/validar-texto.js:107` (default export `validarTexto`) y `:99` (`new ValidationError(...)`) |
| `docs/api/comentarios.md` (arrastre) | Cita de `middlewares/validar-texto.js:73` en la fila 422 de `POST /api/comentarios/:posteoId/comentarios:81` | `middlewares/validar-texto.js:99` |
| `docs/api/README.md` | Nota de `extraQuery` sin el feed; tabla de paginación con `GET /api/posteos` y `/usuario/:idUsuario` como «sin máximo / `isNumeric()`»; nota de `limite=0` contradiciendo la fila siguiente; `responderPaginado` citado en `helpers/responder.js:34-50` | Nota de `extraQuery` con `municipio`, `localidadClave` y `siguiendo` en `GET /api/posteos`; filas de ambos endpoints con `limite`/`limit` 1–50 y `page` 1–1000 → 422; `page=0`/`limite=0` rechazados 422; `responderPaginado` en `helpers/responder.js:46-63`; bloque «Revisión 2026-12-17 (feed «Siguiendo»…)» apendido al registro |

Sin otros cambios de contrato en el dominio `posteos`. Los endpoints `GET /api/posteos/post/:id`, `GET /api/posteos/usuario/:idUsuario`, `POST /api/posteos`, `PUT /api/posteos/:id`, `DELETE /api/posteos/:id/ubicacion` y `DELETE /api/posteos/:id` no cambiaron de contrato en este delta; sus citas de línea de `routes/posteos.js`/`controllers/posteos.js` siguen desfasadas por los commits previos y **no** se re-baselizaron en esta corrida (fuera de alcance; ver «Pendientes»).

## Archivos escritos (Layer 1 — living documentation)

| Archivo | Operación |
|---|---|
| `docs/api/posteos.md` | Actualizado in place: sección `[GET] /api/posteos` (parámetro `siguiendo`, descripción, ejemplo, errores, notas y paginación), citas de «Reportados» y re-baseline de `validar-texto.js` en `POST`/`PUT` |
| `docs/api/comentarios.md` | Re-baseline puntual de la cita `middlewares/validar-texto.js:73` → `:99` en la fila 422 de `POST` |
| `docs/api/README.md` | Bloque «Revisión 2026-12-17 (feed «Siguiendo»…)» en el registro; nota de `extraQuery`; filas de paginación de `GET /api/posteos` y `/usuario/:idUsuario`; nota de `page=0`/`limite=0`; cita de `responderPaginado` |

## Fuera de alcance de esta corrida (no modificados)

- `docs/api/inventario-endpoints.json` — propiedad del agente `sincronizador`; ya modificado en el working tree por su corrida (`"actualizado": "2026-12-17"`, `"total": 100`). Esta corrida no lo tocó.
- Colección de Postman (`postman/collections/…`) — ya modificada en el working tree por el `sincronizador`. Esta corrida no la tocó.
- `docs/specs/`, `AGENTS.md`, plan `engineering/working/implementation-plans/2026-12-10-plan-feed-siguiendo.md` — sin cambios (ya actualizados en `080ca43`).
- Código fuente de la aplicación — solo lectura.

## Pendientes

- **Citas desfasadas en el resto de `docs/api/posteos.md`** (no tocadas por estar fuera del delta de `GET /api/posteos`): las funciones y citas de `routes/posteos.js` y `controllers/posteos.js` de los endpoints `GET /post/:id`, `GET /usuario/:idUsuario`, `POST /`, `PUT /:id`, `DELETE /:id/ubicacion` y `DELETE /:id` están corridas respecto al código actual (p. ej. `posteoGet` en `controllers/posteos.js:210`, `posteosUsuarioGet` en `:264`, `posteosPost` en `:376`, `posteosPut` en `:490`, `posteoUbicacionDelete` en `:610`, `posteosDelete` en `:585`; rutas `:53`, `:63`, `:79`, `:108`, `:133`, `:145`). Re-baselizar en una corrida dedicada al dominio o de verificación completa.
- **C2 del code review** `engineering/working/code-reviews/2026-12-17-code-review-feed-siguiendo.md`: confirmar en el repo frontend (`tlaxcala-en-imagenes-app`) que `useInfinitePosts` sigue `next`/`prev` tal cual sin re-añadir `siguiendo`/`municipio`/`localidadClave` antes de desplegar → **[REQUIERE VERIFICACIÓN MANUAL]**.
- **`docs/api/README.md` §Hallazgos (H9)**: la descripción histórica del hallazgo menciona que el feed sigue «sin tope de `limite`»; es un registro histórico y no se editó. Evaluar si se anota como resuelto en la próxima corrida de auditoría.
- **`changelog-writer`** y **`despliegue`** (según los pendientes de proceso del code review): fuera de este agente.

## Nota de método

No se levantó el servidor (requiere MongoDB, Cloudinary, SMTP y variables de entorno). Todos los ejemplos de request/response de este delta están etiquetados **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**. Los contratos (`status`, `code`, `title`, mensajes, filtros y links) provienen de la lectura directa del código citado y de los tests del repositorio (`test/posteos-feed-ruta.test.js`, `test/integration/feed-siguiendo.test.js`). Las líneas de citas se verificaron contra el HEAD `fc4f509` (rama `desarrollo`).
