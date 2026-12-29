---
titulo: "Documentación de endpoints - módulo Campañas (Fase 7)"
tipo: "api-docs"
estado: "completed"
creado: "2026-12-04"
completado: "2026-12-04"
autor: "API Documentation Agent"
---

# Delta de documentación — 2026-12-04 18:35:39 — Módulo «Campañas» (Fase 7)

**Alcance:** 9 endpoints **nuevos** en `/api/v1/admin/campanas` (`admin/routes/campanas.js`, montado en `admin/routes/index.js:148`). **0 eliminados, 0 modificados.** Total documentado: 90 → **99** (65 red social + 34 panel).

**Origen de la corrida:** delta del sincronizador (`engineering/archive/postman-sync/2026-12-04_delta-para-agente-api.md`; corrida completa en `engineering/archive/postman-sync/2026-12-04_sincronizacion.md`). Fuente de verdad usada: el código, leído íntegro para este módulo:

- `admin/routes/campanas.js` (123 líneas, completo) — 9 rutas + validadores + cadenas de middlewares.
- `admin/controllers/campanas.js` (461 líneas, completo) — los 9 controladores + `permisoDeAccion`.
- `admin/models/EnvioCampana.js` (223 líneas, completo) — estados, topes, índice único parcial.
- `admin/campanas/index.js` (121 líneas, completo) — registro y contrato de definiciones.
- `admin/campanas/fundadores.js` (237 líneas, completo) — definición de la campaña `fundadores`.
- `errors/error-classes.js:112-162` — las 7 clases de error nuevas del módulo.
- `admin/middlewares/rate-limiter.js:151-187` — los 2 limiters nuevos.
- `admin/middlewares/verificar-sesion.js` y `admin/middlewares/verificar-permiso.js` — códigos de 401/403.
- `helpers/responder.js` — envelope y paginación.
- `postman/collections/TlaxApp API/Panel Admin/Campanas/*.yaml` (9 archivos) — contraste de método/path/body; sin discrepancias.
- `docs/specs/SPECS-FRONTEND-CAMPANAS-PANEL.md` — referencia (no se re-escribió; es propiedad de su propio flujo).

## Archivos escritos (Layer 1 — living documentation)

