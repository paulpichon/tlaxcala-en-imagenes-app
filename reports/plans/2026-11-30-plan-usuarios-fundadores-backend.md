---
title: "Espejo del backend: Usuarios Fundadores"
type: plan
status: working
created: "2026-11-30"
expires: "2027-02-28"
related: "login-autenticacion/engineering/working/implementation-plans/2026-11-30-plan-usuarios-fundadores.md"
---

# Plan: Usuarios Fundadores (seguimiento del backend)

Espejo del plan del backend: `login-autenticacion/engineering/working/implementation-plans/2026-11-30-plan-usuarios-fundadores.md` (fuente de verdad). Contrato para el frontend: `login-autenticacion/docs/specs/SPECS-FRONTEND-USUARIOS-FUNDADORES.md`. Este documento refleja el impacto y las tareas del frontend. Se actualiza al terminar cada fase del backend.

Última actualización: **2026-12-21** (Fase 8 hecha en la app: T3, T4 y pruebas reales). Anterior: **2026-12-14** (otorgamiento hecho desde el panel; insignia y aviso verificados en producción; campaña retirada del backend con `7e5d6fe` y `16cc766`, y del panel con `e6b9e93`; tarjetas de la campaña ocultas en el frontend con `3056fe5`). Queda una limpieza menor del frontend: ver «Después del otorgamiento».

## Regla

- **Usuario Fundador** = cuenta activa con **≥ 3 posteos** (no eliminados ni ocultos por moderación; públicos o de perfil) creados hasta el **13 de diciembre de 2026, 23:59:59, hora de Tlaxcala** (`2026-12-14T05:59:59.999Z`).
- Se otorga una sola vez (desde el panel de administración el 14 de diciembre; el script del backend queda de respaldo) y es permanente: borrar posteos después no la quita. Después del cierre no hay más fundadores.
- El frontend **no calcula** la regla: muestra lo que manda el backend.

## Estado de las fases del backend

Orden de ejecución ajustado el 2026-12-01: el correo de campaña (Fase 3) va antes que el progreso en `/me` (Fases 1–2). Las fases conservan su número.

**Cambio del 2026-12-01 (backend `780da1d`): dónde se ejecutan los envíos.** Las variables reales de producción solo están en App Platform, así que nada se corre desde una máquina local:

- Arranque (3–4 dic, correo + in-app/push): script desde la **Console de App Platform**.
- Recordatorio (10–11 dic): ✅ **enviado el 2026-12-10, 79 de 79**, **solo desde el módulo «Campañas» del panel de administración** (Fase 7, ya en producción). Decisión del 2026-12-08: el script no se ejecuta esos días, porque el in-app `sistema` no tiene índice único y el aviso podría salir dos veces. Si el panel falla, el recordatorio se retrasa con él.
- Otorgamiento (14 dic): ✅ **hecho el 2026-12-14 desde el panel**, sin usar el script. El script se eliminó con el retiro de la campaña (`7e5d6fe`).

**Para este frontend no cambia nada**: los avisos, textos, `enlace`, `tag` del push y la ruta del perfil son los mismos; solo cambia quién los dispara.

**Cambio del 2026-12-02 (backend `7d2d052`): la Fase 4 va antes que la Fase 7.** El recordatorio ya tenía script de respaldo, pero el otorgamiento del 14 no tenía ningún camino implementado, y el botón del panel depende del helper de la Fase 4. Ahora el otorgamiento existe como helper + script de respaldo; el panel lo reutilizará si llega a tiempo. **Consecuencia para este frontend: la Fase 5 (insignia en perfil ajeno y posteos) se adelanta**, así que la decisión sobre comentarios, likes y seguidores se necesita antes (ver «Decisiones abiertas»).

**Code review de la Fase 4 (backend `d323a30`, 2026-12-02):** cuatro correcciones internas del script de otorgamiento. `--forzar` solo funciona en desarrollo, aunque falte `NODE_ENV`. Si dos corridas coinciden, el script no envía avisos para no duplicarlos. Las opciones mal escritas abortan. El ensayo imprime el comando exacto para aplicar con la misma lista de exclusión. **Sin impacto en este frontend**: el aviso de otorgamiento (texto, `enlace`, `push.url`, `tag`) y el contrato de `insignias` no cambian.

