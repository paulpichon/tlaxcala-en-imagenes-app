---
title: "Contrato API — auditoría completa frontend ↔ backend (2026-12-10)"
type: technical-analysis
status: working
created: "2026-12-10"
---

# Auditoría de contrato API — frontend ↔ backend

**Fecha:** 2026-12-10
**Alcance:** todas las llamadas a la API de la red social desde este repo (`/api/*`), excluyendo `/api/v1/admin/*` (panel, fuera de este repo).
**Fuente de verdad (externa, solo lectura):** `C:\Users\paul1\Documents\TlaxApp\Backend\login-autenticacion`
- `docs/api/inventario-endpoints.json` — `"actualizado": "2026-12-10"`, `"total": 100`
- `docs/api/README.md` — generado 2026-12-04, "Total de endpoints documentados: 99"
- `docs/api/<dominio>.md` y `docs/specs/SPECS-*.md`

> **Delta canon ↔ canon (no es del frontend):** el `inventario-endpoints.json` declara **100** entradas, el `README.md` del backend dice **99** y su tabla de dominios no lista `GET /api/followers/sugerencias` (la entrada que cierra la diferencia). **[DOCUMENTACIÓN REQUIERE VERIFICACIÓN]** en el repo del backend; este reporte usa el inventario (100) como referencia de existencia de rutas.

---

## 1. Cobertura declarada

| Métrica | Valor |
|---|---|
| Endpoints de `/api/*` en el contrato canónico (sin panel) | **66** |
| Endpoints distintos llamados por el frontend | **59** |
| Puntos de llamada inventariados (expresiones `apiGet`/`apiPost`/`apiPut`/`apiPatch`/`apiDelete` + `fetch` directo) | **70** |
| Endpoints del contrato sin ninguna llamada | **7** (§5) |
| Endpoints con hallazgo | **7** |
| Endpoints que coinciden sin hallazgo | **52** |

**Método de inventario (sin muestreo).** Búsqueda exhaustiva de `apiGet|apiPost|apiPut|apiPatch|apiDelete|fetchWithAuth|apiUrl(|fetch(` sobre `src/**/*.{ts,tsx}` (233 coincidencias), seguida de lectura completa de los 30 archivos con llamadas:

- `src/lib/apiClient.ts`, `src/lib/actions.ts`, `src/lib/catalogos.ts`, `src/lib/dispositivos.ts`
- `src/context/AuthContext.tsx`, `NotificacionesContext.tsx`, `NuevosUsuariosContext.tsx`, `FollowContext.tsx`, `FavoritoContext.tsx`
- `src/app/hooks/`: `useComentarios`, `useNotifications`, `useSesionesActivas`, `usePushNotifications`, `useCrearPosteo`, `useEditarPerfil`, `usePreferenciasNotificaciones`, `useUsuarioPerfil`, `useObtenerUbicacion`, `useInfinitePosts`, `useLikes`, `useLikesModal`
- `src/app/components/`: `perfil/PublicacionesUsuarioGrid`, `perfil/ImageModal`, `perfil/FollowingModal`, `perfil/FollowersModal`, `posteo/EditarPosteoModal`, `ModalOpcionesPublicacion`, `reportes/ModalReportePublicacion`, `configuracion/cambiar-password/CambiarPassword`, `configuracion/eliminar-cuenta-usuario/EliminarCuenta`, `configuracion/ayuda-y-soporte/AyudaSoporte`, `favoritos/Favoritos`, `CambiarImagenModal`, `PosteoCard`, `PosteoDetalle`, `ManualMunicipioSelector`, `inicio/SugerenciasSeguir`, `inicio/PublicacionUsuario`, `notifications/Notificaciones`
- `src/app/cuentas/`: `login/components/FormularioLogin`, `login/components/PasswordOlvidadaClient`, `login/restablecer-password/components/Formulario`, `crear-cuenta/components/FormularioRegistro`, `crear-cuenta/components/VerificacionCuenta`
- `src/app/posteo/[idposteo]/page.tsx` (único `fetch` fuera de `apiClient.ts`, en `generateMetadata`)

**Cuenta de control.** 66 − 7 sin uso = 59 llamados. ✓

---

## 2. Resumen por severidad

