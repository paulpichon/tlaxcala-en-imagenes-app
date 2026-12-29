# Panel de administración — moderación de reportes (`/api/v1/admin/moderacion`)

Volver al [índice](README.md). Convenciones globales: [README § Convenciones globales](README.md#convenciones-globales).

Montaje: `admin/routes/index.js:138` → `admin/routes/moderacion.js`. Controlador: `admin/controllers/moderacion.js`. Helpers: `admin/helpers/proyeccion-posteo-moderacion.js` (lista blanca del posteo), `helpers/categorias-reporte.js`, `helpers/aviso-eliminacion-moderacion.js` + `email/servicio-correo-notificacion-eliminacion-moderacion.js` (textos del aviso al autor), y para las notificaciones `helpers/notificar.js` + `helpers/en-paralelo.js` + `helpers/tras-responder.js`. Modelos: `models/ReportePosteo.js`, `models/Posteo.js`, `models/Notificacion.js`.

**Todas las rutas:** sesión completa del panel (`adminAccessToken`) **+** permiso específico. El orden es `verificarSesionAdmin` → `verificarPermisoAdmin` → limiter → validadores → controlador: un request sin permiso **no consume cuota** del limiter.

**Anonimato (decisión de producto):** el reportero se expone **solo dentro de este módulo**. El autor del posteo nunca sabe quién reportó.

**Cola de prioridad:** `score = (PRIORIDAD_MAX + 1 − prioridad) × 1000 + min(volumen, 10) × 100`, orden `score` descendente y `createdAt` ascendente como desempate. Se calcula en cada consulta (`admin/controllers/moderacion.js:45-49,88-96`). Con `PRIORIDAD_MAX = 8` (catálogo de 8 categorías), el score máximo es `(9 − 1) × 1000 + 10 × 100 = 8100`.

> **Ejemplos:** **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.

> **Revisión 2026-11-25 (verificación del dominio admin):** drift corregido en `resolver` y `descartar` (notificación `reporte_resuelto`/`reporte_descartado` a los reportantes, después de responder). `recategorizar`, `ocultar` y `restaurar` **no** notifican. Citas `archivo:línea` re-baselizadas al HEAD `dd88f4b`. Sin cambios de contrato de request/response.

> **Revisión 2026-12-17 (nota de resolución y categoría `no_es_tlaxcala`):** `PUT /reportes/:id/resolver` acepta body opcional `{ nota }` (10–500 unidades UTF-16 tras `trim`; obligatoria si el reporte es `otro`, exigida en el claim atómico) y su aviso al autor incluye categoría y nota. El detalle expone `notaResolucion`. El catálogo pasa a 8 categorías (`no_es_tlaxcala` = 7, `otro` = 8), así que `prioridad` va de 1 a 8. Citas `archivo:línea` re-baselizadas al HEAD `3b21bb4` (los mensajes de la nota usan «La nota …» y tildes: `admin/routes/moderacion.js:67`, `admin/controllers/moderacion.js:386,390`). `descartar`, `ocultar` y `restaurar` no cambian de contrato.

---

## [GET] /api/v1/admin/moderacion/reportes

**Descripción:** Cola paginada de reportes **pendientes**, priorizada por score. Excluye reportes cuyo posteo esté eliminado.
**Archivo de ruta:** `admin/routes/moderacion.js:30`
**Controlador:** `admin/controllers/moderacion.js` — `obtenerColaReportes` (línea 57)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa.
- Permiso: **`moderacion:leer`**.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:leer')` → `adminModeracionLecturaLimiter` → validadores de query → `validarCampos` → `obtenerColaReportes`.
- Rate limiter: `adminModeracionLecturaLimiter` (`admin/middlewares/rate-limiter.js:80`), 15 min / **300**, clave `Admin._id`, código `ADMIN_MODERACION_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `page` | entero | No (default 1) | `isInt({min:1, max:10000})`; `"El parametro PAGE debe ser un entero entre 1 y 10000"` → 422 |
| query | `limite` | entero | No (default 15) | `isInt({min:1, max:100})`; `"El parametro LIMITE debe ser un entero entre 1 y 100"` → 422 |
| query | `limit` | entero | No | Alias; `"El parametro LIMIT debe ser un entero entre 1 y 100"` → 422 |

### Ejemplo de request
```http
GET /api/v1/admin/moderacion/reportes?page=1&limite=15
Cookie: adminAccessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "data": [
    {
      "_id": "6654c1…",
      "categoria": "contenido_inapropiado",
      "prioridad": 1,
      "descripcion": null,
      "createdAt": "2026-10-27T18:00:00.000Z",
      "score": 8100,
      "volumen": 1,
      "posteo": {
        "_id": "6650d4…", "public_id": "…", "texto": "…", "visibilidad": "publico",
        "ocultoPorModeracion": false, "fecha_creacion": "2026-10-20T15:00:00.000Z"
      },
      "autorPosteo": { "_id": "6650a1…", "nombre_completo": { "nombre": "Ana", "apellido": "López" }, "url": "ana-lopez-3f9a1" },
      "reportero": { "_id": "6650b2…", "nombre_completo": { "nombre": "Luis", "apellido": "Pérez" }, "url": "luis-perez-9d4e0" }
    }
  ],
  "pagination": { "page": 1, "limit": 15, "total": 1, "totalPages": 1, "next": null, "prev": null }
}
```
`posteo` está en lista blanca: no incluye `secure_url`, `ubicacion` ni `_idUsuario` (`admin/helpers/proyeccion-posteo-moderacion.js:11-18`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a la moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:86-89` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:leer" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[].field` y `errors[].message` con el literal de cada regla: `page` 1–10000, `limite`/`limit` 1–100; `admin/routes/moderacion.js:34-42`) | `middlewares/validar-campos.js:28` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al obtener la cola de reportes" | `admin/controllers/moderacion.js:168` |

