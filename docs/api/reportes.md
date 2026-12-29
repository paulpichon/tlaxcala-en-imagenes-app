# Reportes de publicaciones (`/api/reportes`)

Volver al [índice](README.md). Convenciones globales: [README § Convenciones globales](README.md#convenciones-globales).

Montaje: `models/server.js:147`. Modelo: `models/ReportePosteo.js` (índice único parcial `{reporteroId, posteoId}` con `isDeleted: false`). Catálogo de categorías: `helpers/categorias-reporte.js`.

> **Ejemplos:** **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.

**Reglas de producto (AGENTS.md):** el reporte es anónimo para el autor; el posteo queda oculto para quien reporta (feed, perfil, favoritos) de forma permanente, aunque la moderación descarte el reporte; el link directo sigue visible.

---

## [POST] /api/reportes/:posteoId

**Descripción:** Registra un reporte del usuario autenticado sobre un posteo ajeno. Guarda la categoría (8 valores del catálogo), su prioridad (1–8) denormalizada y una descripción opcional (obligatoria en `otro`). El posteo deja de aparecer en el feed del reportero.
**Archivo de ruta:** `routes/reportes.js:13`
**Controlador:** `controllers/reportes.js` — `reportarPosteo` (línea 12)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares, en orden:
  1. `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282`)
  2. `verificarTokenSesion`
  3. `reporteUsuarioLimiter` (`middlewares/rate-limiter.js:365`)
  4. `check('posteoId').isMongoId()`
  5. `check('categoria').notEmpty().isIn(CATEGORIAS_VALIDAS)`
  6. `check('descripcion')` opcional, `isString`, `trim`, máx. 200 UTF-16
  7. `check('descripcion')` obligatoria si `categoria === 'otro'`
  8. `validarCampos`
  9. `validarIdPosteo` (ocultos → 404 a no-autores; eliminados → 404)
  10. `reportarPosteo`
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `reporteUsuarioLimiter` (`middlewares/rate-limiter.js:365-370`), **15 min / 10** por usuario, código `REPORTE_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `posteoId` | ObjectId | Sí | `isMongoId()`; `"El posteoId debe ser válido"` → 422 |
| body | `categoria` | string | Sí | `notEmpty()` + `isIn(CATEGORIAS_VALIDAS)` con las 8 claves del catálogo (`helpers/categorias-reporte.js:10-43`): `contenido_inapropiado` (1), `contenido_ofensivo` (2), `acoso_bullying` (3), `suplantacion_identidad` (4), `informacion_falsa` (5), `spam` (6), `no_es_tlaxcala` (7, label `No es una imagen de Tlaxcala`), `otro` (8, siempre último). Mensaje literal: `La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]` (`routes/reportes.js:21-23`) |
| body | `descripcion` | string | Condicional | Opcional salvo `categoria: 'otro'`. `optional({ values: 'falsy' })`, `isString()`, `trim()`, longitud `<= 200` **unidades UTF-16** (`String.prototype.length`, misma semántica que `maxlength` de Mongoose; 100 emojis = 200 unidades) (`routes/reportes.js:27-31`). Mensaje: `"La descripcion debe ser texto de maximo 200 caracteres"` |
| body | `descripcion` (regla `otro`) | string | Sí si `otro` | `"La descripcion es obligatoria cuando la categoria es \"otro\""`; obligatoria si `categoria === 'otro'` y el valor queda vacío tras `trim` (`routes/reportes.js:32-38`) |

Efecto del catálogo: `prioridad` se deriva en el servidor de la categoría (`controllers/reportes.js:25`); no se acepta del cliente. Los enums de `categoria` y `prioridad` de `models/ReportePosteo.js:36-47` se derivan del catálogo.

### Ejemplo de request
```http
POST /api/reportes/6650d4a1f0c2a3b4c5d6e7f8
Content-Type: application/json
Cookie: accessToken=…

{ "categoria": "spam", "descripcion": "Publicidad no autorizada" }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **`201`**
```json
{
  "success": true,
  "msg": "Reporte recibido. Esta publicación ya no aparecerá en tu feed.",
  "data": { "reporteId": "6651d9…" }
}
```
No devuelve reportero ni autor (anonimato).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `REPORTE_BLOCKED` | Rate Limit Exceeded | "Demasiados reportes enviados, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:365-370` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El posteoId debe ser válido" | `routes/reportes.js:19` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]` | `routes/reportes.js:21-23` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La descripcion debe ser texto de maximo 200 caracteres" | `routes/reportes.js:27-31` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La descripcion es obligatoria cuando la categoria es "otro"` | `routes/reportes.js:32-38` |
| 404 | `NOT_FOUND` | Resource Not Found | `El posteo con ID: <id> …` (eliminado, inexistente u oculto para no-autores) | `helpers/validar-id-posteo.js:19,23,30` |
| 409 | `CONFLICT` | Conflict | "No puedes reportar tu propia publicación" | `controllers/reportes.js:21` |
| 409 | `CONFLICT` | Conflict | "Ya reportaste esta publicación" (`E11000` del índice único parcial) | `controllers/reportes.js:47` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al enviar el reporte, contactar a soporte." | `controllers/reportes.js:50` |

### Notas para el Frontend
- **Orden de validación:** primero la validación de cuerpo (422), después el posteo (404) y después la regla del autor (409). Un 409 "propia publicación" solo aparece si el posteo existe y es visible para ti.
- **`categoria`:** envía uno de los 8 slugs del catálogo. `no_es_tlaxcala` (prioridad 7, label `No es una imagen de Tlaxcala`) se reporta sin `descripcion`; solo `otro` (prioridad 8) la exige. Un slug fuera del catálogo da 422.
- **`descripcion`:** máximo 200 **unidades UTF-16** (igual que `maxlength` de HTML/Mongoose): 100 emojis simples ocupan 200 unidades y pasan; 101 (202 unidades) se rechazan con 422. No se coacciona: números, objetos o arreglos dan 422.
- Después de un 201, quita el posteo de la vista actual (feed, perfil y favoritos); no lo vuelvas a pedir en esas listas.
- El enlace directo `/api/posteos/post/:id` **sigue funcionando** para ese posteo.
- Repetir el reporte devuelve 409: trátalo como "ya reportado".
- **Anonimato:** el backend nunca expone el reportero fuera de la moderación. No intentes mostrarlo.
- **Notificación al reportante (2026-11-25, Fase 6):** este endpoint **no** notifica. Cuando un moderador resuelve o descarta el reporte desde el panel, **todos** los que reportaron ese posteo reciben una `Notificacion` in-app `reporte_resuelto` o `reporte_descartado` (in-app + push, **sin correo**), con mensaje genérico, **sin** `referencia`, sin categoría y sin datos del autor ni de otros reporteros (anonimato; `admin/controllers/moderacion.js:348-361,487,564`). No son silenciables.
- **Aviso al autor al resolver (2026-12-17):** si el posteo se elimina por moderación, el aviso `posteo_eliminado_moderacion` que recibe el autor puede incluir la categoría y una `nota` escrita por el moderador (obligatoria en `otro`). Nunca es la `descripcion` del reportante (`admin/controllers/moderacion.js:455-482`). No cambia el contrato de `POST /api/reportes/:posteoId`.
- El contrato de `POST /api/reportes/:posteoId` no cambia por esas notificaciones: sigue respondiendo `201` con `data.reporteId`.