| Severidad | Nº | Hallazgos |
|---|---|---|
| 🔴 | 0 | — |
| 🟠 | 3 | H1 `isDuplicateKey` con el code equivocado · H2 decisión por `detail` en login · H3 payload de reportes con `null` explícito |
| 🟡 | 8 | H4–H11 |
| 🟢 | 4 | H12–H15 |

**Conclusión:** no hay llamadas rotas. Ninguna ruta ni método es inexistente; ningún payload es rechazado de forma determinista; la autenticación está bien supuesta en todos los casos (cookies httpOnly + `credentials: 'include'`, sin `Authorization`). Los defectos son de **manejo de error por `code`** y **drift documental**.

---

## 3. Hallazgos

### 🟠 H1 — `isDuplicateKey` no reconoce el código real del alta de usuario

- **Frontend:** `src/app/cuentas/crear-cuenta/components/FormularioRegistro.tsx:116` usa `isDuplicateKey(err, 'correo')`; el helper vive en `src/lib/apiClient.ts:170,180-189` y exige `errors[].code === 'DUPLICATE_KEY'`.
- **Contrato:** `login-autenticacion/docs/api/usuarios.md:149` — el 409 de `POST /api/usuarios` viaja con `errors: [{ field: "correo", code: "duplicate", message: "El correo ya está registrado" }]`. El código `DUPLICATE_KEY` solo lo emite el handler genérico de `E11000` (`README.md`, tabla de errores del `error-handler`), **no** el validador de correo.
- **Impacto:** la rama que marca el campo `correo` en rojo ("Este correo electrónico ya existe…") **nunca se ejecuta**; el 409 cae al `else` y se muestra `detail` como error general. Funciona, pero degradado y en contra del contrato: `AGENTS.md` da `isDuplicateKey` como el patrón canónico para duplicados y aquí el helper es el equivocado para el endpoint.
- **Acción sugerida:** aceptar también `errors[].code === 'duplicate'` (y `field === 'correo'`) en el helper o en el call site.

### 🟠 H2 — El login decide por `detail` en un 403

- **Frontend:** `src/app/cuentas/login/components/FormularioLogin.tsx:71-74`:
  ```ts
  } else if (code === ApiErrorCode.FORBIDDEN && error.data.detail === 'Cuenta no verificada') { … }
  else if (code === ApiErrorCode.FORBIDDEN && error.data.detail === 'Cuenta no activada') { … }
  ```
- **Contrato:** `login-autenticacion/docs/api/auth.md:185-186` — `403 FORBIDDEN` con `detail` literal `"Cuenta no verificada"` (`email_validated: false`) y `"Cuenta no activada"` (`estatus ≠ 1`). **Los dos comparten `code`**, y la misma tabla advierte que el login **no** usa `ACCOUNT_RESTRICTED` (ese solo lo emiten la validación de sesión y el refresh).
- **Impacto:** las cadenas coinciden hoy con el canon, así que la UI funciona; pero es exactamente el patrón que el invariante 5 prohíbe (decidir por `detail`). Cualquier retoque de copy en el backend rompe silenciosamente los dos avisos.
- **Acción sugerida:** pedir al backend dos `code` distintos para esas dos causas (p. ej. `EMAIL_NOT_VERIFIED` / `ACCOUNT_INACTIVE`) y migrar el `else if` a `code`. Mientras no existan, dejar un comentario `[DEUDA: depende de detail]` y un test de contrato.

### 🟠 H3 — Reportes envía `descripcion: null` explícito

- **Frontend:** `src/app/components/reportes/ModalReportePublicacion.tsx:98-101`:
  ```ts
  const body = { categoria: data.categoria,
                 descripcion: data.categoria === "otro" ? (data.descripcion ?? null) : null };
  ```