### Notas para el Frontend
- `reportero` solo existe aquí. No lo muestres fuera de la moderación.
- `score` y `volumen` son informativos; el orden ya viene aplicado.
- `posteo` puede venir sin campos si el documento no se encontró, pero la cola ya filtra eliminados.

---

## [GET] /api/v1/admin/moderacion/reportes/:id

**Descripción:** Detalle de un reporte: posteo (lista blanca), autor, reportero, la nota de resolución (si existe) y hasta 10 reportes **pendientes** adicionales sobre el mismo posteo (`otrosPendientes`) con su total (`otrosPendientesTotal`).
**Archivo de ruta:** `admin/routes/moderacion.js:47`
**Controlador:** `admin/controllers/moderacion.js` — `obtenerDetalleReporte` (línea 175)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa.
- Permiso: **`moderacion:leer`**.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:leer')` → `adminModeracionLecturaLimiter` → `check('id').isMongoId()` → `validarCampos` → `obtenerDetalleReporte`.
- Rate limiter: `adminModeracionLecturaLimiter`, 15 min / 300.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID del reporte no es valido"` → 422 |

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
      "categoria": "spam",
      "prioridad": 6,
      "descripcion": "Publicidad no autorizada",
      "estatus": "pendiente",
      "createdAt": "2026-10-27T18:00:00.000Z",
      "resueltoPor": null,
      "resueltoPorAdmin": null,
      "resueltoAt": null,
      "notaResolucion": null,
      "posteo": { "_id": "6650d4…", "public_id": "…", "texto": "…", "visibilidad": "publico", "ocultoPorModeracion": false, "fecha_creacion": "…" },
      "autorPosteo": { "_id": "6650a1…", "nombre_completo": { "nombre": "Ana", "apellido": "López" }, "url": "ana-lopez-3f9a1" },
      "reportero": { "_id": "6650b2…", "nombre_completo": { "nombre": "Luis", "apellido": "Pérez" }, "url": "luis-perez-9d4e0" },
      "otrosPendientes": [],
      "otrosPendientesTotal": 0
    }
  }
}
```
Sin `msg`.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a la moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:86-89` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:leer" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'id'`, `errors[0].message = "El ID del reporte no es valido"`) | `admin/routes/moderacion.js:51` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "El reporte no existe" (inexistente o eliminado) | `admin/controllers/moderacion.js:279` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al obtener el detalle del reporte" | `admin/controllers/moderacion.js:286` |

