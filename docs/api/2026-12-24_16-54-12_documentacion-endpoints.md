---
titulo: "Documentación de endpoints - Campañas: contenido.textoCorto en el texto libre (T9)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-24"
completado: "2026-12-24"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-24 16:54:12 - Campañas: `contenido.textoCorto` en el texto libre

**Generado:** 2026-12-24 16:54:12
**Total de endpoints documentados:** 103 (red social: 67 · panel de administración: 36) — **0 endpoints nuevos, 0 eliminados**
**Endpoints con cambio de contrato (aditivo, campo `contenido.textoCorto` y entrada en `textoLibre.campos`):** 3 POST con `contenido` + 2 GET que exponen `textoLibre.campos` (`admin-campanas` sigue en 11)
- `GET /api/v1/admin/campanas` (`docs/api/admin-campanas.md`) — `textoLibre.campos` añade `textoCorto`
- `GET /api/v1/admin/campanas/:campana/estado` (`docs/api/admin-campanas.md`) — `textoLibre.campos` añade `textoCorto`
- `POST /api/v1/admin/campanas/:campana/vista-previa` (`docs/api/admin-campanas.md`) — `body.contenido.textoCorto` opcional; `ejemplos` del in-app/push siguen la regla de canales
- `POST /api/v1/admin/campanas/:campana/prueba` (`docs/api/admin-campanas.md`) — `body.contenido.textoCorto` opcional; `data.contenido` lo devuelve normalizado solo si se envió
- `POST /api/v1/admin/campanas/:campana/envios` (`docs/api/admin-campanas.md`) — `body.contenido.textoCorto` opcional e inmutable; worker y «Reintentar fallidos» usan el texto guardado
- Respuestas que exponen `contenido` (`resumen` de envío, prueba, `GET /:campana/envios`, `GET /:campana/envios/:id`, `envioActivo` de `/estado`) devuelven `textoCorto` solo si el admin lo envió (nota añadida; la forma no cambia)

**Documentos actualizados in place:** `docs/api/admin-campanas.md`, `docs/api/README.md`. Sin cambios en los demás dominios. `docs/api/inventario-endpoints.json` **no se tocó** (propiedad del agente `sincronizador`; ya actualizado por su corrida `2026-12-24-c`).

**Archivos de rutas explorados:** `admin/routes/campanas.js` (162 líneas; sin cambios en este delta: las 3 rutas POST que aceptan `contenido` montan `validarContenido` tras `validarCampos` en `:91-99`, `:102-110` y `:113-128`), `admin/routes/index.js` (montaje `/campanas` en `:148`, sin cambios).

**Controladores, helpers, modelos, middlewares y errores leídos:** `admin/helpers/contenido-campana.js` (172 líneas, completo; fuente del delta), `admin/campanas/mensaje-libre.js` (172 líneas, completo; `textoParaApp`/`resumenPush`/`armarAviso`/`armarCorreo`), `admin/models/EnvioCampana.js` (`ContenidoSchema` en `:150-165` con `textoCorto` en `:155`; campo `contenido` inmutable en `:259-265`; `TotalesSchema` `:167-176`; `resultado` `:272-275`), `admin/controllers/campanas.js` (fragmentos `:36`, `:294`, `:375`, `:435`, `:557`; sin cambios de líneas en este delta), `admin/campanas/index.js` (`listarCampanas` `:262-273`, `infoCorreoAccion` `:151-158`, registro en `:279`; sin cambios), `middlewares/validar-texto.js` (sin cambios), `errors/error-classes.js` y `middlewares/error-handler.js` (sin cambios: no hay clases de error nuevas).

**Pruebas y evidencia leídas:** `engineering/working/code-reviews/2026-12-24-code-review-texto-corto-campanas.md` (completo), `test/texto-corto-campanas.test.js` (completo), `test/integration/texto-corto-campanas.test.js` (encabezado, `GET /`/`/estado` y bloques de envío/prueba), `test/contenido-campana.test.js` (bloques de `textoCorto`), `engineering/working/postman-sync/2026-12-24_delta-para-agente-api-texto-corto.md`, `engineering/working/postman-sync/2026-12-24_sincronizacion-texto-corto.md`, spec `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` §13.1/§13.2/§13.7, `AGENTS.md` → «Texto libre en campañas (T9)». No se levantó el servidor; los comportamientos citados están verificados por lectura de código y por los tests del repo (el code review reporta suite verde: 1249 tests, 1248 pass, 1 `todo` preexistente).

**Origen de la corrida:** delta del sincronizador (brief `engineering/working/postman-sync/2026-12-24_delta-para-agente-api-texto-corto.md`); code review `2026-12-24-code-review-texto-corto-campanas.md` (PR1: `docs/api/admin-campanas.md` sin `textoCorto`; C1/C2 son seguimiento y no cambian contrato). Rama `desarrollo`, HEAD `f2df5fe` (ahead 8 sobre `origin/desarrollo`); commits: `0ae60cc` (feat: «Texto corto para la app» en el mensaje libre) y `f2df5fe` (docs: precisión del resumen in-app y code review). Base de comparación: la documentación completa previa (corrida `2026-12-24_15-18-17_documentacion-endpoints.md`, HEAD `d762f3f`).

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB/App Platform: no se levantó el servidor; los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (contrastados con los tests unitarios y de integración del repo, no con un servidor en ejecución).
- Entrega real de correo/push con `textoCorto` y el `tag` en el dispositivo del usuario → **[REQUIERE VERIFICACIÓN MANUAL]**. Los `tag` (`mensaje-libre-<id>` / `mensaje-libre-prueba`) están verificados por test unitario.

### Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js` y clases de `errors/error-classes.js` sin tocar; no hay clases ni códigos nuevos). Todos los errores siguen RFC 9457 (`type`, `title`, `status`, `detail`, `instance`, `code`, `trace_id`, `errors[]`). Un `contenido.textoCorto` inválido sale como `422 VALIDATION_FAILED` con `errors[].field: 'contenido.textoCorto'` y los códigos ya existentes (`field`, `URL_NOT_ALLOWED`, `invalid`):

```json
{
  "type": "about:blank",
  "title": "Validation Failed",
  "status": 422,
  "detail": "La solicitud contiene errores de validación",
  "instance": "/api/v1/admin/campanas/mensaje_libre/vista-previa",
  "code": "VALIDATION_FAILED",
  "trace_id": "req_829a8f1b-be1",
  "errors": [
    {
      "field": "contenido.textoCorto",
      "code": "field",
      "message": "El texto corto no puede exceder 200 caracteres."
    }
  ]
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (el `message` lo compone `crearValidadorTexto` con `etiqueta` = `El texto corto` y `max` = `200`; verificado en `admin/helpers/contenido-campana.js:40,85` y `test/texto-corto-campanas.test.js:74` para `code: 'field'`).

#### Rate limiting

Sin cambios (31 limiters en `middlewares/rate-limiter.js`, 9 en `admin/middlewares/rate-limiter.js`, 2 en `routes/earlyaccess.js`). `POST /:campana/vista-previa` sigue en `adminCampanasLecturaLimiter` (15 min/300, `ADMIN_CAMPANAS_BLOCKED`); `POST /:campana/prueba` y `POST /:campana/envios` siguen en `adminCampanasEscrituraLimiter` (15 min/30, `ADMIN_CAMPANAS_BLOCKED`).

---

## Resumen de cambios documentados (delta)

### `docs/api/admin-campanas.md`

1. **Encabezado `Corrida`**: se agrega (c) delta `textoCorto` (`2026-12-24_16-54-12_documentacion-endpoints.md`, HEAD `f2df5fe`, commits `0ae60cc`/`f2df5fe`) y se actualiza a qué HEAD está re-baselizado cada grupo de citas.
2. **Modelo de dominio — «Texto libre (T9)»**: `EnvioCampana` re-citado (`:148-165,259-265`, `textoCorto` en `:155`); nueva viñeta **`contenido.textoCorto` (2026-12-24)** con validación, normalización/omisión, **regla de canales** (in-app/push con `textoCorto`, resumen de 200/140, correo siempre con `mensaje`) y compatibilidad con `contenido` legacy; la viñeta de `"/{perfil}"` re-baselineada y marcada ortogonal a `textoCorto`.
3. **Campos y máximos**: `LIMITES_CONTENIDO` re-citado a `:16-24`; se agrega `textoCorto` 200 (multilínea, opcional); `infoTextoLibre` re-citado a `:46-48` y se documenta el orden exacto de `campos`.
4. **Códigos dentro de `422 VALIDATION_FAILED`**: se re-baselinean todas las citas de `admin/helpers/contenido-campana.js`; `URL_NOT_ALLOWED` incluye `textoCorto`; `field` menciona `contenido.textoCorto` (máx. 200); `invalid` documenta el caso `textoCorto` no-string.
5. **`GET /` y `GET /:campana/estado`**: ejemplos con `{ "campo": "textoCorto", "etiqueta": "Texto corto para la app", "obligatorio": false, "max": 200, "multilinea": true }` en cuarto lugar (entre `mensaje` y `boton.texto`); citas de `infoTextoLibre` y de `test/integration/texto-corto-campanas.test.js:128-149`; notas de frontend para pintar el campo desde `textoLibre.campos`.
6. **`POST /:campana/vista-previa`**: fila de `contenido` con `textoCorto?` (200, multilínea, opcional); bloque de validación ampliado (opcionalidad derivada en `cadenaDeTexto`, normalización `\r\n`/`\r` → `\n`, omisión si queda vacío tras `trim`); ejemplos de request y response actualizados con `textoCorto`; fila 422 ampliada; notas de frontend.
7. **`POST /:campana/prueba` y `POST /:campana/envios`**: filas de `contenido`, ejemplos de request/response con `textoCorto`, filas 422 y notas de frontend (canales y `data.contenido`); en `POST /:campana/envios` se documenta que `contenido.textoCorto` queda guardado e inmutable (`admin/models/EnvioCampana.js:155`).
8. **`GET /:campana/vista-previa`**: se re-citan `contenidoDeAccion` (`:112-121`, throw `:119`) y `CAMPANA_TEXTO_NO_PERMITIDO` (`:115`); nota de que el `textoCorto` solo viaja en el body del `POST`.
9. **`GET /:campana/envios` y `GET /:campana/envios/:id`**: ejemplos de `contenido` con `textoCorto` y nota de que el campo solo aparece si el admin lo envió.
10. **Re-baseline de citas** de `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js` y `admin/models/EnvioCampana.js` (tablas abajo).

### `docs/api/README.md`

- Nueva entrada en la bitácora de revisiones: **Revisión 2026-12-24 (`textoCorto` en el texto libre de campañas — delta del sincronizador)**.
- Nueva viñeta en «Totales → Corrida 2026-12-24 (delta `textoCorto`)».
- Sin cambios en el índice (conteo 11 en `admin-campanas.md`, total 103) ni en las tablas de endpoints.

---

## Contrato documentado: `contenido.textoCorto`

Trazado a `admin/helpers/contenido-campana.js` (172 líneas), `admin/campanas/mensaje-libre.js` (172 líneas) y `admin/models/EnvioCampana.js`:

| Elemento | Ubicación | Comportamiento |
|---|---|---|
| `LIMITES_CONTENIDO.textoCorto` | `admin/helpers/contenido-campana.js:20` | `200` (unidades UTF-16) |
| Entrada en `CAMPOS` | `admin/helpers/contenido-campana.js:40` | `{ campo: 'textoCorto', etiqueta: 'El texto corto', nombre: 'Texto corto para la app', obligatorio: false, max: 200, multilinea: true }`; `infoTextoLibre` (`:46-48`) proyecta `{ campo, etiqueta: nombre, obligatorio, max, multilinea }` |
| `cadenaDeTexto` | `admin/helpers/contenido-campana.js:81-89` | `opcional = !obligatorio && !esBoton({ campo })` (`:84`); `textoCorto` es el único campo no-botón opcional; `multilinea: true` no añade `TEXTO_UNA_LINEA` |
| `validarContenido` — normalización | `admin/helpers/contenido-campana.js:153-165` | `textoCorto` se normaliza (`\r\n`/`\r` → `\n`, `:157`) antes de validar; si queda vacío tras `trim`, se borra del body (`:165`) |
| `EnvioCampana.contenido.textoCorto` | `admin/models/EnvioCampana.js:155` | `{ type: String, maxlength: 200, immutable: true }`; opcional (sin `required`) |
| `textoParaApp` | `admin/campanas/mensaje-libre.js:44-47` | `if (textoCorto) return textoCorto; return mensaje.length <= LIMITES_CONTENIDO.textoCorto ? mensaje : resumenPush(mensaje, LIMITES_CONTENIDO.textoCorto)` |
| `armarAviso` — in-app | `admin/campanas/mensaje-libre.js:49-62` | `mensaje: \`${titulo}\n\n${textoParaApp(contenido)}\`` (`:57`); `enlace` con `enlacePara` (`:52`) |
| `armarAviso` — push | `admin/campanas/mensaje-libre.js:60` | `push: { title: titulo, body: resumenPush(textoCorto || mensaje), url: enlace, tag: \`mensaje-libre-${envio._id ?? 'prueba'}\` }` |
| `armarCorreo` | `admin/campanas/mensaje-libre.js:64-74` | Usa `asunto`, `titulo`, `mensaje` y `boton`; **no lee `textoCorto`** (correo siempre con `mensaje` completo) |
| `resumenPush` | `admin/campanas/mensaje-libre.js:24-33` | Colapsa `\s+` a espacio y hace `trim` (`:25`); si cabe en `max` lo devuelve tal cual (`:26`); si no, corta por grafemas (`Intl.Segmenter`, `:28-31`) y devuelve `corte.trimEnd() + '…'` (`:32`). `MAX_CUERPO_PUSH = 140` (`:19`); el in-app llama con `max = 200` (`LIMITES_CONTENIDO.textoCorto`) |

