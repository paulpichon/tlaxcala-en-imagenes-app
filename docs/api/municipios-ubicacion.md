# Municipios, localidades y ubicación (`/api/municipios`, `/api/ubicacion`)

Volver al [índice](README.md). Convenciones globales: [README § Convenciones globales](README.md#convenciones-globales).

Montaje: `models/server.js:142` (municipios) y `:144` (ubicación). Modelos: `models/Municipio.js` (60 municipios, localidades embebidas, `geometry` GeoJSON) y `models/Asentamiento.js` (barrios, colonias y secciones dentro de una localidad; `geometry` de 318 de los 460 de INEGI + 2dsphere `:68`). Los polígonos (`geometry`) **nunca** se devuelven en estas rutas.

> **Revisión 2026-12-31 (Asentamientos: `POST /api/ubicacion/reverse` — delta del sincronizador).** La ruta y su forma de respuesta **no cambian**; cambia la resolución de `localidad_cercana` (commits `89c100e` y `29cd94f`): **primero se busca el polígono del asentamiento** que contiene el punto (`Asentamiento.geometry`, 2dsphere `$geoIntersects`, filtrado por `municipio`, `controllers/ubicacion.js:24-32` `encontrarLocalidadPorAsentamiento`); si lo encuentra, sugiere la **localidad de esa colonia** (`localidadClave` del asentamiento, buscada en `municipio.localidades` y pasada por `encontrarLocalidadCercana`, `:30-31`, con su `location`). Por eso en una ciudad ya no gana un rancho vecino más cercano (test `test/integration/asentamientos.test.js`: «dentro de una colonia sugiere su localidad, no el rancho más cercano»). Si ningún asentamiento contiene el punto (solo **318 de 460** asentamientos de INEGI tienen polígono; los agregados desde el panel, `origen: 'tlaxapp'`, no lo tienen; **21 municipios no tienen ningún asentamiento**), cae a la localidad más cercana por haversine como antes (`controllers/ubicacion.js:100-102`). `distancia_metros` sigue siendo la distancia al punto de referencia de la **localidad** (`location`), no al polígono; el asentamiento **no se devuelve** en la respuesta (forma `data: { municipio, localidad_cercana, metodo, precision }` sin cambios; test de claves exactas en `test/integration/asentamientos.test.js`). El 422 de `lat`/`lng` es `VALIDATION_FAILED` (ver tabla). Detalle con citas en `2026-12-31_12-40-00_documentacion-endpoints.md`.

> **Ejemplos:** **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**.

---

## [GET] /api/municipios

**Descripción:** Catálogo de municipios de Tlaxcala, ordenado por `nombreMunicipio`, sin `geometry` ni `localidades`.
**Archivo de ruta:** `routes/municipios.js:9`
**Controlador:** `controllers/municipios.js` — `obtenerMunicipios` (línea 7)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `catalogoUsuarioLimiter` → `obtenerMunicipios`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / **3000** por IP (env `FLOOD_LECTURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `catalogoUsuarioLimiter`, 15 min / 100, código `READ_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
GET /api/municipios
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Municipios obtenidos correctamente",
  "data": {
    "municipios": [
      {
        "_id": "6650c3f0c2a3b4c5d6e7f8a9",
        "claveEntidad": 29,
        "nombreEntidad": "Tlaxcala",
        "claveMunicipio": 9,
        "nombreMunicipio": "Apizaco",
        "codigoPostal": "90300"
      }
    ]
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:341-346` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener los municipios" | `controllers/municipios.js:21` |

### Notas para el Frontend
- Lista completa (60 elementos), no paginada.
- `claveMunicipio` es número en la base, no string con ceros.
- Mismo controlador que `GET /api/ubicacion` (duplicado de ruta).

---

## [GET] /api/municipios/:claveMunicipio/localidades

**Descripción:** Localidades (catálogo INEGI) de un municipio, identificado por su clave numérica.
**Archivo de ruta:** `routes/municipios.js:15`
**Controlador:** `controllers/municipios.js` — `obtenerLocalidadesPorMunicipio` (línea 26)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `catalogoUsuarioLimiter` → `check('claveMunicipio').isInt({min:1, max:60})` → `validarCampos` → `obtenerLocalidadesPorMunicipio`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / **3000** por IP (env `FLOOD_LECTURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `catalogoUsuarioLimiter`, 15 min / 100, código `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `claveMunicipio` | entero (string) | Sí | `isInt({min:1, max:60})`; `"La clave del municipio debe ser un numero entre 1 y 60"` → 422. Acepta ceros a la izquierda (`"034"`) (verificado con `validator`) |

### Ejemplo de request
```http
GET /api/municipios/9/localidades
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "msg": "Localidades obtenidas correctamente",
  "data": {
    "municipio": "Apizaco",
    "localidades": [
      {
        "clave": "0024",
        "nombre": "Apizaco",
        "altitud": 2370,
        "location": { "type": "Point", "coordinates": [-98.147, 19.417] }
      }
    ]
  }
}
```

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:341-346` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La clave del municipio debe ser un numero entre 1 y 60" | `routes/municipios.js:15` + `middlewares/validar-campos.js:28` |
| 404 | `NOT_FOUND` | Resource Not Found | "Municipio no encontrado" | `controllers/municipios.js:37` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener las localidades" | `controllers/municipios.js:49` |

### Notas para el Frontend
- El parámetro es la **clave numérica** del municipio (1–60), no el `_id`.
- Las claves de localidad (`clave`) son de 4 dígitos (`"0024"`) y solo son únicas dentro del municipio.
- La lista no está paginada. Cada localidad incluye `location` (GeoJSON `[lng, lat]`).

---

## [POST] /api/ubicacion/reverse

**Descripción:** Geolocalización inversa. Dado un punto (lat/lng), devuelve el municipio que lo contiene (intersección exacta o, como respaldo, cercanía de 100 m) y la localidad: **desde 2026-12-31 (Asentamientos)**, si el punto cae dentro del polígono de un asentamiento (barrio/colonia), la localidad de esa colonia; si no, la localidad más cercana dentro de ese municipio (haversine en JS).
**Archivo de ruta:** `routes/ubicacion.js:11`
**Controlador:** `controllers/ubicacion.js` — `obtenerMunicipioPorCoords` (línea 55); helpers `encontrarLocalidadPorAsentamiento` (`:24-32`), `encontrarLocalidadCercana` (`:36-53`)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodEscrituraIpLimiter` → `verificarTokenSesion` → `catalogoUsuarioLimiter` → `check('lat').isFloat().notEmpty()` → `check('lng').isFloat().notEmpty()` → `validarCampos` → `obtenerMunicipioPorCoords`.
- Rate limiters:
  - `floodEscrituraIpLimiter` (`middlewares/rate-limiter.js:282-291`), 15 min / **600** por IP (env `FLOOD_ESCRITURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `catalogoUsuarioLimiter`, 15 min / 100, código `READ_BLOCKED`.

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `lat` | number (o string numérico) | Sí | `isFloat()` + `notEmpty()`; `"La latitud es obligatoria y debe ser un número"` → 422 |
| body | `lng` | number (o string numérico) | Sí | `isFloat()` + `notEmpty()`; `"La longitud es obligatoria y debe ser un número"` → 422 |

**Sin validación de rango** (no se comprueba que lat esté entre -90 y 90, etc.). Coordenadas fuera de México devuelven 404.

### Ejemplo de request
```http
POST /api/ubicacion/reverse
Content-Type: application/json
Cookie: accessToken=…

{ "lat": 19.417, "lng": -98.147 }
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200`
```json
{
  "success": true,
  "data": {
    "municipio": {
      "_id": "6650c3f0c2a3b4c5d6e7f8a9",
      "claveEntidad": 29,
      "nombreEntidad": "Tlaxcala",
      "claveMunicipio": 9,
      "nombreMunicipio": "Apizaco",
      "codigoPostal": "90300"
    },
    "localidad_cercana": { "clave": "0024", "nombre": "Apizaco", "distancia_metros": 120 },
    "metodo": "database_geo_intersect",
    "precision": "exacta"
  }
}
```
Si la intersección falla y el respaldo de cercanía sí encuentra municipio: `"metodo": "database_geo_near_fallback"`, `"precision": "aproximada (radio 100m)"`. `localidad_cercana` puede ser `null`.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:282-291` |
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js` (`catalogoUsuarioLimiter`) |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La latitud es obligatoria y debe ser un número" / "La longitud es obligatoria y debe ser un número" | `routes/ubicacion.js:14-15` |
| 404 | `NOT_FOUND` | Resource Not Found | "Ubicación fuera de la zona de cobertura (Tlaxcala)" | `controllers/ubicacion.js:98` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error interno al obtener la ubicación" (incluye coordenadas inválidas que rechaza MongoDB, derivado) | `controllers/ubicacion.js:118` |

### Notas para el Frontend
- Es un `POST` de solo lectura: no escribe en la base.
- `precision` distingue exacta (`"exacta"`) de aproximada (`"aproximada (radio 100m)"`). Muéstralo al usuario si lo necesitas.
- El `municipio` devuelto no incluye `geometry` ni `localidades`.
- **Resolución de `localidad_cercana` (2026-12-31):** 1) si el punto cae dentro del polígono (`geometry`, 2dsphere) de un `Asentamiento` de ese municipio, se devuelve la localidad del asentamiento (su `localidadClave` en el catálogo, con su `location`); 2) si ningún asentamiento lo contiene (p. ej. colonia sin polígono, colonia agregada desde el panel, o municipio sin asentamientos — 21 de 60), la localidad más cercana por haversine, como antes. `localidad_cercana` sigue siendo `{ clave, nombre, distancia_metros }` (o `null`): la `distancia_metros` se mide al `location` de la **localidad**, no al polígono. El asentamiento **no** aparece en la respuesta ni hay campos nuevos.
- **Privacidad:** el backend guarda posteos con coordenadas redondeadas a 3 decimales; este endpoint recibe coordenadas exactas, por lo que el cliente no debería persistirlas.

