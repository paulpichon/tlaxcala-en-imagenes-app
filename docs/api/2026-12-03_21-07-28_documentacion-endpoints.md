# Delta de documentación de endpoints — 2026-12-03 (segunda corrida)

**Motivo:** auditoría completa de los 90 endpoints contra el código, con foco en los cambios de contrato de los últimos 10 días (`3f47c00`, `33841d0`, `6261ad8`, `7d2d052`, `069b16c`, `f603648`) y en el drift de citas `archivo:línea` acumulado.

**Base de comparación:** estado de `docs/api/` del 2026-12-03 10:25:04 (`2026-12-03_10-25-04_documentacion-endpoints.md`, que solo cubrió insignias en perfil y posteos). Código: HEAD `67bb961` (rama `desarrollo`, árbol limpio salvo 2 commits locales de documentación).

## Resumen

- **Endpoints nuevos:** 0.
- **Endpoints eliminados:** 0.
- **Total:** se mantiene en **90** (65 red social + 25 panel), verificado ruta por ruta en `routes/*.js` (15 archivos) y `admin/routes/*.js` (3 archivos) contra los montajes de `models/server.js:126-143` y `admin/routes/index.js:137,142`.
- **Cambios de contrato documentados:** 3 (todos aditivos o de error; ninguno rompe clientes).
- **Archivos actualizados:** 13 (`README.md`, `auth.md`, `usuarios.md`, `notificaciones.md`, `posteos.md`, `favoritos.md`, `followers.md`, `likes.md`, `municipios-ubicacion.md`, `early-access.md`, `reportes.md`, `soporte.md`, `uploads.md`).
- **Archivos sin cambios:** `bienvenida.md`, `comentarios.md`, `admin-auth-totp.md`, `admin-cuentas.md`, `admin-moderacion.md`, `admin-influencers.md` (0 drift de contrato y citas correctas).

## 1. Cambios de contrato documentados

### 1.1 `GET /api/notificaciones` — campo `enlace` (commit `3f47c00`, 2026-12-01)

Estaba **sin documentar**. La respuesta agrega, de forma aditiva, el campo **opcional** `enlace`: ruta interna del frontend a la que debe llevar la notificación in-app al tocarla.

- Proyección: `enlace: 1` en el `$project` del `$facet` (`controllers/notificaciones.js:321-322`). Si el documento no tiene el campo, **se omite** del JSON (Mongoose/`$project` no inventan el campo).
- Escritura: solo el backend, vía `notificar({ enlace })` (`helpers/notificar.js:189,222-223`).
- Validación en el modelo: `maxlength: 200` + `match: /^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$/` — bloquea `//host` y `https://…` (open redirect) (`models/Notificacion.js:47-54`).
- Valores hoy en el código: `/inicio` (bienvenida y avisos de campaña), `/configuracion/sesiones` (inicio de sesión nuevo) y `/<url>` del perfil propio (otorgamiento de insignia) — `helpers/avisos-cuenta.js:82,120`, `scripts/enviar-correo-fundadores.js:69,178-179`, `helpers/otorgar-insignia-fundador.js:93-99`.
- Documentado en `notificaciones.md`: «Forma de la notificación en la API», ejemplo de respuesta, tabla de notas de `GET /api/notificaciones` y nota nueva de revisión.
- **Los tipos `follow`, `like`, `comentario` no llevan `enlace`** (su navegación se resuelve con `emisor`/`referencia`).

### 1.2 `GET /api/auth/me` — `insignias` y `fundador` (commit `33841d0`, 2026-12-01)

Era el **único endpoint de Usuarios Fundadores sin documentar**: el perfil público y los posteos ya estaban cubiertos desde `6261ad8`, pero `/me` no.

- La consulta selecciona `… nombre_completo_changed_at insignias` (`controllers/auth.js:266`) y luego agrega `datosUsuario.fundador = progresoFundador({ posteos, esFundador })` (`controllers/auth.js:275-282`).
- `insignias`: arreglo de `{ tipo, otorgadaAt }`; `tipo` extensible (hoy solo `fundador`); **no se omite** cuando está vacío porque lo proyecta `select`.
- `fundador`: `{ meta, posteos, faltan, cierre, abierto, esFundador }` (`helpers/usuarios-fundadores.js:64-76`), con `meta = 3` (`:7`) y `cierre = 2026-12-14T05:59:59.999Z` (`:13`).
- **`fundador` es `null`** si falla el conteo de posteos; `/me` sigue respondiendo `200` (`controllers/auth.js:47-54,277-282`).
- Documentado en `auth.md`: descripción, nota de revisión, ejemplo de respuesta y bloque «Campos de Usuarios Fundadores».
- El conteo usa `filtroPosteosValidos` (`helpers/usuarios-fundadores.js:44-52`): excluye eliminados y ocultos por moderación; `publico` y `perfil` cuentan igual.