| Orden | Fase | Qué hace el backend | Fecha meta | Estado | Impacto en el frontend |
|---|---|---|---|---|---|
| 1 | 0 | Constantes y helper (`META = 3`, cierre en UTC) | 1–2 dic | ✅ Hecha (`86320b5`, `aac163c`) | Ninguno. |
| 2 | 3 | Script de envío del correo de campaña a cuentas con 0–2 posteos | Envío 3–4 dic | ✅ **Enviado el 2026-12-03: 76 de 76** desde la Console, con el correo reescrito (`14520d0`: más persuasivo, `Reply-To: contacto@tlaxapp.com`). Se hizo en dos tandas por el límite de Titan (50 correos por hora por buzón). Recordatorio por correo descartado (va por in-app y push, Fase 3b) | El botón del correo abre `{FRONTEND_URL}/inicio` = `https://anticipado.tlaxapp.com/inicio` (F0, verificado en producción). |
| 4 | 3b | Avisos in-app y push de arranque (3–4 dic) y recordatorio (10–11 dic), tipo `sistema` | 3–4 dic / 10–11 dic | ✅ Script hecho (`b1fce59`, `1bb4ec7`: `--canal=app`, `--variante=recordatorio`; `44c157a`: `--variante=meta_cumplida` para quien ya tiene 3+); ✅ **Arranque enviado el 2026-12-03**: 75 de 75 avisos (push: 0, ninguna de esas cuentas tenía push activo) y `meta_cumplida` 24 de 24 (push: 9). ✅ **Recordatorio enviado el 2026-12-10** desde el panel (Fase 7): 79 de 79 avisos (push: 1) | Ninguno: F3 navega con `enlace` (verificado en producción el 2026-12-03). |
| 3 | 1 | `Usuario.insignias: [{ tipo, otorgadaAt }]` | 4–6 dic | ✅ Hecha (`33841d0`) | Ninguno todavía. |
| 3 | 2 | `GET /api/auth/me` agrega `usuario.fundador` y `usuario.insignias` | 4–6 dic | ✅ Hecha (`33841d0`) | **F1**: barra de progreso. |
| 5 | 4 | Otorgamiento (helper compartido `helpers/otorgar-insignia-fundador.js` + script de respaldo) + aviso in-app y push «¡Eres Usuario Fundador!» | Hecho 2 dic; ejecución 14 dic | ✅ Hecha (`7d2d052`, `d323a30`), desplegada el 2026-12-02 (`e8a48fb`) y ✅ **ejecutada el 2026-12-14** desde el panel. Helper y script retirados el mismo día (`7e5d6fe`) | Ruta del perfil propio `/{usuario.url}` en `enlace` y `push.url`. ✅ Aviso verificado en producción el 2026-12-14. |
| 6 | 5 | `insignias` en `GET /api/usuarios/:url` y en el autor de los posteos | Hecha 2 dic; despliegue 5–9 dic | ✅ Hecha (`6261ad8`, corrección `069b16c`, `docs/api` en `3dc7c53`), contrato confirmado; ✅ desplegada a producción el 2026-12-04 (backend `main` = `5647e37`) | **F2**: insignia visible, desplegada después del backend (frontend `main` = `7fcf517`). |
| 7 | 7 | Módulo «Campañas» en el panel: vista previa, prueba, envío en segundo plano con progreso y botón «Otorgar insignias» | 5–9 dic | ✅ **En producción**: backend el 2026-12-07 (`5fb1e01`) y panel el 2026-12-08 (`adb65b2`), probado con el envío de prueba a la cuenta propia. Alcance: recordatorio y otorgamiento. ✅ Recordatorio enviado el 2026-12-10 (79 de 79). ✅ Otorgamiento el 2026-12-14. `fundadores` se quitó del registro ese mismo día (backend `7e5d6fe`, panel `e6b9e93`): el módulo queda genérico y sin campañas | Ninguno (es del panel de administración). |
| 8 | 6 | Spec para el frontend, `docs/api/`, README, CHANGELOG, AGENTS | 14–15 dic | 🟡 Documentación completa y retiro hecho el 2026-12-14 (`fundadores` ya no está registrada; `docs/api`, Postman y CHANGELOG al día en `f08134b`). Falta en el backend: cerrar las casillas de la Fase 6 en su plan y actualizar la tabla de estados de `SPECS-FRONTEND-USUARIOS-FUNDADORES.md` con el comportamiento posterior al cierre (hallazgo N2 de `reports/api-contract/2026-12-14_12-00-00_contrato-api.md`) | Contrato final: `/me` sigue trayendo `fundador` (con `abierto: false`) e `insignias`; perfil y posteos sin cambios. |
| 9 | 8 | Beneficios en el producto: middleware `requiereInsignia` («probar primero») y endpoint privado con el enlace del grupo | Después del 14 dic | ✅ Hecho el 18 dic | **F5** (ver abajo), hecha el 18 dic (`0f7d266`). |