| Archivo | Operación |
|---|---|
| `docs/api/admin-campanas.md` | **NUEVO** — dominio completo con los 9 endpoints, modelo de dominio, clases de error y limiters del módulo. |
| `docs/api/README.md` | Actualizado in place: encabezado (`Generado` 2026-12-04, total **99** = 65 + 34), lista de rutas del panel (`+ campanas.js`), bloque de revisión nuevo en el log (más reciente al final), tabla de índice de archivos (fila `admin-campanas.md`, 9), tabla de limiters (2 filas nuevas), tabla de endpoints (9 filas nuevas, #91–99), pie de conteo por dominio, sección «Totales» (19 archivos de dominio, inventario en 99) y tabla de defaults de paginación (fila de `GET /:campana/envios`). Nota de método: 90 → 99. |

## Delta por endpoint (todos nuevos)

Contrastados contra los 9 YAML de `postman/collections/TlaxApp API/Panel Admin/Campanas/`: método y path coinciden en 9/9.

1. **`GET /api/v1/admin/campanas`** — `admin/routes/campanas.js:60` → `listar` (`controllers/campanas.js:130`). `campanas:leer` + `adminCampanasLecturaLimiter`. Respuesta fija de `listarCampanas` (`admin/campanas/index.js:109-118`): **no incluye `repetible`** (eso sí lo expone `GET /:campana/estado`).
2. **`GET /api/v1/admin/campanas/:campana/estado`** — `:63` → `estado` (`:133-183`). Devuelve `ahora` (hora del servidor), `extra` (fundadores: `{ meta, cierre, abierto }`, `fundadores.js:228-232`), y por acción `permitido`/`motivo`/`forzable` (calculado re-evaluando `permitida` con `forzar: true` y el entorno actual, `:150-152`), `envioActivo` y `completados` (agregado que excluye `prueba: true`, `:140-144`).
3. **`GET /api/v1/admin/campanas/:campana/vista-previa`** — `:66-75` → `vistaPrevia` (`:186-212`). Query `accion` req (`^[a-z0-9_]{1,40}$`), `excluir` opc (≤200, `^[a-z0-9-]{1,60}$` por URL), `forzar` opc (`'true'|'false'`). **No** exige `permitido: true`; lo informa. `total` de la respuesta es el valor de `confirmacion` del POST.
4. **`POST /api/v1/admin/campanas/:campana/prueba`** — `:78-83` → `prueba` (`:215-273`). Body `{ accion, url }`. Permiso fijo `campanas:enviar` (no por acción). Solo `admitePrueba` (422 `CAMPANA_SIN_PRUEBA`). **Siempre 201** — incluso si `notificar()` no creó nada (`estado: "fallido"`, `msg: "El aviso de prueba no se pudo crear"`); el frontend debe mirar `data.estado`. Registra `prueba: true` ya terminada (nunca ocupa la acción).
5. **`POST /api/v1/admin/campanas/:campana/envios`** — `:86-100` → `crearEnvio` (`:276-337`). **Permiso dinámico por acción** (`permisoDeAccion`, `:455-458`): `campanas:enviar` | `campanas:otorgar`; acción desconocida → exige `campanas:enviar` y responde 422. Body `{ accion, confirmacion, excluidos?, repetir?, forzar? }`; `confirmacion` `isInt({min:0}).toInt()` y `repetir`/`forzar` booleanos estrictos (`:25,96-98`). Orden de comprobaciones (relevante para UX): 409 `CAMPANA_FUERA_DE_FECHA` → 409 `CAMPANA_ENVIO_ACTIVO` (antes de la vista previa, `:288-290`; también vía E11000 del índice parcial, `:328`) → 409 `CAMPANA_YA_ENVIADA` (solo no-repetibles sin `repetir: true`) → 422 `CAMPANA_TEXTOS_INVALIDOS` → 422 `CAMPANA_SIN_DESTINATARIOS` → 422 `CAMPANA_CONFIRMACION_NO_COINCIDE` (con `extras.total`). Éxito **202** con `resumenEnvio` (`estado: "pendiente"`; acciones con `preparar` se crean con `paso: "por_preparar"` y sin `totales`, `:316-322`). `datos` lo arma el servidor (`datosIniciales`), nunca el body.
6. **`GET /api/v1/admin/campanas/:campana/envios`** — `:103-109` → `historial` (`:340-364`). Paginado: `page` 1–10000 (422), `limite`/`limit` 1–100 (422), default **15**, `createdAt` desc, **sin** `destinatarios` ni `resultado`. Links `next`/`prev` con `limite` canónico sobre `basePath = /api/v1/admin/campanas/<campana>/envios` (`:359`). Incluye pruebas (`prueba: true`).
7. **`GET /api/v1/admin/campanas/:campana/envios/:id`** — `:112` → `detalle` (`:367-383`). `isMongoId()` (422); el envío debe pertenecer a la campaña (404, `envioOError` `:117-122`). Resumen + `columnas` + `resultado` (propio de la acción) + `destinatarios` públicos (`usuarioId`, `url`, `campos`, `estado`, `push`, `error`, `enviadoAt`; sin correos/nombres/endpoints push, `:55-63`). Endpoint de polling del worker.
8. **`POST /api/v1/admin/campanas/:campana/envios/:id/cancelar`** — `:115` → `cancelar` (`:387-404`). Body vacío. Permiso fijo `campanas:enviar`. `findOneAndUpdate` condicionado a `estado ∈ {pendiente, en_curso}` (`ESTADOS_ACTIVOS`, `EnvioCampana.js:35`): si no matchea y el envío existe → 409 `CAMPANA_ESTADO_INVALIDO` "Solo se puede cancelar un envío pendiente o en curso" (`:398`). Lo ya escrito por el paso previo (insignias) se queda.
9. **`POST /api/v1/admin/campanas/:campana/envios/:id/reintentar-fallidos`** — `:118` → `reintentarFallidos` (`:408-448`). Body vacío. Condiciones en orden: prueba → 409 ("Un envío de prueba no se reintenta: manda otra prueba"); estado ∉ {completado, fallido} (`ESTADOS_REINTENTABLES`, `:33`) → 409; `paso: 'por_preparar'` → 409 (paso previo sin terminar); acción no permitida (con el `forzar` del `datos` del envío, `:420`) → 409 `CAMPANA_FUERA_DE_FECHA`; sin fallidos ni pendientes → 409; updateOne condicionado sin match → 409 "El envío cambió de estado; vuelve a cargarlo" (`:440`); índice parcial ocupado → 409 `CAMPANA_ENVIO_ACTIVO` (`:437`). Éxito **202**: estado vuelve a `pendiente` (el envío vuelve a estar activo), `totales.fallidos` se decrece (`$inc`), `error`/`terminadoAt` se limpian (`$unset`) y se despierta al worker.

## Errores y middlewares nuevos para el README global

- **Clases** (`errors/error-classes.js:112-162`): 409 `CampanaEnvioActivoError` (`CAMPANA_ENVIO_ACTIVO`), `CampanaFueraDeFechaError` (`CAMPANA_FUERA_DE_FECHA`), `CampanaYaEnviadaError` (`CAMPANA_YA_ENVIADA`), `CampanaEstadoInvalidoError` (`CAMPANA_ESTADO_INVALIDO`) — title `Conflict`; 422 `CampanaConfirmacionError` (`CAMPANA_CONFIRMACION_NO_COINCIDE`), `CampanaTextosInvalidosError` (`CAMPANA_TEXTOS_INVALIDOS`), `CampanaSinDestinatariosError` (`CAMPANA_SIN_DESTINATARIOS`) — title `Validation Failed`. Además 422 `VALIDATION_FAILED` con `errors[0].code: CAMPANA_ACCION_DESCONOCIDA` (`controllers/campanas.js:110-113`) y `CAMPANA_SIN_PRUEBA` (`:219-223`). Formato RFC 9457 sin cambios.
- **Limiters** (`admin/middlewares/rate-limiter.js:151-187`): `adminCampanasLecturaLimiter` (15 min/300) y `adminCampanasEscrituraLimiter` (15 min/30), clave `Admin._id` con fallback `ipCliente`, código `ADMIN_CAMPANAS_BLOCKED`, 429 **sin** `retry_after` en el cuerpo (leer `Retry-After`, expuesta por CORS).
- **Auth común de las 9 rutas:** `verificarSesionAdmin` (`admin/middlewares/verificar-sesion.js:18-43`; 401 "No hay sesión del panel en la petición" / "Sesión del panel no válida" / "Sesión del panel expirada - inicia sesión nuevamente", 403 "Cuenta de administrador desactivada") + `verificarPermisoAdmin` (`admin/middlewares/verificar-permiso.js:18-29`; 403 "No tienes el permiso requerido: <permiso>").

## Verificaciones y marcas

- **Cero drift** entre el código, los 9 YAML de la colección y el snapshot `docs/api/inventario-endpoints.json` (`total: 99`): método, path, middlewares y body/queries coinciden en 9/9.
- **Ejemplos:** todos marcados **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**; no se levantó el servidor (requiere MongoDB y variables de entorno).
- **[REQUIERE VERIFICACIÓN MANUAL]:** los valores reales de `extra` de la campaña `fundadores` (`meta` = `META_POSTEOS_FUNDADOR`, `cierre` = `CIERRE_FUNDADORES`, `fundadores.js:228-232`) — el valor vigente de `CIERRE_FUNDADORES` vive en `helpers/usuarios-fundadores.js`; en el ejemplo de `admin-campanas.md` son ilustrativos. El texto exacto de los `ejemplos` (avisos) depende de los helpers de texto, no se copió literal.
- Nota de seguridad (una línea, sin auditoría): `POST /prueba` y `POST /envios` disparan avisos reales a usuarios con tope de 30 escrituras/15 min por admin — comportamiento intencional y documentado (`rate-limiter.js:170-172`).

## Corridas anteriores

- `2026-12-03_21-07-28_documentacion-endpoints.md` — auditoría completa de los 90 (referencia).
- No se modificó ningún archivo de dominio anterior ni `inventario-endpoints.json` (propiedad del agente `sincronizador`).
