---
titulo: "Documentación de endpoints - Explorar / Eventos: panel V2 y app V3"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-28"
completado: "2026-12-28"
autor: "API Documentation Agent"
---

# Delta de documentación - 2026-12-28 17:36:36 - Explorar / Eventos (panel V2 y app V3)

**Generado:** 2026-12-28 17:36:36
**Total de endpoints documentados:** 116 (red social: 71 · panel de administración: 45) — **13 endpoints nuevos, 0 eliminados** (103 → 116)
**Dominios nuevos:** `admin-eventos` (9 endpoints del panel, V2) y `eventos` (4 endpoints de la app, V3).
**Archivos de rutas explorados:** `admin/routes/eventos.js` (109 líneas; montado en `admin/routes/index.js:154` bajo `/api/v1/admin`, prefijo en `models/server.js:55,152`), `routes/eventos.js` (33 líneas; prefijo `/api/eventos` en `models/server.js:53`, `app.use` en `models/server.js:150`), `admin/routes/index.js` (completo, para el montaje).
**Controladores, helpers, modelos, middlewares y errores leídos:** `admin/controllers/eventos.js` (374 líneas, completo), `controllers/eventos.js` (210 líneas, completo), `admin/helpers/cuerpo-evento.js` (101 líneas), `admin/helpers/lugar-evento.js` (49 líneas), `models/Evento.js` (171 líneas), `models/AsistenciaEvento.js` (59 líneas), `helpers/asistentes-evento.js`, `helpers/rango-eventos.js`, `helpers/cache-vuelo-unico.js`, `helpers/recordatorio-evento.js`, `helpers/fecha-tlaxcala.js`, `helpers/nombres-cortos.js`, `helpers/validar-rango-fechas.js`, `helpers/responder.js`, `helpers/multer.js`, `helpers/subir-archivo.js`, `helpers/clave-limite.js`, `helpers/crear-limiter.js`, `helpers/enlaces-permitidos.js`, `helpers/estado-cuenta-sesion.js`, `helpers/ip-cliente.js`, `helpers/entero-env.js` (referido por los flood limiters), `middlewares/requiere-insignia.js`, `middlewares/validar-jwt-cookies-sesion.js`, `middlewares/validar-campos.js`, `middlewares/validar-texto.js`, `middlewares/validar-imagen-posteo.js`, `middlewares/rate-limiter.js` (limiters nuevos y flood), `middlewares/error-handler.js`, `errors/app-error.js`, `errors/error-classes.js`, `admin/middlewares/verificar-sesion.js`, `admin/middlewares/verificar-permiso.js`, `admin/middlewares/rate-limiter.js`, `admin/helpers/permisos.js`, `models/server.js`.
**Pruebas y evidencia leídas:** `test/admin-eventos-rutas.test.js`, `test/eventos-rutas-rate-limiter.test.js`, `test/integration/admin-eventos.test.js`, `test/integration/eventos-app.test.js`; brief `engineering/working/postman-sync/2026-12-28_delta-para-agente-api.md`; `AGENTS.md` → «Eventos de Explorar (API de la app, V3, 2026-12-28)» y «Módulo «Eventos» de Explorar (V2, 2026-12-28)». No se levantó el servidor; los ejemplos son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** y las conductas citadas están contrastadas con lectura de código y tests del repo.

**Origen de la corrida:** delta del sincronizador (brief `engineering/working/postman-sync/2026-12-28_delta-para-agente-api.md`); code reviews de referencia `engineering/working/code-reviews/2026-12-28-code-review-eventos-panel-explorar.md` y `engineering/working/code-reviews/2026-12-28-code-review-eventos-app-v3.md` (PR1: endpoints sin documentar). Rama `desarrollo`, HEAD `bbe758b`. Commits del contrato desde el 2026-12-24: `7464d8c` (V1: modelos `Evento`, `AsistenciaEvento`), `ca4c2b1` (V2: 9 endpoints del panel, permisos `eventos:*`, limiters `adminEventos*`), `5776ba3` y `f655cc4` (fixes del review V2 y tests), `1a85045` (V3: 4 endpoints de la app, `eventosEscrituraUsuarioLimiter`), `bbe758b` (fixes del review V3).

**Endpoints no verificables completamente:**
- Ejecución HTTP real contra MongoDB/Cloudinary: no se levantó el servidor; los ejemplos son construidos a partir del esquema. El borrado en Cloudinary del cartel (`limpiarCartel`) y las respuestas reales de `upload_stream`/`destroy` → **[REQUIERE VERIFICACIÓN MANUAL]** (el test de integración mockea Cloudinary).
- Transacción de `POST /:id/duplicar` en el entorno desplegado: requiere replica set (Atlas lo soporta); el test usa `MongoMemoryReplSet`. En un entorno sin transacciones fallaría con 500 → **[REQUIERE VERIFICACIÓN MANUAL]** del entorno.
- Valores vigentes en producción de `FLOOD_LECTURA_IP_MAX` y `FLOOD_ESCRITURA_IP_MAX` (defaults 3000 y 600 en código) → **[REQUIERE VERIFICACIÓN MANUAL]**.

