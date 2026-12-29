---
titulo: "Documentación de endpoints - Campañas: marca /{perfil} en contenido.boton.enlace del texto libre (T9)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-24"
completado: "2026-12-24"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-24 15:18:17 - Campañas: marca `/{perfil}` en `contenido.boton.enlace`

**Generado:** 2026-12-24 15:18:17
**Total de endpoints documentados:** 103 (red social: 67 · panel de administración: 36) — **0 endpoints nuevos, 0 eliminados**
**Endpoints con cambio de contrato (aditivo, campo `contenido.boton.enlace`):** 3 (`admin-campanas` sigue en 11)
- `POST /api/v1/admin/campanas/:campana/vista-previa` (`docs/api/admin-campanas.md`)
- `POST /api/v1/admin/campanas/:campana/prueba` (`docs/api/admin-campanas.md`)
- `POST /api/v1/admin/campanas/:campana/envios` (`docs/api/admin-campanas.md`)

**Documentos actualizados in place:** `docs/api/admin-campanas.md`, `docs/api/README.md`. Sin cambios en los demás dominios. `docs/api/inventario-endpoints.json` **no se tocó** (propiedad del agente `sincronizador`; ya estaba actualizado con el delta de notas).

**Archivos de rutas explorados:** `admin/routes/campanas.js` (162 líneas; sin cambios en este delta: las 3 rutas POST que aceptan `contenido` montan `validarContenido` tras `validarCampos` en `:91-99`, `:102-110` y `:113-128`), `admin/routes/index.js` (montaje `/campanas` en `:148`, sin cambios).

**Controladores, helpers, modelos, middlewares y errores leídos:** `admin/helpers/contenido-campana.js` (164 líneas, completo; fuente del delta), `admin/campanas/mensaje-libre.js` (162 líneas, completo; uso de `enlacePara`), `admin/models/EnvioCampana.js` (comentario del `ContenidoSchema` en `:150-163`, comentario de `boton.enlace` actualizado en `:157`, campo `contenido` inmutable en `:259-263`), `admin/controllers/campanas.js` (fragmentos `:325-429` para la vista previa de correo y `:59-99` para `resumenEnvio`; sin cambios de líneas en este delta), `admin/campanas/cuentas-activas.js` (`URL` de perfil validada con `REGEX_URL_PERFIL`), `middlewares/validar-texto.js` (completo; `crearValidadorTexto` en `:44-104`, detalle neutro en `:96-99`), `errors/error-classes.js` y `middlewares/error-handler.js` (sin cambios: no hay clases de error nuevas).

**Pruebas y evidencia leídas:** `engineering/working/code-reviews/2026-12-24-code-review-enlace-perfil-campanas.md` (290 líneas, completo), `engineering/working/qa/2026-12-24-qa-enlace-perfil-campanas-r2.md` (211 líneas; secciones 1-140), `engineering/working/postman-sync/2026-12-24_delta-para-agente-api-enlace-perfil.md`, spec `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` §13.2 (viñeta «Perfil de cada quien», línea 301), `AGENTS.md` → «Texto libre en campañas (T9)». No se levantó el servidor; los comportamientos citados están verificados por lectura de código y por los tests de QA r2 (suite verde: 1218 tests, 1217 pass, 1 `todo` preexistente).

**Origen de la corrida:** delta del sincronizador (brief `engineering/working/postman-sync/2026-12-24_delta-para-agente-api-enlace-perfil.md`); code review `2026-12-24-code-review-enlace-perfil-campanas.md` (PR2: `docs/api/admin-campanas.md` sin la marca y con anclas de línea movidas); QA r2 `2026-12-24-qa-enlace-perfil-campanas-r2.md`. Rama `desarrollo`, HEAD `d762f3f`; commits del feature: `3eb5835` (feat: botón «Perfil de cada quien» con `/{perfil}`), `b22c966` (tests QA r2) y `d762f3f` (docs: regla en `AGENTS.md` y code review). Base de comparación: la documentación completa previa (corrida `2026-12-24_12-35-25_documentacion-endpoints.md`, HEAD `fcc416d`).

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB/App Platform: no se levantó el servidor; los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (contrastados con tests unitarios y de integración de QA r2, no con un servidor en ejecución).
- Valores reales de `FRONTEND_URL` en cada entorno (necesario para aceptar la URL completa `https://<FRONTEND>/{perfil}`) y entrega real de correo/push → **[REQUIERE VERIFICACIÓN MANUAL]**.