Regla de canales resumida (verificada en `test/texto-corto-campanas.test.js:209-323` y `test/integration/texto-corto-campanas.test.js`):

| Canal | Con `textoCorto` | Sin `textoCorto` |
|---|---|---|
| In-app (`Notificacion.mensaje`) | `titulo + "\n\n" + textoCorto` (multilínea se conserva) | `mensaje` completo si `mensaje.length <= 200`; si es mayor, `resumenPush(mensaje, 200)` (una línea, ≤ 200, con «…» **solo si hubo que recortar**) |
| Push (`push.body`) | `resumenPush(textoCorto)` (una línea, ≤ 140) | `resumenPush(mensaje)` (una línea, ≤ 140) |
| Correo | `mensaje` completo (nunca `textoCorto`) | `mensaje` completo |

Nota de redacción (C2 del code review, reflejada en `AGENTS.md` y en la spec tras `f2df5fe`): el resumen del in-app sin `textoCorto` termina en «…» solo si hubo que recortar; si el `mensaje` de más de 200 unidades colapsa a una línea de ≤ 200, va entero sin «…».

---

## [GET] /api/v1/admin/campanas — delta

**Descripción (sin cambio):** lista las campañas registradas con sus acciones; `textoLibre.campos` añade la entrada de `textoCorto`.
**Archivo de ruta:** `admin/routes/campanas.js:71`
**Controlador:** `admin/controllers/campanas.js` — `listar` (`:263`), delega en `listarCampanas` (`admin/campanas/index.js:262-273`), que usa `infoTextoLibre` (`admin/helpers/contenido-campana.js:46-48`).

### Parámetros de entrada
Ninguno (sin cambios).

### Ejemplo de response — éxito (fragmento modificado)
- Código de estado: **200** (sin cambios de forma fuera de `textoLibre.campos`)
- `textoLibre.campos` de `mensaje_libre` → `fundadores` y `todos` (orden verificado por `test/integration/texto-corto-campanas.test.js:128-149`):