- **Contrato:** `docs/api/reportes.md:27,41` describe `check('descripcion')` como **opcional**, `isString()`, `trim()`, máx. 200. Con `express-validator`, `.optional()` sin opciones **solo omite `undefined`**, de modo que un `null` explícito entra a `isString()` y fallaría con `422 VALIDATION_FAILED`. En cambio `docs/specs/SPECS-REPORTES.md:53` afirma que «Valores `null`/`''`/ausentes con otra categoría se normalizan a `null` en la BD».
- **Impacto:** las dos fuentes canónicas **no coinciden** sobre si `null` es aceptable. Si manda `reportes.md`, **todo reporte que no sea de categoría `otro` responde 422** y la función está rota salvo en ese caso.
- **Acción sugerida:** `[REQUIERE VERIFICACIÓN MANUAL]` — confirmar en ejecución un `POST /api/reportes/:id` con `{ categoria: "spam", descripcion: null }`. Si da 422, **omitir la clave** cuando no aplique (`{ categoria }` a secas) y alinear `reportes.md` con `SPECS-REPORTES.md`. Severidad subiría a 🔴 si se confirma el 422.

### 🟡 H4 — Reintento por `409 CONFLICT` en `PUT /api/usuarios/update` sobre un error que el backend no emite

- **Frontend:** `src/app/hooks/useEditarPerfil.ts:134-144` reintenta hasta 2 veces si `code === 'CONFLICT'` y `errors[].some(e => e.field === 'url')`. Compara el `code` con string literal en vez de usar `isDuplicateKey`.
- **Contrato:** `docs/api/usuarios.md:228-238` — la tabla de errores de `PUT /api/usuarios/update` **no incluye 409**. Una colisión de `url` termina en `500 INTERNAL_ERROR` "Hubo un problema al procesar la solicitud" *después de 3 reintentos internos del controlador* (`usuarios.md:238`).
- **Impacto:** el reintento es código muerto; el usuario ve el error genérico del 500. Sin daño funcional, pero la intención (resolver el conflicto de slug) no se cumple.
- **Acción:** eliminar el bucle o documentar que el conflicto de slug ya no es recuperable desde el cliente.

### 🟡 H5 — `useLikes` decide el estado por el texto de `msg`

- **Frontend:** `src/app/hooks/useLikes.ts:28-32` compara `data.msg === "Like añadido"` / `"Like eliminado"` para actualizar el contador.
- **Contrato:** `docs/api/likes.md:39,43` confirma esos mensajes literales en el 200, y la nota `likes.md:59-60` recomienda «si el frontend pierde sincronía, invertir el estado / refrescar», sin depender del texto.
- **Impacto:** funciona hoy; cualquier ajuste de copy del backend deja el botón de like sin actualizar contador. No es error-por-`detail`, pero es el mismo acoplamiento frágil.
- **Acción:** invertir el estado local por `code`/respuesta exitosa y refetch opcional de `GET /api/likes/posteo/:id` (hoy sin uso).

### 🟡 H6 — Payload de posteos envía campos que el inventario no lista

- **Frontend:** `src/app/hooks/useCrearPosteo.ts:181-183` (`ciudad`, `estado`, `pais` en el `FormData`) y `src/app/components/posteo/EditarPosteoModal.tsx:302-304` (mismos campos en el JSON del `PUT`).
- **Contrato:** `docs/api/posteos.md:284` y `:414` los declaran **opcionales y sin validación** (`pais` se guarda como `"México"` si no viene), pero `docs/api/inventario-endpoints.json` (entradas `POST /api/posteos` y `PUT /api/posteos/:id`) **no los lista**.
- **Impacto:** ningún rechazo; el comportamiento es correcto. Es drift del inventario machine-readable, la fuente que consumen generadores y tests de contrato.
- **Acción:** añadirlos al inventario (backend) o dejar de enviarlos (frontend) — el contrato real los soporta, así que lo barato es documentarlos.

### 🟡 H7 — `403 FORBIDDEN` mapeado a "tu sesión ya no es válida" en step-up de contraseña

- **Frontend:** `src/app/components/configuracion/cambiar-password/CambiarPassword.tsx:98-101` y `src/app/components/configuracion/eliminar-cuenta-usuario/EliminarCuenta.tsx:74-75` responden a `isForbidden(err)` con «Tu sesión ya no es válida. Inicia sesión de nuevo…».
- **Contrato:** el `403 FORBIDDEN` "No hay refresh token" **se eliminó** de `PUT /api/usuarios/password` y `DELETE /api/usuarios/delete` (`usuarios.md:312,382`; la cookie `refreshToken` ya no se lee: `usuarios.md:258,261,335`). El único 403 que queda en esas rutas es "Cuenta no activada. El usuario debe verificar su cuenta" (`usuarios.md:77`).
- **Impacto:** mensaje incorrecto para la única causa alcanzable. Además el inventario del backend todavía describe esos endpoints como `auth: "usuario + cookie refresh"` con `403 sin refresh`, lo que mantiene viva la suposición.
- **Acción:** cambiar el texto a "Tu cuenta necesita verificación/activación" y corregir el inventario.