### Formato global de errores (RFC 9457)

Sin cambios en esta corrida (`middlewares/error-handler.js` y clases de `errors/error-classes.js` sin tocar; no hay clases ni códigos nuevos). Todos los errores siguen RFC 9457 (`type`, `title`, `status`, `detail`, `instance`, `code`, `trace_id`, `errors[]`). El único código nuevo en el contrato de `contenido.boton.enlace` es el ya existente `ENLACE_NO_PERMITIDO` dentro de `422 VALIDATION_FAILED`, ahora también emitido por llaves codificadas `%7B`/`%7D` fuera de la marca exacta:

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
      "field": "contenido.boton.enlace",
      "code": "ENLACE_NO_PERMITIDO",
      "message": "El enlace debe ser una página de TlaxApp (por ejemplo /inicio)."
    }
  ]
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

#### Rate limiting

Sin cambios (31 limiters en `middlewares/rate-limiter.js`, 9 en `admin/middlewares/rate-limiter.js`, 2 en `routes/earlyaccess.js`). `POST /:campana/vista-previa` sigue en `adminCampanasLecturaLimiter` (15 min/300, `ADMIN_CAMPANAS_BLOCKED`); `POST /:campana/prueba` y `POST /:campana/envios` siguen en `adminCampanasEscrituraLimiter` (15 min/30, `ADMIN_CAMPANAS_BLOCKED`).

---

## Resumen de cambios documentados (delta)

### `docs/api/admin-campanas.md`

1. **Encabezado `Corrida`**: se separa la corrida 2026-12-24 en (a) delta principal `12-35-25` y (b) delta `/{perfil}` `15-18-17` (HEAD `d762f3f`, commits `3eb5835`/`b22c966`/`d762f3f`), y se aclara a qué HEAD está re-baselizado cada grupo de citas.
2. **Modelo de dominio — «Texto libre (T9)»**: `boton.enlace` admite la marca exacta `"/{perfil}"`; nueva viñeta **Marca `"/{perfil}"` en `contenido.boton.enlace` (2026-12-24)** con comportamiento por canal, almacenamiento canónico, resolución en vista previa/prueba y rechazo `422 ENLACE_NO_PERMITIDO` de variantes combinadas y llaves codificadas.
3. **Códigos dentro de `422 VALIDATION_FAILED`**: `ENLACE_NO_PERMITIDO` amplía su descripción (llaves codificadas fuera de la marca) y se re-baselizan todas las citas de `admin/helpers/contenido-campana.js`.
4. **`POST /:campana/vista-previa`**: validación de `contenido` (marca exacta, `REGEX_PERFIL`, `REGEX_LLAVE_CODIFICADA`, ejemplos rechazados, trade-off aceptado), tabla de parámetros, fila 422, ejemplo de request actualizado a `"/{perfil}"` con nota, y nota para el frontend.
5. **`POST /:campana/prueba` y `POST /:campana/envios`**: fila del parámetro `contenido`, filas 422 y notas de frontend (resolución por destinatario de la cuenta de prueba; en el envío, el worker resuelve por destinatario y «Reintentar fallidos» reutiliza el `contenido` guardado).
6. **Re-baseline de citas**: `admin/helpers/contenido-campana.js` y `admin/campanas/mensaje-libre.js` (tabla abajo). Sin cambios de forma en `GET /`, `GET /:campana/estado`, `GET /:campana/vista-previa`, `GET /:campana/envios`, `GET /:campana/envios/:id`, `POST .../cancelar`, `POST .../reintentar-fallidos`, `POST .../inciertos`.

### `docs/api/README.md`

- Nueva entrada en la bitácora de revisiones: **Revisión 2026-12-24 (marca `/{perfil}` en `contenido.boton.enlace` del texto libre de campañas — delta del sincronizador)**.
- Nueva viñeta en «Totales → Corrida 2026-12-24 (delta `/{perfil}`)».
- Sin cambios en el índice (conteo 11 en `admin-campanas.md`, total 103) ni en las tablas de endpoints.

---

## Contrato documentado: marca `"/{perfil}"` en `contenido.boton.enlace`

Trazado a `admin/helpers/contenido-campana.js` (164 líneas):

