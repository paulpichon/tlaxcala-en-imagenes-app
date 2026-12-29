---
titulo: "Documentación de endpoints - Campañas T9/T10 (texto libre, correo, obligatorios, inciertos) y admin-auth/refresh"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-24"
completado: "2026-12-24"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-24 12:35:25 - Campañas T9/T10 Fase 8 y `admin-auth/refresh`

**Generado:** 2026-12-24 12:35:25
**Total de endpoints documentados:** 103 (red social: 67 · panel de administración: 36) — **2 endpoints nuevos** (101 → 103)
**Endpoints nuevos documentados en esta corrida (2):**
- `POST /api/v1/admin/campanas/:campana/vista-previa` (`docs/api/admin-campanas.md`) — T9, 2026-12-23
- `POST /api/v1/admin/campanas/:campana/envios/:id/inciertos` (`docs/api/admin-campanas.md`) — T10.6b, 2026-12-22

**Errores de dominio nuevos documentados (4 clases):**
- `409 CAMPANA_BUZON_OCUPADO` (`CampanaBuzonOcupadoError`, `errors/error-classes.js:136-140`)
- `409 CAMPANA_CUOTA_AGOTADA` (`CampanaCuotaAgotadaError`, `errors/error-classes.js:143-147`)
- `409 CAMPANA_OBLIGATORIO_ACTIVO` (`CampanaObligatorioActivoError`, `errors/error-classes.js:150-154`)
- `422 CAMPANA_DEMASIADOS_DESTINATARIOS` (`CampanaDemasiadosDestinatariosError`, `errors/error-classes.js:199-203`)

**Archivos de rutas explorados:** `admin/routes/campanas.js` (162 líneas, completo; 11 rutas en `:71,74,77-87,91-99,102-110,113-128,131-137,140,143,146,150-157`; `test/admin-campanas-rutas.test.js:22-37` cuenta las 11), `admin/routes/index.js` (150 líneas, completo; montaje `/campanas` en `:148`, auth en `:52-107`), `models/server.js` (montaje admin `:149`, worker de campañas `:74-79`, sin cambios), `routes/*.js` de la red social sin cambios en esta corrida.

**Controladores, helpers, middlewares, errores y modelos leídos:** `admin/controllers/campanas.js` (895 líneas, completo; `vistaPreviaConTexto :417-423`, `responderVistaPrevia :371-405`, `vistaPreviaCorreo :330-368`, `prueba :426-549`, `crearEnvio :552-650`, `detalle/armarDetalle :680-718`, `resolverInciertos :725-798`, `cancelar :802-824`, `reintentarFallidos :828-869`, `permisoDeAccion :876-879`, `permisoDePrueba :885-889`), `admin/models/EnvioCampana.js` (346 líneas, completo), `admin/campanas/index.js` (284 líneas, completo; registro en `:279-284`), `admin/campanas/mensaje-libre.js` (160 líneas, completo), `admin/campanas/desarrollo.js` (111 líneas, completo), `admin/campanas/cuentas-activas.js` (25 líneas, completo), `admin/helpers/contenido-campana.js` (147 líneas, completo), `admin/helpers/correo-campana.js` (107 líneas, completo), `admin/helpers/cuota-correo.js` (179 líneas, completo), `admin/helpers/estimacion-correo.js` (83 líneas, completo), `admin/helpers/prioridad-obligatorio.js` (76 líneas, completo), `admin/helpers/worker-campanas.js` (cabecera y contrato), `admin/helpers/permisos.js` (86 líneas, completo; `campanas:correo_obligatorio :41-43`), `admin/controllers/auth.js` (351 líneas, completo; `refreshAdmin :192-265`, `getMeAdmin :284-296`), `admin/helpers/tokens.js` (62 líneas, completo; `OPCIONES_VERIFY_ADMIN :17-18`), `admin/middlewares/verificar-sesion.js` (121 líneas, completo), `admin/middlewares/verificar-permiso.js`, `admin/middlewares/rate-limiter.js` (199 líneas, completo), `admin/controllers/totp.js` (222 líneas, completo), `errors/error-classes.js` (241 líneas, completo), `errors/index.js` (29 líneas, completo), `middlewares/error-handler.js` (128 líneas, completo), `middlewares/validar-campos.js` (35 líneas, completo), `middlewares/validar-texto.js` (110 líneas, completo), `helpers/responder.js`.

**Pruebas y evidencia leídas:** `test/contenido-campana.test.js` (483 líneas, completo), `test/admin-campanas-rutas.test.js`, `test/admin-campanas-texto-libre-cableado.test.js`, `test/admin-campanas-registro.test.js` (253 líneas, completo), `test/integration/campana-mensaje-libre.test.js` (parcial: cabecera, audiencias y ejemplos), `test/integration/campanas-correo.test.js` (parcial: `:880-1066`, vista previa con correo, detalle con `correo`, `/inciertos`), `test/integration/campanas-obligatorio.test.js` (parcial: `:150-229`, permiso obligatorio, confirmación, pausa/reanudación), `test/integration/admin-campanas.test.js` (grep de códigos). No se levantó el servidor.