### Notas para el Frontend
- Usa `otrosPendientesTotal` para mostrar "y N reportes más".
- `resueltoPor` es **legado** (cuenta de usuario). Usa `resueltoPorAdmin` para la trazabilidad actual.
- `notaResolucion` (`admin/controllers/moderacion.js:268`; `models/ReportePosteo.js:87-91`): es la `nota` del moderador enviada al autor, `null` si no se escribió o si la resolución **no** eliminó el posteo (solo se guarda cuando esa llamada eliminó la publicación, `admin/controllers/moderacion.js:432-442`). Nunca es la `descripcion` del reportante. Los reportes de la cascada reciben la misma nota. Viene `null` hasta que el reporte está resuelto.

---

## [PUT] /api/v1/admin/moderacion/reportes/:id/resolver

**Descripción:** Confirma la infracción. Acepta una `nota` opcional del moderador (obligatoria si la categoría del reporte es `otro`). En **una transacción**: marca este reporte y todos los pendientes del mismo posteo como `resuelto`, elimina el posteo (`isDeleted: true`, `deleteReason: 'moderation'`) y, si esa llamada lo eliminó y hay `nota`, la guarda en `notaResolucion` de los reportes resueltos. **Después de responder** (best-effort): (a) notifica al autor por correo y por notificación in-app (`posteo_eliminado_moderacion`, con categoría y `nota` en el mensaje; el push sigue genérico) y (b) avisa a **todos los reportantes** del posteo (el reclamado y los pendientes de la cascada) con `reporte_resuelto`: in-app + push, **sin correo**, mensaje genérico y **sin referencia** al posteo. Ninguna notificación revela reportes ni reporteros, y un fallo de notificación **no** revierte la transacción ni cambia la respuesta.
**Archivo de ruta:** `admin/routes/moderacion.js:60`
**Controlador:** `admin/controllers/moderacion.js` — `resolverReporte` (línea 366); reclamo atómico en `reclamarReportePendiente` (línea 297)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa.
- Permiso: **`moderacion:resolver`**.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:resolver')` → `adminModeracionEscrituraLimiter` → `check('id').isMongoId()` → `check('nota').optional({ values: 'null' }).isString()` → `validarCampos` → `crearValidadorTexto({ campo: 'nota', etiqueta: 'La nota', opcional: true, max: 500, min: 10 })` → `resolverReporte` (`admin/routes/moderacion.js:60-68`). El validador de texto va **después** de `validarCampos` (su error de enlace es un objeto `{ code, message }` que `validarCampos` no sabe leer).
- Rate limiter: `adminModeracionEscrituraLimiter` (`admin/middlewares/rate-limiter.js:98`), 15 min / **60**, clave `Admin._id`, código `ADMIN_MODERACION_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID del reporte no es valido"` → 422 (`admin/routes/moderacion.js:64`) |
| body | `nota` | string | No (obligatoria si la categoría del reporte es `otro`) | Ausente, `null`, `""` o solo espacios → sin nota (válido en categorías normales; en `otro` lo rechaza el controlador). Si viene con valor: `isString()` (`"La nota debe ser texto"` → 422, `admin/routes/moderacion.js:65`); luego `crearValidadorTexto({ campo: 'nota', etiqueta: 'La nota', opcional: true, max: 500, min: 10 })` (`admin/routes/moderacion.js:67`; `middlewares/validar-texto.js:44-104`): `trim()`, longitud **10–500 unidades UTF-16 tras `trim`** (`String.prototype.length`; 250 emojis = 500 unidades pasan, 251 se rechazan; mensajes `La nota debe tener al menos 10 caracteres.` / `La nota no puede exceder 500 caracteres.` / `La nota contiene caracteres no permitidos.`), regex Unicode permitido (`middlewares/validar-texto.js:20`: letras, números, puntuación, símbolos/emojis, marcas combinantes, espacios, `\t\n\r`, ZWJ y selectores de variación; sin controles, zero-width spaces ni bidi), y **solo enlaces de Google Maps** (`URL_NOT_ALLOWED`; `middlewares/validar-texto.js:24-27,79-81`). Falla → 422 con `detail: "La solicitud contiene errores de validación"` y `errors[0].field = 'nota'` |