> **Desplegado a producción el 2026-12-01.** Backend `main` = `1ed4466` (Fases 0–3b, variante `meta_cumplida`, `Notificacion.enlace`); frontend `main` = `bfab70b` (F1, F3, textos de la tarjeta y modal «¿Qué es un Usuario Fundador?»). Antes se probó en staging (Render): el progreso en `/inicio` y en el perfil funciona. Los ensayos de los scripts corrieron sin errores desde la Console de App Platform contra la BD real. Desde este despliegue la tarjeta de la campaña es visible en producción.
>
> **Verificado en producción el 2026-12-03** con los envíos del arranque: tocar el aviso en `/notificaciones` lleva a `/inicio` (F3) y el botón del correo abre `https://anticipado.tlaxapp.com/inicio` (F0).
>
> **Despliegue intermedio (2026-12-03):** backend `main` = `14520d0` (Fases 0–4 + correo reescrito). La Fase 5 quedó en `desarrollo` hasta el 2026-12-04.
>
> **Desplegado a producción el 2026-12-04:** primero el backend, `main` = `5647e37` (Fase 5: `insignias` en perfil y autor de posteos). Después el frontend, `main` = `7fcf517` (F2: insignia en perfil, feed, detalle e `ImageModal`). En producción nadie tiene la insignia hasta el otorgamiento del 14, así que la F2 todavía no se ve ahí: se verifica después de esa fecha.

> ~~**Documentos del backend desactualizados (revisión del 2026-12-02)**~~ **Resuelto el 2026-12-03:** el plan del backend marca la F3 como hecha y verificada, y `SPECS-FRONTEND-USUARIOS-FUNDADORES.md` ya dice que la insignia se otorga desde el panel o con el script de respaldo.

### Orden de trabajo en el frontend

1. ✅ **Antes del 3 dic:** F0, confirmar que `/inicio` permite publicar en un clic (destino del botón del correo).
2. ✅ **4–6 dic:** F1 (barra de progreso), adelantada al 1 dic (`da59264`, `c2e0ad4`). Se prueba en cuanto el backend despliegue las Fases 1–2.
3. ✅ **Antes del 3 dic:** F3 (navegación con `enlace`), hecha el 1 dic (`c2e0ad4`) y desplegada a producción (`bfab70b`). Verificada en producción con el aviso de arranque del 2026-12-03 (abre `/inicio`). El `enlace` a un perfil (otorgamiento) se verifica el 14.
4. ✅ **Decidido (2026-12-02):** la insignia va **solo en perfil y posteos**, no en comentarios, likes ni seguidores.
5. ✅ **F2 (insignia visible):** hecha (`89d15c2`) y probada contra el backend local el 2026-12-03 (perfil, feed, detalle, `ImageModal` y sin sesión). Desplegada a producción el 2026-12-04, después del backend (frontend `main` = `7fcf517`). ✅ **Verificada en producción el 2026-12-14**, tras el otorgamiento.
6. ✅ **Tras el cierre (2026-12-14, `3056fe5`):** ya no se muestra ninguna tarjeta de progreso; «Eres Usuario Fundador» se muestra solo `DIAS_TARJETA_FUNDADOR` (5) días desde `otorgadaAt`. Con la campaña cerrada, el modal «¿Qué es un Usuario Fundador?» dice «se entregaron».

## Contrato

### `GET /api/auth/me` (Fases 1–2, implementado)

Cambio aditivo en `data.usuario`:

```json
{
  "insignias": [],
  "fundador": {
    "meta": 3,
    "posteos": 2,
    "faltan": 1,
    "cierre": "2026-12-14T05:59:59.999Z",
    "abierto": true,
    "esFundador": false
  }
}
```

- `insignias`: `[]` o `[{ "tipo": "fundador", "otorgadaAt": "<ISO-8601>" }]`. `tipo` es un enum extensible: ignorar los desconocidos.
- `fundador` es **`null`** si el backend no pudo contar los posteos (fallo puntual de BD). `/me` responde `200` igual: ocultar el bloque sin mostrar error.
- `meta`: usarlo en lugar de escribir `3` en el código.
- `posteos`: entero ≥ 0, puede pasar de `meta`. Se sigue contando después del cierre, pero solo los posteos creados hasta el cierre.
- `faltan`: `meta − posteos`, nunca negativo.
- `abierto`: fuente de verdad (reloj del servidor); el del dispositivo puede estar mal.
- `esFundador`: `true` **solo si la cuenta ya tiene la insignia**. No equivale a `posteos >= meta`:
  - Antes del 14 nadie la tiene: `esFundador: false` aunque `posteos >= 3`.
  - Después del otorgamiento puede ser `true` con `posteos < 3` (borró posteos). Sigue siendo fundador.