**Origen de la corrida:** delta del sincronizador (`engineering/working/postman-sync/2026-12-24_delta-para-agente-api.md`); code review de referencia `engineering/working/code-reviews/2026-12-24-code-review-texto-libre-campanas.md` (PR1: `docs/api/admin-campanas.md` desactualizado, decía 9 endpoints y registro VACÍO); QA `engineering/working/qa/2026-12-23-qa-texto-libre-campanas.md`; specs `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md` (§1-§13) y `docs/specs/SPECS-FRONTEND-CAMPANAS-PANEL.md` (§4.10), ya actualizadas. Rama `desarrollo`, HEAD `fcc416d` (`feat(campanas): mensaje libre escrito en el panel por correo, in-app y push (T9)`). Commits del contrato desde el snapshot anterior (2026-12-18): `55f722f` (T10.2b obligatorios), `bafc9ca` (T10.3 canal correo en worker), `39698eb` (T10.4 cuota/estimación/vista previa), `aaf8f46` (T10.6b `/inciertos`), `6c108c1`/`2728c14` (P1/P2), `fcc416d` (T9), y fixes de sesión del panel (`8aacbfe` y relacionados: `/refresh` 403 a cuenta desactivada, fallo BD 500, HS256 fijo).

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB/App Platform: no se levantó el servidor; todos los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (algunos campos y aserciones están contrastados con tests de integración, no con un servidor en ejecución).
- Valores reales en App Platform de `CAMPANAS_CORREO_MAX_DIA` (default 100), `FRONTEND_URL`, `LOGO_TLAXAPP_CORREO`, `MAILER_USER_INFO`, `MAILER_USER_LEGAL`, `MAILER_USER_AYUDA_SOPORTE`, `CAMPANAS_DEV_URLS` y `SEND_EMAIL` → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Entrega real de Titan (`550 5.4.6` por cuota, bloqueo de buzón por 1 h, `535` por credenciales) y el comportamiento real del bloqueo `horaDesbloqueo` → **[REQUIERE VERIFICACIÓN MANUAL]** (la lógica de clasificación está en `admin/helpers/correo-campana.js:51-80`, testeada con errores simulados).
- Renderizado del HTML de correo en iframe `sandbox=""` en el panel → **[REQUIERE VERIFICACIÓN MANUAL]**.
- Limiters en memoria por proceso (si hay más de una instancia desplegada, los topes no se comparten) → **[REQUIERE VERIFICACIÓN MANUAL]**.

### Formato global de errores (RFC 9457)

Todos los errores de la API siguen el estándar **RFC 9457 (Problem Details)** (`middlewares/error-handler.js`), con esta estructura (`errors/app-error.js:40-51`):

