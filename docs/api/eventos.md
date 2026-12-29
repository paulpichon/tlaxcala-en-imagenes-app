# Explorar — Eventos (app, V3) — [eventos.md](eventos.md)

Documentación de los **4 endpoints** de Eventos de Explorar para la app (red social), montados en `/api/eventos` desde `routes/eventos.js` (prefijo en `models/server.js:53`; `app.use` en `models/server.js:150`).

**Fuentes de verdad leídas:** `routes/eventos.js` (33 líneas), `controllers/eventos.js` (210 líneas), `models/Evento.js` (171 líneas), `models/AsistenciaEvento.js` (59 líneas), `helpers/asistentes-evento.js` (23 líneas), `helpers/rango-eventos.js` (30 líneas), `helpers/cache-vuelo-unico.js` (31 líneas), `helpers/recordatorio-evento.js` (32 líneas), `helpers/fecha-tlaxcala.js` (7 líneas), `helpers/nombres-cortos.js` (27 líneas), `middlewares/requiere-insignia.js` (52 líneas), `middlewares/validar-jwt-cookies-sesion.js`, `helpers/estado-cuenta-sesion.js`, `middlewares/rate-limiter.js:269-306,408-422`, `middlewares/validar-campos.js`, `helpers/responder.js`. Contrastado con `test/eventos-rutas-rate-limiter.test.js` y `test/integration/eventos-app.test.js` (no se levantó el servidor).

**Generado:** 2026-12-28 17:36:36
**Última revisión:** 2026-12-28 (creación del dominio; delta `2026-12-28_17-36-36_documentacion-endpoints.md`, rama `desarrollo`, HEAD `bbe758b`).
**Contrato frontend:** `docs/specs/SPECS-FRONTEND-APP-EVENTOS.md`.

> **Ejemplos:** todos los ejemplos JSON son **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]** (las formas y códigos están verificados por lectura de código y por los tests del repo).

---

## Modelo de dominio (lo que hay que saber antes de llamar)

- **Solo se exponen eventos `revision: 'aprobado'`.** Nunca salen `fuente`, `revision`, `version`, ids de admin ni quiénes asisten (`controllers/eventos.js:3-6,46-72`). Un borrador/pendiente/rechazado es invisible (404 en la ficha, ausente en la lista).
- **Lista cerrada de campos** (`serializarComun`, `controllers/eventos.js:47-72`): lo que no está aquí no sale en la API.
  - `id`, `titulo`, `inicio` (ISO UTC), `fin`, `serie` (`ObjectId` o `null`, `:59`), `lugar`.
  - `localidad`: `{ municipio, municipioNombre, clave, nombre }` (`:31-43`). `municipio` es el ObjectId del evento; `municipioNombre` sale de `Municipio.nombreMunicipio`; `clave` = `localidadClave` del evento; `nombre` = nombre de la localidad en el catálogo pasado por `nombreCorto` (`helpers/nombres-cortos.js:26-27`, tabla cerrada de 10 localidades: p. ej. `Ciudad de Apizaco` → `Apizaco`). Si el municipio o la localidad ya no están en el catálogo, los nombres son `null`.
  - `coordenadas`: `[longitud, latitud]` = punto propio del evento (`punto.coordinates`) si existe; si no, el `location.coordinates` de la localidad en el catálogo; si tampoco, `null` (`:41,62`).
  - `costo` (string, `''` si vacío), `cartel` (`public_id` o `null`, `:64`).
  - `estado` (`programado` | `modificado` | `cancelado`), `aviso` (string o `null`, `:65-66`).
  - `publicador`: `{ tipo, nombre }` con `nombre = 'TlaxApp'` si `tipo === 'tlaxapp'`, si no `null` (`:68`). **Nunca sale `publicador.usuario`.**
  - `asistentes`: número real de `AsistenciaEvento` **o `null` si hay menos de 5** (`MINIMO_ASISTENTES_VISIBLE = 5`, `helpers/asistentes-evento.js:6,23`); con 5 o más, el número real.