Cuerpo vacío permitido en categorías distintas de `otro`. En `otro`, sin `nota` → 422 `NOTA_REQUIRED` desde el controlador.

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

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:104-107` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:resolver" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'id'`, `errors[0].message = "El ID del reporte no es valido"`) | `admin/routes/moderacion.js:64` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'nota'`, `errors[0].message = "La nota debe ser texto"`, `code: "field"`) | `admin/routes/moderacion.js:65` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'nota'`; `errors[0].code`: `URL_NOT_ALLOWED` para enlaces fuera de Google Maps, `field` para longitud (`<10` o `>500` UTF-16 tras `trim`) o caracteres no permitidos; `errors[0].message` con el detalle, ej. "La nota debe tener al menos 10 caracteres." / "La nota no puede exceder 500 caracteres." / "La nota contiene caracteres no permitidos.") | `middlewares/validar-texto.js:85-99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La nota es obligatoria al resolver un reporte de categoría "otro"` (`errors[0].field = 'nota'`, `errors[0].code = 'NOTA_REQUIRED'`, `errors[0].message = "Escribe el motivo que recibirá el autor de la publicación (mínimo 10 caracteres)."`); se evalúa dentro del claim atómico para que una recategorización concurrente a `otro` no la salte | `admin/controllers/moderacion.js:384-392,405-412` |
| 404 | `NOT_FOUND` | Resource Not Found | "El reporte no existe" | `admin/controllers/moderacion.js:314,412,492` |
| 400 | `BAD_REQUEST` | Bad Request | "Este reporte ya fue atendido (resuelto o descartado)" | `admin/controllers/moderacion.js:317,412,492` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al resolver el reporte" (incluye fallo de transacción) | `admin/controllers/moderacion.js:494` |

### Notas para el Frontend
- Es **irreversible desde el panel**: el posteo queda eliminado. Pide confirmación explícita.
- **`nota` (2026-12-17):** opcional en categorías normales; **obligatoria cuando la categoría del reporte es `otro`** (422 `NOTA_REQUIRED`). Envía el motivo que verá el autor: 10–500 unidades UTF-16 tras `trim()`, sin caracteres de control/bidi y solo con enlaces de Google Maps si incluye URLs. Se envía al autor en el correo y en el mensaje in-app; **nunca** se usa la `descripcion` del reportante. Si no la envías en `otro`, no se elimina nada ni se cambia el reporte (el 422 se produce dentro del claim atómico, `admin/controllers/moderacion.js:384-392`).
- La `nota` se guarda en `ReportePosteo.notaResolucion` **solo si esa llamada eliminó el posteo** (`admin/controllers/moderacion.js:432-442`): si el posteo ya estaba eliminado (p. ej. por un borrado manual), la nota no queda guardada en los reportes, aunque la respuesta sigue siendo 200.
- Si el posteo ya estaba eliminado, la respuesta sigue siendo 200 con el mismo mensaje y **no se vuelve a avisar al autor**; aun así los reportantes **sí** reciben `reporte_resuelto`, porque su reporte quedó atendido (`admin/controllers/moderacion.js:449,487`).
- Los demás reportes pendientes del mismo posteo quedan resueltos sin que se muestren, y **sus reporteros también reciben el aviso** (el conjunto se calcula antes de la cascada: `admin/controllers/moderacion.js:328-335,415`).
- **Los efectos externos ocurren después de la respuesta** (`responder` en `:449`; `trasResponder` en `:451`): un fallo de SMTP o de push no cambia el `200`, no revierte la moderación y no llega al `catch` del controlador.
- **Aviso al autor (`posteo_eliminado_moderacion`):** el correo se envía con `envioCorreoEliminacionModeracion(nombre, correo, { categoria, nota })` (`admin/controllers/moderacion.js:458-462`; `email/servicio-correo-notificacion-eliminacion-moderacion.js:197`; escapa HTML de `nombre` y `nota`). El mensaje in-app usa `mensajeAvisoEliminacion({ categoria, nota })` (`admin/controllers/moderacion.js:474`; `helpers/aviso-eliminacion-moderacion.js:43-54`): incluye la etiqueta de la categoría del catálogo; con `nota`, agrega `\n\nDetalle del equipo de moderación: <nota>` (en `otro`, la nota **es** el motivo: `\n\nMotivo, según el equipo de moderación: <nota>`, sin la etiqueta «Otro»). Los saltos de línea son intencionales: renderiza con `white-space: pre-line`. El **push** sigue genérico (`title: 'TlaxApp | Aviso de moderación'`, `body: 'Tu publicación fue eliminada por infringir nuestras normas de contenido.'`, `url: '/notificaciones'`, `tag: 'moderacion-<posteoId>'`; `admin/controllers/moderacion.js:476-481`). El aviso se envía con `soloActivos: false` (también a cuentas en estatus 2/3).
- Aviso al reportante (`notificarResultadoReporte`, `admin/controllers/moderacion.js:348-361`): `Notificacion.tipo: 'reporte_resuelto'`, `mensaje: "Gracias por tu reporte. Revisamos la publicación y tomamos medidas."`, push genérico con `tag: 'reporte'`, **sin correo**, **sin `referencia`**, sin categoría ni datos del autor ni de otros reporteros. **No es silenciable** (el tipo no tiene clave de preferencia).
- Tras el 200, refresca la cola: el reporte ya no aparece.