- El login (`POST /api/auth/login`) **no** trae `fundador` ni `insignias`: se obtienen con `/me`, como ya se hace.
- Un posteo oculto por moderación deja de contar; el autor lo sigue viendo en su perfil, así que la barra puede marcar uno menos. No hace falta explicarlo en la UI.

### Perfil ajeno y autor de posteos (Fase 5, implementada el 2026-12-02)

Contrato confirmado en `SPECS-FRONTEND-USUARIOS-FUNDADORES.md`, sección «Fase 5» (backend `6261ad8`):

- `GET /api/usuarios/:url` → `data.usuario.insignias`, siempre arreglo (`[]` si no tiene).
- Autor de los posteos (`_idUsuario.insignias`, junto a `nombre_completo`, `imagen_perfil` y `url`) en el feed (`GET /api/posteos`), el detalle (`GET /api/posteos/post/:id`) y las respuestas de crear, editar y quitar ubicación.
- La grilla de un perfil (`GET /api/posteos/usuario/:idUsuario`) **no** trae autor: en esa pantalla la insignia sale de `GET /api/usuarios/:url`.

```json
{ "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T06:10:00.000Z" }] }
```

- Cada insignia trae solo `{ tipo, otorgadaAt }`. Si `insignias` falta, tratarlo como `[]`; ignorar tipos desconocidos.
- El autor poblado (`_idUsuario`) trae además `nombre_completo_changed_at: null`. Ya venía antes de la Fase 5 (lo agrega el modelo `Usuario`) y no forma parte del contrato de la insignia: ignorarlo (code review del backend `6261ad8`, C2; spec actualizada en `069b16c`).
- Si el perfil desaparece justo después de validarse, `GET /api/usuarios/:url` responde `404 NOT_FOUND` como cualquier perfil inexistente, ya no `500` (backend `069b16c`). No cambia nada en el frontend.
- **Decidido (2026-12-02): solo perfil y posteos.** Comentarios, likes, seguidores y favoritos (`GET /api/favoritos`) no la traen. `PUT /api/usuarios/update` tampoco: el perfil propio usa `/me`.
- Prueba en desarrollo: `sam-flores` tiene la insignia y `magaly-jimenez` no (BD `tlaxapp_desarrollo`).

No hay códigos de error nuevos.

## Avisos a los usuarios (correo, in-app y push)

**Decisión del backend / producto (2026-12-01):** la campaña avisa por correo, in-app y push en tres momentos. El in-app y el push complementan al correo, no lo reemplazan.

| Momento | Correo | In-app (`/notificaciones`) | Push |
|---|---|---|---|
| Arranque (3–4 dic) | ✅ Enviado el 2026-12-03: 76 de 76 | ✅ Enviado el 2026-12-03: 75 de 75 + `meta_cumplida` 24 de 24 | ✅ Con el in-app: 0 en el arranque (nadie tenía push activo) y 9 en `meta_cumplida` |
| Recordatorio (10–11 dic) | ❌ Descartado (no se manda un segundo correo) | ✅ Enviado el 2026-12-10 desde el panel (Fase 7): 79 de 79 | ✅ Con el in-app: 1 |
| Otorgamiento (14 dic) | ❌ | ✅ Enviado el 2026-12-14 desde el panel | ✅ Con el in-app |

- Los tres avisos son tipo `sistema` vía `notificar()`, sin correo, sin `emisor` ni `referencia`. Textos (`mensaje` = `body` del push; el texto no es contrato):
  - Arranque, 0 posteos: «Conviértete en Usuario Fundador: publica 3 fotos de Tlaxcala antes del 13 de diciembre.»
  - Arranque, 1–2 posteos: «Te faltan 2 fotos para ser Usuario Fundador. Tienes hasta el 13 de diciembre.» (con 2 posteos, en singular: «Te falta 1 foto…»).
  - Arranque, 3 o más posteos (variante `meta_cumplida`, agregada el 2026-12-01): «¡Ya eres parte de los Usuarios Fundadores! Publicaste tus 3 fotos de Tlaxcala: tu insignia aparecerá en tu perfil el 14 de diciembre.» Va solo a quien ya cumplió la meta, que no recibe el correo de campaña. `enlace: '/inicio'`.
  - Recordatorio: «Quedan X días: te faltan N fotos para ser Usuario Fundador.» X cuenta días de calendario en hora de Tlaxcala, incluido hoy; el 13 dice «Hoy es el último día: …».
  - Otorgamiento (Fase 4, implementado): «¡Eres Usuario Fundador de TlaxApp! Tu insignia ya está en tu perfil.» `enlace` y `push.url` = `/{usuario.url}`. Solo lo reciben los recién otorgados: re-ejecutar el otorgamiento no repite el aviso.