### 🟡 H8 — Espejo `docs/api/` desactualizado (drift del espejo)

Este repo mantiene un espejo de la referencia; el canon es el backend. Diferencias encontradas:

| Elemento | Espejo (`Frontend/.../docs/api`) | Canon (`Backend/.../docs/api`) |
|---|---|---|
| `README.md` | 2026-11-27, **90** endpoints | 2026-12-04, 99 (+ inventario 100) |
| `inventario-endpoints.json` | `"total": 90` | `"total": 100`, `"actualizado": "2026-12-10"` |
| `followers/sugerencias` | ausente del inventario y de `followers.md` | presente (`followers.md:250-293`) |
| `admin-campanas.md` | **no existe** | existe (9 endpoints) |
| Snapshots `2026-12-03_*`, `2026-12-04_*` | ausentes | presentes |
| `PUT /api/usuarios/password`, `DELETE /api/usuarios/delete` | `auth: "usuario + cookie refresh"` + `403 sin refresh` | sin `refreshToken`, sin ese 403 (`usuarios.md:258,312,332`) |

- **Impacto:** quien consulte el espejo en este repo no ve `sugerencias` (que el frontend **sí** llama: `SugerenciasSeguir.tsx:33`) ni el estado actual del step-up. Un revisor que confíe en el espejo concluiría que `/api/followers/sugerencias` no existe.
- **Acción:** promover la sincronización con aprobación humana (no se toca aquí).

### 🟢 H9 — `Favoritos` silencia los errores

- **Frontend:** `src/app/components/favoritos/Favoritos.tsx:39-41` — `catch { console.error(...) }`, sin `getUserMessage` ni estado de error.
- **Contrato/estándar:** `AGENTS.md` § *Error Handling* pide exponer `{ error, clearError }` y usar los helpers. Sin impacto de contrato; inconsistencia interna.

### 🟢 H10 — `vapidPublicKey` se pide con `fetchWithAuth`

- **Frontend:** `src/app/hooks/usePushNotifications.ts:48-51`.
- **Contrato:** `GET /api/notificaciones/vapidPublicKey` es **público** «sin sesión a propósito» (`notificaciones.md`, inventario). Enviar cookies no rompe nada; solo añade trabajo de validación de sesión.

### 🟢 H11 — `/api/municipios/` con barra final

- **Frontend:** `src/app/hooks/useEditarPerfil.ts:85` pide `'/api/municipios/'`; `src/lib/catalogos.ts:32` pide `'/api/municipios'`.
- **Contrato:** la ruta canónica es `GET /api/municipios`. Con el routing no estricto por defecto de Express ambas resuelven; conviene unificar para no depender de ello.

### 🟢 H12 — `fetch` directo en `generateMetadata` (documentado)

- **Frontend:** `src/app/posteo/[idposteo]/page.tsx:14` — `fetch(apiUrl('/api/posteos/post/:id'))` anónimo, con `revalidate: 60`.
- **Contrato:** `GET /api/posteos/post/:id` es `opcional`; sin sesión un posteo `perfil` da `401 UNAUTHORIZED` y uno oculto da `404` (`posteos.md:168-171`). El código ya maneja `!res.ok` devolviendo metadata neutra. Es el único punto que evita `apiClient.ts` a propósito (ISR compartido), tal como documenta `AGENTS.md`.

### 🟢 H13 — `AUTHENTICATION_ERROR` no existe en el contrato