---

## [PUT] /api/v1/admin/moderacion/reportes/:id/descartar

**Descripción:** Descarta el reporte (no hay infracción). En una transacción marca este reporte y los pendientes del mismo posteo como `descartado`. Si no quedan pendientes **y** el posteo estaba oculto **por un reporte** (`ocultadoPorReporteId != null`), lo restaura. Los ocultamientos manuales no se restauran solos. **Después de responder** avisa a todos los reportantes con `reporte_descartado` (in-app + push, sin correo, mensaje genérico y sin referencia).
**Archivo de ruta:** `admin/routes/moderacion.js:71`
**Controlador:** `admin/controllers/moderacion.js` — `descartarReporte` (línea 503)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa.
- Permiso: **`moderacion:descartar`**.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:descartar')` → `adminModeracionEscrituraLimiter` → `check('id').isMongoId()` → `validarCampos` → `descartarReporte`.
- Rate limiter: `adminModeracionEscrituraLimiter`, 15 min / 60.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID del reporte no es valido"` → 422 |

### Ejemplo de request
```http
PUT /api/v1/admin/moderacion/reportes/6654c1a0f0c2a3b4c5d6e7f8/descartar
Cookie: adminAccessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Reporte descartado. La publicacion no sera eliminada." }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:104-107` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:descartar" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'id'`, `errors[0].message = "El ID del reporte no es valido"`) | `admin/routes/moderacion.js:75` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "El reporte no existe" | `admin/controllers/moderacion.js:314,519,568` |
| 400 | `BAD_REQUEST` | Bad Request | "Este reporte ya fue atendido (resuelto o descartado)" | `admin/controllers/moderacion.js:317,519,568` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al descartar el reporte" | `admin/controllers/moderacion.js:570` |

### Notas para el Frontend
- **El reportante sí recibe una señal (corregido el 2026-11-25):** tras el commit y después de la respuesta se crea una `Notificacion` in-app `tipo: 'reporte_descartado'` con push (`mensaje: "Gracias por tu reporte. Revisamos la publicación y no encontramos una infracción a nuestras normas."`, `tag: 'reporte'`), **sin correo**, **sin `referencia`**, sin categoría ni datos del autor ni de otros reporteros (`admin/controllers/moderacion.js:348-361,564`). La nota anterior ("el reportero no recibe ninguna señal") ya **no** es cierta.
- No envía body; este endpoint no acepta `nota` (solo `resolver` la lleva).
- Lo que **no** cambia: el posteo sigue oculto para quien lo reportó (regla de producto del reporte). El aviso no lo vuelve a mostrar en su feed.
- La respuesta se envía antes de los efectos externos (`responder` en `:562`; `trasResponder` en `:564`): un fallo de notificación no altera el `200` ni revierte la transacción.
- Si el posteo se restaura (no quedan pendientes y el ocultamiento venía de un reporte), vuelve a aparecer en feed y perfil de todos, salvo para quien lo reportó.

---

## [PUT] /api/v1/admin/moderacion/reportes/:id/recategorizar