### Formato global de errores (RFC 9457)

Sin cambios en esta corrida: todos los errores siguen RFC 9457 (`middlewares/error-handler.js`, `errors/app-error.js:40-51`) con `type`, `title`, `status`, `detail`, `instance`, `code`, `trace_id` y, en validación, `errors[]`. **Códigos en MAYÚSCULAS en el código real** (ver I2 del README). `title` por clase: `Bad Request`, `Authentication Required`, `Forbidden`, `Resource Not Found`, `Conflict`, `Validation Failed`, `Rate Limit Exceeded`, `Internal Server Error`. 4xx conservan su `detail` también en producción; los 5xx se sustituyen fuera de development (`middlewares/error-handler.js:36-45,115-125`).

**Clases nuevas** (`errors/error-classes.js:205-233`):

| HTTP | Clase | `code` | `title` | `detail` default | Línea |
|---|---|---|---|---|---|
| 409 | `EventoCanceladoError` | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `:208-212` |
| 409 | `EventoTerminadoError` | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `:215-219` |
| 409 | `EventoEstadoInvalidoError` | `EVENTO_ESTADO_INVALIDO` | Conflict | "El evento no está en un estado que permita esta operación" | `:222-226` |
| 409 | `EventoDesactualizadoError` | `EVENTO_DESACTUALIZADO` | Conflict | "El evento cambió mientras lo editabas. Recárgalo e inténtalo de nuevo." | `:229-233` |

Reutiliza `InsigniaRequiredError` (`403 INSIGNIA_REQUIRED`, `extras.insignia: "fundador"`, `errors/error-classes.js:91-95`), ya documentado en `usuarios.md`.

**Códigos dentro de `422 VALIDATION_FAILED`:** `AVISO_REQUIRED`, `FUENTE_REQUIRED`, `FECHA_PASADA`, `EVENTO_SIN_SERIE`, `MUNICIPIO_NO_EXISTE`, `LOCALIDAD_FUERA_DEL_MUNICIPIO`, `PUNTO_FUERA_DEL_MUNICIPIO`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, más `field`/`invalid` de `express-validator`, `validarTextosEvento` y validación de Mongoose.

#### Permisos nuevos (`admin/helpers/permisos.js:45-50`)

`eventos:leer` ("Ver eventos de Explorar"), `eventos:crear` ("Crear y duplicar eventos (como borrador)"), `eventos:editar` ("Editar, publicar y poner cartel a eventos, y eliminar borradores"), `eventos:cancelar` ("Cancelar eventos publicados (no se puede deshacer)"). Solo `SUPERADMIN` por `'*'` (`ROLES`, `:62-76`); `MODERADOR` ninguno. `GET /api/v1/admin/auth/me` los expone en el snapshot `permisos`.

#### Rate limiting

| Limiter | Archivo:línea | Ventana | Máximo | Clave | Código |
|---|---|---|---|---|---|
| `eventosLecturaUsuarioLimiter` | `middlewares/rate-limiter.js:409-414` | 15 min | 100 | usuario (fallback IP real) | `READ_BLOCKED` |
| `eventosEscrituraUsuarioLimiter` | `middlewares/rate-limiter.js:417-422` | 15 min | 30 | usuario (fallback IP real) | **`EVENTO_BLOCKED`** |
| `adminEventosLecturaLimiter` | `admin/middlewares/rate-limiter.js:190-205` | 15 min | 300 | `Admin._id` (fallback IP real) | `ADMIN_EVENTOS_BLOCKED` |
| `adminEventosEscrituraLimiter` | `admin/middlewares/rate-limiter.js:210-225` | 15 min | 120 | `Admin._id` (fallback IP real) | `ADMIN_EVENTOS_BLOCKED` |

En `/api/eventos` los cubos por usuario van detrás de `floodLecturaIpLimiter` (3000/15 min) o `floodEscrituraIpLimiter` (600/15 min), código `FLOOD_BLOCKED`; `eventosEscrituraUsuarioLimiter` es compartido por `PUT` y `DELETE /:id/asistencia`. El tope de escritura del panel es 120 (no 60) a propósito: «Duplicar» crea hasta 31 borradores.

---

## Resumen de cambios documentados (delta)