- **Frontend:** `src/lib/apiClient.ts:16,126-133` (`ApiErrorCode.AUTHENTICATION_ERROR` y su inclusión en `isUnauthorized`); también se menciona en `AGENTS.md` y en `src/app/components/PosteoDetalle.tsx:52`.
- **Contrato:** el 401 de `perfil` sin sesión es **`UNAUTHORIZED`** con `detail` "Inicia sesión para ver este posteo" (`posteos.md:168`). `AUTHENTICATION_ERROR` solo aparece en `docs/specs/SPECS-VISIBILIDAD-POSTEOS.md:97,157,175`, que contradice a `posteos.md` y a la tabla de clases de error del `README`.
- **Impacto:** ninguno funcional — `isUnauthorized()` acepta ambos. Pero el enum arrastra un `code` inexistente y el spec que lo promueve debería corregirse. **[DOCUMENTACIÓN REQUIERE VERIFICACIÓN]** en el repo del backend.

### 🟢 H14 — `ApiErrorCode` incompleto (sin consecuencia)

Faltan, entre otros, `CUENTA_BLOCKED`, `HEALTH_BLOCKED`, `EARLY_ACCESS_BLOCKED`, `ATRIBUCION_BLOCKED`, `INFLUENCER_CODE_NOT_REUSABLE` y `DUPLICATE_KEY`. No afecta: `isRateLimit()` cubre cualquier `code.endsWith('_BLOCKED')` (`apiClient.ts:159-163`) y `isDuplicateKey` compara el literal directamente.

---

## 4. Tabla resumen por endpoint

`✓ coincide` = método, ruta, auth, payload/query y manejo de error verificados contra el canon.