**Descripción:** Cambia la categoría de un reporte **pendiente** (a una de las 8 categorías del catálogo: `contenido_inapropiado`, `contenido_ofensivo`, `acoso_bullying`, `suplantacion_identidad`, `informacion_falsa`, `spam`, `no_es_tlaxcala`, `otro`) y recalcula su prioridad (1–8). Si la nueva categoría es `otro`, exige una descripción: la enviada en el body o una ya existente. La comprobación es atómica en la propia actualización.
**Archivo de ruta:** `admin/routes/moderacion.js:81`
**Controlador:** `admin/controllers/moderacion.js` — `recategorizarReporte` (línea 579)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa.
- Permiso: **`moderacion:recategorizar`**.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('moderacion:recategorizar')` → `adminModeracionEscrituraLimiter` → `check('id')` → `check('categoria').notEmpty().isIn(...)` → `check('descripcion')` opcional → `validarCampos` → `recategorizarReporte`.
- Rate limiter: `adminModeracionEscrituraLimiter`, 15 min / 60.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | ObjectId | Sí | `isMongoId()`; `"El ID del reporte no es valido"` → 422 |
| body | `categoria` | string (enum) | Sí | `notEmpty()` + `isIn(...)` con las 8 claves del catálogo (`admin/routes/moderacion.js:86`); `La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]` → 422. `no_es_tlaxcala` tiene prioridad 7 y `otro` 8 (`helpers/categorias-reporte.js:10-43`) |
| body | `descripcion` | string | No | `optional({values:'falsy'})`, `isString()`, `trim()`, máx. 200 **unidades UTF-16** (`String.prototype.length`); `"La descripcion debe ser texto de maximo 200 caracteres"` → 422 (`admin/routes/moderacion.js:89-93`) |

### Ejemplo de request
```http
PUT /api/v1/admin/moderacion/reportes/6654c1a0f0c2a3b4c5d6e7f8/recategorizar
Content-Type: application/json
Cookie: adminAccessToken=…

{ "categoria": "otro", "descripcion": "Contenido con datos personales de terceros" }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Reporte recategorizado",
  "data": { "categoria": "otro", "prioridad": 8, "descripcion": "Contenido con datos personales de terceros" }
}
```
Si no se envió `descripcion`, `data` solo trae `categoria` y `prioridad`.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:104-107` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: moderacion:recategorizar" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field`/`message` del validador: `id` → `"El ID del reporte no es valido"`; `categoria` → `La categoria es obligatoria: [contenido_inapropiado, contenido_ofensivo, acoso_bullying, suplantacion_identidad, informacion_falsa, spam, no_es_tlaxcala, otro]`; `descripcion` → `"La descripcion debe ser texto de maximo 200 caracteres"`) | `admin/routes/moderacion.js:85-93` → `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `La descripcion es obligatoria cuando la categoria es "otro"` (`errors[0].field = 'descripcion'`, `errors[0].code = 'invalid'`; no es `NOTA_REQUIRED`; sin descripción previa ni enviada) | `admin/controllers/moderacion.js:594-600` |
| 404 | `NOT_FOUND` | Resource Not Found | "El reporte no existe" | `admin/controllers/moderacion.js:314,604-605` |
| 400 | `BAD_REQUEST` | Bad Request | "Este reporte ya fue atendido (resuelto o descartado)" | `admin/controllers/moderacion.js:317,604-605` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al recategorizar el reporte" | `admin/controllers/moderacion.js:614` |

### Notas para el Frontend
- **Diferencia de código:** el 422 de "descripción obligatoria" viene del controlador (`errors[0].field = 'descripcion'`, `code: 'invalid'`, `detail` con el texto), no del validador. No uses `NOTA_REQUIRED` aquí: ese código es solo de `PUT /resolver`.
- Para `otro` sin descripción previa, envía una `descripcion` en la misma petición. La regla se evalúa dentro del `findOneAndUpdate` atómico (`admin/controllers/moderacion.js:594-604`).
- `no_es_tlaxcala` (prioridad 7) **no** exige descripción; puedes recategorizar a ella sin enviar `descripcion`.
- Solo funciona sobre reportes pendientes.
- **No genera notificaciones** ni avisa al reportero ni al autor (`admin/controllers/moderacion.js:579-616`, sin llamadas a `notificar`).

---

## [PUT] /api/v1/admin/moderacion/posteos/:posteoId/ocultar