### `docs/api/admin-eventos.md` (NUEVO — 9 endpoints)

1. **Modelo de dominio**: `Evento` (un documento por día, `serie`, `revision`/`estado`/`version`/`__v`, `optimisticConcurrency`, reglas `pre('validate')` de duración ≤ 24 h, `fuente` obligatoria al aprobar y `aviso` obligatorio si `estado !== 'programado'`), `LIMITES_EVENTO`, `punto` GeoJSON, `publicador`, `cartel`, serialización del panel (incluye `fuente`, `revision`, `version`, `publicador.usuario`, `asistentes` real) y diferencia con el mínimo de 5 de la app.
2. **Errores de dominio**: tabla de `Evento*` (`errors/error-classes.js:205-233`), códigos dentro de `VALIDATION_FAILED` con `detail`/`message` literales y `archivo:línea` de cada `throw`, y errores comunes de sesión/permiso/limiter/csrf.
3. **Permisos** (`eventos:leer|crear|editar|cancelar`) y **limiters** del panel (lectura 300, escritura 120, `ADMIN_EVENTOS_BLOCKED`).
4. **Endpoints**: `GET /` (filtros, paginación con `extraQuery` y orden), `GET /:id` (`otrosDias` + `personasPorAvisar`), `POST /` (alta como borrador, 201, validación encadenada), `PUT /:id` (parcial, aviso obligatorio en aprobados, `VersionError` → `EVENTO_DESACTUALIZADO`), `POST /:id/publicar` (idempotente), `PUT /:id/cartel` (multer/Cloudinary, limpieza solo si nadie comparte el `public_id`), `POST /:id/duplicar` (transacción, ancla en el primer día de la serie, 201/200), `POST /:id/cancelar` (`dia|serie`, `updateMany` con `$inc __v`, errores 409), `DELETE /:id` (solo borradores, limpieza de cartel en `trasResponder`).

### `docs/api/eventos.md` (NUEVO — 4 endpoints)

1. **Modelo de dominio**: solo `revision: 'aprobado'`, lista cerrada de campos (`serializarComun`), `localidad` con `nombreCorto`, `coordenadas` con caída al punto de la localidad, `publicador { tipo, nombre }` sin `usuario`, `asistentes` `null` si < 5, `AsistenciaEvento` (índice único, `recordarAt`, `versionAvisada`, `expiraAt` +90 días con TTL), `calcularRecordatorio`, rango de fechas en Tlaxcala, caché de vuelo único 60 s solo para la parte común.
2. **Formato global de errores** y clases involucradas (`AuthenticationError`, `SessionRevokedError`, `ForbiddenError`, `AccountRestrictedError`, `InsigniaRequiredError`, `NotFoundError`, `EventoCanceladoError`, `EventoTerminadoError`, `ValidationError`, `InternalError`), tabla de errores comunes de sesión y del middleware `requiereInsignia('fundador')` (D5, en prueba).
3. **Rate limiting**: `floodLecturaIpLimiter`, `floodEscrituraIpLimiter`, `eventosLecturaUsuarioLimiter` (100/15 min, `READ_BLOCKED`) y `eventosEscrituraUsuarioLimiter` (30/15 min, `EVENTO_BLOCKED`).
4. **Endpoints**: `GET /` (query `cuando` + rango por rango, `origen` ignorado, caché y qué NO se cachea, corrección de cancelados solo para `recordatorioAt`, máximo 200), `GET /:id` (sin caché, `descripcion`, `otrosDias`, terminado se abre, borrador 404), `PUT /:id/asistencia` (idempotente, `E11000` = éxito, 409 en cancelado/terminado), `DELETE /:id/asistencia` (idempotente, permitido en cancelado/terminado).

### `docs/api/README.md`