- **Parte por persona** (`datosDePersona`, `controllers/eventos.js:94-97`): `voyAIr` (booleano: existe `AsistenciaEvento` del usuario para ese evento) y `recordatorioAt` (ISO o `null`). `recordatorioAt` solo se devuelve si hay aviso pendiente de verdad: `asistencia.recordarAt > ahora`, `!asistencia.recordadoAt` y `evento.estado !== 'cancelado'`; si no, `null`.
- **`AsistenciaEvento`** (`models/AsistenciaEvento.js`): un documento por `(evento, usuario)` con índice único (`:46`); `recordarAt` (cuándo recordar, `null` si no da tiempo), `recordadoAt`, `versionAvisada` (la `version` del evento leída al apuntarse; `:37-39`), `expiraAt` = `fin` del evento + 90 días (`expiracionAsistencia`, `:15`) con TTL (`:57`). Quitar «Voy a ir» **borra** el documento (`deleteOne`).
- **Recordatorio** (`calcularRecordatorio`, `helpers/recordatorio-evento.js:23-31`): en hora de Tlaxcala (UTC-6 fijo): (1) un día antes a la misma hora, ajustado a 9:00–20:00; si con eso falta menos de 1 h o ya pasó, (2) 2 h antes del inicio; si esas 2 h caen antes de las 8:00, (3) a las 20:00 de la víspera; si ya no da tiempo, `null`. En V3 **no se envía ningún aviso** todavía (V4).
- **Tlaxcala es UTC-6 todo el año** (`DESFASE_TLAXCALA_MS = -6h`, `helpers/fecha-tlaxcala.js:4`); `diaTlaxcala(fecha)` da el día `YYYY-MM-DD` local (`:7`).
- **Caché de la lista**: solo la **parte común** (idéntica para todos) se guarda 60 s en memoria por proceso (`crearCacheVueloUnico`, `helpers/cache-vuelo-unico.js:13-31`; `listaComun`, `controllers/eventos.js:89`), con clave `cuando:díaTlaxcala` (`:122`). `voyAIr` y `recordatorioAt` se consultan por persona **en cada request** y nunca entran a la caché (`:125-127`). La ficha (`GET /:id`) **no usa caché**. Con más de una instancia, cada proceso tiene su propia caché.

### Formato global de errores (RFC 9457)

Todos los errores de la API siguen **RFC 9457 (Problem Details)** (`middlewares/error-handler.js`), con esta estructura (`errors/app-error.js:40-51`):

```json
{
  "type": "about:blank",
  "title": "Authentication Required",
  "status": 401,
  "detail": "No hay token en la petición",
  "instance": "/api/eventos",
  "code": "UNAUTHORIZED",
  "trace_id": "req_829a8f1b-be1"
}
```

| Campo | Tipo | Descripción |
|---|---|---|
| `type` | string | Siempre `"about:blank"` |
| `title` | string | Título fijo por clase de error |
| `status` | number | Código HTTP |
| `detail` | string | Mensaje específico. **4xx se devuelve tal cual también en producción; 5xx fuera de `NODE_ENV=development` se sustituye por `"Ocurrió un error inesperado. Por favor, intente más tarde."`** (`middlewares/error-handler.js:36-45,115-125`) |
| `instance` | string | `req.originalUrl` |
| `code` | string | Código machine-readable (en MAYÚSCULAS en el código real) |
| `trace_id` | string | `req.traceId` (correlación) |
| `errors` | array | Solo en `422 VALIDATION_FAILED`: `[{ field, code, message }]` |
| `stack` | string | Solo con `NODE_ENV=development` |

**Clases de error involucradas en este dominio** (`errors/error-classes.js`):

| HTTP | Clase | `code` | `title` | `detail` default | Línea |
|---|---|---|---|---|---|
| 401 | `AuthenticationError` | `UNAUTHORIZED` | Authentication Required | "Se requieren credenciales de autenticación" (cada `throw` pasa un `detail` propio) | `:21-25` |
| 401 | `SessionRevokedError` | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." | `:59-63` |
| 403 | `ForbiddenError` | `FORBIDDEN` | Forbidden | "No tienes permiso para realizar esta acción" | `:66-70` |
| 403 | `AccountRestrictedError` | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `:78-82` |
| 403 | `InsigniaRequiredError` (añade `extras.insignia`) | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." | `:91-95` |
| 404 | `NotFoundError` | `NOT_FOUND` | Resource Not Found | "Recurso no encontrado" (aquí siempre "Evento no encontrado") | `:98-102` |
| 409 | `EventoCanceladoError` | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `:208-212` |
| 409 | `EventoTerminadoError` | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `:215-219` |
| 422 | `ValidationError` | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" | `:243-251` |
| 500 | `InternalError` | `INTERNAL_ERROR` | Internal Server Error | "Error interno del servidor" (fuera de development, genérico) | `:267-271` |

**Errores comunes de la sesión de usuario** (los emite `verificarTokenSesion`, `middlewares/validar-jwt-cookies-sesion.js`, antes de cualquier controlador; ver README § Errores comunes de la sesión de usuario):

| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" | `middlewares/validar-jwt-cookies-sesion.js:60` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido" | `:34` |
| 401 | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." | `:38,46` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Token no válido - usuario no existe" | `helpers/estado-cuenta-sesion.js:20` (vía `:48-49`) |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" (`estatus: 0` o `email_validated: false`) | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" (`estatus` 2 o 3; no se borra la sesión) | `helpers/estado-cuenta-sesion.js:26` |
| 401 | `UNAUTHORIZED` | Authentication Required | "Sesión expirada - inicia sesión nuevamente" (`tokenVersion` distinto) | `middlewares/validar-jwt-cookies-sesion.js:52` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD en el middleware | `middlewares/validar-jwt-cookies-sesion.js:67-68` → `middlewares/error-handler.js:115-125` |

**Insignia (en prueba con Usuarios Fundadores, D5).** Las 4 rutas montan `requiereInsignia('fundador')` **después** de `verificarTokenSesion` (`routes/eventos.js:19-20`). El middleware (`middlewares/requiere-insignia.js:31-50`) consulta `Usuario.exists({ _id: req.usuario, 'insignias.tipo': 'fundador' })` en **cada request** (sin caché) y:
- sin la insignia → `403 INSIGNIA_REQUIRED` `title: "Forbidden"`, `detail: "Esta función está disponible por ahora solo para Usuarios Fundadores."`, con `insignia: "fundador"` en el cuerpo (`:47`; clase `errors/error-classes.js:91-95`);
- un fallo de BD consultando la insignia → `500 INTERNAL_ERROR` (nunca `403`, `:44-46`);
- si se invocara sin `req.usuario` (mal cableado) → `500 INTERNAL_ERROR` con el mensaje `"requiereInsignia requiere verificarTokenSesion antes"` (`:37-40`).

`INSIGNIA_REQUIRED` **no es un error de sesión**: la app debe mostrar «función aún no disponible» y **no** cerrar sesión ni refrescar. Cuando la función se abra a todos, el middleware se quita de las rutas (`routes/eventos.js:3`).

### Rate limiting del dominio

| Limiter | Archivo:línea | Ventana | Máximo | Clave | Código | `detail` del 429 |
|---|---|---|---|---|---|---|
| `floodLecturaIpLimiter` | `middlewares/rate-limiter.js:270-279` | 15 min | 3000 (env `FLOOD_LECTURA_IP_MAX`) | IP real | `FLOOD_BLOCKED` | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" |
| `floodEscrituraIpLimiter` | `middlewares/rate-limiter.js:282-291` | 15 min | 600 (env `FLOOD_ESCRITURA_IP_MAX`) | IP real | `FLOOD_BLOCKED` | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" |
| `eventosLecturaUsuarioLimiter` | `middlewares/rate-limiter.js:409-414` | 15 min | **100** | usuario (`req.usuario`, fallback IP real; `helpers/clave-limite.js:22-47`) | `READ_BLOCKED` | "Demasiadas solicitudes, intenta de nuevo más tarde" |
| `eventosEscrituraUsuarioLimiter` | `middlewares/rate-limiter.js:417-422` | 15 min | **30** | usuario (fallback IP real) | **`EVENTO_BLOCKED`** | "Demasiados cambios en tus eventos, intenta de nuevo más tarde" |

- Lectura (`GET /`, `GET /:id`): `floodLecturaIpLimiter` → `verificarTokenSesion` → `eventosLecturaUsuarioLimiter` → `requiereInsignia('fundador')` (`routes/eventos.js:19`).
- Escritura (`PUT`/`DELETE /:id/asistencia`): `floodEscrituraIpLimiter` → `verificarTokenSesion` → `eventosEscrituraUsuarioLimiter` → `requiereInsignia('fundador')` (`:20`). **Mismo cubo** para `PUT` y `DELETE`: «Voy a ir» y quitarlo comparten los 30/15 min por persona.
- Lectura y escritura del mismo usuario tienen cubos independientes (`test/eventos-rutas-rate-limiter.test.js:181-207`).
- Las 4 rutas usan un solo cubo por IP y el limiter por usuario va detrás de la sesión (`test/eventos-rutas-rate-limiter.test.js:66-87`).
- El 429 de los limiters **no trae `retry_after`** en el cuerpo; leer las cabeceras `Retry-After` y `RateLimit-*` (expuestas por CORS). `title: "Rate Limit Exceeded"`.

---