### 1.3 `GET /api/usuarios/:url` — `404 NOT_FOUND` de carrera (commit `069b16c`, 2026-12-02)

- `validarUrlUsuario` ya responde 404 cuando el perfil no existe (`middlewares/validar-url-usuario.js:28,32`), pero la cuenta puede desaparecer entre el middleware y la consulta del controlador. El controlador devuelve `NotFoundError('Usuario no encontrado')` en lugar de un 500 por `null` (`controllers/usuarios.js:44-48`).
- Se agregó la fila a la tabla de errores de `usuarios.md`.
- Consecuencia para el frontend: un `404 NOT_FOUND` con `detail` `"Usuario no encontrado"` es indistinguible, por código, del 404 de URL inexistente (`El usuario con URL "<url>" no existe`); **decidir por status**, no por `detail`.

### 1.4 Verificado sin cambio de contrato

- `7d2d052` (otorgamiento de insignia) y `d323a30` (correcciones): **solo scripts y helpers** (`helpers/otorgar-insignia-fundador.js`, `scripts/otorgar-insignia-fundador.js`). No tocan rutas ni controladores de la API; el efecto visible es la `Notificacion` con `enlace` al perfil propio (cubierto en 1.1) y el campo `Usuario.insignias` (cubierto en 1.2 y ya documentado en `usuarios.md`/`posteos.md`).
- `f603648` (límite de Titan) y `5912575`/`67bb961`: **solo** `scripts/enviar-correo-fundadores.js`, tests y documentación. Ningún endpoint de campañas/fundadores cambió su respuesta: la campaña se ejecuta por script/Console, no por API.
- `44c157a`, `b1fce59`, `5a0f809`: avisos de campaña (variantes `arranque`/`recordatorio`/`meta_cumplida`). Solo agregan `Notificacion` de tipo `sistema` con `enlace`; no hay endpoint nuevo ni campo de respuesta nuevo.

## 2. Re-baseline de citas `archivo:línea`

Los commits de rate limiting (`923e33e`, 2026-11-18) y de fundadores (`33841d0`, `6261ad8`) desplazaron decenas de citas. Se re-contrastaron una por una contra el código actual.