**Descripción:** Oculta un posteo **globalmente** (preventivo y reversible). Ya no lo ven los demás usuarios, pero el autor sí (con `ocultoPorModeracion: true`). Si se envía `reporteId`, el ocultamiento queda ligado a ese reporte y se restaura automáticamente al descartar todos sus pendientes.
**Archivo de ruta:** `admin/routes/moderacion.js:103`
**Controlador:** `admin/controllers/moderacion.js` — `ocultarPosteo` (línea 621)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa.
- Permiso: **`posteos:ocultar`**.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('posteos:ocultar')` → `adminModeracionEscrituraLimiter` → `check('posteoId').isMongoId()` → `check('reporteId').optional({values:'falsy'}).isMongoId()` → `validarCampos` → `ocultarPosteo`. **No usa `validarIdPosteo`** (el moderador no es autor).
- Rate limiter: `adminModeracionEscrituraLimiter`, 15 min / 60.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `posteoId` | ObjectId | Sí | `isMongoId()`; `"El ID del posteo no es valido"` → 422 |
| body | `reporteId` | ObjectId | No | `optional({values:'falsy'})`, `isMongoId()`; `"El ID del reporte no es valido"` → 422 |

### Ejemplo de request
```http
PUT /api/v1/admin/moderacion/posteos/6650d4a1f0c2a3b4c5d6e7f8/ocultar
Content-Type: application/json
Cookie: adminAccessToken=…

{ "reporteId": "6654c1a0f0c2a3b4c5d6e7f8" }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Posteo ocultado por moderacion. Solo el autor puede verlo." }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:104-107` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: posteos:ocultar" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field`/`message`: `posteoId` → `"El ID del posteo no es valido"`; `reporteId` → `"El ID del reporte no es valido"`) | `admin/routes/moderacion.js:107-108` → `middlewares/validar-campos.js:28` |
| 400 | `BAD_REQUEST` | Bad Request | "El reporte no corresponde a este posteo o ya fue atendido" | `admin/controllers/moderacion.js:638` |
| 404 | `NOT_FOUND` | Resource Not Found | "El posteo no existe o fue eliminado" | `admin/controllers/moderacion.js:661` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al ocultar el posteo" | `admin/controllers/moderacion.js:668` |

### Notas para el Frontend
- ⚠ **Llamar sin `reporteId` borra el vínculo con un reporte previo** (`ocultadoPorReporteId: null`, `admin/controllers/moderacion.js:630,650-655`). Si el posteo ya estaba oculto por un reporte, envía el `reporteId` otra vez para conservar la restauración automática.
- El autor ve el posteo con el badge "En revisión" (`ocultoPorModeracion: true`).
- Oculto no es eliminado: restaurable con el endpoint siguiente.
- **No notifica** al autor ni a los reportantes (`admin/controllers/moderacion.js:621-670`, sin llamadas a `notificar`).

---

## [PUT] /api/v1/admin/moderacion/posteos/:posteoId/restaurar

**Descripción:** Quita el ocultamiento global de un posteo. Lo vuelve visible para todos.
**Archivo de ruta:** `admin/routes/moderacion.js:113`
**Controlador:** `admin/controllers/moderacion.js` — `restaurarPosteo` (línea 675)

### Autenticación y permisos
- Requiere token: **Sí**, sesión completa.
- Permiso: **`posteos:restaurar`**.
- Cadena de middlewares: `verificarSesionAdmin` → `verificarPermisoAdmin('posteos:restaurar')` → `adminModeracionEscrituraLimiter` → `check('posteoId').isMongoId()` → `validarCampos` → `restaurarPosteo`.
- Rate limiter: `adminModeracionEscrituraLimiter`, 15 min / 60.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `posteoId` | ObjectId | Sí | `isMongoId()`; `"El ID del posteo no es valido"` → 422 |

### Ejemplo de request
```http
PUT /api/v1/admin/moderacion/posteos/6650d4a1f0c2a3b4c5d6e7f8/restaurar
Cookie: adminAccessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{ "success": true, "msg": "Posteo restaurado. Visible nuevamente para todos." }
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `ADMIN_MODERACION_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de moderacion, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:104-107` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" | `admin/middlewares/verificar-sesion.js:21,28` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: posteos:restaurar" | `admin/middlewares/verificar-permiso.js:26` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`errors[0].field = 'posteoId'`, `errors[0].message = "El ID del posteo no es valido"`) | `admin/routes/moderacion.js:117` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "El posteo no existe o fue eliminado" | `admin/controllers/moderacion.js:694` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Hubo un error al restaurar el posteo" | `admin/controllers/moderacion.js:701` |

### Notas para el Frontend
- Restaurar un posteo que estaba oculto por un reporte **no** cierra ese reporte. Si quedan pendientes, la cola sigue mostrándolos.
- Un posteo no oculto se "restaura" con 200 sin efecto real.
- **No notifica** (`admin/controllers/moderacion.js:675-703`, sin llamadas a `notificar`).