- Título del push: «TlaxApp | Usuarios Fundadores»; `data.tipo: 'sistema'`. Contrato completo en la sección «Avisos in-app y push de la campaña» de `SPECS-FRONTEND-USUARIOS-FUNDADORES.md` (backend, `1bb4ec7`).
- Siempre quedan en `/notificaciones`. Llegan además por push solo si la persona tiene el push activado y no silenció `push.sistema` («Avisos de TlaxApp»).
- Payload del push: `url: '/inicio'` en arranque y recordatorio; en el otorgamiento, la ruta del perfil propio (`/{usuario.url}`, confirmada abajo). Los tres usan `tag: 'fundadores'`, así que cada push reemplaza al anterior en la bandeja.
- **Navegación al tocar (decisión del 2026-12-01):** el backend agregó `enlace` (opcional) a cada notificación de `GET /api/notificaciones`: ruta interna relativa (`/inicio`, `/configuracion/sesiones`, perfil propio). Arranque y recordatorio → `/inicio`; otorgamiento → perfil propio; también la bienvenida (`/inicio`) y el aviso de inicio de sesión nuevo (`/configuracion/sesiones`). Ver tarea **F3** y `SPECS-FRONTEND-NOTIFICACIONES.md` §3.
- Al tocar el aviso de arranque o el de recordatorio se llega a `/inicio`, donde ya se ve la tarjeta de progreso (F1, ver abajo).
- Antes el frontend había recomendado solo correo para arranque y recordatorio (el push en iOS requiere la PWA instalada y el in-app solo lo ve quien entra). Se decidió usar los tres canales porque el costo es bajo y el push alcanza a quien ya tiene la app activa; el correo sigue siendo el canal principal para las cuentas sin posteos.

### Ruta del perfil propio (confirmada por el frontend, 2026-12-01)

- La ruta es **`/{usuario.url}`** (p. ej. `/ana-lopez`), del route group `src/app/(perfil)/[url]`. No existe una ruta fija tipo `/perfil`: el backend la arma por destinatario con `Usuario.url` en el otorgamiento de la Fase 4 (panel o script de respaldo), tanto para `enlace` como para `push.url`.
- El slug cumple la validación de `Notificacion.enlace` (`/^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$/`).
- El service worker (`public/sw.js`) resuelve la URL relativa contra el origen y la abre, así que el push no requiere cambios.
- **Riesgo conocido (anotado en el plan del backend, `5a0f809`):** `helpers/crear-url-usuario.js` no reserva palabras, así que una cuenta podría tener una `url` igual a una ruta fija del frontend (`inicio`, `notificaciones`, `configuracion`…). Como la ruta estática gana a `(perfil)/[url]`, el aviso del 14 a esa cuenta abriría esa página y no el perfil. Es un problema previo a la campaña y muy poco probable; no se corrige ahora. Si el frontend lo detecta en otro contexto, avisar al backend para reservar esas palabras.

## Tareas del frontend

### F0 — Destino del correo (antes del 3 dic) ✅

1. El botón del correo de campaña («Publicar mi primera foto» / «Publicar mi siguiente foto») abre `{FRONTEND_URL}/inicio`.
   - Verificado el 2026-12-01 revisando el código:
     - `/inicio` va dentro de `ProtectedRoute`; sin sesión manda a `/cuentas/login`.
     - Tras el login, `FormularioLogin.tsx` siempre navega a `/inicio`.
     - El botón de crear posteo (`CrearPosteoModal`) está en `MenuPrincipal`, visible en `/inicio`: publicar es un toque.
   - Verificado en producción el 2026-12-03 con el correo de arranque: el botón abre `https://anticipado.tlaxapp.com/inicio`.

### F1 — Progreso hacia Fundador (antes del cierre; meta 6 dic) ✅ implementada