| Elemento | Ubicación | Comportamiento |
|---|---|---|
| `ENLACE_PERFIL` | `:29` | Constante `'/{perfil}'` (marca canónica que se guarda y se devuelve) |
| `REGEX_PERFIL` | `:30` | `/^\/(?:\{|%7B)perfil(?:\}|%7D)$/i` — solo la marca exacta (acepta llave literal o codificada, sin distinguir mayúsculas) |
| `REGEX_LLAVE_CODIFICADA` | `:32` | `/%(?:25)*7[BD]/i` — cualquier `%7B`/`%7D`, con uno o más `%25` delante (codificación simple, doble, triple…) |
| `rutaInterna` | `:56-70` | Normaliza el enlace: si no empieza por `/`, exige URL del mismo origen que `FRONTEND_URL` sin credenciales (`:58-65`); `REGEX_PERFIL` → `ENLACE_PERFIL` (`:67`); `REGEX_LLAVE_CODIFICADA` → `null` (`:68`); si no, tope 200 + `REGEX_ENLACE` (`:26,69`) |
| `enlacePara` | `:73-77` | Enlace guardado → ruta real para un destinatario: si no es `ENLACE_PERFIL`, devuelve el enlace tal cual (`:74`); si es la marca, exige `destinatario.url` (`:75`, lanza `El destinatario no tiene url` si falta) y devuelve `/${destinatario.url}` (`:76`) |
| `CADENAS_BOTON` | `:89-93` | `check('contenido.boton.enlace').trim().custom((valor) => rutaInterna(valor) !== null)` (`:91`) con `withMessage({ code: 'ENLACE_NO_PERMITIDO', message: 'El enlace debe ser una página de TlaxApp (por ejemplo /inicio).' })` (`:92`) |
| `validarContenido` | `:127-164` | Normaliza tras `reunirErrores` (`:156-160`): `if (conBoton) req.body.contenido.boton.enlace = rutaInterna(req.body.contenido.boton.enlace)` (`:158`) — la marca queda canónica en el body antes de llegar al controlador |

Resolución por canal (`admin/campanas/mensaje-libre.js`): importación de `enlacePara` en `:15`; `armarAviso` en `:40-52` usa `const enlace = boton ? enlacePara(boton.enlace, destinatario) : ENLACE_POR_DEFECTO;` (`:42`; `ENLACE_POR_DEFECTO = '/notificaciones'`, `:21`), y ese `enlace` va al campo `enlace` de la notificación y a `push.url` (`:48-50`); `armarCorreo` en `:54-64` pasa `boton: boton && { texto: boton.texto, enlace: enlacePara(boton.enlace, destinatario) }` (`:61`). `contenidoDe(envio)` (`:35-38`) lee el `contenido` guardado/inmutable del `EnvioCampana`; el worker y «Reintentar fallidos» usan esa misma vía.

Matriz de aceptación/rechazo (QA r2, `test/enlace-perfil-campanas.test.js` e integración homóloga):

| Entrada en `boton.enlace` | Resultado |
|---|---|
| `/{perfil}`, `/{PERFIL}`, `/%7Bperfil%7D`, `/%7bPERFIL%7d`, `https://<FRONTEND>/{perfil}`, `https://<FRONTEND>/%7Bperfil%7D`, `https://<FRONTEND>:443/{perfil}`, `https://<FRONTEND>/a/../{perfil}` | se normaliza a `/{perfil}` (`ENLACE_PERFIL`) |
| `/{perfil}/x`, `/{perfil}?a=1`, `/{perfil}#x`, `//{perfil}`, `/x/{perfil}`, `/@evil/{perfil}`, `/{perfil}%20`, `/{perfil}%2F` | `422 VALIDATION_FAILED` · `field: 'contenido.boton.enlace'` · `code: 'ENLACE_NO_PERMITIDO'` (`rutaInterna` → `null`, no es `REGEX_PERFIL` ni cumple `REGEX_ENLACE` con la llave literal) |
| `/%7Bperfil%7D/x`, `/%257Bperfil%257D`, `/%25257Bperfil%25257D`, `/%7Burl%7D`, `/%7B`, `/%7D`, `/inicio?q=%7B` | `422 VALIDATION_FAILED` · `ENLACE_NO_PERMITIDO` (`REGEX_LLAVE_CODIFICADA`, `:32,68`; la query con llave codificada es el trade-off conservador aceptado en QA r2) |
| `https://<FRONTEND>/{perfil}/x`, `https://evil.example/{perfil}`, `http://<FRONTEND>/{perfil}` | `422 ENLACE_NO_PERMITIDO` |
| `/inicio`, `/inicio?orden=recientes`, `/buscar?q=caf%C3%A9%20rico`, `/%C3%A9`, `/descuento?p=50%25` | se conservan como ruta normalizada |
| `/%EF%BD%9Bperfil%EF%BD%9D` (llaves full-width codificadas) | se conserva como ruta normal normalizada (no se sustituye por la marca) |