```json
{
  "type": "about:blank",
  "title": "Authentication Required",
  "status": 401,
  "detail": "No hay sesión del panel en la petición",
  "instance": "/api/v1/admin/campanas/mensaje_libre/envios",
  "code": "UNAUTHORIZED",
  "trace_id": "req_829a8f1b-be1",
  "errors": []
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `type` | string | URI de referencia (actualmente `"about:blank"`) |
| `title` | string | Título legible del error (fijo por clase) |
| `status` | number | Código HTTP |
| `detail` | string | Descripción específica del error (4xx tal cual; 5xx neutro fuera de `NODE_ENV=development`, `middlewares/error-handler.js:36-45`) |
| `instance` | string | Ruta que causó el error (`req.originalUrl`) |
| `code` | string | Código de error machine-readable (en MAYÚSCULAS) |
| `trace_id` | string | ID único de correlación para logging (`req.traceId`) |
| `errors` | array | Detalles de validación (opcional): `[{ field, code, message }]` |
| `envioActivoId` / `envioActivoCampana` | string \| null | Extras de `409 CAMPANA_BUZON_OCUPADO`, `CAMPANA_OBLIGATORIO_ACTIVO` y algunos `CAMPANA_ENVIO_ACTIVO` (`datosEnvioActivo`, `admin/controllers/campanas.js:107-110`) |
| `reanudarAt` | string (ISO) | Extra de `409 CAMPANA_CUOTA_AGOTADA` |
| `usuarioIds` | string[] | Extra de `409 CAMPANA_ESTADO_INVALIDO` en `/inciertos` (los que no están en `incierto`) |
| `total` / `maximo` | number | Extras de `422 CAMPANA_CONFIRMACION_NO_COINCIDE` (`total`), `CAMPANA_DEMASIADOS_DESTINATARIOS` (`total`, `maximo`) |
| `problemas` | array | Extra de `422 CAMPANA_TEXTOS_INVALIDOS`: `[{ url, problemas[] }]` |

#### Clases de error del dominio

Definidas en `errors/error-classes.js` (heredan de `AppError` en `errors/app-error.js`), importadas por `errors/index.js`:

| HTTP | Clase | `code` | `title` | Archivo |
|---|---|---|---|---|
| 400 | `BadRequestError` | `BAD_REQUEST` | `Bad Request` | `errors/error-classes.js:14` |
| 401 | `AuthenticationError` | `UNAUTHORIZED` | `Authentication Required` | `errors/error-classes.js:21` |
| 401 | `InvalidCurrentPasswordError` | `INVALID_CURRENT_PASSWORD` | `Authentication Required` | `errors/error-classes.js:33` |
| 401 | `ExpiredTokenError` | `TOKEN_EXPIRED` | `Authentication Required` | `errors/error-classes.js:47` |
| 401 | `SessionRevokedError` | `SESSION_REVOKED` | `Authentication Required` | `errors/error-classes.js:59` |
| 403 | `ForbiddenError` | `FORBIDDEN` | `Forbidden` | `errors/error-classes.js:66` |
| 403 | `AccountRestrictedError` | `ACCOUNT_RESTRICTED` | `Forbidden` | `errors/error-classes.js:78` |
| 403 | `InsigniaRequiredError` | `INSIGNIA_REQUIRED` | `Forbidden` | `errors/error-classes.js:91-95` |
| 404 | `NotFoundError` | `NOT_FOUND` | `Resource Not Found` | `errors/error-classes.js:98` |
| 409 | `ConflictError` | `CONFLICT` | `Conflict` | `errors/error-classes.js:105` |
| 409 | `InfluencerCodeNotReusableError` | `INFLUENCER_CODE_NOT_REUSABLE` | `Conflict` | `errors/error-classes.js:119` |
| 409 | `CampanaEnvioActivoError` | `CAMPANA_ENVIO_ACTIVO` | `Conflict` | `errors/error-classes.js:129-133` |
| 409 | **`CampanaBuzonOcupadoError` (nuevo)** | **`CAMPANA_BUZON_OCUPADO`** | `Conflict` | `errors/error-classes.js:136-140` |
| 409 | **`CampanaCuotaAgotadaError` (nuevo)** | **`CAMPANA_CUOTA_AGOTADA`** | `Conflict` | `errors/error-classes.js:143-147` |
| 409 | **`CampanaObligatorioActivoError` (nuevo)** | **`CAMPANA_OBLIGATORIO_ACTIVO`** | `Conflict` | `errors/error-classes.js:150-154` |
| 409 | `CampanaFueraDeFechaError` | `CAMPANA_FUERA_DE_FECHA` | `Conflict` | `errors/error-classes.js:157-161` |
| 409 | `CampanaYaEnviadaError` | `CAMPANA_YA_ENVIADA` | `Conflict` | `errors/error-classes.js:164-168` |
| 409 | `CampanaEstadoInvalidoError` | `CAMPANA_ESTADO_INVALIDO` | `Conflict` | `errors/error-classes.js:171-175` |
| 422 | `CampanaConfirmacionError` | `CAMPANA_CONFIRMACION_NO_COINCIDE` | `Validation Failed` | `errors/error-classes.js:178-182` |
| 422 | `CampanaTextosInvalidosError` | `CAMPANA_TEXTOS_INVALIDOS` | `Validation Failed` | `errors/error-classes.js:185-189` |
| 422 | `CampanaSinDestinatariosError` | `CAMPANA_SIN_DESTINATARIOS` | `Validation Failed` | `errors/error-classes.js:192-196` |
| 422 | **`CampanaDemasiadosDestinatariosError` (nuevo)** | **`CAMPANA_DEMASIADOS_DESTINATARIOS`** | `Validation Failed` | `errors/error-classes.js:199-203` |
| 410 | `GoneError` | `GONE` | `Gone` | `errors/error-classes.js:206-210` |
| 422 | `ValidationError` | `VALIDATION_FAILED` | `Validation Failed` | `errors/error-classes.js:213-221` |
| 429 | `RateLimitError` | `RATE_LIMIT_EXCEEDED` | `Rate Limit Exceeded` | `errors/error-classes.js:224-234` |
| 500 | `InternalError` | `INTERNAL_ERROR` | `Internal Server Error` | `errors/error-classes.js:237-241` |

**Códigos dentro de `422 VALIDATION_FAILED` (nuevos o documentados ahora)**: `CAMPANA_ACCION_DESCONOCIDA`, `CAMPANA_SIN_PRUEBA`, `CAMPANA_CONFIRMACION_OBLIGATORIO`, `CAMPANA_BUZON_NO_PERMITIDO`, `CAMPANA_TEXTO_REQUERIDO`, `CAMPANA_TEXTO_NO_PERMITIDO`, `TEXTO_UNA_LINEA`, `ENLACE_NO_PERMITIDO`, `URL_NOT_ALLOWED`, `invalid`, `field` (errores de express-validator/`crearValidadorTexto`).

#### Errores adicionales manejados por el error handler

| Origen | `code` | HTTP | Dónde se captura |
|---|---|---|---|
| Multer (`LIMIT_*`) | `FILE_ERROR` | 400 | `middlewares/error-handler.js:50-65` |
| express-validator (`err.array()`) | `VALIDATION_FAILED` | 422 | `middlewares/error-handler.js:68-84` |
| JSON parse malformado (`entity.parse.failed`) | `INVALID_JSON` | 400 | `middlewares/error-handler.js:87-97` |
| Duplicado Mongo `E11000` | `CONFLICT` (con `errors[0].code: DUPLICATE_KEY`) | 409 | `middlewares/error-handler.js:100-112` |
| Cualquier otro error (incluidos los `next(error)` de `refreshAdmin` con fallo de BD) | `INTERNAL_ERROR` | 500 | `middlewares/error-handler.js:114-125` |

#### Rate limiting

Sin cambios en esta corrida: 31 limiters en `middlewares/rate-limiter.js`, 9 en `admin/middlewares/rate-limiter.js` y 2 en `routes/earlyaccess.js` (mismos topes y códigos). Los endpoints nuevos usan los limiters existentes del módulo Campañas: `POST /:campana/vista-previa` → `adminCampanasLecturaLimiter` (15 min/300, clave `Admin._id`, `ADMIN_CAMPANAS_BLOCKED`; es permiso y limiter de lectura porque no escribe nada); `POST /:campana/envios/:id/inciertos` → `adminCampanasEscrituraLimiter` (15 min/30, clave `Admin._id`, `ADMIN_CAMPANAS_BLOCKED`). `test/admin-campanas-rutas.test.js` valida el cableado (11 rutas: 6 con limiter de lectura y 5 con el de escritura).

---

## [POST] /api/v1/admin/campanas/:campana/vista-previa

**Descripción:** La misma vista previa que `GET /:campana/vista-previa` pero con los datos en el body: el texto libre no cabe en la URL ni debe quedar en logs de URL. Es **obligatoria** en acciones con `textoLibre` (`contenido`); no escribe nada, por lo que lleva permiso y limiter de **lectura**.
**Archivo de ruta:** `admin/routes/campanas.js:91-99`
**Controlador:** `admin/controllers/campanas.js` — `vistaPreviaConTexto` (`:417-423`) → `responderVistaPrevia` (`:371-405`); middleware `validarContenido` (`admin/helpers/contenido-campana.js:110-147`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`, sesión completa del panel).
- Middleware de auth: `verificarSesionAdmin` (`admin/middlewares/verificar-sesion.js:35-64`), luego `verificarPermisoAdmin('campanas:leer')` (`admin/middlewares/verificar-permiso.js:18-29`), luego `adminCampanasLecturaLimiter` (`admin/routes/campanas.js:63,91-99`).
- Roles permitidos: `SUPERADMIN` (comodín `'*'`); `MODERADOR` no tiene `campanas:*` → 403.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `accion` | string | Sí | `isString().matches(/^[a-z0-9_]{1,40}$/)`; debe existir en la campaña (422 `CAMPANA_ACCION_DESCONOCIDA`) |
| body | `excluidos` | string[] | No | `optional().isArray({ max: 200 })`; cada elemento `isString().trim().toLowerCase().matches(/^[a-z0-9-]{1,60}$/)` (`MAX_EXCLUIDOS = 200`); error de elemento con `field` tipo `excluidos[0]` |
| body | `forzar` | boolean | No | `typeof valor === 'boolean'` estricto (`esBooleano`, `admin/routes/campanas.js:26,95`); solo surte efecto con `NODE_ENV=development` en acciones de fecha |
| body | `buzon` | string \| null | No | `optional({ values: 'null' }).isString()` (`:96`); uno de los buzones de la acción; default predeterminado; en acción obligatoria se rechaza; en acción sin correo se rechaza (`422 CAMPANA_BUZON_NO_PERMITIDO`) |
| body | `contenido` | object | Sí en acciones con `textoLibre`; prohibido en texto fijo (`CAMPANA_TEXTO_NO_PERMITIDO`) | `asunto` string 120 1 línea, `titulo` string 80 1 línea, `mensaje` string 1000 multilínea (`\r\n`/`\r`→`\n`), `boton?` `{ texto string 40 1 línea, enlace string 200 ruta interna }` (los dos o ninguno). Texto plano Unicode, topes UTF-16, sin controles/bidi, solo enlaces Google Maps en el texto (`middlewares/validar-texto.js:44-104`); enlace `^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$` o URL del mismo origen que `FRONTEND_URL` normalizada a ruta (`admin/helpers/contenido-campana.js:26,48-60`). `errors[].field` completo (`contenido.asunto`, `contenido.boton.enlace`…), códigos `field`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `ENLACE_NO_PERMITIDO`, `invalid` |