1. **Encabezado**: `Generado` con última revisión 2026-12-28; total 103 → **116** (red social 67 → **71**, panel 36 → **45**); lista de archivos de rutas con `eventos.js` en `routes/` y `admin/routes/`; montaje re-baselizado (`models/server.js`: prefijos `:23-60`; `app.use` `:136-154`; `eventos` `:150`; `admin` `:152`; `notificaciones` `:145`).
2. **Bitácora**: nueva entrada `> **Revisión 2026-12-28 (Explorar / Eventos: panel V2 y app V3 — delta del sincronizador).**` al final (las anteriores no se tocaron).
3. **Índice de archivos**: filas nuevas `eventos.md` (4) y `admin-eventos.md` (9); total 116 (19 → 21 archivos de dominio).
4. **Convenciones globales**: líneas de montaje de `models/server.js` re-baselizadas (`:86-91`, `:93-121`, `:123`, `:125`, `:127`, `:129`, `:131`, rutas `:136-154`, 404 `:157-158`, `errorHandler` `:162`); `requiereInsignia` añadido a las 4 rutas de `/api/eventos`; middlewares de sesión del panel re-baselizados (`admin/middlewares/verificar-sesion.js:35-64,72-98,109-115`); catálogo de permisos `admin/helpers/permisos.js:15-59` y roles `:62-76` (con `eventos:*` y `campanas:*` mencionados como exclusivos de `SUPERADMIN`).
5. **Paginación**: fila nueva para `GET /api/v1/admin/eventos` (default 20, máx. 100, alias `limit`, `page` 1–10000).
6. **Clases de error**: filas nuevas `EventoCanceladoError`, `EventoTerminadoError`, `EventoEstadoInvalidoError`, `EventoDesactualizadoError`; líneas re-baselizadas de `GoneError` (`:236`), `ValidationError` (`:243`), `RateLimitError` (`:254`) e `InternalError` (`:267`); nota del bloque de eventos y `InsigniaRequiredError` también en `/api/eventos`.
7. **Limiters**: filas nuevas `eventosLecturaUsuarioLimiter`, `eventosEscrituraUsuarioLimiter` (`EVENTO_BLOCKED`), `adminEventosLecturaLimiter`, `adminEventosEscrituraLimiter`.
8. **Tabla de endpoints**: sección nueva «Explorar — Eventos (app)» (#68–71); renumeración de las filas del panel (#72–107) y sección nueva «Panel — eventos de Explorar» (#108–116); conteo por dominio actualizado (71 + 45 = 116; `inventario-endpoints.json` 116, `2026-12-28`).
9. **Resumen/Totales y Nota de método**: 103 → 116, archivos de dominio 19 → 21, bullet de la corrida 2026-12-28.
10. **I3** re-baselizada con las líneas reales actuales (`ValidationError :243`, `RateLimitError :254`, `InternalError :267`; handler `:50-65`, `:68-84`, `:87-97`, `:100-112`, `:115-125`).

### `docs/api/admin-auth-totp.md`

1. **Nota de revisión 2026-12-28** añadida antes de la de 2026-12-24: `GET /api/v1/admin/auth/me` documenta que `permisos` puede incluir `eventos:leer`, `eventos:crear`, `eventos:editar` y `eventos:cancelar` (`admin/helpers/permisos.js:45-50`; solo `SUPERADMIN` vía `*`; `MODERADOR` ninguno).
2. **`GET /api/v1/admin/auth/me`**: descripción, nota de `ROLES.MODERADOR` re-baselizada (`:68-75`), párrafo de permisos de eventos con la nota de que una cuenta con solo `eventos:leer` recibe `403` en toda escritura, y bullet de «Guíate por `permisos`» ampliado.

### Archivos NO tocados

- `docs/api/inventario-endpoints.json` (propiedad del agente `sincronizador`; ya sincronizado a 116).
- Los demás dominios (`auth.md`, `usuarios.md`, `posteos.md`, `notificaciones.md`, etc.): sin cambios en esta corrida (no se reescribieron). **Nota:** las citas de montaje `models/server.js` de esos archivos quedan con el desplazamiento histórico previo (+2/+3 líneas por los `eventos` de `models/server.js`); se dejan para la próxima corrida que toque cada dominio, o para el `sincronizador`.

## Verificación de consistencia

- Conteo contra `routes/` y `admin/routes/`: social 71 (67 + 4 de `routes/eventos.js`) + panel 45 (36 + 9 de `admin/routes/eventos.js`) = **116** ✓; `inventario-endpoints.json` `total: 116`, `actualizado: "2026-12-28"` ✓.
- Orden de capas verificado con los tests de cableado: panel `sesión → permiso → limiter → validaciones → validarCampos → validarTextosEvento → controlador` (`test/admin-eventos-rutas.test.js:116-149`); app `cubo IP → sesión → limiter por usuario → insignia → validación → validarCampos → controlador` (`test/eventos-rutas-rate-limiter.test.js:66-87`).
- **Diferencia con el brief:** el brief (`2026-12-28_delta-para-agente-api.md`, línea 47) dice que `evento.aviso` «nunca se manda a la app». El código real **sí** expone `aviso` en la respuesta de la app (`aviso: e.aviso ?? null`, `controllers/eventos.js:66`, con `CAMPOS_LISTA` `:22`; verificado en `test/integration/eventos-app.test.js:142,154`). La documentación sigue al código; lo que nunca sale en la app es `fuente`, `revision`, `version`, ids de admin ni quiénes asisten.
- `docs/api/README.md` mantiene la convención de bitácora append-only; este archivo es el delta de la corrida y no reemplaza a los anteriores.