| # | Endpoint | Punto(s) de llamada | Estado |
|---|---|---|---|
| 1 | `POST /api/usuarios` | `lib/actions.ts:23` · `FormularioRegistro.tsx:106` | 🟠 H1 |
| 2 | `GET /api/usuarios/:url` | `hooks/useUsuarioPerfil.ts:37` | ✓ (soft-redirect 200 manejado) |
| 3 | `PUT /api/usuarios/update` | `hooks/useEditarPerfil.ts:130` | 🟡 H4 |
| 4 | `PUT /api/usuarios/password` | `CambiarPassword.tsx:64` | 🟡 H7 |
| 5 | `DELETE /api/usuarios/delete` | `EliminarCuenta.tsx:44` | 🟡 H7 |
| 6 | `GET /api/usuarios/registrados/nuevos-usuarios-registrados` | `context/NuevosUsuariosContext.tsx:52` | ✓ (polling 3 min, `429` con espera propia) |
| 7 | `PUT /api/uploads/usuarios` | `CambiarImagenModal.tsx:96` | ✓ (FormData `img`, 8 MB) |
| 8 | `POST /api/auth/login` | `FormularioLogin.tsx:58` | 🟠 H2 |
| 9 | `GET /api/auth/verificar-correo/:token` | `VerificacionCuenta.tsx:36` | ✓ (`fetch` directo, `TOKEN_EXPIRED`) |
| 10 | `POST /api/auth/reenviar-correo` | `lib/actions.ts:32` | ✓ |
| 11 | `POST /api/auth/cuentas/password-olvidado` | `lib/actions.ts:128` | ✓ (`data.token` opaco) |
| 12 | `POST /api/auth/reenviar-correo-restablecer-password` | `lib/actions.ts:97` | ✓ |
| 13 | `GET /api/auth/cuentas/restablecer-password/validar-token-reset-password/:token` | `lib/actions.ts:173` | ✓ |
| 14 | `POST /api/auth/cuentas/reestablecer-password/:token` | `login/restablecer-password/components/Formulario.tsx:43` | ✓ |
| 15 | `POST /api/auth/refresh` | `context/AuthContext.tsx:151` | ✓ (mutex + Web Lock + gracia 409 30 s) |
| 16 | `POST /api/auth/logout` | `AuthContext.tsx:222,385` | ✓ (sin sesión obligatoria; E1d) |
| 17 | `GET /api/auth/me` | `AuthContext.tsx:371,403` | ✓ |
| 18 | `GET /api/auth/sesiones` | `hooks/useSesionesActivas.ts:32` | ✓ |
| 19 | `DELETE /api/auth/sesiones/otras` | `hooks/useSesionesActivas.ts:88` | ✓ (step-up `passwordActual`) |
| 20 | `DELETE /api/auth/sesiones/:sessionId` | `hooks/useSesionesActivas.ts:62` | ✓ (`404` = ya cerrada) |
| 21 | `GET /api/posteos` | `hooks/useInfinitePosts.ts:30` (`initialUrl` en `inicio/PublicacionUsuario.tsx:27`) | ✓ (`pagination.next`) |
| 22 | `GET /api/posteos/post/:id` | `PosteoDetalle.tsx:41` · `PublicacionesUsuarioGrid.tsx:164` · `posteo/[idposteo]/page.tsx:14` | ✓ (🟢 H12 en metadata) |
| 23 | `GET /api/posteos/usuario/:idUsuario` | `PublicacionesUsuarioGrid.tsx:72` | ✓ |
| 24 | `POST /api/posteos` | `hooks/useCrearPosteo.ts:194` | 🟡 H6 |
| 25 | `PUT /api/posteos/:id` | `posteo/EditarPosteoModal.tsx:317` | 🟡 H6 |
| 26 | `DELETE /api/posteos/:id/ubicacion` | `posteo/EditarPosteoModal.tsx:332` | ✓ |
| 27 | `DELETE /api/posteos/:id` | `ModalOpcionesPublicacion.tsx:95` | ✓ |
| 28 | `POST /api/comentarios/:posteoId/comentarios` | `hooks/useComentarios.ts:110` | ✓ (`trim` + obligatorio, ≤250) |
| 29 | `GET /api/comentarios/:posteoId/comentarios?orden=asc` | `hooks/useComentarios.ts:39` | ✓ (cursor vía `pagination.next`) |
| 30 | `DELETE /api/comentarios/:comentarioId` | `hooks/useComentarios.ts:136` | ✓ |
| 31 | `PUT /api/comentarios/:posteoId/comentarios/toggle` | `ModalOpcionesPublicacion.tsx:126` | ✓ (`activar` boolean) |
| 32 | `POST /api/likes/:id/like` | `hooks/useLikes.ts:25` | 🟡 H5 |
| 33 | `GET /api/likes/:id/likes/usuarios` | `hooks/useLikesModal.ts:20` · `PosteoCard.tsx:56` · `perfil/ImageModal.tsx:97` | ✓ |
| 34 | `GET /api/favoritos` | `favoritos/Favoritos.tsx:27,29` | 🟢 H9 |
| 35 | `POST /api/favoritos/:posteoId` | `context/FavoritoContext.tsx:43` | ✓ (`{ autorId }`) |
| 36 | `DELETE /api/favoritos/:posteoId` | `context/FavoritoContext.tsx:40` | ✓ |
| 37 | `POST /api/followers/follow/:id` | `context/FollowContext.tsx:43` | ✓ (`sin body`) |
| 38 | `DELETE /api/followers/unfollow/:id` | `context/FollowContext.tsx:41` | ✓ |
| 39 | `GET /api/followers/usuario/lista-followers/:id` | `perfil/FollowersModal.tsx:36` | ✓ |
| 40 | `GET /api/followers/usuario/lista-followings/:id` | `perfil/FollowingModal.tsx:34` | ✓ |
| 41 | `GET /api/followers/sugerencias` | `inicio/SugerenciasSeguir.tsx:33` | ✓ (sin `limite`; default 6) |
| 42 | `GET /api/municipios` | `lib/catalogos.ts:32` · `useEditarPerfil.ts:85` | 🟢 H11 |
| 43 | `GET /api/municipios/:claveMunicipio/localidades` | `lib/catalogos.ts:64` | ✓ |
| 44 | `POST /api/ubicacion/reverse` | `hooks/useObtenerUbicacion.ts:57` | ✓ (`{ lat, lng }` float) |
| 45 | `POST /api/notificaciones/subscribe` | `hooks/usePushNotifications.ts:106,227` | ✓ (`subscription` con `toJSON()`; `userAgent` por header) |
| 46 | `POST /api/notificaciones/unsubscribe` | `usePushNotifications.ts:278` · `lib/dispositivos.ts:90` | ✓ (`{ endpoint }`) |
| 47 | `GET /api/notificaciones/vapidPublicKey` | `usePushNotifications.ts:50` | 🟢 H10 |
| 48 | `GET /api/notificaciones/estado` | `usePushNotifications.ts:66` | ✓ (`endpointHash`) |
| 49 | `GET /api/notificaciones/preferencias` | `hooks/usePreferenciasNotificaciones.ts:44` | ✓ (`404` = Fase 4 ausente) |
| 50 | `PUT /api/notificaciones/preferencias` | `hooks/usePreferenciasNotificaciones.ts:90` | ✓ (parcial; `400` no `422`) |
| 51 | `DELETE /api/notificaciones/dispositivos/:id` | `usePushNotifications.ts:306` | ✓ (`404` = ya cerrado) |
| 52 | `GET /api/notificaciones` | `hooks/useNotifications.tsx:44` | ✓ (`page`, `tipo`; sin `limite`) |
| 53 | `PATCH /api/notificaciones/marcar-todas-leidas` | `hooks/useNotifications.tsx:132` | ✓ |
| 54 | `DELETE /api/notificaciones` | `hooks/useNotifications.tsx:151` | ✓ |
| 55 | `PATCH /api/notificaciones/marcar-notificacion-leida/:id` | `hooks/useNotifications.tsx:91` | ✓ |
| 56 | `GET /api/notificaciones/nuevas-notificaciones` | `context/NotificacionesContext.tsx:50` | ✓ (polling 60 s, `429` con espera propia) |
| 57 | `DELETE /api/notificaciones/eliminar-notificacion/:id` | `hooks/useNotifications.tsx:112` | ✓ (`404` = ya eliminada) |
| 58 | `POST /api/ayuda-soporte/envio-correo` | `configuracion/ayuda-y-soporte/AyudaSoporte.tsx:83` | ✓ (min **15**, no 10) |
| 59 | `POST /api/reportes/:posteoId` | `reportes/ModalReportePublicacion.tsx:106` | 🟠 H3 |