- Commit `da59264` (2026-12-01): `ProgresoFundador` en el perfil propio, `refrescarUsuario()` en `AuthContext`, helpers en `src/lib/fundadores.ts` e `InsigniaFundador` (ícono provisional) lista para la F2.
- Commit `c2e0ad4` (2026-12-01): la tarjeta también aparece arriba del feed en `/inicio` (`mostrarSiEsFundador={false}`: ahí no se muestra la tarjeta «Eres Usuario Fundador», solo el progreso).
- Probada en staging el 2026-12-01 (progreso en `/inicio` y en el perfil): funciona.
- **Textos que se explican solos (2026-12-01)**: quien ya tenía 3+ fotos no recibe el correo y veía «¡Meta cumplida!» sin saber por qué. Cada estado explica el logro y enlaza al modal **«¿Qué es un Usuario Fundador?»** (`ModalQueEsFundador.tsx`): cómo se obtiene (en pasado tras el cierre), que las fotos eliminadas u ocultas no cuentan, fecha de entrega y los 4 beneficios confirmados por producto. Los beneficios son promesa pública: no cambiarlos sin aprobación.

1. Tipos (`src/types/types.ts`):
   - `ProgresoFundador` y `Insignia`.
   - En `UsuarioLogueado`: `fundador?: ProgresoFundador | null` e `insignias?: Insignia[]`.
2. Componente de progreso en el **perfil propio** (`PerfilUsuarioContainer` / `InformacionUsuarioPerfil`) y, si cabe, en `/inicio`, con estos estados (spec del backend):

   | Condición | Qué mostrar |
   |---|---|
   | `fundador` ausente o `null` | Nada. |
   | `abierto && faltan > 0` | «Publica 3 fotos de Tlaxcala antes del 13 de diciembre, 23:59 (hora de Tlaxcala) y obtén una insignia permanente en tu perfil. Llevas N de 3: te faltan M fotos.», barra y botón «Publicar una foto». |
   | `abierto && faltan === 0 && !esFundador` | «¡Ya eres parte de los Usuarios Fundadores! Publicaste tus 3 fotos de Tlaxcala durante el acceso anticipado. Tu insignia permanente aparecerá en tu perfil el 14 de diciembre.» |
   | `!abierto && faltan === 0 && !esFundador` | «¡Cumpliste la meta! Estamos entregando las insignias… Muy pronto aparecerá la tuya en tu perfil.» (entre el cierre y el otorgamiento del 14). |
   | `!abierto && faltan > 0 && !esFundador` | Nada (la campaña terminó). |
   | `esFundador` | Insignia de Usuario Fundador, sin barra (se reutiliza `InsigniaFundador` de F2). |

   Todos los estados visibles llevan el enlace «¿Qué es un Usuario Fundador?».

3. Fecha de cierre a partir de `cierre`, formateada con `timeZone: 'America/Mexico_City'` («13 de diciembre, 23:59»), nunca hardcodeada. En UTC ya es día 14 y confundiría. Una cuenta regresiva, si se añade, se calcula con `cierre`, pero manda `abierto`.
4. Refresco:
   - Al crear un posteo propio: volver a pedir `/me`, o incrementar `posteos` localmente y recalcular `faltan`.
   - Al borrar uno: volver a pedir `/me`.

### F2 — Insignia visible ✅ implementada y desplegada (2026-12-04)

Implementada el 2026-12-02 (`89d15c2`); `tsc` y `pnpm build` sin errores. Probada el 2026-12-03 contra el backend local:
- Perfil de `sam-flores`, feed y detalle: se ve y funciona.
- `ImageModal` desde la grilla: Escape cierra solo el modal de la insignia.
- Vista sin sesión: se ve y el modal muestra el texto general.

Desplegada a producción el 2026-12-04, después de la Fase 5 del backend (backend `main` = `5647e37`, frontend `main` = `7fcf517`).

✅ **Verificada en producción el 2026-12-14**, tras el otorgamiento: la insignia en el perfil y en los posteos de una cuenta fundadora, y el aviso «¡Eres Usuario Fundador!».

- **Diseño:** sello circular con la montaña del logo. Asset: `public/assets/insignias/insignia-fundador.svg`. El componente dibuja el mismo SVG en línea; si cambia uno, cambiar el otro. Las variantes descartadas y `preview.html` quedan solo en local (`reports/assets/`, en `.gitignore`). Relleno `#EBCA9A`, borde y montaña `#6B4A12` (el beige solo da 1.6:1 sobre blanco), nieve `#FFFAF2`. Sin texto ni año en el ícono. Resuelve la decisión abierta del ícono.
- **Componentes:** `SelloFundador` (SVG en línea) e `InsigniaFundador` (no interactiva) en `InsigniaFundador.tsx`. `InsigniaFundadorUsuario` es el que va junto al nombre:
  - No renderiza nada sin la insignia.
  - Es un botón **fuera** del `<Link>` del nombre.
  - Tooltip y `aria-label`: «Usuario Fundador de TlaxApp · 2026», con el año sacado de `otorgadaAt` en hora de Tlaxcala (`anioInsignia`).
  - Al tocarlo abre `ModalQueEsFundador` en un portal.