### Ejemplo de request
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
    "boton": { "texto": "Ver «inicio»", "enlace": "/inicio?orden=recientes" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo: idéntico a `GET /:campana/vista-previa` (`accion`, `ahora`, `permitido`, `motivo`, `total`, `maxDestinatarios: 2000`, `resumen`, `ejemplos`, `columnas`, `destinatarios`, `problemas`, y `correo` si la acción tiene canal `correo`). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]:

```json
{
  "success": true,
  "data": {
    "accion": "todos",
    "ahora": "2026-12-24T18:35:25.000Z",
    "permitido": true,
    "motivo": null,
    "total": 2,
    "maxDestinatarios": 2000,
    "resumen": [
      { "clave": "destinatarios", "etiqueta": "Destinatarios", "valor": 2 },
      { "clave": "excluidos", "etiqueta": "Omitidos: excluidos", "valor": 1 },
      { "clave": "push", "etiqueta": "Con push (estimado)", "valor": 1 }
    ],
    "ejemplos": [
      { "etiqueta": "Aviso en la app", "texto": "Hola, comunidad 👋\n\nPrimera línea\nsegunda <b>línea</b>\n\nOtro párrafo & más" },
      { "etiqueta": "Push", "texto": "Hola, comunidad 👋\nPrimera línea segunda <b>línea</b> Otro párrafo & más" }
    ],
    "columnas": [{ "clave": "push", "etiqueta": "Push" }],
    "destinatarios": [
      { "usuarioId": "65f0…", "url": "url-b", "campos": { "push": true } }
    ],
    "problemas": [],
    "correo": {
      "destinatarios": 1,
      "sinCorreoPorPreferencia": 0,
      "buzon": "info",
      "buzones": ["info"],
      "cuota": [
        { "buzon": "info", "hora": { "usados": 0, "max": 20 }, "dia": { "usados": 0, "max": 100 }, "envioActivoId": null, "envioActivoCampana": null, "bloqueadoHasta": null }
      ],
      "estimacion": { "horas": 1, "dias": 1, "terminaAprox": "2026-12-24T19:35:25.000Z" },
      "ejemplos": [
        { "etiqueta": "Ejemplo", "url": "url-b", "asunto": "Novedades de diciembre", "html": "<!doctype html>…" }
      ]
    }
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" | `admin/controllers/campanas.js:226` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (accion/excluidos/forzar/buzon) | `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La acción no existe en esta campaña" (`errors[0].code: CAMPANA_ACCION_DESCONOCIDA`) | `admin/controllers/campanas.js:233-235` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" (`errors[0].code: CAMPANA_TEXTO_REQUERIDO`, `field: 'contenido'`) | `admin/helpers/contenido-campana.js:98` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción tiene un texto fijo: no admite contenido" (`errors[0].code: CAMPANA_TEXTO_NO_PERMITIDO`, `field: 'contenido'`) | `admin/helpers/contenido-campana.js:93-95` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" + `errors[]` de `contenido` (`field` `contenido.asunto`/`titulo`/`mensaje`/`boton.texto`/`boton.enlace`, codes `field`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `ENLACE_NO_PERMITIDO`, `invalid`; mensajes `El asunto no puede ir en blanco.`, `El enlace debe ser una página de TlaxApp (por ejemplo /inicio).`, etc.) | `admin/helpers/contenido-campana.js:110-147`; `middlewares/validar-texto.js:88-99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | Motivo de `buzonNoPermitido` ("Esta acción no manda correo" / "Un aviso obligatorio sale por todos los buzones: no se elige" / "El buzón no está entre los de esta acción"), `errors[0].code: CAMPANA_BUZON_NO_PERMITIDO`, `field: 'buzon'` | `admin/controllers/campanas.js:114-116,170-183,380` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" / "Sesión del panel expirada - inicia sesión nuevamente" | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: campanas:leer" | `verificar-sesion.js:53`; `verificar-permiso.js:26` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:158-162` |

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`, cookie `adminAccessToken` (`credentials: 'include'`, `sameSite: none`, `path: /api/v1/admin`); `Origin` del panel (CSRF, `middlewares/validar-origen.js`).
- Usar siempre este POST para previsualizar acciones con texto libre (`mensaje_libre`): el `GET` equivalente responde `422 CAMPANA_TEXTO_REQUERIDO`. Para acciones de texto fijo sirve cualquiera; el POST acepta `contenido: null`/ausente.
- Es de **lectura** (permiso `campanas:leer`, limiter de lectura 300/15 min): no consume el cupo de escritura (30/15 min) del panel.
- Decidir por `errors[].field` y `errors[].code`, no por `detail` (neutro en este validador). `total` es el valor de `confirmacion` en `POST /envios`; si `problemas` no está vacío o `total > maxDestinatarios` (2000), no habilitar «Enviar».
- `correo.ejemplos[0].html` es HTML de plantilla del servidor: renderizarlo en iframe `sandbox=""`. `cuota` expone la cuota por buzón (los tres en obligatorias).

---

## [POST] /api/v1/admin/campanas/:campana/envios/:id/inciertos

**Descripción:** Decide los correos `incierto` de un envío (D9): `reenviar` los vuelve a `pendiente` (consume cuota; el usuario podría recibir el correo dos veces, el in-app no se repite) o `dar_por_enviado` los cierra como `enviado` sin mandar nada. Es la única salida para los `incierto`: el worker no los reenvía solo.
**Archivo de ruta:** `admin/routes/campanas.js:150-157`
**Controlador:** `admin/controllers/campanas.js` — `resolverInciertos` (`:725-798`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `adminAccessToken`, sesión completa del panel).
- Middleware de auth y permisos: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:enviar')` → `adminCampanasEscrituraLimiter` → `validarId` (`isMongoId`) → validaciones de body → `validarCampos` → `resolverInciertos`; el controlador exige además `campanas:correo_obligatorio` (403) si el envío es `obligatorio` (`exigirPermisoObligatorio`, `admin/controllers/campanas.js:251-255,729`; `admin/helpers/permisos.js:76-79` + `adminTienePermiso`).
- Roles permitidos: `SUPERADMIN` (comodín `'*'`); `MODERADOR` no tiene `campanas:*` → 403.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `:campana` | string | Sí | Debe existir en el registro; si no → 404 `NOT_FOUND` |
| params | `:id` | string | Sí | `check('id').isMongoId()` (`validarId`, `admin/routes/campanas.js:45,152`) → 422 si no es MongoId; 404 si no existe o es de otra campaña (`envioOError`, `admin/controllers/campanas.js:240-245`) |
| body | `usuarioIds` | string[] (MongoId) | Sí | `isArray({ min: 1, max: 200 })` (`MAX_DECISION_INCIERTOS = 200`, `admin/models/EnvioCampana.js:57`; mensaje "usuarioIds: de 1 a 200 IDs"); cada elemento `isMongoId()` (mensaje "usuarioIds: cada elemento debe ser un ID válido") |
| body | `decision` | string | Sí | `isIn(['reenviar', 'dar_por_enviado'])` (`DECISIONES_INCIERTO`, `admin/models/EnvioCampana.js:55`; mensaje "decision debe ser reenviar o dar_por_enviado") |