---

## [POST] /api/v1/admin/campanas/:campana/vista-previa — delta

**Descripción (sin cambio):** la vista previa con los datos en el body; obligatoria en acciones con `textoLibre`. Novedad: si `contenido.boton.enlace` es `"/{perfil}"`, la vista previa la resuelve para el destinatario del ejemplo.
**Archivo de ruta:** `admin/routes/campanas.js:91-99` (sin cambios)
**Controlador:** `admin/controllers/campanas.js` — `vistaPreviaConTexto` (`:417-423`) → `responderVistaPrevia` (`:371-405`); valida `contenido` con `validarContenido` (`admin/helpers/contenido-campana.js:127-164`) montado tras `validarCampos`

### Autenticación y permisos
- Requiere token: Sí (cookie `adminAccessToken`, sesión completa del panel)
- Middleware de auth y orden: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` → `validarAccion(body)` → `validarExcluidos` → `forzar` booleano → `buzon` texto|null → `validarCampos` → `validarContenido` → controlador (`admin/routes/campanas.js:63,91-99`; `test/admin-campanas-texto-libre-cableado.test.js`)
- Roles permitidos: `SUPERADMIN` vía `'*'`; `campanas:leer` en la cuenta.

### Parámetros de entrada (delta)
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `contenido.boton.enlace` | string | Sí si se envía `boton.texto` (botón = los dos campos o ninguno) | `trim`; `rutaInterna(valor) !== null` (`admin/helpers/contenido-campana.js:56-70,91`): ruta interna `^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$` máx. 200 (`:26,69`), URL del mismo origen que `FRONTEND_URL` sin credenciales (`:58-65`), o **la marca exacta `"/{perfil}"`** (`REGEX_PERFIL`, `:30,67`; también `/%7Bperfil%7D` y URL completa `https://<FRONTEND>/{perfil}` → se guarda como `'/{perfil}'`). Cualquier llave codificada (`%7B`/`%7D`, una o más veces de `%25`) fuera de la marca exacta → rechazo (`:32,68`). Si falla: `422 VALIDATION_FAILED` · `errors[].field: 'contenido.boton.enlace'` · `code: 'ENLACE_NO_PERMITIDO'` (`:91-92`) |