## [GET] /api/eventos

**Descripción:** Lista los eventos **aprobados** que caen en el rango pedido (`hoy`, `fin` o `30d`), ordenados por `inicio`, con los campos públicos y la parte personal del usuario (`voyAIr`, `recordatorioAt`).
**Archivo de ruta:** `routes/eventos.js:25-28`
**Controlador:** `controllers/eventos.js` — `eventosGet` (`:119-142`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`, sesión de usuario).
- Cadena de middlewares (en orden): `floodLecturaIpLimiter` → `verificarTokenSesion` → `eventosLecturaUsuarioLimiter` → `requiereInsignia('fundador')` → `query('cuando')` → `validarCampos` → `eventosGet` (`routes/eventos.js:19,25-28`).
- Insignia: `fundador` (en prueba con Usuarios Fundadores, D5).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `cuando` | string | No (default `fin` en el controlador, `controllers/eventos.js:122`) | `query('cuando', 'cuando debe ser uno de: hoy, fin, 30d').optional().custom((v) => ['hoy','fin','30d'].includes(v))` (`routes/eventos.js:26`; `CUANDO_EVENTOS`, `helpers/rango-eventos.js:9`). `optional()` sin opciones: solo omite `undefined`; `cuando=` (vacío), un valor fuera del enum o el parámetro repetido (`?cuando=hoy&cuando=fin`, llega arreglo) → `422 VALIDATION_FAILED` con `field: "cuando"`, `code: "field"` (test `test/integration/eventos-app.test.js:166-171`) |
| query | `origen` | string | No | **No se valida**; un valor desconocido cuenta como `menu`. En V3 no cambia la respuesta (lo registra V4d) (`routes/eventos.js:24,26-28`; test `:170`) |

**Rangos** (`rangoEventos`, `helpers/rango-eventos.js:21-30`; siempre en hora de Tlaxcala y con `desde` nunca anterior a `ahora`):
- `hoy`: `desde = ahora`, `hasta = medianoche de Tlaxcala` del día actual (fin del día).
- `fin` (default): `desde = max(ahora, viernes 18:00)`, `hasta = domingo 24:00` del **fin de semana actual o el próximo**. Cálculo: si hoy es domingo, el viernes es el de hace 2 días (el fin de semana en curso termina hoy); si no, el próximo viernes (`semana === 0 ? -2 : 5 - semana`). Entran eventos que tocan el rango aunque empiecen antes o terminen después.
- `30d`: `desde = ahora`, `hasta = medianoche de hoy + 29 días` (hoy + 29 días, inclusive hoy).
- La consulta filtra `revision: 'aprobado'`, `inicio < hasta` y `fin > desde`, y además `inicio > desde - 24h` como cota inferior del índice (ningún evento dura más de 24 h; `controllers/eventos.js:76-81`). Entran eventos en curso; los terminados (`fin <= ahora`) no salen.

**Comportamiento** (`controllers/eventos.js:119-142`):
1. `listaComun.obtener(`${cuando}:${diaTlaxcala(ahora)}`)` (`:122`): parte común en caché 60 s (`:89`), un registro por clave `cuando:día`, con vuelo único (peticiones simultáneas comparten una sola consulta, `helpers/cache-vuelo-unico.js:13-28`). Un fallo no se queda en caché (`:23-26`). A medianoche de Tlaxcala cambia el día y la clave, así que no se sirve la lista del día anterior (test `:202-217`).
2. Se filtra `e.fin > ahora` sobre lo cacheado (`:124`): un evento que terminó mientras estaba en caché deja de salir.
3. Se consultan las asistencias del usuario para los ids resultantes (`:125-127`); si hay alguna, se consultan aparte los que están `estado: 'cancelado'` en BD (`Evento.distinct`, `:129-131`) para no prometer recordatorios de eventos recién cancelados.
4. `responder(res, { data })` sin `msg` (`:132-138`). `data` es un arreglo ordenado por `inicio` (`inicio: 1, _id: 1`), máximo **200** eventos (`MAX_EVENTOS = 200`, `:21,81`), `[]` si no hay.

> **Nota sobre la caché y la cancelación:** el `estado` y el `aviso` devueltos salen de la parte común cacheada (pueden ir con retraso de hasta 60 s); la corrección de `cancelado` se usa **solo** para anular `recordatorioAt` (`datosDePersona` con el `estado` corregido, `:132-137`; test `:218-228`). La ficha (`GET /:id`) no tiene ese retraso. `voyAIr` y `recordatorioAt` siempre son frescos y por persona (test `:184-195`).

### Ejemplo de request
```http
GET /api/eventos?cuando=fin
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responder`, sin `msg`): `data` = arreglo de eventos con los campos de la lista cerrada + `voyAIr` + `recordatorioAt`:
```json
{
  "success": true,
  "data": [
    {
      "id": "65f1c2a3b4d5e6f7a8b9c0d1",
      "titulo": "Feria del pan",
      "inicio": "2027-02-07T01:00:00.000Z",
      "fin": "2027-02-07T05:30:00.000Z",
      "serie": "65f1c2a3b4d5e6f7a8b9c0aa",
      "lugar": "Explanada municipal",
      "localidad": {
        "municipio": "65f1c2a3b4d5e6f7a8b9c001",
        "municipioNombre": "Tlaxcala",
        "clave": "0001",
        "nombre": "Tlaxcala de Xicohténcatl"
      },
      "coordenadas": [-98.25, 19.35],
      "costo": "$80",
      "cartel": "TlaxApp/carteles-eventos/65f1c2a3b4d5e6f7a8b9c0d1/9f8e7d6c-5b4a-4321-9876-0fedcba98765",
      "estado": "programado",
      "aviso": null,
      "publicador": { "tipo": "tlaxapp", "nombre": "TlaxApp" },
      "asistentes": null,
      "voyAIr": true,
      "recordatorioAt": "2027-02-06T15:00:00.000Z"
    }
  ]
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

- `asistentes: null` cuando hay 4 o menos personas que tocaron «Voy a ir»; con 5 o más devuelve el número real (`test/integration/eventos-app.test.js:176-183`).
- Un evento cancelado **sigue apareciendo** en la lista mientras no haya terminado, con `estado: "cancelado"` y `aviso` (mientras `fin > ahora`; test `:145-155`).
- `recordatorioAt` es siempre `null` en cancelados, si ya se recordó, si la hora de recordar pasó o si el evento es inminente sin tiempo de aviso (test `:279-293,356-368`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "cuando", code: "field", message: "cuando debe ser uno de: hoy, fin, 30d" }` (incluye `cuando=` vacío y repetido) | `routes/eventos.js:26-27` → `middlewares/validar-campos.js:28` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" / "Token no válido - usuario no existe" / "Sesión expirada - inicia sesión nuevamente" | `middlewares/validar-jwt-cookies-sesion.js:60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 401 | `SESSION_REVOKED` | Authentication Required | "La sesión fue cerrada. Inicia sesión nuevamente." | `middlewares/validar-jwt-cookies-sesion.js:38,46` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:19`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:273-278` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:409-414` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (el `catch` pasa a `next`, `controllers/eventos.js:139-141`) o fallo consultando la insignia | `middlewares/error-handler.js:115-125` (`test/integration/eventos-app.test.js:441-450`) |

### Notas para el Frontend
- Encabezados: `Cookie: accessToken=…` (cookies `httpOnly`, `secure`, `sameSite: none`), `credentials: 'include'`. `GET` no pasa por CSRF; sí por CORS.
- `cuando` por defecto es `fin`; mandar explícitamente `hoy` o `30d` según la pestaña/filtro. No mandar `cuando=` vacío (422).
- La lista puede venir con hasta 60 s de retraso en `estado`/`aviso` (caché común); `voyAIr` y `recordatorioAt` siempre son frescos. Tras tocar «Voy a ir» o quitar, la app puede actualizar localmente `voyAIr`/`recordatorioAt` con la respuesta de la asistencia; no hace falta vaciar caché.
- `origen` se puede enviar (p. ej. `?origen=menu`) pero hoy se ignora; no usar su valor para condicionar la UI.
- `coordenadas` puede ser `null` si ni el evento ni su localidad tienen punto; si quieres mostrar el marcador, cae a `null` sin error.
- Sin resultado: `200` con `data: []`.
- `403 INSIGNIA_REQUIRED`: mostrar «aún no disponible» y **no** cerrar sesión ni refrescar. `401 SESSION_REVOKED`: no refrescar; ir al login. `401 UNAUTHORIZED`: intentar `/api/auth/refresh` una vez.

---

## [GET] /api/eventos/:id

**Descripción:** Ficha completa de un evento aprobado: lo mismo que un elemento de la lista más `descripcion` y `otrosDias` (demás días vivos de su serie). Sin caché. Un evento terminado también se abre (un enlace viejo debe funcionar).
**Archivo de ruta:** `routes/eventos.js:29`
**Controlador:** `controllers/eventos.js` — `eventoGet` (`:145-167`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena: `floodLecturaIpLimiter` → `verificarTokenSesion` → `eventosLecturaUsuarioLimiter` → `requiereInsignia('fundador')` → `param('id').isMongoId()` → `validarCampos` → `eventoGet` (`routes/eventos.js:19,21,29`).
- Insignia: `fundador` (D5).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El id del evento debe ser válido').isMongoId()` (`routes/eventos.js:21`) |

### Ejemplo de request
```http
GET /api/eventos/65f1c2a3b4d5e6f7a8b9c0d1
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`controllers/eventos.js:156-163`, sin `msg`): campos de la lista cerrada + `voyAIr` + `recordatorioAt` + `descripcion` + `otrosDias`:
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "titulo": "Feria del pan",
    "inicio": "2027-02-07T01:00:00.000Z",
    "fin": "2027-02-07T05:30:00.000Z",
    "serie": "65f1c2a3b4d5e6f7a8b9c0aa",
    "lugar": "Explanada municipal",
    "localidad": {
      "municipio": "65f1c2a3b4d5e6f7a8b9c001",
      "municipioNombre": "Tlaxcala",
      "clave": "0001",
      "nombre": "Tlaxcala de Xicohténcatl"
    },
    "coordenadas": [-98.25, 19.35],
    "costo": "$80",
    "cartel": "TlaxApp/carteles-eventos/65f1c2a3b4d5e6f7a8b9c0d1/9f8e7d6c-5b4a-4321-9876-0fedcba98765",
    "estado": "programado",
    "aviso": null,
    "publicador": { "tipo": "tlaxapp", "nombre": "TlaxApp" },
    "asistentes": 12,
    "descripcion": "Día 1\nPrograma completo en el atrio.",
    "otrosDias": [
      { "id": "65f1c2a3b4d5e6f7a8b9c0d2", "inicio": "2027-02-08T01:00:00.000Z", "estado": "programado" },
      { "id": "65f1c2a3b4d5e6f7a8b9c0d3", "inicio": "2027-02-09T01:00:00.000Z", "estado": "cancelado" }
    ],
    "voyAIr": false,
    "recordatorioAt": null
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

**Comportamiento exacto** (`controllers/eventos.js:145-167`):
- `buscarAprobado(req.params.id)` (`:99-103`): busca `{ _id, revision: 'aprobado' }` en BD sin caché. Si no existe o no está aprobado → `404 NOT_FOUND` "Evento no encontrado" (`:101`). Un borrador/pendiente/rechazado → mismo `404` (no revela su existencia).
- `descripcion`: string (puede ser `''` y multilínea).
- `otrosDias`: los demás días de la misma `serie` con `revision: 'aprobado'` y `fin > ahora`, ordenados por `inicio`, proyección `{ id, inicio, estado }` (`:152-154,160`). No incluye borradores ni terminados, pero **sí** un día cancelado con `fin > ahora` (con `estado: 'cancelado'`; test `:297-309`). `[]` si el evento no tiene serie.
- `voyAIr`/`recordatorioAt` según la asistencia del usuario (`datosDePersona`, `:94-97,150,161`).
- Los cambios se ven al momento (sin caché; test `:312-318`).
- Un evento terminado (`fin <= ahora`) se abre igual (test `:319-324`).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El id del evento debe ser válido" }` | `routes/eventos.js:21,29` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" (inexistente o no aprobado) | `controllers/eventos.js:101` (vía `:147`) |
| 401 | `UNAUTHORIZED` / `SESSION_REVOKED` | Authentication Required | Filas comunes de sesión de usuario | `middlewares/validar-jwt-cookies-sesion.js:38,46,60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:19`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:273-278` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:409-414` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (`controllers/eventos.js:164-166`) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Mismo cubo de lectura que `GET /api/eventos` (`eventosLecturaUsuarioLimiter`, 100/15 min por usuario).
- `otrosDias` sirve para la navegación de una serie/feria: enlazar cada `id` a su propia ficha. Incluye días cancelados marcados con `estado: "cancelado"`; no incluye borradores ni terminados.
- `descripcion` no está en la lista: solo en la ficha.
- Como no hay caché, tras un aviso de cambio (V4) esta ficha muestra el dato nuevo al instante.

---

## [PUT] /api/eventos/:id/asistencia

**Descripción:** «Voy a ir»: crea la asistencia del usuario a un evento aprobado. **Idempotente** (repetir no cambia nada, ni el recordatorio). No exige body. Hoy no envía ningún aviso (V4).
**Archivo de ruta:** `routes/eventos.js:30`
**Controlador:** `controllers/eventos.js` — `asistenciaPut` (`:170-197`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `eventosEscrituraUsuarioLimiter` → `requiereInsignia('fundador')` → `param('id').isMongoId()` → `validarCampos` → `asistenciaPut` (`routes/eventos.js:20-21,30`).
- Insignia: `fundador` (D5). Rate limiter por usuario: `eventosEscrituraUsuarioLimiter` (30/15 min; compartido con `DELETE /:id/asistencia`), código `EVENTO_BLOCKED`.

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El id del evento debe ser válido').isMongoId()` (`routes/eventos.js:21`) |

Sin body.

### Ejemplo de request
```http
PUT /api/eventos/65f1c2a3b4d5e6f7a8b9c0d1/asistencia
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responderAsistencia`, `controllers/eventos.js:105-114`, sin `msg`):
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "voyAIr": true,
    "recordatorioAt": "2027-02-06T15:00:00.000Z",
    "asistentes": 6
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

(Ojo: el `id` de `data` es el del evento, no el de la asistencia; `asistentes` es `null` si hay menos de 5.)

**Comportamiento exacto** (`controllers/eventos.js:170-197`):
1. `buscarAprobado(id)` (`:172`): `404 NOT_FOUND` "Evento no encontrado" si no existe o no está aprobado.
2. Si `evento.estado === 'cancelado'` → `409 EVENTO_CANCELADO` (`:173`; `detail: "El evento está cancelado"`).
3. Si `evento.fin <= ahora` → `409 EVENTO_TERMINADO` (`:174`; `detail: "El evento ya terminó"`). No crea nada.
4. Si ya existe la asistencia (`findOne({ evento, usuario })`, `:177`), no cambia nada (ni `recordarAt` ni `versionAvisada`), devuelve la actual (`:193`).
5. Si no existe, crea `AsistenciaEvento` (`:180-186`) con:
   - `recordarAt = calcularRecordatorio(evento.inicio.getTime())` (`helpers/recordatorio-evento.js:23-31`), que puede ser `null` si ya no da tiempo;
   - `versionAvisada = evento.version` (la versión leída; si el evento cambia justo ahora, V4 le avisa, `:183-184`);
   - `expiraAt = expiracionAsistencia(evento.fin)` = `fin + 90 días` (`models/AsistenciaEvento.js:15`).
6. Si dos toques simultáneos chocan en el índice único `(evento, usuario)`, el `E11000` se trata como éxito: se relee la asistencia ganadora y se responde `200` (`:187-191`; test `:350-355,388-417`).
7. Respuesta vía `responderAsistencia` (`:105-114`): `datosDePersona(evento, asistencia)` calcula `voyAIr: true` y `recordatorioAt` solo si `recordarAt > ahora && !recordadoAt && estado !== 'cancelado'`; `asistentes` cuenta con `contarAsistentes` y aplica `asistentesVisibles` (umbral 5).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El id del evento debe ser válido" }` | `routes/eventos.js:21,30` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" (inexistente o no aprobado) | `controllers/eventos.js:101` (vía `:172`) |
| 409 | `EVENTO_CANCELADO` | Conflict | "El evento está cancelado" | `controllers/eventos.js:173` (clase `errors/error-classes.js:208-212`) |
| 409 | `EVENTO_TERMINADO` | Conflict | "El evento ya terminó" | `controllers/eventos.js:174` (clase `errors/error-classes.js:215-219`) |
| 401 | `UNAUTHORIZED` / `SESSION_REVOKED` | Authentication Required | Filas comunes de sesión de usuario | `middlewares/validar-jwt-cookies-sesion.js:38,46,60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:20`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:285-289` |
| 429 | `EVENTO_BLOCKED` | Rate Limit Exceeded | "Demasiados cambios en tus eventos, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:417-422` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD u otro no controlado (`controllers/eventos.js:194-196`) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Es un **PUT idempotente**: sirve tanto para «confirmar asistencia» como para reintentar; no alterna (para quitar está `DELETE /:id/asistencia`).
- `recordatorioAt` puede ser `null` incluso en un evento futuro (si el evento es inminente y ya no da tiempo). **Null es válido**: no mostrar «te recordaremos» si viene `null`.
- El mismo cubo de `eventosEscrituraUsuarioLimiter` (30/15 min) se comparte con `DELETE /:id/asistencia`; con 30 cambios → `429 EVENTO_BLOCKED`.
- Un evento terminado o cancelado no admite «Voy a ir» (`409`); la UI debe ocultar el botón (o usar `estado` y `fin <= ahora`).
- En V3 no se dispara ningún correo/push/notificación; el `recordarAt` queda guardado para V4.

---

## [DELETE] /api/eventos/:id/asistencia

**Descripción:** Quita «Voy a ir» del usuario en un evento aprobado. **Idempotente** (si no había asistencia, no falla). Se permite incluso en eventos cancelados o terminados. Sin body.
**Archivo de ruta:** `routes/eventos.js:31`
**Controlador:** `controllers/eventos.js` — `asistenciaDelete` (`:200-208`)

### Autenticación y permisos
- Requiere token: **Sí** (cookie `accessToken`).
- Cadena: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `eventosEscrituraUsuarioLimiter` → `requiereInsignia('fundador')` → `param('id').isMongoId()` → `validarCampos` → `asistenciaDelete` (`routes/eventos.js:20-21,31`).
- Insignia: `fundador` (D5). Mismo limiter por usuario que `PUT /:id/asistencia` (`EVENTO_BLOCKED`, mismo cubo).

### Parámetros de entrada
| Ubicación (body/params/query) | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `id` | MongoId | Sí | `param('id', 'El id del evento debe ser válido').isMongoId()` (`routes/eventos.js:21`) |

Sin body.

### Ejemplo de request
```http
DELETE /api/eventos/65f1c2a3b4d5e6f7a8b9c0d1/asistencia
Cookie: accessToken=eyJhbGciOiJIUzI1NiJ9…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: **200**
- Cuerpo (`responderAsistencia`, `controllers/eventos.js:105-114`, sin `msg`):
```json
{
  "success": true,
  "data": {
    "id": "65f1c2a3b4d5e6f7a8b9c0d1",
    "voyAIr": false,
    "recordatorioAt": null,
    "asistentes": 5
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

**Comportamiento exacto** (`controllers/eventos.js:200-208`):
1. `buscarAprobado(id)` (`:202`): `404 NOT_FOUND` "Evento no encontrado" si no existe o no está aprobado (un borrador también da 404). No comprueba `estado` ni `fin`: se permite quitar la asistencia en un evento cancelado o terminado (test `:376-387,418-431`).
2. `AsistenciaEvento.deleteOne({ evento, usuario })` (`:203`): borra solo la del usuario de la sesión; si no existía, no falla (idempotente).
3. `responderAsistencia(res, evento, null)` (`:204`) → `voyAIr: false`, `recordatorioAt: null`, `asistentes` real o `null` si < 5 (ya descontado).

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación"; `errors[0] = { field: "id", code: "field", message: "El id del evento debe ser válido" }` | `routes/eventos.js:21,31` → `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Evento no encontrado" (inexistente o no aprobado) | `controllers/eventos.js:101` (vía `:202`) |
| 401 | `UNAUTHORIZED` / `SESSION_REVOKED` | Authentication Required | Filas comunes de sesión de usuario | `middlewares/validar-jwt-cookies-sesion.js:38,46,60,34,52`; `helpers/estado-cuenta-sesion.js:20` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta no activada. El usuario debe verificar su cuenta" | `helpers/estado-cuenta-sesion.js:23` |
| 403 | `ACCOUNT_RESTRICTED` | Forbidden | "Tu cuenta está restringida" | `helpers/estado-cuenta-sesion.js:26` |
| 403 | `INSIGNIA_REQUIRED` | Forbidden | "Esta función está disponible por ahora solo para Usuarios Fundadores." (`extras.insignia: "fundador"`) | `middlewares/requiere-insignia.js:47` (ruta `routes/eventos.js:20`) |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:285-289` |
| 429 | `EVENTO_BLOCKED` | Rate Limit Exceeded | "Demasiados cambios en tus eventos, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:417-422` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | error de BD no controlado (`controllers/eventos.js:205-207`; test `test/integration/eventos-app.test.js:451-459`) | `middlewares/error-handler.js:115-125` |

### Notas para el Frontend
- Se puede llamar repetidamente sin error (`200` las veces que sea) y en un evento que ya terminó o se canceló (útil para que el usuario salga de la lista de asistentes).
- Mismo cubo `eventosEscrituraUsuarioLimiter` que el `PUT`: 30 cambios (altas + bajas) por 15 min.
- La respuesta trae el `asistentes` actualizado para refrescar el contador local.
- No dispara notificaciones ni correos.