Condiciones de negocio: todos los `usuarioIds` deben estar en estado `incierto`; si alguno no → 409 `CAMPANA_ESTADO_INVALIDO` con `extras.usuarioIds` y no se aplica nada (`:732-737`). Envío `prueba: true` → 409 `CAMPANA_ESTADO_INVALIDO` (`:730`). `reenviar` sobre envío terminado: solo `completado`/`fallido` (un `cancelado` → 409, `:742-744`) y exige la acción aún permitida con el `forzar` original (`:745-748`, 409 `CAMPANA_FUERA_DE_FECHA`). `dar_por_enviado` funciona en cualquier estado (incluido `cancelado`). La escritura es atómica y condicionada al estado previo y a que cada `usuarioIds` siga en `incierto` (`:771-782`).

### Ejemplo de request
```json
{
  "usuarioIds": ["65f0…", "65f1…"],
  "decision": "reenviar"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- `msg`: `"Se reenvían <n> correos inciertos"` o `"Se dan por enviados <n> correos inciertos"` (`admin/controllers/campanas.js:792`); `data` es el detalle completo con la misma forma que `GET /:campana/envios/:id` (`armarDetalle`, `:791-794`): resumen + `correo` + `columnas` + `resultado` + `destinatarios[]` (con `buzon`, `correo`, `decisionIncierto`). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]:

```json
{
  "success": true,
  "msg": "Se reenvían 1 correos inciertos",
  "data": {
    "_id": "6931abc…",
    "campana": "mensaje_libre",
    "accion": "todos",
    "prueba": false,
    "estado": "pendiente",
    "paso": null,
    "excluidos": [],
    "canales": ["app", "push", "correo"],
    "buzon": "info",
    "buzones": ["info"],
    "obligatorio": false,
    "motivoObligatorio": null,
    "pausadoPorEnvioId": null,
    "pausadoPorCampana": null,
    "reanudarAt": null,
    "contenido": null,
    "creadoPor": "68a1…",
    "canceladoPor": null,
    "referenciaAt": "2026-12-24T18:35:25.000Z",
    "totales": {
      "destinatarios": 2, "enviados": 0, "fallidos": 0, "omitidos": 0, "conPush": 0,
      "correosEnviados": 0, "correosOmitidos": 0, "inciertos": 1
    },
    "iniciadoAt": "2026-12-24T18:36:00.000Z",
    "terminadoAt": null,
    "error": null,
    "createdAt": "2026-12-24T18:35:25.000Z",
    "updatedAt": "2026-12-24T18:50:00.000Z",
    "correo": {
      "buzones": [
        { "buzon": "info", "hora": { "usados": 1, "max": 20 }, "dia": { "usados": 1, "max": 100 }, "envioActivoId": "6931abc…", "envioActivoCampana": "mensaje_libre", "bloqueadoHasta": null }
      ],
      "estimacion": { "horas": 1, "dias": 1, "terminaAprox": "2026-12-24T19:20:00.000Z" }
    },
    "columnas": [{ "clave": "push", "etiqueta": "Push" }],
    "resultado": {},
    "destinatarios": [
      {
        "usuarioId": "65f0…",
        "url": "url-beto",
        "campos": { "push": true },
        "buzon": "info",
        "correo": null,
        "decisionIncierto": { "decision": "reenviar", "porAdmin": "68a1…", "at": "2026-12-24T18:50:00.000Z" },
        "estado": "pendiente",
        "push": false,
        "error": null,
        "enviadoAt": null
      }
    ]
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza (archivo:línea) |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" / "El envío no existe" | `admin/controllers/campanas.js:226,241,243` |
| 403 | `FORBIDDEN` | Forbidden | "Resolver un aviso obligatorio requiere el permiso campanas:correo_obligatorio" | `admin/controllers/campanas.js:253,729` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "Un envío de prueba no se resuelve: manda otra prueba" | `admin/controllers/campanas.js:730` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "<k> de los destinatarios no están en estado incierto" (extras `usuarioIds`) | `admin/controllers/campanas.js:735-737` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "Un envío cancelado no se reactiva: da por enviados los inciertos o crea otro envío" | `admin/controllers/campanas.js:742-744` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "El envío cambió; vuelve a cargarlo" (update condicionado sin match) | `admin/controllers/campanas.js:787` |
| 409 | `CAMPANA_FUERA_DE_FECHA` | Conflict | motivo literal de la acción (al reactivar un terminado) | `admin/controllers/campanas.js:259` vía `:747` |
| 409 | `CAMPANA_BUZON_OCUPADO` | Conflict | "Ya hay un envío por correo activo en ese buzón" (al reactivar; extras `envioActivoId`, `envioActivoCampana`) | `admin/controllers/campanas.js:783-786,158-161` |
| 409 | `CAMPANA_ENVIO_ACTIVO` | Conflict | "Ya hay un envío en curso de esta acción" (al reactivar; E11000 de `envio_activo_unico`) | `admin/controllers/campanas.js:783-786,162` |
| 409 | `CAMPANA_OBLIGATORIO_ACTIVO` | Conflict | "Ya hay un aviso obligatorio en curso" (al reactivar un obligatorio con otro activo; extras `envioActivoId`, `envioActivoCampana`) | `admin/controllers/campanas.js:783-786,149-157` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID del envío no es válido" | `admin/routes/campanas.js:45` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`usuarioIds` vacío / >200 / no array / elemento no MongoId; `decision` fuera del enum) | `admin/routes/campanas.js:153-156` vía `middlewares/validar-campos.js:28` |
| 401 | `UNAUTHORIZED` | Authentication Required | idem sesión del panel | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: campanas:enviar" / "Cuenta de administrador desactivada" | `verificar-permiso.js:26`; `verificar-sesion.js:53` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:177-181` |

### Notas para el Frontend
- Encabezados: `Content-Type: application/json`, cookie `adminAccessToken` (`credentials: 'include'`), `Origin` del panel.
- `usuarioIds` son los `usuarioId` de destinatarios en `incierto` que muestra `GET /envios/:id`; máximo 200 por llamada. Ante 409 `CAMPANA_ESTADO_INVALIDO` con `usuarioIds`, recargar el detalle y decidir solo los que sigan en `incierto`.
- `reenviar`: vuelve esos destinatarios a `pendiente` (guarda `decisionIncierto`, limpia `correo`/`error`, resta `totales.inciertos`, despierta al worker); si el envío estaba terminado (`completado`/`fallido`) lo reactiva a `pendiente`/activo (limpia `error`/`terminadoAt`); un `cancelado` no se reactiva. Puede fallar por índice único al reactivar (`409 CAMPANA_BUZON_OCUPADO`/`CAMPANA_ENVIO_ACTIVO`/`CAMPANA_OBLIGATORIO_ACTIVO`). **Puede duplicar el correo** al usuario; el aviso in-app no se repite (`avisoApp`).
- `dar_por_enviado`: marca `enviado` y `correo: 'enviado'` sin mandar nada; suma `totales.enviados`/`correosEnviados`, resta `totales.inciertos`; permitido en cualquier estado (incluido `cancelado`).
- La respuesta `200` ya es el detalle completo actualizado (misma forma que `GET /envios/:id`); no hace falta otra petición para refrescar.
- Un envío `obligatorio` exige además `campanas:correo_obligatorio` (403 `FORBIDDEN`); cancelar no lo exige.

---

## Delta de contrato de los demás endpoints de `admin-campanas`

Detalle completo en `docs/api/admin-campanas.md` (reescrito al contrato real; antes decía 9 endpoints y registro «VACÍO»).

- **Registro (`admin/campanas/index.js:279-284`)**: `mensaje_libre` se registra siempre (acciones `fundadores` y `todos`); `desarrollo_correo` solo con `NODE_ENV=development` + `CAMPANAS_DEV_URLS` válida (acciones `aviso_normal` y `aviso_obligatorio`); `beneficios_fundadores` existe como archivo pero no se registra; `fundadores` (campaña) sigue retirada. `GET /` ya no responde `data: []`.
- **`GET /api/v1/admin/campanas`**: cada acción agrega `textoLibre` (`null` o `{ campos: [{ campo, etiqueta, obligatorio, max, multilinea }] }`), `canales`, `buzones`, `buzonPredeterminado`, `obligatorio`, `motivoObligatorio`, `ritmo: { lote, pausaSeg, porHora }` (no trae `repetible`).
- **`GET /:campana/estado`**: cada acción agrega `repetible`, `textoLibre`, `canales`, `buzones`, `buzonPredeterminado`, `obligatorio`, `motivoObligatorio`, `ritmo`; `data.correo = { buzones: [{ buzon, hora: { usados, max }, dia: { usados, max }, envioActivoId, envioActivoCampana, bloqueadoHasta }] }` (siempre los tres buzones; ventana 60 min y día de Tlaxcala; `hora.max` 40 en los buzones de un obligatorio activo; `dia.max` = `CAMPANAS_CORREO_MAX_DIA`, default 100).
- **`GET /:campana/vista-previa`**: query nueva `buzon`; respuesta agrega `maxDestinatarios: 2000` y, si la acción tiene canal `correo`, bloque `correo { destinatarios, sinCorreoPorPreferencia, buzon, buzones, cuota[], estimacion { horas, dias, terminaAprox }, ejemplos[{ etiqueta, url, asunto, html }] }`; en acciones `textoLibre` responde `422 CAMPANA_TEXTO_REQUERIDO`.
- **`POST /:campana/prueba`**: body agrega `buzon?` y `contenido?`; permiso `campanas:enviar` + `campanas:correo_obligatorio` si la acción es obligatoria (no pide la palabra `OBLIGATORIO`); con correo consume 1 de cuota del buzón (sin cuota → `409 CAMPANA_CUOTA_AGOTADA` con `reanudarAt`, no sale nada ni in-app); `201` con resumen ampliado (`canales`, `buzon`, `buzones`, `obligatorio`, `motivoObligatorio`, `contenido`, totales con `correosEnviados`/`correosOmitidos`/`inciertos`) y `destinatarios[0]` con `buzon`, `correo`, `decisionIncierto`.
- **`POST /:campana/envios`**: body agrega `buzon?`, `confirmacionObligatorio?` (texto exacto `OBLIGATORIO` → `422 CAMPANA_CONFIRMACION_OBLIGATORIO`), `contenido?`; permiso por acción vía `permisoDeAccion` (`campanas:enviar` | `campanas:otorgar` | `campanas:correo_obligatorio`); nuevos 409 `CAMPANA_OBLIGATORIO_ACTIVO`, `CAMPANA_BUZON_OCUPADO`; nuevos 422 `CAMPANA_DEMASIADOS_DESTINATARIOS` (tope 2000; extras `{ total, maximo }`), `CAMPANA_BUZON_NO_PERMITIDO`, `CAMPANA_TEXTO_REQUERIDO`, `CAMPANA_TEXTO_NO_PERMITIDO`; un obligatorio reparte destinatarios entre los tres buzones (`repartirBuzones`) y pausa los envíos normales activos.
- **Resumen de envío** (historial, `envioActivo`, prueba, cancelar, reintentar, inciertos): campos nuevos `canales`, `buzon`, `buzones`, `obligatorio`, `motivoObligatorio`, `pausadoPorEnvioId`, `pausadoPorCampana`, `reanudarAt`, `contenido`; estados de envío ampliados a `pendiente|en_curso|en_pausa|esperando_cuota|completado|cancelado|fallido|requiere_revision` (`en_pausa` y `esperando_cuota` son activos); `totales` con `correosEnviados`, `correosOmitidos`, `inciertos`.
- **`GET /:campana/envios/:id`**: agrega `correo` (`null` o `{ buzones[], estimacion|null }`), `destinatarios[].buzon`, `destinatarios[].correo` (`enviando|enviado|omitido_preferencia|fallido|incierto|null`), `destinatarios[].decisionIncierto`; estados de destinatario incluyen `incierto`; `:id` no MongoId → `422` (no 404).
- **`POST /:campana/envios/:id/cancelar`**: acepta además `esperando_cuota` y `en_pausa`; limpia `reanudarAt`, `pausadoPorEnvioId`, `pausadoPorCampana`, `pausadoDesde`; al cancelar un obligatorio reanuda los envíos pausados; no exige `campanas:correo_obligatorio`.
- **`POST /:campana/envios/:id/reintentar-fallidos`**: si el envío es obligatorio exige `campanas:correo_obligatorio` (`403 FORBIDDEN`); puede dar `409 CAMPANA_BUZON_OCUPADO`/`CAMPANA_OBLIGATORIO_ACTIVO` al reactivar por E11000; los `incierto` no entran.

## Delta de `admin-auth`

Detalle en `docs/api/admin-auth-totp.md` (re-baseline de citas de `admin/controllers/auth.js`, `admin/middlewares/verificar-sesion.js`, `admin/routes/index.js`, `admin/middlewares/rate-limiter.js`).

- **`POST /api/v1/admin/auth/refresh`** (`admin/controllers/auth.js:192-265`, ruta `admin/routes/index.js:66`): JWT del panel **HS256 fijo** (`OPCIONES_VERIFY_ADMIN`, `admin/helpers/tokens.js:17-18`, usado en `admin/controllers/auth.js:201-208,217,228`). `401 UNAUTHORIZED` sin cookie (`:195`) o refresh inválido/vencido con hash en BD (borra el `AdminToken`, `:231-232`) o reuso de token rotado con firma válida de cuenta activa (revoca todas las sesiones `:223`, loguea `[SEGURIDAD] Posible reuso de refresh token del PANEL` `:224`, responde `:225`). `403 FORBIDDEN` token no registrado sin firma válida (`:218`) o cuenta desactivada (`activo: false`, `:222` sin alerta de reuso; `:239` con firma válida). Cuenta inexistente con token válido → `401 UNAUTHORIZED` "Sesión del panel no válida" (`:236`). **Fallo de BD → `500 INTERNAL_ERROR`** (`catch` `:262-263` → `middlewares/error-handler.js:114-125`), sin borrar la sesión ni el `AdminToken` (antes se convertía en 401 y la cerraba).
- **`GET /api/v1/admin/auth/me`** (`admin/controllers/auth.js:284-296`, ruta `admin/routes/index.js:72`): `permisos` es el snapshot de la cuenta y ahora puede incluir `campanas:correo_obligatorio` (nuevo catálogo `admin/helpers/permisos.js:41-43`, solo `SUPERADMIN` vía `*`; `MODERADOR` sin permisos de campañas).

## Corrección de drift documental (in place)

- `docs/api/admin-campanas.md`: se reescribió al contrato actual. Antes decía «9 endpoints» y «Estado del registro (2026-12-14): VACÍO»; ahora documenta 11 endpoints, registro con `mensaje_libre` (siempre) y `desarrollo_correo` (solo dev + `CAMPANAS_DEV_URLS`), y conserva la nota histórica de `fundadores` retirada (2026-12-14) con la aclaración de `beneficios_fundadores` (archivo no registrado).
- `docs/api/admin-auth-totp.md`: refrescado el contrato de `refresh` (antes decía que un token de cuenta inactiva daba 401; ahora es 403 y sin alerta de reuso si el hash no existe; el fallo de BD ya no es 401) y las citas de línea; `me` con el permiso nuevo.
- `docs/api/README.md`: total 101 → **103** (red social 67 + panel **36**), fila de `admin-campanas.md` 9 → **11**, tabla de endpoints con las dos rutas nuevas (filas 96 y 103; renumeradas las de campañas 93–103), nota de clases `Campana*` `:129-175` → `:129-203`, fila de limiter de escritura con `/inciertos` y lectura con `POST /vista-previa`, entrada de bitácora nueva de 2026-12-24.
- `docs/api/inventario-endpoints.json` **no se tocó** (propiedad del flujo `sincronizador`; ya está en `"total": 103`, `"actualizado": "2026-12-24"`).

## Resumen del delta y archivos modificados

- **Archivos actualizados:** `docs/api/admin-campanas.md` (reescrito al contrato real, 11 endpoints), `docs/api/admin-auth-totp.md` (refresh + me + re-baseline), `docs/api/README.md` (conteo 103, índice, tabla, bitácora, nota de clases).
- **Archivo nuevo (append-only):** `docs/api/2026-12-24_12-35-25_documentacion-endpoints.md` (este archivo).
- **No tocado:** `docs/api/inventario-endpoints.json` y el resto de dominios (`auth.md`, `usuarios.md`, `posteos.md`, `notificaciones.md`, etc.) sin cambios de contrato en esta corrida.
- **Sin cambios de rate limiting, CORS, CSRF, cookies ni formato de respuesta global.**