Resto de campos (`asunto`, `titulo`, `mensaje`, `boton.texto`) sin cambio.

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
    "boton": { "texto": "Ver mi perfil", "enlace": "/{perfil}" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200** (sin cambios de forma)
- Cuerpo de la respuesta: igual que antes (`accion`, `ahora`, `permitido`, `motivo`, `total`, `maxDestinatarios`, `resumen`, `ejemplos`, `columnas`, `destinatarios`, `problemas`, `correo` si aplica). Con `"/{perfil}"`, el botón del correo del ejemplo (`data.correo.ejemplos[0].html`) sale con el enlace al perfil del destinatario del ejemplo (`data.correo.ejemplos[0].url` = `url-b` en el ejemplo documentado; el controlador elige la primera `muestra` elegible para correo o, si ninguna, el primer destinatario, `admin/controllers/campanas.js:345-349`), y el aviso in-app/push de `data.ejemplos` usa el enlace resuelto de `destinatarios[0]` (`admin/campanas/mensaje-libre.js:105-114`). `data.ejemplos` de texto no muestra la URL. La vista previa **no** devuelve `contenido`. [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles (delta)
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" + `errors[]` con `field: 'contenido.boton.enlace'`, `code: 'ENLACE_NO_PERMITIDO'`, `message: "El enlace debe ser una página de TlaxApp (por ejemplo /inicio)."` — se emite ahora también para variantes combinadas de `/{perfil}` y para llaves codificadas `%7B`/`%7D` fuera de la marca exacta | `admin/helpers/contenido-campana.js:56-70,91-92`; agregado en `validarContenido` `:127-164`; `middlewares/validar-texto.js:88-99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" (`errors[0].code: CAMPANA_TEXTO_REQUERIDO`, `field: 'contenido'`) | `admin/helpers/contenido-campana.js:115` (antes `:98`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción tiene un texto fijo: no admite contenido" (`CAMPANA_TEXTO_NO_PERMITIDO`) | `admin/helpers/contenido-campana.js:111` (antes `:93-95`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `invalid` ("contenido debe ser un objeto" / "El botón debe ser un objeto" / "Debe ser texto") | `admin/helpers/contenido-campana.js:127-164` (antes `:110-147`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `TEXTO_UNA_LINEA` ("El asunto/título/texto del botón debe ir en una sola línea.") | `admin/helpers/contenido-campana.js:83` (antes `:62-67`) |

Resto de errores (404, 401, 403, 429) sin cambios.

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`; cookie `adminAccessToken` (`credentials: 'include'`, `sameSite: none`, `path: /api/v1/admin`).
- Enviar `boton.enlace: "/{perfil}"` para que cada destinatario reciba el enlace a su propio perfil en correo/in-app/push. La marca se guarda y se devuelve tal cual en `contenido` (en la prueba y el envío; la vista previa no devuelve `contenido`); no la sustituyas en el panel por la URL de un usuario.
- La vista previa resuelve la marca para el destinatario del ejemplo: para el aviso/push de `data.ejemplos` (solo texto) y el HTML de `data.correo.ejemplos[0]` (con `url` del destinatario usado).
- Decide por `errors[].field`/`errors[].code`: `ENLACE_NO_PERMITIDO` cubre tanto un enlace que no es ruta interna/URL del mismo origen como las variantes combinadas de la marca (`/{perfil}/x`, `/{perfil}?a=1`) y cualquier `%7B`/`%7D` fuera de la marca exacta — incluida la query de un enlace normal (`/inicio?q=%7B`), trade-off aceptado en QA r2.

---

## [POST] /api/v1/admin/campanas/:campana/prueba — delta

**Descripción (sin cambio):** envía el aviso real a una sola cuenta activa y registra el envío con `prueba: true`. Novedad: si `contenido.boton.enlace` es `"/{perfil}"`, se resuelve al perfil de la cuenta indicada en `url` en los tres canales.
**Archivo de ruta:** `admin/routes/campanas.js:102-110` (sin cambios)
**Controlador:** `admin/controllers/campanas.js` — `prueba` (`:426-549`); `contenidoDeAccion` en `:435`; `validarContenido` en la cadena.

### Autenticación y permisos
- Requiere token: Sí (sesión del panel)
- Middleware de auth y orden: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:enviar')` → `adminCampanasEscrituraLimiter` → `permisoDePrueba` → validaciones → `validarCampos` → `validarContenido` → controlador (`admin/routes/campanas.js:66,102-110`)
- Roles permitidos: `SUPERADMIN` vía `'*'`; si la acción es obligatoria, además `campanas:correo_obligatorio` (`permisoDePrueba`, `admin/controllers/campanas.js:885-889`).

### Parámetros de entrada (delta)
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `contenido.boton.enlace` | string | Sí si se envía `boton.texto` | Igual que en `POST /:campana/vista-previa`: `rutaInterna` (`admin/helpers/contenido-campana.js:56-70,91`), marca exacta `"/{perfil}"` o `/%7Bperfil%7D` → `ENLACE_PERFIL` (`:29-30,67`), llave codificada fuera de la marca o variante combinada → `422 ENLACE_NO_PERMITIDO` (`:91-92`) |

### Ejemplo de request
Sin cambio en la forma; `admin-campanas.md` conserva el ejemplo con `"/notificaciones"`. Equivalente con la marca:
```json
{
  "accion": "todos",
  "url": "nombre-url-del-usuario",
  "buzon": "info",
  "contenido": {
    "asunto": "Prueba de mensaje",
    "titulo": "Hola",
    "mensaje": "Un mensaje de prueba.",
    "boton": { "texto": "Ver mi perfil", "enlace": "/{perfil}" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **201** (sin cambios de forma)
- Cuerpo: sin cambios. `data.contenido.boton.enlace` devuelve la marca canónica `"/{perfil}"` (no la URL resuelta: `resumenEnvio` devuelve el `contenido` guardado, `admin/controllers/campanas.js:59-99`; la marca se sustituye solo en el objeto de aviso/correo armado para cada destinatario, `admin/campanas/mensaje-libre.js:40-64`). El destinatario recibe `enlace`/`push.url`/botón del correo = `/<url>` (`enlacePara`, `admin/helpers/contenido-campana.js:73-77`). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles (delta)
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | Errores de `contenido` (`field: 'contenido.boton.enlace'`), `code: 'ENLACE_NO_PERMITIDO'` — también por variantes combinadas de `/{perfil}` y llaves codificadas `%7B`/`%7D` fuera de la marca exacta | `admin/helpers/contenido-campana.js:56-70,91-92` (emitido en `:127-164`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" / "Esta acción tiene un texto fijo: no admite contenido" (`CAMPANA_TEXTO_REQUERIDO` / `CAMPANA_TEXTO_NO_PERMITIDO`) | `admin/helpers/contenido-campana.js:108-117` vía `admin/controllers/campanas.js:435` (antes `:91-100`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `invalid` | `admin/helpers/contenido-campana.js:127-164` (antes `:110-147`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `TEXTO_UNA_LINEA` | `admin/helpers/contenido-campana.js:83` (antes `:62-67`) |

Resto de errores (404, 409, 422 de `CAMPANA_TEXTOS_INVALIDOS`, 401/403, 429) sin cambios. `CAMPANA_TEXTOS_INVALIDOS` puede seguir saliendo si `armarAviso`/`armarCorreo` lanza (p. ej. destinatario sin `url` en `enlacePara`, `admin/helpers/contenido-campana.js:75`), aunque la ruta ya valida `url` con `REGEX_URL_PERFIL` (`admin/routes/campanas.js:106`) y la definición filtra con `tieneUrlValida`.

### Notas para el Frontend
- Con `boton.enlace: "/{perfil}"`, la prueba resuelve el enlace al perfil de la cuenta indicada en `url` en in-app, push y correo; `data.contenido` devuelve la marca canónica, no la URL resuelta.
- Resto de notas sin cambios (consume cuota, `data.estado` manda sobre el status, etc.).

---

## [POST] /api/v1/admin/campanas/:campana/envios — delta

**Descripción (sin cambio):** crea un envío (202) y el worker lo procesa en segundo plano. Novedad: si `contenido.boton.enlace` es `"/{perfil}"`, el envío guarda la marca canónica y el worker la resuelve por destinatario al armar cada canal; «Reintentar fallidos» reutiliza el `contenido` guardado (sin body).
**Archivo de ruta:** `admin/routes/campanas.js:113-128` (sin cambios)
**Controlador:** `admin/controllers/campanas.js` — `crearEnvio` (`:552-650`)

### Autenticación y permisos
- Requiere token: Sí (sesión del panel)
- Middleware de auth y orden: `verificarSesionAdmin` → `permisoDeAccion(verificarPermisoAdmin)` → `adminCampanasEscrituraLimiter` → validaciones → `validarCampos` → `validarContenido` → `crearEnvio` (`admin/routes/campanas.js:113-128`)
- Roles permitidos: según `DefinicionAccion.permiso` (`campanas:enviar` | `campanas:otorgar` | `campanas:correo_obligatorio`; `campanas:enviar` si la acción no existe; resuelto en `admin/controllers/campanas.js:876-879`). `SUPERADMIN` vía `'*'`.

### Parámetros de entrada (delta)
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `contenido.boton.enlace` | string | Sí si se envía `boton.texto` | Igual que en `POST /:campana/vista-previa`: `rutaInterna` (`admin/helpers/contenido-campana.js:56-70,91`), marca exacta `"/{perfil}"` → `ENLACE_PERFIL` canónico (`:29-30,67`), variantes combinadas o llaves codificadas `%7B`/`%7D` fuera de la marca exacta → `422 ENLACE_NO_PERMITIDO` (`:91-92`). `validarContenido` se normaliza también aquí; el `contenido` queda **inmutable** en `EnvioCampana.contenido` (`admin/models/EnvioCampana.js:148-163,257-263`; comentario del campo `boton.enlace` actualizado en `:157`: «Ruta interna de TlaxApp, ya normalizada, o la marca `/{perfil}`») |

### Ejemplo de request
Sin cambio en la forma; el ejemplo de `admin-campanas.md` conserva `"enlace": "/inicio"`. Equivalente con la marca:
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
    "boton": { "texto": "Ver mi perfil", "enlace": "/{perfil}" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **202** (sin cambios de forma)
- Cuerpo: sin cambios. `data.contenido.boton.enlace` devuelve la marca canónica `"/{perfil}"`; el worker resuelve `/<url>` por destinatario en el aviso in-app (`enlace`), el push (`push.url`) y el botón del correo (`admin/campanas/mensaje-libre.js:42,61`; `enlacePara`, `admin/helpers/contenido-campana.js:73-77`). Sin botón, el aviso/push abren `/notificaciones`. Es la misma vía en vista previa, prueba, envío, worker y «Reintentar fallidos» (los tres últimos leen el `contenido` guardado). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Códigos de error posibles (delta)
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | Errores de campos de `contenido` (`field: 'contenido.boton.enlace'`), `code: 'ENLACE_NO_PERMITIDO'` — también por variantes combinadas de `/{perfil}` y llaves codificadas `%7B`/`%7D` fuera de la marca exacta | `admin/helpers/contenido-campana.js:56-70,91-92` (emitido en `:127-164`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" / "Esta acción tiene un texto fijo: no admite contenido" | `admin/helpers/contenido-campana.js:108-117` (antes `:91-100`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | `invalid` / `TEXTO_UNA_LINEA` | `admin/helpers/contenido-campana.js:127-164` / `:83` (antes `:110-147` / `:62-67`) |

Resto de errores (404, 409 de envío/buzón/obligatorio/fecha/ya enviada, 422 de confirmación/destinatarios/textos, 403, 401, 429) sin cambios.

### Notas para el Frontend
- El envío guarda `contenido` con la marca `"/{perfil}"` (inmutable); el worker la resuelve por destinatario en los tres canales y «Reintentar fallidos» reutiliza ese contenido guardado (no acepta body, no re-envía `contenido`). El panel debe mostrar y devolver la marca, no la URL de un usuario.
- Con botón, el aviso in-app y el push usan el enlace del botón (resuelto); sin botón, `/notificaciones`.
- Resto de notas sin cambios (confirmación = `total` de la vista previa, polling, etc.).

---

## Endpoints sin cambios de forma

- `GET /api/v1/admin/campanas`: `textoLibre.campos` no cambia (cita `infoTextoLibre` re-baselizada a `admin/helpers/contenido-campana.js:44-46`).
- `GET /api/v1/admin/campanas/:campana/estado`: sin cambios (`repetible`, `textoLibre`, `correo.buzones[]` siguen igual).
- `GET /api/v1/admin/campanas/:campana/vista-previa`: sin cambios (sigue devolviendo `422 CAMPANA_TEXTO_REQUERIDO` en acciones `textoLibre`; cita de `contenidoDeAccion` re-baselizada a `:108-117`, throw en `:115`).
- `GET /api/v1/admin/campanas/:campana/envios`, `GET /:campana/envios/:id`, `POST .../cancelar`, `POST .../reintentar-fallidos`, `POST .../inciertos`: sin cambios. En `reintentar-fallidos`, el worker reutiliza el `contenido` guardado (con la marca) y resuelve por destinatario, comportamiento ya cubierto en `admin-campanas.md` con la nota nueva del envío.

---

## Re-baseline de citas de línea

### `admin/helpers/contenido-campana.js` (HEAD `d762f3f`, 164 líneas)

| Elemento | Cita anterior | Cita nueva |
|---|---|---|
| `LIMITES_CONTENIDO` | `:16-23` | `:16-23` (sin cambio) |
| `ENLACE_PERFIL` | — (nuevo) | `:29` |
| `REGEX_PERFIL` | — (nuevo) | `:30` |
| `REGEX_LLAVE_CODIFICADA` | — (nuevo) | `:32` |
| `REGEX_SALTO` | `:27` | `:33` |
| `infoTextoLibre` | `:38-40` | `:44-46` |
| `rutaInterna` | `:48-60` | `:56-70` (match de la marca `:67`, rechazo de llave codificada `:68`) |
| `enlacePara` | — (nuevo) | `:73-77` |
| `cadenaDeTexto` | `:62-67` (bloque del mensaje) | `:79-84` (`TEXTO_UNA_LINEA` en `:83`) |
| `CADENAS_BOTON` / check de `boton.enlace` | `:72-76` (`ENLACE_NO_PERMITIDO`) | `:89-93` (`:91-92`) |
| `reunirErrores` | `:78,138-143` | `:95,156-160` |
| `contenidoDeAccion` | `:91-100` | `:108-117` (`CAMPANA_TEXTO_NO_PERMITIDO` en `:111`; `CAMPANA_TEXTO_REQUERIDO` en `:115`) |
| `validarContenido` | `:110-147` | `:127-164` |

Nota: el brief del sincronizador citaba `rutaInterna` como `:56-71`; en el archivo real la función termina en la línea 70 (`:56-70`), la línea 71 está en blanco y `enlacePara` empieza en `:73` (JSDoc en `:72`). Se documentó la línea real.

### `admin/campanas/mensaje-libre.js` (HEAD `d762f3f`, 162 líneas)

| Elemento | Cita anterior | Cita nueva |
|---|---|---|
| Import de `enlacePara` | — (nuevo) | `:15` |
| `ENLACE_POR_DEFECTO` | — | `:21` |
| `armarAviso` (uso de `enlacePara`) | — | `:40-52` (uso en `:42`) |
| `armarCorreo` (uso de `enlacePara`) | — | `:54-64` (uso en `:61`) |
| `filtroDeEntorno` | `:65-68` | `:67-69` |
| export default (`mensaje_libre`) | `:145-160` | `:147-162` |

### Otros archivos citados en `admin-campanas.md`

- `admin/controllers/campanas.js`, `admin/routes/campanas.js`, `admin/models/EnvioCampana.js` (salvo el comentario de `:157`), `errors/error-classes.js`, `admin/campanas/index.js`, `admin/middlewares/rate-limiter.js`, `middlewares/validar-texto.js`: **sin desplazamiento** en este delta (el cambio de código tocó solo `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js` y el comentario de `admin/models/EnvioCampana.js:158`).

---

## Notas para el Frontend (resumen del delta)

- Encabezados: `Content-Type: application/json` y cookie `adminAccessToken` (`credentials: 'include'`, `sameSite: none`, `path: /api/v1/admin`); `Origin` del panel (CSRF).
- Aplica solo a las tres rutas POST que aceptan `contenido` de acciones con `textoLibre` (`mensaje_libre/fundadores` y `mensaje_libre/todos`): `POST /:campana/vista-previa` (lectura), `POST /:campana/prueba` y `POST /:campana/envios` (escritura).
- `boton.enlace: "/{perfil}"` (o `/%7Bperfil%7D` / URL completa del mismo origen con la marca) se guarda y devuelve como `"/{perfil}"`; cada destinatario recibe `/<url>` de su perfil en correo, in-app y push. No combinable con otra ruta ni parámetros; `%7B`/`%7D` fuera de la marca exacta (incluso en query) → `422 VALIDATION_FAILED`, `errors[].field: 'contenido.boton.enlace'`, `errors[].code: 'ENLACE_NO_PERMITIDO'`.
- Sin cambios de forma en respuestas; sin efectos secundarios nuevos (los efectos de prueba/envío son los ya documentados).
- Spec de referencia: `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` §13.2 (viñeta «Perfil de cada quien»).

---

## Verificación

- **Leído completo:** `admin/helpers/contenido-campana.js` (164), `admin/campanas/mensaje-libre.js` (162), `engineering/working/code-reviews/2026-12-24-code-review-enlace-perfil-campanas.md`, `engineering/working/postman-sync/2026-12-24_delta-para-agente-api-enlace-perfil.md`. **Fragmentos:** `admin/controllers/campanas.js:325-429`, `admin/models/EnvioCampana.js` (grep de `ContenidoSchema`/`enlace`), `middlewares/validar-texto.js:20-110`, `engineering/working/qa/2026-12-24-qa-enlace-perfil-campanas-r2.md:1-140`, `docs/api/admin-campanas.md` (completo en las secciones afectadas y grep de todas las citas), `docs/api/README.md` (encabezado, bitácora y totales).
- **Diff verificado:** `git show 3eb5835` (solo `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js` y comentario en `admin/models/EnvioCampana.js:157`; más tests, spec, registros de deploy/QA), `b22c966` (tests y registro QA r2), `d762f3f` (`AGENTS.md` y code review).
- **Citas re-contrastadas una a una** contra los archivos reales tras aplicar el delta (ver tabla de re-baseline). Sin residuos de las citas antiguas en `docs/api/admin-campanas.md` (grep de `:38-40`, `:48-60`, `:62-67`, `:72-76`, `:91-100`, `:98`, `:93-95`, `:110-147`, `:78,138-143`, `:145-160`, `:65-68`: 0 coincidencias).
- **Sin cambios en otros dominios** (`auth.md`, `usuarios.md`, `notificaciones.md`, etc. no aplican; los cambios son solo del módulo Campañas). `docs/api/inventario-endpoints.json` no se modificó (sigue en 103 entradas / 11 de `admin-campanas`; propiedad del `sincronizador`).
- **Bitácora:** `docs/api/README.md` recibió la entrada de revisión 2026-12-24 (marca `/{perfil}`) y la viñeta de totales correspondiente; la entrada anterior de hoy (`12-35-25`) se conserva intacta.
