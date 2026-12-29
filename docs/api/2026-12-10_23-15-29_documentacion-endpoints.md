---
titulo: "Documentación de endpoints - sugerencias de cuentas a seguir"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-10"
completado: "2026-12-10"
autor: "API Documentation Agent"
---

# Delta de documentación — 2026-12-10 23:15:29 — GET /api/followers/sugerencias

**Generado:** 2026-12-10 23:15:29
**Total de endpoints documentados:** 100 (red social: 66 · panel de administración: 34)
**Alcance:** 1 endpoint **nuevo** (`GET /api/followers/sugerencias`, commit `acaa7ae`; correcciones del code review ya integradas en `26d2f30`), **0 modificados, 0 eliminados**. Total documentado: 99 → **100** (66 + 34), verificado con un conteo directo de los registros `router.<método>(` de `routes/` (66) y `admin/routes/` (34).

**Origen de la corrida:** delta del sincronizador (`engineering/archive/postman-sync/2026-12-10_delta-para-agente-api.md`; corrida completa en `engineering/archive/postman-sync/2026-12-10_sincronizacion.md`). Fuente de verdad usada: el código, leído íntegro para este dominio:

- `routes/followers.js` (74 líneas, completo) — 5 rutas; la nueva en `:65-73` con su cadena completa de middlewares.
- `controllers/followers.js` (312 líneas, completo) — `obtenerSugerencias` (`:236-305`), constantes (`:13-14`), agregaciones y orden (`:250-295`), errores (`:303`).
- `models/server.js` (`:132-159`) — montajes reales de los 16 routers (`:134-151`), middlewares globales (`:84-129`), 404 (`:154-156`) y `errorHandler` (`:159`); prefijos (`:23-58`, sin cambios).
- `middlewares/validar-jwt-cookies-sesion.js` (92 líneas, completo) — líneas de los errores comunes de sesión citadas en `followers.md` (`:34,38,46,48-49,60,67-68`).
- `middlewares/rate-limiter.js` — `floodLecturaIpLimiter` (`:270`) y `socialUsuarioLimiter` (`:333`).
- `docs/api/inventario-endpoints.json` (solo lectura): `"total": 100`, `"actualizado": "2026-12-10"` — propiedad del agente `sincronizador`, **no modificado**.

## Endpoint del delta

### [GET] /api/followers/sugerencias

**Descripción:** Cuentas que el usuario autenticado podría seguir. La documentación viva completa está en `followers.md` (§ `[GET] /api/followers/sugerencias`); este es el registro de la verificación de esta corrida.

- **Ruta:** `routes/followers.js:65-73` → `obtenerSugerencias` (`controllers/followers.js:236`).
- **Auth:** usuario (`verificarTokenSesion`, cookie `accessToken`).
- **Cadena de middlewares:** `floodLecturaIpLimiter` (15 min / 3000 por IP, env `FLOOD_LECTURA_IP_MAX`, `FLOOD_BLOCKED`, `middlewares/rate-limiter.js:270-279`) → `verificarTokenSesion` → `socialUsuarioLimiter` (15 min / 300 por usuario, `READ_BLOCKED`, `:333-338`) → `check('limite').optional().isInt({ min: 1, max: 20 })` (`routes/followers.js:70`) → `validarCampos` → `obtenerSugerencias`. **Sin limiters nuevos** (los dos ya estaban en la tabla global del README).
- **Query:** `limite` opcional, `isInt({ min: 1, max: 20 })`, mensaje `"El parametro LIMITE debe ser un numero entre 1 y 20"` → 422 `VALIDATION_FAILED`. Default `LIMITE_SUGERENCIAS = 6` (`controllers/followers.js:14`). **Sin alias `limit` y sin `page`:** el controlador lee únicamente `req.query.limite` (`:239`) — la convención global del README («alias `limit` en TODO lo paginado») **no aplica**: esta lista no es paginada.
- **Candidatos y exclusiones** (`:250-277`): autores de los 500 posteos públicos más recientes (`POSTEOS_RECIENTES_SUGERENCIAS = 500`, `:13`; tope a propósito para que el costo no crezca con el total de posteos), con `visibilidad: 'publico'`, `isDeleted: false` y `ocultoPorModeracion: { $ne: true }` (`:253-255`); `$nin` el propio usuario, las cuentas que ya sigue y los autores de posteos que reportó (`:256`); la cuenta debe tener `estatus: 1`, `email_validated: true` y no estar borrada (`:266-271`).
- **Orden** (`:290-294`): `teSigue` desc → `enComun` desc → posteo más reciente. `enComun` = cuántas de las cuentas que el usuario sigue siguen al candidato (`:272-276`).
- **Respuesta 200** (`:297-300`): `{ success: true, msg: "Sugerencias obtenidas correctamente", data: { sugerencias: [...] } }`. Cada sugerencia: `{ _id, nombre_completo, imagen_perfil: { public_id }, url, teSigue, enComun, isFollowing: false }` — `imagen_perfil` viaja **solo** como `public_id` (select `imagen_perfil.public_id`, `:271`) e `isFollowing` es constante `false` (`:288`), para reutilizar el botón de seguir.
- **Errores:** sesión (401 `UNAUTHORIZED`/`SESSION_REVOKED`, 403 `ACCOUNT_RESTRICTED`/`FORBIDDEN`, 500 BD — `middlewares/validar-jwt-cookies-sesion.js:34,38,46,48-49,60,67-68`), 422 `VALIDATION_FAILED` (`routes/followers.js:70`), 429 `FLOOD_BLOCKED`/`READ_BLOCKED`, 500 `INTERNAL_ERROR` `"Error al obtener las sugerencias"` (`controllers/followers.js:303`).
- **Ejemplos:** **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**; no se levantó el servidor.