- **Dónde aparece:**
  - Perfil (`InformacionUsuarioPerfil`): sello de 22 px + «Fundador», desde `GET /api/usuarios/:url`. También en el perfil propio: esa ruta ya trae `insignias`, así que no hace falta `/me`.
  - `PosteoCard`: 18 px, desde `_idUsuario.insignias`; cubre el feed y el detalle.
  - `ImageModal`: 18 px, desde las insignias del perfil (`PerfilUsuarioContainer` → `PublicacionesUsuarioGrid` → `insigniasAutor`), porque la grilla no trae autor.
  - Solo junto al nombre de la cabecera, no en la línea del texto del posteo.
- **`ModalQueEsFundador`:**
  - `fundador` puede ser `null` (visitante sin sesión): en ese caso muestra un texto general, sin escribir la meta a mano.
  - Escape cierra solo este modal (no el `ImageModal` de abajo).
  - Al cerrar restaura el `overflow` previo del `body`.

1. Tipos: `insignias?: Insignia[]` en `UsuarioPerfil` y en el autor del posteo.
2. Componente `InsigniaFundador` (ícono + tooltip «Usuario Fundador de TlaxApp») junto al nombre en:
   - Perfil (`InformacionUsuarioPerfil`): el ajeno desde `GET /api/usuarios/:url`, el propio desde `/me`.
   - `PosteoCard` / `PublicacionUsuario` e `ImageModal`, desde `_idUsuario.insignias` (feed y detalle). Si alguna de estas vistas se alimenta de la grilla del perfil o de favoritos, ahí no viene el autor: usar la insignia del perfil o no mostrarla.
3. Accesible: `aria-label` y texto alternativo; no depender solo del color.
4. Tipos desconocidos en `insignias` se ignoran (el enum crecerá).

### F3 — Navegación de notificaciones con `enlace` (antes del 3 dic, para el aviso de arranque) ✅ implementada