---

## 5. Endpoints del contrato sin ninguna llamada (funcionalidad pendiente, no bug)

| Endpoint | Auth | Nota |
|---|---|---|
| `GET /` | público | Bienvenida del backend; no la consume la app. |
| `GET /api/health` | público | Monitorización; no la consume la app. |
| `GET /api/likes/posteo/:id` | usuario | Alternativa contractual al `msg` del toggle (ver H5). |
| `GET /api/comentarios/:posteoId/comentarios/count` | usuario | Evitado a propósito: el total llega en `pagination.total` (`useComentarios.ts:25-27`). |
| `GET /api/ubicacion` | usuario | Alias de municipios; el frontend usa `GET /api/municipios`. |
| `GET /api/early-access/atribucion` | público | Captura de atribución de influencers: sin implementar en la app. |
| `POST /api/early-access` | público | Alta de acceso anticipado: sin implementar en la app. |

---

## 6. Verificaciones de clase específicas de este frontend

| Clase exigida | Resultado | Evidencia |
|---|---|---|
| Refresh serializado (mutex + Web Lock, reintento único, gracia `409` 30 s) | ✅ | `AuthContext.tsx:34,171-175,251-296` |
| `CODIGOS_401_SIN_REFRESH` = `TOKEN_EXPIRED`, `INVALID_CURRENT_PASSWORD`, `SESSION_REVOKED` | ✅ | `AuthContext.tsx:48-52` |
| Cierre forzado por `SESSION_REVOKED` / `ACCOUNT_RESTRICTED` (incluido en el refresh) | ✅ | `AuthContext.tsx:59-62,95-98,303-307,326-332` |
| Un `5xx` / red / `429` **no** cierra sesión | ✅ | `AuthContext.tsx:333-336,450-458` |
| Step-up `passwordActual` en las 3 pantallas | ✅ | `CambiarPassword.tsx:65` · `EliminarCuenta.tsx:45` · `useSesionesActivas.ts:89` |
| `PASSWORD_BLOCKED` tratado en las 3 | ✅ | `CambiarPassword.tsx:92-97` · `EliminarCuenta.tsx:68-73` |
| Duplicados con `isDuplicateKey` | ⚠️ **parcial** | Se usa (H1) pero con el `code` equivocado para el alta |
| `visibilidad === 'perfil'` sin compartir | ✅ | `ModalOpcionesPublicacion.tsx:50-62,168,253` |
| `401` de detalle público = "inicia sesión" | ✅ | `PosteoDetalle.tsx:51-55,75-84` |
| Polling con presupuesto propio sin quemar cubos por usuario | ✅ | `NotificacionesContext.tsx:21,39-45,57-61` · `NuevosUsuariosContext.tsx:14,40-58` · `lib/polling.ts` |
| `429` con `Retry-After` / `RateLimit-Reset` | ✅ | `apiClient.ts:96-108,310-328` · `getUserMessage:285-291` |
| Espejo `lib/enlaces.ts` (hosts permitidos) | ✅ sin drift | `enlaces.ts:16-25` (`maps.app.goo.gl`, `goo.gl/maps/`, `maps.google.com[.mx]`, `[www.]google.com[.mx]/maps`, `https` obligatorio, sin credenciales ni puerto) = `HOSTS_MAPAS` según `posteos.md:278`, `comentarios.md:91` y `SPECS-FRONTEND-TEXTO-POSTEOS-COMENTARIOS.md:105` |
| Espejo `lib/fundadores.ts` (regla del fundador) | ✅ sin drift | `fundadores.ts:22-30,71-91` interpreta `meta`/`posteos`/`faltan`/`cierre`/`abierto`/`esFundador` y deriva `esFundador` de la insignia, tal como `SPECS-FRONTEND-USUARIOS-FUNDADORES.md:55-68`; tolera `null`/ausente e ignora tipos desconocidos |
| Espejo del catálogo de municipios | ⚠️ | `docs/api` del espejo sin `sugerencias` (H8). El catálogo en sí se consume del backend (`GET /api/municipios`), sin lista local duplicada |
| `paginations` con `limite` canónico | ✅ | Ningún punto envía `limit`; se consume `pagination.next` tal cual (`useComentarios.ts:61`, `useInfinitePosts.ts:39`, `Favoritos.tsx:38`) |
| Sin `Authorization: Bearer` | ✅ | 0 ocurrencias; todo por cookies con `credentials: 'include'` (`apiClient.ts:345,358,377,395,412`) |