## Archivos escritos (Layer 1 — living documentation)

| Archivo | Operación |
|---|---|
| `docs/api/README.md` | Actualizado in place: encabezado (última revisión 2026-12-10, total **100** = 66 + 34), cita de montaje de la línea de cabecera (`:134-151`/`:149`/`:143`), bloque de revisión «2026-12-10» en el log (más reciente al final), índice de archivos (followers 4 → **5**, «Seguidores / seguidos / sugerencias»), total del índice (99 → 100), §Paginación (excepción: sugerencias no es paginado ni acepta `limit`), tabla de endpoints (fila nueva **#37** `GET /api/followers/sugerencias` + renumeración #38–100), pie de conteo por dominio (followers **5**, red social **66**, total **100**, inventario en 100/corrida 2026-12-10), §Totales (100 e inventario) y Nota de método (99 → 100). Re-baseline de citas desfasadas por la Fase 7: §Convenciones globales (helmet `:84-89`, cors `:91-119`, cookieParser `:121`, static `:123`, json `:125`, validarOrigen `:127`, traceId `:129`, rutas `:134-151`, 404 `:154-156`, errorHandler `:159`), §CORS (`:91-119`), nota de `Retry-After` (`:118`) y hallazgos H6 (`:113`), H18 (`:127,129`), H19 (`:125`). |
| `docs/api/followers.md` | Verificado sin drift de contrato; precisiones: cita de montaje `models/server.js:132` → **`:140`**; descripción con exclusiones reales (ocultos por moderación `:253-256`, cuenta activa y verificada `:266-271`, orden `:290-294`); líneas en las filas de error (422 → `routes/followers.js:70`; sesión → `:38,46,48-49,67-68`; 429 → `rate-limiter.js:270-279,333-338`); notas nuevas (sin `page` ni alias `limit`, `:239`; `imagen_perfil` solo `public_id`, `:271`); bloque «Ejemplo de request» agregado (faltaba). |
| `docs/api/auth.md` | Re-baseline de cita de montaje: `:127` → **`:135`**. |
| `docs/api/usuarios.md` | Re-baseline: `:128` → **`:136`**. |
| `docs/api/uploads.md` | Re-baseline: `:129` → **`:137`**. |
| `docs/api/posteos.md` | Re-baseline: `:130` → **`:138`**. |
| `docs/api/likes.md` | Re-baseline: `:131` → **`:139`**. |
| `docs/api/favoritos.md` | Re-baseline: `:133` → **`:141`**. |
| `docs/api/municipios-ubicacion.md` | Re-baseline: municipios `:134` → **`:142`**; ubicación `:136` → **`:144`**. |
| `docs/api/notificaciones.md` | Re-baseline: `:135` → **`:143`** (la cita del prefijo `:43` sigue correcta). |
| `docs/api/soporte.md` | Re-baseline: `:137` → **`:145`**. |
| `docs/api/comentarios.md` | Re-baseline: `:138` → **`:146`**. |
| `docs/api/reportes.md` | Re-baseline: `:139` → **`:147`**. |
| `docs/api/early-access.md` | Re-baseline: montaje `:143` → **`:151`**; comentario `TEMPORAL` del montaje `:142` → **`:150`** (la cita del bloque de prefijos `:54-57` sigue correcta). |
| `docs/api/admin-auth-totp.md` | Re-baseline: `:141` → **`:149`**. |
| `docs/api/admin-influencers.md` | Re-baseline: `:55-57` → **`:54-57`** (el comentario `TEMPORAL` de `earlyAccess` empieza en `:54`). |

## Verificación contra el código

- **Sin drift de contrato en `followers.md`:** la sección `[GET] /api/followers/sugerencias` (documentada en `ee4c413`) coincide con el código actual (incluidas las correcciones del code review `26d2f30`): cadena de middlewares, default 6, validación 1–20, forma de la respuesta, `imagen_perfil` solo `public_id`, exclusiones, orden y `isFollowing: false`. Solo se añadieron precisiones y citas de línea.
- **Conteo verificado por escaneo directo** (`Select-String 'router\.(get|post|put|delete|patch)\('`): red social **66** (bienvenida 2 · auth 13 · usuarios 6 · uploads 1 · posteos 7 · likes 3 · **followers 5** · favoritos 3 · municipios 2 · ubicación 2 · notificaciones 13 · comentarios 5 · reportes 1 · soporte 1 · early-access 2) + panel **34** (index 13 · moderación 7 · influencers 5 · campanas 9) = **100**.
- **`GET /api/followers/sugerencias` NO es paginado** y NO acepta `limit` como alias (`controllers/followers.js:239`): documentado como excepción explícita en §Paginación del README y en las notas del dominio, para que el frontend no aplique la convención global (el snapshot del inventario dice «'limit' aceptado como alias en TODO lo paginado»; este endpoint no lo es).
- **Citas de línea re-contrastadas una a una** para `validar-jwt-cookies-sesion.js` (`:34,38,46,48-49,60,67-68`), `rate-limiter.js` (`:270`, `:333`) y los montajes de `models/server.js` (`:134-151`).

## Drift corregido (preexistente, no introducido por este delta)

- **Citas de montaje desfasadas por la Fase 7 (2026-12-04):** el bloque del worker de campañas en `models/server.js:72-79` desplazó **+8 líneas** toda la sección de middlewares y rutas, y la corrida del 2026-12-04 no re-basó las citas existentes. Corregidas: línea de cabecera del README (`:126-143`/`:141`/`:135` → `:134-151`/`:149`/`:143`), la lista ordenada de §Convenciones globales, §CORS, la nota de `Retry-After`/`RateLimit-*`, los hallazgos H6/H18/H19 y los encabezados «Montaje» de los 16 archivos de dominio (tabla de arriba). La cita de prefijos `:23-58` y las citas del bloque de prefijos (`:43`, `:54-57`) ya eran correctas.
- **El gap real del delta era el índice:** `docs/api/README.md` seguía en 99 (65 + 34) con followers 4 y sin la fila de `sugerencias`; el dominio `followers.md` ya estaba al día desde `ee4c413`.

## Notas para otros agentes / fuera de alcance

- `docs/api/inventario-endpoints.json` es propiedad del agente `sincronizador` y ya estaba actualizado (`total: 100`, `actualizado: 2026-12-10`): **no se tocó**.
- Las entradas del log de revisiones del README (2026-10-27 a 2026-12-04) y los archivos delta con marca de tiempo anteriores son historial: no se editaron.
- La colección de Postman ya estaba sincronizada por el `sincronizador` (100 endpoints); nada que documentar de su lado.
- Nota de seguridad (una línea, sin auditoría): `GET /api/followers/sugerencias` filtra candidatos con `email_validated: true` y expone solo campos públicos (`nombre_completo`, `imagen_perfil.public_id`, `url`) — sin correo ni IP; sin hallazgos nuevos en esta corrida.

## Corridas anteriores

- `2026-12-04_18-35-39_documentacion-endpoints.md` — módulo «Campañas» (Fase 7), 90 → 99 (referencia previa; el desplazamiento de líneas que dejó en las citas se corrige en esta corrida).
- `engineering/archive/postman-sync/2026-12-10_sincronizacion.md` — corrida del sincronizador que originó este delta.