```json
{
  "textoLibre": {
    "campos": [
      { "campo": "asunto", "etiqueta": "Asunto del correo", "obligatorio": true, "max": 120, "multilinea": false },
      { "campo": "titulo", "etiqueta": "Título", "obligatorio": true, "max": 80, "multilinea": false },
      { "campo": "mensaje", "etiqueta": "Mensaje", "obligatorio": true, "max": 1000, "multilinea": true },
      { "campo": "textoCorto", "etiqueta": "Texto corto para la app", "obligatorio": false, "max": 200, "multilinea": true },
      { "campo": "boton.texto", "etiqueta": "Texto del botón", "obligatorio": false, "max": 40, "multilinea": false },
      { "campo": "boton.enlace", "etiqueta": "Enlace del botón", "obligatorio": false, "max": 200, "multilinea": false }
    ]
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles
Sin cambios (404 no aplica a esta ruta; 401 `UNAUTHORIZED`, 403 `FORBIDDEN`, 429 `ADMIN_CAMPANAS_BLOCKED` de `admin/middlewares/rate-limiter.js:158-162`).

### Notas para el Frontend
- `textoLibre` es `null` en acciones de texto fijo; cuando existe, los campos y límites del formulario salen de `textoLibre.campos`. No hardcodees la lista: `textoCorto` es una entrada más (`obligatorio: false`, `max: 200`, `multilinea: true`).
- Cookie `adminAccessToken` (`credentials: 'include'`, `sameSite: none`, `path: /api/v1/admin`).

---

## [GET] /api/v1/admin/campanas/:campana/estado — delta

**Descripción (sin cambio):** hora del servidor, acciones permitidas, envío activo, completados y cuota de correo. `textoLibre.campos` de cada acción añade `textoCorto`; `envioActivo.contenido` (si no es `null`) trae `textoCorto` solo si el admin lo envió.
**Archivo de ruta:** `admin/routes/campanas.js:74`
**Controlador:** `admin/controllers/campanas.js` — `estado` (`:266-321`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación |
|---|---|---|---|---|
| params | `:campana` | string | Sí | Debe existir en el registro (404 si no, `admin/controllers/campanas.js:224-228`) |

### Ejemplo de response — éxito (fragmento modificado)
- Código de estado: **200** (sin cambios de forma)
- `acciones[].textoLibre.campos` (mismo arreglo y orden que en `GET /`, `test/integration/texto-corto-campanas.test.js:128-149`) y `envioActivo`:

```json
{
  "acciones": [
    {
      "accion": "fundadores",
      "repetible": true,
      "textoLibre": {
        "campos": [
          { "campo": "asunto", "etiqueta": "Asunto del correo", "obligatorio": true, "max": 120, "multilinea": false },
          { "campo": "titulo", "etiqueta": "Título", "obligatorio": true, "max": 80, "multilinea": false },
          { "campo": "mensaje", "etiqueta": "Mensaje", "obligatorio": true, "max": 1000, "multilinea": true },
          { "campo": "textoCorto", "etiqueta": "Texto corto para la app", "obligatorio": false, "max": 200, "multilinea": true },
          { "campo": "boton.texto", "etiqueta": "Texto del botón", "obligatorio": false, "max": 40, "multilinea": false },
          { "campo": "boton.enlace", "etiqueta": "Enlace del botón", "obligatorio": false, "max": 200, "multilinea": false }
        ]
      },
      "envioActivo": {
        "contenido": {
          "asunto": "Novedades de diciembre",
          "titulo": "Hola, comunidad 👋",
          "mensaje": "Texto del mensaje.",
          "textoCorto": "Novedades de diciembre, ya disponibles."
        }
      }
    }
  ]
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`envioActivo` usa `resumenEnvio`, `admin/controllers/campanas.js:59-99`; `textoCorto` solo aparece si está en `contenido`)

### Códigos de error posibles
Sin cambios (404 `NOT_FOUND` "La campaña «<campana>» no existe" `:226`; 401/403; 429 `ADMIN_CAMPANAS_BLOCKED`).

### Notas para el Frontend
- Leer `textoLibre.campos` para pintar el formulario de envío (incluido `textoCorto`); no asumas su posición ni su límite.
- `contenido` en `envioActivo` es el texto guardado normalizado; `textoCorto` puede faltar (opcional). Muéstralo como texto plano con `white-space: pre-line`.

---

## [POST] /api/v1/admin/campanas/:campana/vista-previa — delta

**Descripción (sin cambio):** vista previa con los datos en el body; obligatoria en acciones con `textoLibre`. Novedad: `contenido.textoCorto` es opcional y los `ejemplos` de in-app/push reflejan la regla de canales.
**Archivo de ruta:** `admin/routes/campanas.js:91-99` (sin cambios)
**Controlador:** `admin/controllers/campanas.js` — `vistaPreviaConTexto` (`:417-423`) → `responderVistaPrevia` (`:371-405`); valida `contenido` con `validarContenido` (`admin/helpers/contenido-campana.js:131-172`) montado tras `validarCampos`