Commit `c2e0ad4` (2026-12-01): `enlace?: string` en `Notificacion` (`types.ts`); en `Notificaciones.tsx`, `enlaceInternoSeguro` valida con la misma expresión que el backend (rechaza `//host`, `\`, esquemas y más de 200 caracteres) y, si pasa, `router.push(enlace)` antes de la navegación por tipo. Sin `enlace` se conserva el comportamiento anterior, incluido el respaldo por texto «Nuevo inicio de sesión». **Verificada en producción el 2026-12-03**: el aviso de arranque abre `/inicio`.

1. Tipo: `enlace?: string` en la notificación de `GET /api/notificaciones`.
2. `NotificacionItem`: si viene `enlace`, al tocar navega con el router interno (`navigate(enlace)`); tiene prioridad sobre la navegación actual por tipo. Nunca `window.location` ni enlace externo.
3. Defensa: ignorar `enlace` si no empieza con `/` o empieza con `//` (el backend ya lo valida).
4. Sin `enlace`, comportamiento actual (notificaciones anteriores al cambio).
5. El aviso de inicio de sesión nuevo trae `enlace: '/configuracion/sesiones'`: se puede dejar de distinguirlo por el texto «Nuevo inicio de sesión» (queda como respaldo para las antiguas).

### F5 — Beneficios de los fundadores (después del 14 dic, Fase 8 del backend)

> **Reemplazado (2026-12-18)** por `reports/plans/2026-12-18-plan-beneficios-fundadores.md`, con el contrato `login-autenticacion/docs/specs/SPECS-FRONTEND-APP-BENEFICIOS-FUNDADORES.md`. Lo que sigue queda como esbozo histórico.

1. **Probar primero las funciones nuevas**: una función en prueba se muestra solo con `tieneInsigniaFundador(user.insignias)` (`src/lib/fundadores.ts`); el backend la protege con `requiereInsignia('fundador')` (`403` con `code` propio). Tras 1–2 semanas se libera para todos. Staging queda solo para QA interna.
2. **Bloque «Beneficios de Usuario Fundador»** en el perfil propio, visible solo con la insignia: botón para unirse al grupo (el enlace lo da un endpoint privado del backend, nunca va en el código del frontend) y recordatorio del permiso para Instagram.
3. Grupo: Comunidad de WhatsApp con grupo de avisos (oculta los teléfonos entre miembros; verificar al crearla) o Telegram. Ingreso con aprobación.

## Después del otorgamiento (2026-12-14)

**Retiro de la campaña.** El backend quitó los helpers de avisos y de otorgamiento, los scripts, la plantilla de correo y la definición del panel (`7e5d6fe`). Además, el worker de campañas ya no arranca sin campañas registradas (`16cc766`). Ambos se desplegaron a producción el 2026-12-14. En el panel, `e6b9e93`. Se conserva lo que muestra las insignias: `Usuario.insignias`, `insignias` en el perfil y en el autor de los posteos, y `fundador` en `/me` (con `abierto: false`). **El contrato con este frontend no cambia.**

**Frontend:**

- ✅ `3056fe5`: sin tarjetas de progreso tras el cierre. Se quitó «¡Cumpliste la meta!», que seguían viendo las cuentas excluidas del otorgamiento. La tarjeta «Eres Usuario Fundador» se muestra solo 5 días desde `otorgadaAt` (hasta el 2026-12-19).
- ✅ `ModalQueEsFundador`: con la campaña cerrada dice «Las insignias se entregaron el 14 de diciembre» (antes, «se entregan»).
- ⏳ **Limpieza después del 2026-12-19**, cuando ya nadie vea la tarjeta: quitar `ProgresoFundador` de `/inicio` y del perfil, `sumarPosteoFundador` en `useCrearPosteo` y el `refrescarUsuario()` tras borrar un posteo en `ModalOpcionesPublicacion` (hoy pide `/me` sin necesidad). Conviene coordinarla con el backend, que puede retirar `fundador` de `/me` en una limpieza posterior; el frontend ya tolera `null` o ausente. `ModalQueEsFundador` lee `user.fundador` para «Cómo se obtiene»; sin él usa el texto general, que ya está en pasado.
- ✅ `AGENTS.md`, sección «Usuarios Fundadores (insignia)»: refleja el cierre (aprobado el 2026-12-14).

**Fuera del código:** anuncio de fundadores en Instagram (14–15 dic) y plataforma del grupo (ver «Decisiones abiertas»).

**Fase 8 (F5):** hecha en la app (`0f7d266`, plan `reports/plans/2026-12-18-plan-beneficios-fundadores.md`), con el grupo creado y las pruebas reales confirmadas por el humano el 2026-12-21. El grupo directo ya se cumple; «probar primero» tiene el soporte listo, pero aún no hay ninguna función en prueba.

## Decisiones abiertas

| Decisión | Responsable | Plazo |
|---|---|---|
| ~~Diseño del ícono de la insignia~~ **Decidido (2026-12-02): sello circular con la montaña del logo** (`public/assets/insignias/insignia-fundador.svg`). | Producto / diseño | — |
| ~~¿Insignia también en comentarios, likes y listas de seguidores?~~ **Decidido (2026-12-02): no, solo perfil y posteos.** | Frontend | — |
| ~~¿Progreso también en `/inicio` o solo en el perfil?~~ **Decidido (2026-12-01): en los dos**; en `/inicio` solo el progreso, sin la tarjeta de fundador. | Frontend | — |
| ~~¿Aviso in-app con push el 14 dic?~~ **Decidido (2026-12-01): sí**, obligatorio en la Fase 4. | Backend / producto | — |
| ~~¿Aviso in-app o push al arranque o como recordatorio?~~ **Decidido (2026-12-01): sí a los dos**; el recordatorio va solo por in-app y push. | Backend / producto | — |
| ~~Ruta del perfil propio para el `url` del push del otorgamiento~~ **Confirmada (2026-12-01): `/{usuario.url}`**, recibida e incorporada por el backend (`5a0f809`). | Frontend | — |
| ~~¿Hacer navegables las notificaciones in-app `sistema`?~~ **Decidido (2026-12-01): sí**, con el campo `enlace` (tarea F3). | Producto | — |
| ~~Beneficios de Usuario Fundador~~ **Confirmados (2026-12-01)**: insignia permanente, Instagram (con permiso y solo con el usuario de TlaxApp), probar primero las funciones y grupo directo. | Producto | — |
| ~~Plataforma del grupo (Comunidad de WhatsApp o Telegram)~~ **Decidido (2026-12-18): Comunidad de WhatsApp** (D1). | Producto | — |