| Archivo | Qué se corrigió |
|---|---|
| `auth.md` | `routes/auth.js` (+1 en la primera mitad, +2 desde `refresh`): `:46-50→47-51`, `:52-55→53-56`, `:57-64→58-65`, `:67-72→68-73`, `:75-78→76-79`, `:80-84→81-85`, `:86-91→87-92`, `:93→95`, `:96→98`, `:98-101→100-103`, `:104-107→106-109`, `:110-119→112-121`, `:120-125→122-127` y los `check()` asociados. `controllers/auth.js`: `verificarCorreo :36→58`, `reenviarCorreoVerificacion :50→74` (+errores `:63→87`, `:69→93`, `:82→106`, `:100→124`), `login :105→129` (+`:112→136`, `:115→139`, `:118→142`, `:125→149`, `:150→174`, `:154→178`, `:223→256`, bloque de respuesta `:200-218→224-237`), `envioCorreoReestablecerPassword :333→378`, `procesarEnvioReestablecerPassword :281→326`, `reenvioCorreoRestablecerPassword :343→388`, `validarTokenRestablecerPassword :366→411` (+`:371→416`, `:377-379→422-424`, `:381-383→426-428`, `:385-387→430-432`, `:389-391→434-436`), `reestablecerPassword :404→449`, `refreshToken :434→481` (+ todo el «orden de comprobación» `:434-534→481-582` y sus subcitas), `esCarreraLegitima :429→476`, `logout :554→601`, `sesionIdentificable :542→589`. También `models/Usuario.js` `toJSON :206-214→261-268`, `models/server.js` montaje `:124→127` y `helpers/avisos-cuenta.js` `:32-62→32-74`, `:76-106→76-113`. |
| `usuarios.md` | `controllers/usuarios.js`: `usuarioGet :34→37`, `usuariosPost :79→88` (+`:82→91`, `:120→129`, `:113-126→122-135`, `:126→135`), `usuariosPut :132→143` (+`ALLOWED_FIELDS :26-31→29-34`, `:138-143→147-152`, `:162→171`, `:178-183→189-194`, `:242→251`, `:176-183→185-194`, `:167→176`, `:224→233`, `:138→147`, `:145→154`, `:152→161`), `usuariosPasswordPut :248→259` (+`:284-287→293-297`, `:259→268`, `:252→261`, `:284-288,294-297→293-297,303-305`, `:256→265`, `:260→269`, `:263-268→273-277`, `:306→315`, `:275-292→287-298`, `:298-299→308`), `usuariosDelete :309→323` (+`:325-327→334-336`, `:345→359`, `:338→347`, `:350-353→359-362`, `:516→525`, `:483→492`, `:501→510`), `nuevosUsuariosRegistrados :526→535` (+`:593→602`). `routes/usuarios.js:135→136`. Montaje `models/server.js:125→128`. |
| `notificaciones.md` | `controllers/notificaciones.js` desplazado +2 por el nuevo `enlace: 1`: `marcarNotificacionLeida :354→356` (+`:377→379`, `:383→385`), `obtenerTotalNotificacionesNoLeidas :389→391` (`:405→407`), `eliminarNotificacion :409→411` (`:417-421→419-423`, `:424→426`, `:430→432`), `marcarTodasLeidas :436→438` (`:448→450`), `eliminarTodasNotificaciones :454→456` (`:466→468`), proyección `:321→323`, error `:350→352` y `$arrayElemAt` `:327-328→329-330`. `models/Notificacion.js`: `notificacion_leida :48-51→55-59`, índice `like_agrupado_unico :99-102→107-110`, `emisores :61-65→69-73`. `helpers/notificar.js`: reglas `:183-261→184-262`, `:196-198→197-199`, `:203-205→204-206`, `:257-260→259-261`, `:228-229→230-231`, `:245→247`, agrupación `:104-145→104-151`, push agrupado `:153-160→153-159`. `helpers/avisos-cuenta.js`: `:32-106→32-113`, `:115-133→116-136`. `controllers/posteos.js:439→442` (llamada a la difusión tras responder). |
| `posteos.md` | `controllers/posteos.js`: `posteosGet :44→47` (+`:70→73`, `:176→179`, proyección `:20-25,90-92→25,91`, reportados `:71-78→77-84`, `:229-235→232-238`), `posteoGet :180→183` (+`:188→191`, `:230→233`, con sesión `:204-225→207-230`), `posteosUsuarioGet :234→237` (`:339→342`), `posteosPost :346→349` (+`resolverLocalidad :27-39→30-42`, reglas de ubicación `:388-411→391-414`, errores `:31→34`, `:36→39`, `:456→459`, difusión `:435-439→434-442`, proyección `:431-437→434-437`), `posteosPut :460→463` (+`:525-532→527-535`, reglas `:488-521→491-524`, `:536→539`, `:551→554`, `:528-545→527-535`), `posteoUbicacionDelete :580→583` (+`:591→594`, `:597→600`, `:583-597→583-601`), `posteosDelete :555→558` (+`:568→571`, `:574→577`). |
| `favoritos.md` | `routes/favoritos.js:13→14`, `:25→28`, `:39→44`. Montaje `models/server.js:129→133`. |
| `followers.md` | `routes/followers.js:25→28`, `:35→40`, `:45→52`. `controllers/followers.js`: `unfollowUsuario :113→83` (`:128→98`, `:133→103`), `obtenerFollowers :138→108` (`:174→144`), `obtenerFollowings :178→148` (`:252→222`). Montaje `:128→132`. Las citas de `followUsuario` y del bloque `notificar` (`:54-75`, `:52-59`) ya eran correctas. |
| `likes.md` | Montaje `models/server.js:127→131`. Sin cambios de contenido (citas de controlador `:53,15,64,85,89,98,102,117` verificadas correctas). |
| `municipios-ubicacion.md` | `routes/municipios.js:8→9`, `:13→15`; `routes/ubicacion.js:10→11`, `:20→23`. Montaje `:130`→`:134` y `:132`→`:136`. Citas de controlador verificadas correctas. |
| `early-access.md` | `routes/earlyaccess.js:52→55` (atribución) y `:55→58` (conversión); `atribucionLimiter :30→32`; `:35-45→37-47`; `earlyAccessLimiter :8→9` (dos menciones); `:14-19→14-24`; checks `:57→60` y `:58→61`. Montaje `:139→143` y comentario `TEMPORAL :53-55,138→54-57,142`. |
| `reportes.md`, `soporte.md`, `uploads.md` | Solo montaje (`:135→139`, `:133→137`, `:125→129`). En `uploads.md` además: borrado de imagen anterior `:49-52→45-52` y fila nueva de error 500 `"Verificar si hay alguna validacion que se nos olvido"` (`controllers/uploads.js:28`, rama `default` inalcanzable hoy). |
| `README.md` | Tabla de limiters: 7 limiters del panel (`:23→28`, `:43→48`, `:58→64`, `:73→80`, `:92→98`, `:111→116`, `:130→134`), `earlyAccessLimiter` (`:8→9`) y `atribucionLimiter` (`:30→32`). Hallazgos: `models/server.js:104→105` (callback de CORS), `:115,117→119,121` (H18, orden de `validarOrigen`/`traceId`) y `:113→117` (H19, `express.json`). |