---

## 7. Comparación con el reporte anterior

No existe un reporte previo en `reports/api-contract/`: esta es la **primera corrida**. No hay bloque 🆕/♻️/✅ que emitir.

---

## 8. Requiere verificación manual

1. **[REQUIERE VERIFICACIÓN MANUAL]** `POST /api/reportes/:posteoId` con `descripcion: null` (`reportes.md` vs `SPECS-REPORTES.md`). Determina si H3 es 🟠 o 🔴.
2. **[REQUIERE VERIFICACIÓN MANUAL]** Cadena exacta de `express-validator` en `routes/reportes.js` (¿`.optional()` o `.optional({ nullable: true })`?).
3. **[DOCUMENTACIÓN REQUIERE VERIFICACIÓN]** Backend: `inventario-endpoints.json` (100) vs `README.md` (99) vs tabla de dominios (sin `sugerencias`).
4. **[DOCUMENTACIÓN REQUIERE VERIFICACIÓN]** Backend: `SPECS-VISIBILIDAD-POSTEOS.md` documenta `AUTHENTICATION_ERROR`, pero `posteos.md` y la tabla de clases de error dicen `UNAUTHORIZED`.
5. **[DOCUMENTACIÓN REQUIERE VERIFICACIÓN]** Backend: el inventario sigue marcando `auth: "usuario + cookie refresh"` y "403 sin refresh" en `PUT /api/usuarios/password` y `DELETE /api/usuarios/delete`, contra `usuarios.md:258,312,332`.

---

## 9. Notas para la sesión de desarrollo

- **Nada que arreglar es urgente para el flujo de usuario.** Prioridad sugerida: H1 (una línea en el helper) → H3 (verificar y omitir la clave) → H2 (requiere cambio de contrato en el backend) → H4/H5/H7 (deuda de robustez).
- `apiClient.ts` está alineado con el canon en lo esencial: envelope `{ success, msg, data }` + `pagination`, RFC 9457 con `code`, `retry_after`/`Retry-After`, `isRateLimit` por sufijo `_BLOCKED`, `204` y respuestas no-JSON tratadas.
- Los 59 endpoints llamados usan el método y la ruta **exactos** del contrato, incluidos los parámetros opcionales de Express 5 (`verificar-correo{/:token}`, `validar-token-reset-password{/:token}`, `reestablecer-password{/:token}`), que el frontend invoca siempre con el token en el path.