---

## [GET] /api/ubicacion

**Descripción:** Mismo catálogo que `GET /api/municipios`.
**Archivo de ruta:** `routes/ubicacion.js:23`
**Controlador:** `controllers/municipios.js` — `obtenerMunicipios` (línea 7)

### Autenticación y permisos
- Requiere token: **Sí**.
- Cadena de middlewares: `floodLecturaIpLimiter` → `verificarTokenSesion` → `catalogoUsuarioLimiter` → `obtenerMunicipios`.
- Rate limiters:
  - `floodLecturaIpLimiter` (`middlewares/rate-limiter.js:270-279`), 15 min / **3000** por IP (env `FLOOD_LECTURA_IP_MAX`), código `FLOOD_BLOCKED`.
  - `catalogoUsuarioLimiter`, 15 min / 100, código `READ_BLOCKED`.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```http
GET /api/ubicacion
Cookie: accessToken=…
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código de estado: `200` — misma forma que `GET /api/municipios`.

### Códigos de error posibles
| Status | code | title | detail | Dónde se lanza |
|---|---|---|---|---|
| 429 | `READ_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:341-346` |
| 429 | `FLOOD_BLOCKED` | Rate Limit Exceeded | "Demasiadas solicitudes desde esta conexión, intenta de nuevo más tarde" | `middlewares/rate-limiter.js:270-279` |
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay token en la petición" / "Token no válido" | `middlewares/validar-jwt-cookies-sesion.js:60,34` |
| 401 / 403 / 500 | `SESSION_REVOKED` · `ACCOUNT_RESTRICTED` · `FORBIDDEN` · `INTERNAL_ERROR` | — | Errores comunes de la sesión (sesión cerrada o vencida, cuenta restringida o no activada, fallo de BD): ver [README § Errores comunes de la sesión de usuario](README.md#errores-comunes-de-la-sesión-de-usuario) | `middlewares/validar-jwt-cookies-sesion.js:38,46,48-49,67-68` |
| 500 | `INTERNAL_ERROR` | Internal Server Error | "Error al obtener los municipios" | `controllers/municipios.js:21` |

### Notas para el Frontend
- Ruta duplicada con `/api/municipios`. Usa una sola en el cliente.