## 3. Verificación de rate limiters (contra el código, no contra AGENTS.md)

Se leyeron `middlewares/rate-limiter.js` (31 limiters) y `admin/middlewares/rate-limiter.js` (7 limiters) línea por línea. **Sin cambios de ventanas, máximos ni códigos** respecto a lo documentado; la tabla del README es correcta tras corregir las líneas indicadas arriba. Comprobaciones puntuales:

- `floodLecturaIpLimiter` 3000/15 min (`:270-279`), `floodEscrituraIpLimiter` 600/15 min (`:282-291`), `pollingIpLimiter` 3000/15 min (`:297-306`), todos con `enteroPositivoEnv` y `validate: false`.
- `passwordUsuarioLimiter` 5/15 min (`:391-396`) compartido por `PUT /api/usuarios/password`, `DELETE /api/usuarios/delete` y `DELETE /api/auth/sesiones/otras`; `sesionesUsuarioLimiter` 30/15 min (`:401-406`).
- `refreshIpLimiter` 300/15 min (`:224-233`) delante de `refreshLimiter` 10/15 min con clave `sid` (`:237-247`, `helpers/clave-limite.js:51-78`).
- Panel: `adminLoginLimiter` 15/5 IP+correo (`:28`), `adminTotpLimiter` 5/5 IP (`:48`), `adminRefreshLimiter` 15/10 IP (`:64`), moderación 300/60 (`:80,98`) e influencers 300/60 (`:116,134`), con clave `Admin._id` y fallback IP.

## 4. Drift detectado contra `docs/api/inventario-endpoints.json`

No se modificó el archivo (propiedad del agente `sincronizador`).

- **Conteo:** el snapshot declara `"total": 90` y contiene **90 entradas**; coincide con el código. **Sin endpoints sobrantes ni faltantes.**
- **`actualizado`: `2026-11-27`** — anterior a `3f47c00`/`33841d0`/`6261ad8`/`069b16c`, pero esos commits no agregan ni quitan endpoints, así que el snapshot sigue siendo válido a nivel de método+ruta.
- **Notación de parámetros opcionales:** 3 rutas difieren en la forma del path (no es drift real, es notación Express 5):
  - `GET /api/auth/verificar-correo{/:token}` (código y docs) vs `GET /api/auth/verificar-correo/:token` (snapshot).
  - `GET /api/auth/cuentas/restablecer-password/validar-token-reset-password{/:token}` vs `.../:token`.
  - `POST /api/auth/cuentas/reestablecer-password{/:token}` vs `.../:token`.
- **`limiter` de las 5 escrituras de notificaciones:** el snapshot **ya está corregido** (`floodEscrituraIpLimiter` en `subscribe`, `unsubscribe`, `DELETE /dispositivos/:id`, `PATCH /marcar-notificacion-leida/:id` y `DELETE /eliminar-notificacion/:id`), a diferencia de lo que anotaba la revisión del 2026-11-26. Sin acción pendiente.
- **Campos de respuesta:** el snapshot no modela cuerpos de respuesta, así que la ausencia de `enlace`, `insignias` y `fundador` **no es drift**; queda cubierto por los archivos de dominio.

## 5. Limitaciones de esta corrida

- No se levantó el servidor: los ejemplos siguen siendo **[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]**. Se verificó el código, no la ejecución.
- No se ejecutó la suite de tests en esta corrida (no hubo cambios de código que lo requieran).
- El comportamiento de proveedores externos (Cloudinary, Web Push, SMTP de Titan) sigue marcado **[REQUIERE VERIFICACIÓN MANUAL]** en los archivos de dominio.
- Los valores vigentes de las variables de entorno de producción (`FLOOD_*`, `POLLING_IP_MAX`, `NOTIF_*`, `SESION_MAX_ABSOLUTA_DIAS`) siguen siendo **[REQUIERE VERIFICACIÓN MANUAL]**.