### Autenticación y permisos
- Requiere token: Sí (cookie `adminAccessToken`, sesión completa del panel)
- Middleware de auth y orden: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` → `validarAccion(body)` → `validarExcluidos` → `forzar` booleano → `buzon` texto|null → `validarCampos` → `validarContenido` → controlador (`admin/routes/campanas.js:63,91-99`; `test/admin-campanas-texto-libre-cableado.test.js`)
- Roles permitidos: `SUPERADMIN` vía `'*'`; `campanas:leer` en la cuenta.

### Parámetros de entrada (delta)
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `contenido.textoCorto` | string | No (opcional) | `trim`; `crearValidadorTexto({ campo: 'contenido.textoCorto', opcional: true, max: 200, etiqueta: 'El texto corto' })` (`admin/helpers/contenido-campana.js:40,82-89` → `middlewares/validar-texto.js:44-104`): máx. 200 unidades UTF-16 (`String.prototype.length`), multilínea (conserva `\n`, `\t`), regex Unicode `^[\p{L}\p{N}\p{P}\p{S}\p{M}\p{Z}\t\n\r\u200D\uFE0F\uFE0E]*$`, sin controles/invisibles/bidi, solo enlaces de Google Maps (`URL_NOT_ALLOWED`). `\r\n`/`\r` → `\n` antes de validar (`:157`). Omitido, `null`, vacío o solo espacios tras `trim` = sin texto corto: `contenido` se guarda y devuelve sin la clave (`:157,165`). No-string (arreglo, objeto, número, booleano) → `422`, `field: 'contenido.textoCorto'`, `code: 'invalid'` ("Debe ser texto", `:151`) |

Resto de campos (`asunto`, `titulo`, `mensaje`, `boton`) sin cambio.

### Ejemplo de request (actualizado en `admin-campanas.md`)
```json
{
  "accion": "todos",
  "excluidos": ["url-a"],
  "forzar": false,
  "buzon": "info",
  "contenido": {
    "asunto": "Novedades de diciembre",
    "titulo": "Hola, comunidad 👋",
    "mensaje": "Primera línea\nsegunda <b>línea</b>\n\nOtro párrafo & más",
    "textoCorto": "Cambios en tu perfil y en la app 👋",
    "boton": { "texto": "Ver mi perfil", "enlace": "/{perfil}" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`textoCorto` es opcional; el ejemplo lo incluye para mostrar la regla de canales)

### Ejemplo de response — éxito
- Código de estado: **200** (sin cambios de forma)
- Cuerpo: igual que antes (`accion`, `ahora`, `permitido`, `motivo`, `total`, `maxDestinatarios`, `resumen`, `ejemplos`, `columnas`, `destinatarios`, `problemas`, `correo` si aplica). En `mensaje_libre`, `ejemplos` se arma con `armarAviso` (`admin/campanas/mensaje-libre.js:102-128`): con `textoCorto`, `{ etiqueta: 'Aviso en la app', texto: 'Hola, comunidad 👋\n\nCambios en tu perfil y en la app 👋' }` y `{ etiqueta: 'Push', texto: 'Hola, comunidad 👋\nCambios en tu perfil y en la app 👋' }`; sin `textoCorto` y `mensaje` de más de 200, el aviso es un resumen de 200 en una línea y el push de 140 (`test/integration/texto-corto-campanas.test.js:152-190`). La vista previa **no** devuelve `contenido`. [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles (delta)
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" + `errors[]` con `field: 'contenido.textoCorto'` y `code` `field` (longitud/carácter/en blanco), `URL_NOT_ALLOWED` (enlace que no es Google Maps) o `invalid` ("Debe ser texto") | `admin/helpers/contenido-campana.js:82-89,151,161-168`; `middlewares/validar-texto.js:24-27,78-81,88-99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" + `errors[]` de `contenido` (sin cambios en `asunto`/`titulo`/`mensaje`/`boton.*`; citas re-baselineadas: `TEXTO_UNA_LINEA` `:88`; `ENLACE_NO_PERMITIDO` `:95-96`) | `admin/helpers/contenido-campana.js:131-172` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" (`errors[0].code: CAMPANA_TEXTO_REQUERIDO`, `field: 'contenido'`) | `admin/helpers/contenido-campana.js:119` (antes `:115`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción tiene un texto fijo: no admite contenido" (`CAMPANA_TEXTO_NO_PERMITIDO`) | `admin/helpers/contenido-campana.js:115` (antes `:111`) |

Resto de errores (404, 401, 403, 429, `CAMPANA_ACCION_DESCONOCIDA`, `CAMPANA_BUZON_NO_PERMITIDO`) sin cambios.

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`; cookie `adminAccessToken` (`credentials: 'include'`, `sameSite: none`, `path: /api/v1/admin`).
- `textoCorto` es opcional: úsalo para que el aviso in-app y el push lleven un texto apto para la app; el correo seguirá llevando `mensaje` completo. Si `mensaje` pasa de 200 unidades y no hay `textoCorto`, avisa en el panel de que se recortará (ayuda sugerida en `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` §13.2).
- Decide por `errors[].field`/`errors[].code`: `field: 'contenido.textoCorto'` con `code: 'field'`, `'URL_NOT_ALLOWED'` o `'invalid'`; no hay códigos nuevos.

---

## [POST] /api/v1/admin/campanas/:campana/prueba — delta

**Descripción (sin cambio):** envía el aviso real a una sola cuenta activa y registra el envío con `prueba: true`. Novedad: acepta `contenido.textoCorto` opcional (misma validación) y `data.contenido` lo devuelve normalizado solo si se envió.
**Archivo de ruta:** `admin/routes/campanas.js:102-110` (sin cambios)
**Controlador:** `admin/controllers/campanas.js` — `prueba` (`:426-549`); `contenidoDeAccion` en `:435`; `validarContenido` en la cadena.

### Parámetros de entrada (delta)
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `contenido.textoCorto` | string | No (opcional) | Igual que en `POST /:campana/vista-previa` (`admin/helpers/contenido-campana.js:40,82-89,131-172`): máx. 200 unidades UTF-16 tras `trim`, multilínea, `\r\n`/`\r` → `\n`, misma política Unicode/Google Maps; omitido/vacío/solo espacios = sin campo |

### Ejemplo de request (actualizado en `admin-campanas.md`)
```json
{
  "accion": "todos",
  "url": "nombre-url-del-usuario",
  "buzon": "info",
  "contenido": {
    "asunto": "Prueba de mensaje",
    "titulo": "Hola",
    "mensaje": "Un mensaje de prueba.",
    "textoCorto": "Mensaje de prueba para la app.",
    "boton": { "texto": "Abrir", "enlace": "/notificaciones" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **201** (sin cambios de forma)
- `data.contenido` incluye `textoCorto` normalizado solo si se envió (vacío/`null`/solo espacios = sin la clave, verificado por `test/integration/texto-corto-campanas.test.js:240-265,319-334`). Con `textoCorto`, el aviso in-app y el push de la prueba lo usan (push ≤ 140) y el correo lleva `mensaje` completo; con botón `"/{perfil}"`, cada canal resuelve el perfil y el `tag` del push no cambia (`mensaje-libre-prueba` en la prueba, `:306,314` del test unitario). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles (delta)
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | Errores de `contenido`, incluido `field: 'contenido.textoCorto'` con `code` `field`/`URL_NOT_ALLOWED`/`invalid` | `admin/helpers/contenido-campana.js:82-89,131-172` (`:151` para `invalid`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" / "Esta acción tiene un texto fijo: no admite contenido" (`CAMPANA_TEXTO_REQUERIDO` / `CAMPANA_TEXTO_NO_PERMITIDO`) | `admin/helpers/contenido-campana.js:112-121` (throws `:119` / `:115`) vía `admin/controllers/campanas.js:435` |
| 422 | `VALIDATION_FAILED` | Validation Failed | `invalid` / `TEXTO_UNA_LINEA` (citas re-baselineadas) | `admin/helpers/contenido-campana.js:131-172` / `:88` |

Resto de errores (404, 409 `CAMPANA_FUERA_DE_FECHA`/`CAMPANA_CUOTA_AGOTADA`, 422 `CAMPANA_SIN_PRUEBA`/`CAMPANA_TEXTOS_INVALIDOS`/`CAMPANA_BUZON_NO_PERMITIDO`, 401/403/429) sin cambios. `CAMPANA_TEXTOS_INVALIDOS` puede seguir saliendo si `armarAviso`/`armarCorreo` lanza (p. ej. destinatario sin `url` en `enlacePara`, `admin/helpers/contenido-campana.js:77`).

### Notas para el Frontend
- Enviar `contenido.textoCorto` si se quiere probar el texto corto tal como lo verá la app (in-app/push); el correo de la prueba llevará siempre `mensaje` completo.
- `data.contenido` devuelve el texto guardado normalizado; `textoCorto` puede faltar. El `tag` del push sigue siendo `mensaje-libre-prueba`.
- Resto de notas sin cambios (consume cuota, `data.estado` manda sobre el status, permiso `campanas:correo_obligatorio` en acciones obligatorias).

---

## [POST] /api/v1/admin/campanas/:campana/envios — delta

**Descripción (sin cambio):** crea un envío (202) y el worker lo procesa en segundo plano. Novedad: `contenido.textoCorto` opcional se valida, se guarda **inmutable** y el worker/«Reintentar fallidos» lo usan desde el `contenido` guardado.
**Archivo de ruta:** `admin/routes/campanas.js:113-128` (sin cambios)
**Controlador:** `admin/controllers/campanas.js` — `crearEnvio` (`:552-650`)

### Autenticación y permisos
- Requiere token: Sí (sesión del panel)
- Middleware de auth y orden: `verificarSesionAdmin` → `permisoDeAccion(verificarPermisoAdmin)` → `adminCampanasEscrituraLimiter` → validaciones → `validarCampos` → `validarContenido` → `crearEnvio` (`admin/routes/campanas.js:113-128`)
- Roles permitidos: según `DefinicionAccion.permiso` (`campanas:enviar` | `campanas:otorgar` | `campanas:correo_obligatorio`; `campanas:enviar` si la acción no existe; resuelto en `admin/controllers/campanas.js:876-879`). `SUPERADMIN` vía `'*'`.

### Parámetros de entrada (delta)
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `contenido.textoCorto` | string | No (opcional) | Igual que en `POST /:campana/vista-previa` (`admin/helpers/contenido-campana.js:40,82-89,131-172`): máx. 200 unidades UTF-16 tras `trim`, multilínea, `\r\n`/`\r` → `\n`, misma política Unicode/Google Maps; omitido/vacío/solo espacios = sin campo. Se guarda en `EnvioCampana.contenido.textoCorto` (`admin/models/EnvioCampana.js:155`), `maxlength: 200`, `immutable: true` |

### Ejemplo de request (actualizado en `admin-campanas.md`)
```json
{
  "accion": "todos",
  "confirmacion": 2,
  "excluidos": ["nombre-url-excluido"],
  "repetir": false,
  "forzar": false,
  "buzon": "info",
  "contenido": {
    "asunto": "Novedades de diciembre",
    "titulo": "Hola, comunidad 👋",
    "mensaje": "Texto del mensaje.",
    "textoCorto": "Novedades de diciembre, ya disponibles.",
    "boton": { "texto": "Ver", "enlace": "/inicio" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **202** (sin cambios de forma)
- `data.contenido` devuelve el texto guardado normalizado con `textoCorto` solo si el admin lo envió (si no, la clave no aparece; los `contenido` legacy sin el campo se sirven igual). Verificado por `test/integration/texto-corto-campanas.test.js:192-239` (guardado normalizado, inmutable ante `updateOne`, worker usa `textoCorto` en in-app/push y el correo lleva `mensaje` completo). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles (delta)
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | Errores de campos de `contenido`, incluido `field: 'contenido.textoCorto'` con `code` `field`/`URL_NOT_ALLOWED`/`invalid` | `admin/helpers/contenido-campana.js:82-89,131-172` (`:151` para `invalid`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" / "Esta acción tiene un texto fijo: no admite contenido" | `admin/helpers/contenido-campana.js:112-121` (throws `:119` / `:115`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `invalid` / `TEXTO_UNA_LINEA` (citas re-baselineadas) | `admin/helpers/contenido-campana.js:131-172` / `:88` |

Resto de errores (404, 409 de envío/buzón/obligatorio/fecha/ya enviada, 422 de confirmación/destinatarios/textos, 403, 401, 429) sin cambios.

### Notas para el Frontend
- Enviar `contenido.textoCorto` si se quiere texto apto para la app (in-app/push); el correo llevará siempre `mensaje` completo. El texto queda guardado e inmutable en el envío: para corregirlo hay que cancelar y crear otro.
- El worker y «Reintentar fallidos» usan el `contenido` guardado (incluido `textoCorto`); no reenvían `contenido` en `reintentar-fallidos`.
- Sin `textoCorto`, el in-app lleva `mensaje` si cabe en 200 o un resumen en una línea de 200 (con «…» solo si hubo que recortar) y el push hasta 140. `contenido` legacy sin el campo funciona sin migración (C1 del review: no desplegar con envíos `mensaje_libre` activos, regla ya vigente).
- Resto de notas sin cambios (confirmación = `total` de la vista previa, polling, `/{perfil}`).

---

## Endpoints sin cambios de forma

- `GET /api/v1/admin/campanas/:campana/vista-previa`: sin cambios (sigue devolviendo `422 CAMPANA_TEXTO_REQUERIDO` en acciones `textoLibre`; cita de `contenidoDeAccion` re-baselineada a `:112-121`, throw en `:119`; `CAMPANA_TEXTO_NO_PERMITIDO` en `:115`). El `textoCorto` solo viaja en el body del `POST /:campana/vista-previa`.
- `GET /api/v1/admin/campanas/:campana/envios`: `contenido` con `textoCorto` solo si el admin lo envió (nota añadida; forma sin cambios; ejemplo actualizado).
- `GET /api/v1/admin/campanas/:campana/envios/:id`: mismo `contenido`; `resultado` re-citado a `admin/models/EnvioCampana.js:272-275`.
- `POST .../cancelar`, `POST .../reintentar-fallidos`, `POST .../inciertos`: sin cambios (en el ejemplo de `contenido` de `cancelar`/`reintentar`/`inciertos` se mantiene `null`, que corresponde a acciones sin texto libre; `textoCorto` no altera el contrato de esos endpoints).

---

## Re-baseline de citas de línea

### `admin/helpers/contenido-campana.js` (HEAD `f2df5fe`, 172 líneas)

| Elemento | Cita anterior | Cita nueva |
|---|---|---|
| `LIMITES_CONTENIDO` | `:16-23` | `:16-24` (`textoCorto: 200` en `:20`) |
| `REGEX_ENLACE` | `:26` | `:27` |
| `ENLACE_PERFIL` | `:29` | `:30` |
| `REGEX_PERFIL` | `:30` | `:31` |
| `REGEX_LLAVE_CODIFICADA` | `:32,68` | `:33,70` |
| `REGEX_SALTO` | `:33` | `:34` |
| `CAMPOS` | `:36-41` (3 entradas) | `:36-43` (`textoCorto` en `:40`) |
| `infoTextoLibre` | `:44-46` | `:46-48` |
| `rutaInterna` | `:56-70` (marca `:67`, llave `:68`) | `:58-72` (marca `:69`, llave `:70`) |
| `enlacePara` | `:73-77` (throw `:75`) | `:75-79` (throw `:77`) |
| `cadenaDeTexto` | `:79-84` (`TEXTO_UNA_LINEA` `:83`) | `:82-89` (`:84` deriva `opcional`, `TEXTO_UNA_LINEA` `:88`) |
| `CADENAS_BOTON` / `ENLACE_NO_PERMITIDO` | `:89-93` (`:91-92`) | `:93-97` (`:95-96`) |
| `reunirErrores` | `:95,156-160` | `:99,162-168` |
| `contenidoDeAccion` | `:108-117` (no permitido `:111`; requerido `:115`) | `:112-121` (`:115`; `:119`) |
| `validarContenido` | `:127-164` | `:131-172` (`:136`, `:138`, `:151` `invalid`; normalización `:153-159`; `delete textoCorto` `:165`) |

### `admin/campanas/mensaje-libre.js` (HEAD `f2df5fe`, 172 líneas)

| Elemento | Cita anterior | Cita nueva |
|---|---|---|
| Import de `LIMITES_CONTENIDO`/`enlacePara` | `:15` | `:15` (sin cambio) |
| `MAX_CUERPO_PUSH` | `:19` | `:19` |
| `ENLACE_POR_DEFECTO` | `:21` | `:21` |
| `resumenPush` | `:24-33` | `:24-33` (sin cambio; JSDoc actualizado) |
| `textoParaApp` | — (nuevo) | `:44-47` |
| `armarAviso` | `:40-52` (`enlacePara` `:42`) | `:49-62` (`enlace` `:52`; `mensaje` `:57`; `push.body` `:60`) |
| `armarCorreo` | `:54-64` (`enlacePara` `:61`) | `:64-74` (`boton.enlace` `:71`) |
| `filtroDeEntorno` | `:67-69` | `:77-79` |
| `vistaPrevia` (armado de `ejemplos`) | `:105-114` | `:115-122` |
| export default (`mensaje_libre`) | `:147-162` | `:157-172` |

### `admin/models/EnvioCampana.js` (HEAD `f2df5fe`, 348 líneas)

| Elemento | Cita anterior | Cita nueva |
|---|---|---|
| `ContenidoSchema` | `:150-163` | `:150-165` (`textoCorto` en `:155`) |
| `TotalesSchema` | `:165-174` | `:167-176` |
| campo `contenido` | `:259-263` (comentario `:259-260`, campo `:261-264`) | `:259-265` (comentario `:259-260`, campo `:261-265`) |
| `resultado` | `:269-273` | `:272-275` |

### Otros archivos citados en `admin-campanas.md`

- `admin/controllers/campanas.js`, `admin/routes/campanas.js`, `admin/campanas/index.js`, `errors/error-classes.js`, `admin/middlewares/rate-limiter.js`, `middlewares/validar-texto.js`: **sin desplazamiento** en este delta (el cambio de código tocó solo `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js` y `admin/models/EnvioCampana.js`).

---

## Notas para el Frontend (resumen del delta)

- Encabezados: `Content-Type: application/json` y cookie `adminAccessToken` (`credentials: 'include'`, `sameSite: none`, `path: /api/v1/admin`); `Origin` del panel (CSRF).
- `textoLibre.campos` de `GET /` y `GET /:campana/estado` gana `{ campo: 'textoCorto', etiqueta: 'Texto corto para la app', obligatorio: false, max: 200, multilinea: true }` en cuarto lugar (asunto, titulo, mensaje, textoCorto, boton.texto, boton.enlace). El panel debe pintar un campo opcional multilínea leyendo los límites de ahí.
- `POST /:campana/vista-previa` (lectura), `POST /:campana/prueba` y `POST /:campana/envios` (escritura) aceptan `contenido.textoCorto` opcional: texto plano, máx. 200 unidades UTF-16 tras `trim`, multilínea, misma política Unicode/Google Maps; `\r\n`/`\r` → `\n`; omitido/`null`/vacío/solo espacios = sin campo. Errores: `422 VALIDATION_FAILED` con `errors[].field: 'contenido.textoCorto'` y `code` `field`/`URL_NOT_ALLOWED`/`invalid` (sin códigos nuevos).
- Regla de canales: el in-app y el push usan `textoCorto` (push hasta 140 en una línea); el correo lleva siempre `mensaje` completo. Sin `textoCorto`: in-app con `mensaje` si cabe en 200 o resumen de 200 en una línea (con «…» solo si hubo que recortar) y push hasta 140.
- Respuestas con `contenido` (prueba, resumen, historial, detalle, `envioActivo` de `/estado`): devuelven `textoCorto` solo si se envió; `contenido` sigue siendo inmutable. Sin migración ni env vars nuevas; `/{perfil}` es ortogonal.
- Spec de referencia: `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` §13.1/§13.2/§13.7.

---

## Verificación

- **Leído completo:** `admin/helpers/contenido-campana.js` (172), `admin/campanas/mensaje-libre.js` (172), `engineering/working/code-review/2026-12-24-code-review-texto-corto-campanas.md`, `engineering/working/postman-sync/2026-12-24_delta-para-agente-api-texto-corto.md`, `engineering/working/postman-sync/2026-12-24_sincronizacion-texto-corto.md`, `test/texto-corto-campanas.test.js`. **Fragmentos:** `admin/models/EnvioCampana.js:130-289`, `admin/campanas/index.js:145-164,258-284`, `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md:240-364`, `test/integration/texto-corto-campanas.test.js:1-120`, `test/contenido-campana.test.js` (grep), `docs/api/admin-campanas.md` (completo en las secciones afectadas y grep de todas las citas), `docs/api/README.md` (encabezado, bitácora y totales).
- **Diff verificado:** `git show 0ae60cc` (código: `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js`, `admin/models/EnvioCampana.js`, más tests, spec, `AGENTS.md` y plan) y `git show --stat f2df5fe` (docs/code review). HEAD `f2df5fe`, rama `desarrollo`.
- **Citas re-contrastadas una a una** contra los archivos reales tras aplicar el delta (ver tablas de re-baseline). Sin residuos de las citas antiguas en `docs/api/admin-campanas.md` (grep de `127-164`, `108-117`, `:44-46`, `:16-23`, `:148-163`, `:257-263`, `:67-69`, `:147-162`, `:42,61`, `:29`, `:30`, `:32,68`, `:73-77`, `:95,156-160`, `:115`, `:111`, `:83`, `:91-92`, `:56-70`: 0 coincidencias).
- **Sin cambios en otros dominios** (los cambios son solo del módulo Campañas). `docs/api/inventario-endpoints.json` no se modificó (sigue en 103 entradas / 11 de `admin-campanas`; propiedad del `sincronizador`).
- **Bitácora:** `docs/api/README.md` recibió la entrada de revisión 2026-12-24 (`textoCorto`) y la viñeta de totales correspondiente; las entradas anteriores de hoy (`12-35-25` y `15-18-17`) se conservan intactas.
