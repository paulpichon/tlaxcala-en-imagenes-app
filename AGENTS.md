# Tlaxcala en Imágenes App — Agent Guide

## Commands (pnpm only)

- `pnpm dev` — dev server (Turbopack)
- `pnpm build` — production build
- `pnpm start` — serve production build
- No lint, typecheck, or test scripts exist. No linter/formatter configured.

## Architecture

- **Next.js 16 App Router**, React 19, TypeScript 6
- **Bootstrap 5.3** (imported globally in `src/app/layout.tsx:4`)
- **CSS Modules** for component-level styles under `src/app/ui/`
- **pnpm** single workspace (workspace yaml only allows `sharp` builds)
- **Path alias**: `@/*` → `./src/*` (tsconfig paths)

## State & Auth

- Six React Context providers nested in `layout.tsx`: Auth, Notificaciones, Follow, NuevosUsuarios, Publicidad (plus FavoritoContext used elsewhere)
- **Auth**: cookie-based JWT with automatic token refresh in `AuthContext.tsx`; `fetchWithAuth` wrapper included
  - **Modelo de sesiones (rediseño Fase E, desplegado 2026-11-17):**
    - Cada login crea una sesión en el servidor (`sid` en los tokens) y cada request la valida.
    - Cerrar una sesión corta su access token al instante.
    - La sesión dura como máximo 90 días.
    - Contrato completo: `SPECS/SPECS-FRONTEND-SESION-Y-CONTRATOS.md` §3. Decidir siempre por `code`, nunca por `detail`.
  - **Refresh:**
    - Se serializa entre pestañas con un Web Lock (`tlaxapp:auth-refresh`), además del mutex en memoria, para no gastar `refreshLimiter` (10 / 15 min).
    - Un `409` del refresh significa que otra petición ya renovó (gracia de 30 s): se espera y se reintenta una vez (F4).
    - Ya no existe la «sesión comprometida» que revocaba todas las sesiones.
  - **Códigos sin refresh** (`CODIGOS_401_SIN_REFRESH`): `TOKEN_EXPIRED`, `INVALID_CURRENT_PASSWORD` y `SESSION_REVOKED`.
  - **Cierre forzado:**
    - `401 SESSION_REVOKED` o `403 ACCOUNT_RESTRICTED` en cualquier respuesta (incluido el refresh) → `cerrarSesionPorMotivo`.
    - Esa función limpia el estado, guarda `motivoCierreSesion` en `sessionStorage` (el login lo muestra una vez) y llama a `POST /api/auth/logout`, sin esperar el resultado, para borrar las cookies httpOnly.
    - Al volver a la pestaña se revalida con `GET /api/auth/me`, como máximo una vez cada 30 s.
  - **Qué nunca cierra la sesión:** un fallo de **red**, un `5xx` (incluido el `500` por fallo de BD al validar la sesión) o un `429`. Se conserva la sesión y se expone `error`/`clearError` en el contexto. Solo `401`/`403` del refresh o los códigos de cierre forzado cierran sesión.
  - **`logout()`:** limpia además las claves de `sessionStorage` ligadas a la sesión (`registroToken`, `passForgetToken`, `passwordResetSuccess`, `reporteExitoso`, `motivoCierreSesion`).
  - **Step-up con `passwordActual`:**
    - Pantallas: cambiar contraseña (`PUT /api/usuarios/password`, `/configuracion/cambiar-password`), eliminar cuenta (`DELETE /api/usuarios/delete`) y cerrar las demás sesiones (`DELETE /api/auth/sesiones/otras`).
    - Las tres comparten el límite `429 PASSWORD_BLOCKED` (5 / 15 min).
    - `PUT /api/usuarios/update` ya no acepta `password`.
  - **Sesiones activas** (`/configuracion/sesiones`, `useSesionesActivas`):
    - `GET /api/auth/sesiones` y `DELETE /api/auth/sesiones/:sessionId` (un `404` = ya cerrada, no es error).
    - Cupo `429 SESIONES_BLOCKED` de 30 / 15 min: la lista se carga solo al montar o tras una acción.
    - La sesión actual no tiene botón de cierre: se usa el logout normal.
  - Duplicados: usar `isDuplicateKey(err, field)` de `apiClient.ts` (`409` + `errors[].code === 'DUPLICATE_KEY'`); no basta con `code === 'CONFLICT'`.
- Forms use `react-hook-form` + `@hookform/resolvers` + Zod 4 schemas in `src/lib/validaciones.ts`

## Images (Cloudinary)

- El backend **nunca** envía `secure_url`; todo se renderiza desde `public_id`.
- `src/lib/cloudinary/getCloudinaryUrl.ts` construye las URLs de entrega a partir de `public_id` con transformaciones.
- **Loader de next/image** en `src/lib/cloudinary/cloudinaryLoader.ts`: cada `<Image>` usa `src={public_id}` + `loader={xxxLoader}` (bypass del optimizer de Next; Cloudinary sirve directo con `srcset` responsive y `q_auto,f_auto`).
  - Loaders listos: `avatarPerfilLoader` (cap 200), `avatarMiniLoader` (cap 120), `feedLoader` (cap 800), `detalleLoader` (cap 1080), `gridLoader` (cap 600), `imageModalLoader` (custom `c_limit`, cap 1400).
  - El loader hace passthrough de URLs completas (`http/https`), blobs (`blob:`) y data URIs.
- `src/lib/cloudinary/obtenerImagenPerfilUsuario.ts` devuelve **src** (el `public_id` o `NEXT_PUBLIC_IMAGEN_PERFIL_DEFAULT`), no una URL completa.
- Presets base en `getCloudinaryUrl.ts` usan `q_85` determinista; los auto-flags los inyecta el loader. `f_auto`/`q_auto` son **seguros** — el histórico "bug de imágenes rotas" era en realidad un merge de `options` que pisaba el `crop` con `undefined` (`g_face` sin `c_fill` → 400); corregido filtrando `undefined` antes del merge.
- OG/Twitter metadata usa `getCloudinaryUrl(public_id, "detalle")` directo (sin loader).
- `remotePatterns` para `res.cloudinary.com` en `next.config.ts` (solo para imágenes sin loader, ej. Publicidad).
- File validation: max **8 MB**, MIME `image/jpeg|png|webp`, extensiones `jpg|jpeg|png|webp` (constantes en `src/lib/validaciones.ts`).

## Env Variables

Copied from `.env.example`. Key vars: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_URL_LOCAL`, `NEXT_PUBLIC_CLOUDINARY_NAME`, `NEXT_PUBLIC_IMAGEN_PERFIL_DEFAULT`, `NEXT_PUBLIC_BASE_URL`.

## Key Conventions

- **Diseño (obligatorio):** antes de crear o modificar cualquier interfaz, cargar la skill `estandar-diseno` (`.claude/skills/estandar-diseno/SKILL.md`). Colores, fuentes, tamaños y radios salen de las variables `--tlx-*` de `src/app/ui/globals.css`; no introducir colores nuevos sin aprobación humana.
- **Verificación visual (obligatoria):** después de crear o modificar una pantalla, modal o estilo compartido, y antes del commit, ejecutar la skill `verificar-pantalla` (`.claude/skills/verificar-pantalla/SKILL.md`). Prueba el build en Chrome a 360, 390, 768 y 1280 px con la API simulada. No sustituye la prueba en un iPhone real.
- Full Spanish UI (`lang="es"`, locale `es_MX`)
- Viewport locks `userScalable: false` (mobile-first)
- Route groups: `(perfil)/[url]` for user profiles
- Pantallas con `HeaderSuperior` (`sticky-top`, 56 px): la raíz usa `min-vh-100`, nunca `vh-100` (fija la altura y el contenido extra se sale del borde) ni `overflow-auto` propio (doble scroll). Un título fijo de la pantalla va con `position: sticky; top: 56; zIndex: 1010` (ver `/notificaciones` y `/configuracion/notificaciones`).
- No test infrastructure at all
- Documentation management: see section `## Gestión documental` below
- Existing OpenCode subagents (`.opencode/agents/`; none of them edits app code):
  - `documentador`: full frontend documentation snapshot (writes to `reports/documentador/`)
  - `technical-analysis`: architecture audit and drift against `docs/api/` (writes to `reports/technical-analysis/`); uses the latest `documentador` snapshot, so refresh it first if outdated
  - `dependency-auditor`: outdated, vulnerable and deprecated packages (writes to `reports/dependency-auditor/`)
  - `changelog-writer`: drafts entries from git history (writes to `CHANGELOG.md`)
  - `contrato-api`: endpoint-by-endpoint check of every API call in this app against the backend's canonical `docs/api/` + `inventario-endpoints.json` (repo `login-autenticacion`) — method, path, auth, payload, pagination, and error-`code` handling (writes to `reports/api-contract/`); broader architecture drift remains `technical-analysis`'s job
  - `espejo-api`: syncs this repo's `docs/api/` mirror from the backend's canonical `docs/api/` by running `scripts/sincronizar-docs-api.mjs` (compares by default, writes only with `--copiar`), and summarizes the endpoint changes; never edits the files by hand, deletes or commits. Stops if either repo has uncommitted changes in `docs/api/` or if a file was edited here. Run it before `contrato-api`
  - `code-reviewer`: reviews one implementation (a commit, `HEAD` by default, a range or the uncommitted changes) against the rules in this file, plus logic, session, iOS/PWA, feed cache, privacy and performance; runs `tsc --noEmit` and never fixes code (writes to `reports/code-reviews/`)
  - When to run each one (order and triggers): `docs/agent-workflows.md`

## Posteo visibility (`visibilidad`)

- The field `posteo_publico` is **DEPRECATED** and no longer used in the frontend (transition complete). The source of truth is `visibilidad: 'publico' | 'perfil'` (type `Visibilidad` in `src/types/types.ts`).
  - `'publico'`: appears in feed + profile; direct link accessible without session.
  - `'perfil'`: only in the author's profile; direct link requires session (backend returns `401` with code `UNAUTHORIZED` without token).
- Sending: create/edit posteos send `visibilidad` (FormData `append('visibilidad', …)` for POST, JSON field for PUT). Never send `posteo_publico`.
- Sharing: the share button is blocked for `visibilidad === 'perfil'` — `ModalOpcionesPublicacion` never generates a link and shows a small inline warning instead.
- The `401` `UNAUTHORIZED` on `GET /api/posteos/post/:id` is handled in `PosteoDetalle` as "requires login" (screen with `Ir a login` action), not as a fatal error. `isUnauthorized()` in `apiClient.ts` matches both `UNAUTHORIZED` and `AUTHENTICATION_ERROR`.

## Texto de posteos y comentarios

- El backend es la **única fuente de validación de caracteres**. El frontend no usa regex de allow-list para `texto`; solo aplica `maxLength` UTF-16 y, en comentarios, `trim` + obligatoriedad.
- Límites centralizados en `src/lib/validaciones.ts`:
  - Posteos: `MAX_TEXTO_POSTEO = 500`.
  - Comentarios: `MAX_TEXTO_COMENTARIO = 250`.
- Los contadores usan `String.length` (unidades UTF-16), igual que `maxLength` nativo y el backend.
- Se mantuvo `spamRegex` en `editarPosteoSchema` y `comentarioSchema` para bloquear frases de spam; no afecta caracteres permitidos. Ya **no** bloquea `http`/`www`: las URLs las valida `tieneUrlsNoPermitidas` (ver «Enlaces de Google Maps»).
- Emoji picker:
  - Componente propio ligero en `src/app/components/EmojiPicker.tsx` con lista curada y "recientes" en `localStorage`.
  - Botón visible en todos los dispositivos; la lista curada permite insertar emojis sin depender del teclado nativo.
  - Inserta el emoji en la posición del cursor respetando `maxLength`.
  - Superficies con picker: `CrearPosteoModal`, `EditarPosteoModal`, `ComentariosSection`, `ComentariosModal` e `ImageModal` (mobile + desktop inputs).
  - El hook `useIsMobile` ya no existe; la detección móvil que aún necesitan `useCrearPosteo` e `ImageModal` sigue siendo local.

## Enlaces de Google Maps en posteos y comentarios

- El `texto` de posteos y comentarios solo admite URLs de **Google Maps**, para indicar dónde queda un negocio o lugar. El backend (`helpers/enlaces-permitidos.js`, commit `d14a611`) es quien manda: rechaza cualquier otra URL con `422 VALIDATION_FAILED` y `errors[].code: "URL_NOT_ALLOWED"`.
- `src/lib/enlaces.ts` es el espejo en el frontend. **Si se agrega un dominio, hay que agregarlo en ambos lados.**
  - Candidatos: palabras que empiezan con `http(s)://` o `www.`; se quita la puntuación pegada al final.
  - `urlMapaPermitida` exige `https`, sin usuario, contraseña ni puerto, y compara el `hostname` ya normalizado por `URL` contra `HOSTS_MAPAS` (con regla de ruta por host, p. ej. `google.com` solo con `/maps`). Así `maps.app.goo.gl.evil.com` o `https://maps.app.goo.gl@evil.com` no pasan. Una URL con `www.` y sin `https://` se rechaza.
  - `tieneUrlsNoPermitidas` se aplica en `posteoBaseSchema` (crear), `editarPosteoSchema` y `comentarioSchema`, con el mensaje `MENSAJE_URL_NO_PERMITIDA`.
- **Render:** `TextoConEnlaces` (`src/app/components/TextoConEnlaces.tsx`) es el único lugar donde el texto se vuelve clicable. Usa `dividirTextoConEnlaces`, nunca `dangerouslySetInnerHTML`; las URLs no permitidas quedan como texto plano. El enlace muestra «📍 Ver en Google Maps» (la URL va en `title`), abre en otra pestaña con `rel="noopener noreferrer nofollow ugc"` y hace `stopPropagation`. Se usa en `PosteoCard`, `ImageModal` (móvil y escritorio) y `ComentarioItem`; un sitio nuevo que muestre `texto` debe usarlo.
- **Leyenda:** `CrearPosteoModal` y `EditarPosteoModal` muestran bajo la descripción `AYUDA_ENLACE_MAPAS` (enlazada con `aria-describedby`), que sugiere pegar el enlace de Google Maps de un negocio o lugar.

## Ubicación al crear una publicación

La ubicación es opcional y con el municipio basta. Solo aplica a `CrearPosteoModal` / `useCrearPosteo`; editar conserva su propio flujo.

- **Recordatorio:** al tocar «Publicar» con visibilidad `publico` y sin municipio se muestra un aviso (`ModalConfirmar` con `alternativa`), **una sola vez por foto**. Cerrarlo de cualquier forma cuenta como visto; solo se reinicia en `resetForm` (foto nueva o formulario limpio). Coordenadas sin municipio cuentan como «sin ubicación».
- **Sin municipio no se envía ningún dato de ubicación**, tampoco `lat`/`lng`: fuera de Tlaxcala el GPS da coordenadas que la persona no ve en pantalla, y el backend las guardaría.
- **Colonia o barrio** (también al editar; contrato: `SPECS-MUNICIPIOS-LOCALIDADES.md` §9 del backend):
  - Siempre la elige la persona. El GPS solo la sugiere, con una casilla sin marcar (`SugerenciaColonia`); sin marcarla no se envía ni se muestra. Lo dice la política de privacidad.
  - Se envía solo el id (`asentamiento`), con municipio y localidad. Cambiar cualquiera de los dos la limpia.
  - **Un `PUT` con datos de ubicación y sin `asentamiento` quita la colonia guardada:** hay que reenviarla siempre que siga elegida. Para quitar solo la colonia se reenvía el resto de la ubicación; `{ asentamiento: null }` solo responde `200` y no la quita.
  - Un backend anterior no manda `asentamientos` ni `asentamiento_sugerido`, y las publicaciones anteriores no traen `asentamiento`: tratarlo como «sin colonia».
  - Un `400` de ubicación limpia la colonia y llama a `invalidarCatalogos()`, que hace que los selectores abiertos recarguen el catálogo.
- El GPS («Estoy aquí ahora») da el lugar actual de la persona, no el de la foto, y el permiso solo se pide al tocar el botón.
- Probado con `.claude/skills/verificar-pantalla/escenarios/publicar.mjs` y en iPhone (diciembre de 2026).

## Comentarios: orden y paginación

- `GET /api/comentarios/:posteoId/comentarios` se pide con **`?orden=asc`** (más antiguos primero, para leer la conversación). El default del backend sigue siendo `desc` por compatibilidad; está pendiente que lo cambie a `asc` (`ORDEN_COMENTARIOS_DEFAULT`), sin efecto en el frontend porque ya lo pide explícito.
- Paginación por **cursor** (backend `25899bf`): «Cargar más» sigue `pagination.next` tal cual (ya trae `orden` y `cursor`). **Nunca construir el cursor a mano.** `prev` es siempre `null` con cursor. `Pagination.orden` es opcional en `types.ts`.
- `useComentarios`:
  - El comentario nuevo (optimista) se agrega **al final**.
  - Al cargar más se deduplica por `_id` **respetando la posición del servidor**: se quitan de lo cargado los `_id` que llegan y se añade la página. Así el comentario propio publicado con páginas pendientes termina en su lugar real.
  - Al confirmar el `POST`, se descarta cualquier copia con el `_id` real que ya hubiera traído un «Cargar más» en paralelo (evita duplicados y keys repetidas).
- `ComentariosModal`, `ComentariosSection` e `ImageModal` hacen scroll al final de la lista tras publicar (no al abrir). `ImageModal` usa un solo `ref` porque monta solo un layout a la vez. «Cargar más» va al final de la lista.
- Plan: `reports/plans/2026-11-27-plan-comentarios-orden-cursor.md`.

## Reportes de publicación (Fase 1)

- **Endpoint:** `POST /api/reportes/:posteoId` con body JSON `{ categoria, descripcion }`.
- **Autenticación:** requerida (`fetchWithAuth`). El botón "Reportar publicación" solo aparece en posteos ajenos con sesión activa (`ModalOpcionesPublicacion`); nunca en vista pública ni en posteos propios.
- **Motivos:** 8 categorías predefinidas en `CATEGORIAS_REPORTE` (`src/lib/validaciones.ts`): slug + label + prioridad denormalizada (para la cola de moderación en Fase 2).
  - Espejo de `helpers/categorias-reporte.js` del backend: el label debe coincidir exactamente y `otro` va siempre al final.
  - `no_es_tlaxcala` («No es una imagen de Tlaxcala», prioridad 7) se añadió el 2026-12-17 (backend `36e0d45`). Un backend sin esa categoría responde `422`: la app se despliega después del backend.
- **Validación:** `reporteSchema` (Zod) con `descripcion` obligatoria solo para la categoría `'otro'` (max 200 chars). Con otra categoría se envía `descripcion: null`: el backend lo acepta (`optional({ values: 'falsy' })`). No se aplica `spamRegex` — la descripción va a moderación y no se renderiza públicamente (puede citar URLs como evidencia).
- **Efecto inmediato:** el posteo se oculta del feed y del perfil del autor para el reportante (optimista local vía `removePost` en `useInfinitePosts` / `removerPosteoDelGrid` en el grid; el backend refuerza con `$nin`).
- **Ocultamiento permanente:** no se revierte aunque moderación descarte el reporte (Fase 2).
- **Link directo:** `GET /api/posteos/post/:id` sigue devolviendo el posteo (el autor nunca se entera). Un segundo reporte al mismo posteo devuelve `409 CONFLICT` — manejado con `getApiErrorCode` (sin comparar strings).
- **Rate limit:** `REPORTE_BLOCKED` (15 min / 10), cubierto automáticamente por `isRateLimit()` vía sufijo `_BLOCKED`.
- **Anonimato:** el frontend nunca expone `reporteroId`; `ReporteResponse` solo tipa `{ reporteId }`.
- **Toast post-navegación:** al reportar desde `/posteo/[id]` se persiste el flag `reporteExitoso` en `sessionStorage` (en `PosteoCard`) y se lee/limpia en `PerfilUsuarioContainer` (patrón establecido en `Formulario.tsx:33` de restablecer-password).
- **Mensaje de confirmación:** centralizado en `MENSAJE_REPORTE_EXITOSO` (`src/lib/validaciones.ts`).

## Moderación de posteos (Fase 2) — impacto en el frontend

La moderación se opera **exclusivamente desde el panel de administración** (`/api/v1/admin/moderacion`, identidad `Admin` con rol `MODERADOR`), un sistema aparte **fuera de este repo**. El sistema legado (`/api/moderacion`, colección `Moderador`, middleware `verificarModerador`) fue **eliminado**: la web app no tiene —ni debe tener— pantallas, guards ni llamadas de moderación. El frontend de usuarios solo adopta el impacto de visibilidad y notificaciones:

- **`Posteo.ocultoPorModeracion?: boolean`** (`types.ts`): posteo oculto **globalmente** por moderación. El backend solo lo expone al **propio autor** (feed/perfil ajeno/favoritos/likes/comentarios lo excluyen; link directo da `404` a no-autores).
- **Badge "En revisión"** para el autor en: grid del perfil (`PublicacionesUsuarioGrid` + clase `badge_en_revision`), `ImageModal` y `PosteoCard` en detalle (banner amarillo `#fff3cd`). El autor llega por link directo; visitantes ven la página `not-found` existente (mensaje neutro, no revela moderación).
- **Compartir bloqueado**: `ModalOpcionesPublicacion` usa `bloquearShare = esSoloPerfil || ocultoPorModeracion` — botón atenuado + warning inline dinámico. Los shares ya emitidos antes del ocultamiento quedan muertos por el backend (404 a no-autores).
- **Notificación de sistema sin emisor**: `Notificacion.tipo` incluye `'posteo_eliminado_moderacion'`; `NotificacionItem` la renderiza **sin nombre de emisor** (ícono `FiShield` TlaxApp), y `Notificaciones.tsx` no navega a un perfil si `urlUsuario` viene vacío. La notificación es 100% sistema (backend, sin identidad asociada) y **nunca** menciona reportes ni reporteros. **Contrato tolerante:** `emisor` puede llegar `undefined` y `referencia` puede llegar `null`/ausente (el cron de hard-delete borra el posteo referenciado pasado el plazo); el render usa solo `mensaje`/`createdAt`/`notificacion_leida` y no debe mostrar "undefined" si en el futuro se añade un preview.
- **Nota del equipo de moderación** (backend `574050f`): el `mensaje` de `posteo_eliminado_moderacion` puede traer `\n\n` y una nota de hasta 500 caracteres («Detalle del equipo de moderación: …»; en `otro`, «Motivo, según el equipo de moderación: …» sin la etiqueta). `NotificacionItem` aplica `white-space: pre-line` a los tipos de sistema. **No parsear el mensaje** ni renderizarlo como HTML.
- **Anclas de los Términos** (`/legal/terminos-y-condiciones`): el correo de eliminación enlaza `#contenido-del-usuario` y `#apelaciones`; existen además `enfoque-de-contenido`, `conducta-del-usuario`, `monitoreo-y-moderacion` y `medidas-de-cumplimiento`. Son contrato con el backend: no renombrar ni quitar esos `id`, ni mover las rutas legales y `/contacto`.
- **Botón Reportar tras 409**: `ModalReportePublicacion` comunica `onFinish(false, true)` en conflicto; `ModalOpcionesPublicacion` deshabilita el botón con "Ya reportaste esta publicación" (el backend no expone `isReportado` en los GETs; estado local por sesión de UI).

> **404 "esperable" del fetch de metadata (no es bug):** al abrir el detalle de un posteo oculto por moderación, `generateMetadata` en `src/app/posteo/[idposteo]/page.tsx` hace un `fetch` **anónimo** (sin cookies, necesario para el ISR `revalidate: 60` compartido por todos los visitantes). Para un posteo oculto, el backend responde `404 NotFoundError` (no-autor) y **lo registra en consola** — esto es correcto: la petición de metadata equivale a un visitante y no debe revelar existencia (spec §5). El fetch del contenido en `PosteoDetalle` sí va con sesión (`fetchWithAuth`), por lo que el **autor** ve el posteo y el banner sin problema. `generateMetadata` ya maneja `!res.ok` devolviendo metadata neutra sin index. Ocurre a lo sumo 1 vez por minuto por posteo (cache ISR). El ruido en consola del backend puede atenuarse allá (bajar nivel de log de `NotFoundError` en `GET /api/posteos/post/:id` para requests sin sesión).

## Notificaciones (push y `/notificaciones`)

Seguimiento del rediseño del backend: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

- **Service worker** (`public/sw.js`): payload estándar del backend `{ title, body, icon, badge, tag, url, data: { tipo, ... } }` (`url` va en el nivel raíz).
  - Llama a `showNotification` en **cada** push, aunque el payload venga vacío o inválido: iOS revoca la suscripción si recibe pushes silenciosos. No añadir ramas que omitan la notificación.
  - `tag` reemplaza la notificación anterior con el mismo tag (`renotify: true`). `icon` por defecto: asset local `/assets/icono-tlaxapp-beige.png`.
  - `url` solo se abre si es del mismo origen (si no, la raíz). `notificationclick` reutiliza una ventana abierta (`focus` + `navigate`) antes de abrir otra.
- **Tipos en `/notificaciones`:** `follow` navega al perfil del emisor; `comentario` navega a `/posteo/<referencia._id>` (si `referencia` es `null` solo se marca como leída); `posteo_eliminado_moderacion` no navega (ver Moderación).
- **Tipos de la Fase 6** (frontend `ce83790`; desplegado con el backend y probado en producción el 2026-11-25):
  - Avisos de sistema **sin emisor** y con `referencia: null`: `reporte_resuelto`, `reporte_descartado`, `seguridad` y `sistema`. El `mensaje` ya es la frase completa: no se antepone nombre. `NotificacionItem` los reconoce con `ICONOS_SISTEMA` (icono por tipo en lugar del avatar); un tipo de sistema nuevo se añade ahí.
  - Clic: si la notificación trae `enlace` (opcional, desde el 2026-12-01), manda sobre la navegación por tipo. `enlaceInternoSeguro` (`Notificaciones.tsx`) solo acepta rutas internas, con la misma expresión que el backend, y se abre con `router.push`. Lo traen la bienvenida, el inicio de sesión nuevo y los avisos de Usuarios Fundadores.
  - Sin `enlace`: los de reporte, `sistema` y moderación no navegan (anonimato: los avisos al reportante nunca abren el posteo). `seguridad` abre `/configuracion/sesiones` solo si `mensaje` empieza por «Nuevo inicio de sesión» (respaldo para los avisos antiguos); el de contraseña no navega.
  - `nueva_publicacion` lleva emisor (el autor) y se renderiza como `follow` (`<strong>nombre</strong> {mensaje}`), pero el clic abre `/posteo/<referencia._id>` como `comentario`/`like`. Solo llega a quien la activó (apagada por defecto).
  - Sin chips de filtro para `nueva_publicacion` ni `seguridad` hasta desplegar el backend: antes, `?tipo=` con esos valores da `422`.
- **Likes agrupados** (Fase 3): una sola notificación `like` por posteo. `emisor` es la **última** persona, `contador` el total de personas distintas (no baja al quitar un like), y cada like nuevo la vuelve a no leída y la sube (`createdAt` = último like).
  - El `mensaje` ya viene redactado («y N−1 más dieron me gusta…»): el render es `<strong>nombre</strong> {mensaje}` con un corazón sobre el avatar; no construir el texto con `contador`.
  - El clic abre `/posteo/<referencia._id>` como `comentario`, **nunca** el perfil del emisor. Si `referencia` es `null`, no navega.
  - Push con `tag: like-<posteoId>` (reemplaza al anterior), como mucho uno por posteo cada 10 min; sin correo. Chip de filtro «Me gusta» (`?tipo=like`).
- **Acciones en `/notificaciones`** (`useNotifications`, Fase 5): «Marcar todas como leídas» (`PATCH /marcar-todas-leidas`), «Eliminar todas» (`DELETE /api/notificaciones`, con confirmación; no se deshace desde la app) y filtro por tipo (`?tipo=`). Las acciones masivas aplican a todas, no solo al filtro. Eliminar una es soft delete: un `404` cuenta como éxito. El backend borra físicamente las leídas a los 90 días, las no leídas a los 180 y las eliminadas a los 30, así que las muy antiguas desaparecen sin aviso.
- **Suscripción:** `POST /api/notificaciones/subscribe` es idempotente (mismo `endpoint` actualiza y reactiva `notificaciones_activadas`); máximo 10 dispositivos por usuario. Si `notificaciones_activadas` llega en `false`, mostrar el botón de activar.
- **Un dispositivo = una cuenta** (verificado en producción el 2026-11-24): el backend quita el `endpoint` de las demás cuentas en cada `subscribe`, y `logout` (`AuthContext`) llama a `darDeBajaPushDelDispositivo` (`src/lib/dispositivos.ts`) **antes** de `POST /api/auth/logout`, mientras la sesión sigue válida: `POST /unsubscribe` + `subscription.unsubscribe()`, best-effort con tope de 3 s. `cerrarSesionPorMotivo` también da de baja el navegador. No quitar este paso: sin él, el dispositivo sigue recibiendo los avisos de la cuenta que salió. Al volver a entrar, el usuario reactiva el push.
- **Activación** (`usePushNotifications` + `ConfiguracionNotificaciones`, `af4a5c6`): estados `cargando`, `no_soportado`, `instalar_pwa`, `permiso_pendiente`, `bloqueado` y `activo`.
  - Web Push en iOS solo funciona con la **PWA instalada** (iOS 16.4+); por eso existe `src/app/manifest.ts` (`display: standalone`) y `appleWebApp`/icono de Apple en `layout.tsx`. En una pestaña de Safari `PushManager` no existe.
  - El SW se registra y la clave VAPID se precarga **al abrir la pantalla**; dentro del click, `Notification.requestPermission()` es la **primera operación asíncrona** (iOS la ignora tras `await`s largos o en un `useEffect`). No reordenar.
  - Si `POST /subscribe` falla, se hace `subscription.unsubscribe()`. La confirmación usa `registration.showNotification` (`new Notification()` no existe en móviles).
  - Con permiso `denied` no se puede volver a pedir: se muestran instrucciones (Ajustes > Notificaciones > TlaxApp en iOS).
  - Al abrir la pantalla se pide `GET /api/notificaciones/estado` y se reconcilia con `SHA-256(endpoint)` contra `dispositivos[].endpointHash` (`hashEndpoint` en `src/lib/dispositivos.ts`). Si hay suscripción local y el backend no la tiene, se repite `POST /subscribe` (idempotente); si `/estado` falla se repite a ciegas. Sin polling: solo al montar y tras cada acción.
  - Lista «Dispositivos con notificaciones» en `ConfiguracionNotificaciones`: el dispositivo actual (`esEste`) se gestiona con el interruptor; los demás se cierran con `DELETE /api/notificaciones/dispositivos/:id` (`404` = ya cerrado).
- **PWA en iOS** (`src/lib/pwa.ts`, `public/assets/splash/`, `public/assets/pwa/`):
  - iOS **ignora** `background_color` y los iconos del manifest al abrir la PWA; sin una imagen `apple-touch-startup-image` que coincida exactamente con la pantalla, muestra solo blanco. Hay 22 imágenes (logo beige sobre blanco, solo vertical) declaradas con `appleWebApp.startupImage`. Un modelo nuevo de iPhone/iPad (o el modo horizontal) cae en blanco: añadir su fila en `src/lib/pwa.ts` y su PNG de `ancho*dpr` × `alto*dpr`.
  - `apple-touch-icon` de 180×180 **opaco** con fondo blanco (el PNG transparente se veía sobre negro). El manifest declara iconos 192, 512 y maskable para Android.
  - Los PNG se generan con `sharp` a partir de `icono-tlaxapp-beige.png`; `sharp` no es dependencia directa, así que el script no vive en el repo. Si cambia el logo hay que regenerarlos. iOS guarda estos recursos al instalar: para verlos hay que quitar la app de inicio y volver a añadirla.
- **Verificado en iPhone** (2026-11-19/20): instalar la PWA, activar, y recibir push de seguir y comentar funcionan.
- **Preferencias por tipo y canal** (Fase 4, `usePreferenciasNotificaciones` + tarjeta «Qué te avisamos» en `ConfiguracionNotificaciones`):
  - `GET /api/notificaciones/preferencias` al montar y `PUT` parcial por interruptor (p. ej. `{ "push": { "follow": false } }`). El backend responde siempre las preferencias completas.
  - Solo afectan al push y al correo; `/notificaciones` siempre muestra todo. No existen `correo.like` ni `correo.nueva_publicacion`.
  - El cambio es optimista y se revierte si el `PUT` falla. Solo hay un `PUT` en curso a la vez para que dos respuestas desordenadas no reviertan otro cambio.
  - Hook independiente de `usePushNotifications`: el correo vale sin soporte de push, y `/estado` (que también trae `preferencias`) se recarga tras cada acción de push.
  - Un `404` en el `GET` oculta la sección (backend sin la Fase 4).
  - `TIPOS_PREFERENCIA` lista `follow`, `comentario`, `like`, `nueva_publicacion` («Publicaciones de quienes sigues») y `sistema` («Avisos de TlaxApp»). `like` y `nueva_publicacion` llevan `soloPush`: su celda de Correo queda vacía porque no existen `correo.like` ni `correo.nueva_publicacion`. `push.nueva_publicacion` es `false` por defecto (Fase 6). Moderación, `seguridad` y los avisos de reporte no tienen clave ni interruptor: no se pueden silenciar (el texto al pie de la tarjeta lo dice).
- **Verificado en producción** (2026-11-23): preferencias de la Fase 4 con el backend desplegado.
- **Verificado en producción** (2026-11-24): likes agrupados de la Fase 3 con el backend desplegado.
- **Pendiente:** chips opcionales de `nueva_publicacion` y `seguridad` (el backend desplegado ya los acepta). Fase 8 del backend (contrato final). Ver plan de seguimiento.

## Usuarios Fundadores (insignia)

Plan: `reports/plans/2026-11-30-plan-usuarios-fundadores-backend.md`. Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-USUARIOS-FUNDADORES.md`.

- **Campaña cerrada.** La regla era tener 3 posteos o más al 13 de diciembre de 2026 a las 23:59:59, hora de Tlaxcala. Las insignias se otorgaron el 14 de diciembre desde el panel y son permanentes. Ya no se otorgan más.
  - El backend retiró ese mismo día los envíos, el otorgamiento y la campaña del panel (backend `7e5d6fe`, panel `e6b9e93`). El contrato con este frontend no cambió.
  - **El frontend no calcula la regla**: interpreta lo que manda el backend con los helpers de `src/lib/fundadores.ts`.
- **Progreso** (`usuario.fundador`, que solo trae `GET /api/auth/me`; el login no lo trae):
  - Ahora llega con `abierto: false`. Puede ser `null` o faltar, y el backend podría quitarlo en una limpieza posterior. En esos casos no se muestra nada ni se avisa de un error.
  - `esFundador` sale de la insignia, **no** de `posteos >= meta`. Si la campaña sigue abierta lo decide `abierto`, que sigue el reloj del servidor.
  - Tras el cierre, `estadoProgresoFundador` no muestra ninguna tarjeta de progreso. La tarjeta «Eres Usuario Fundador» solo aparece durante `DIAS_TARJETA_FUNDADOR` (5) días desde `otorgadaAt`, es decir, hasta el 2026-12-19.
  - **Limpieza pendiente después del 2026-12-19:** quitar `ProgresoFundador` de `/inicio` y del perfil propio, `sumarPosteoFundador` en `useCrearPosteo` y el `refrescarUsuario()` que se llama después de borrar un posteo en `ModalOpcionesPublicacion`.
  - No escribir a mano la meta ni las fechas: usar `meta` y `cierre`, con `formatearCierreFundadores` y `formatearEntregaFundadores` (hora de Tlaxcala; en UTC el cierre ya cae el día 14).
- **Insignia** (`insignias: [{ tipo, otorgadaAt }]`):
  - `tipo` es un enum que puede crecer: ignorar los tipos desconocidos y tratar `insignias` ausente como `[]`. Usar `insigniaFundador` y `tieneInsigniaFundador`.
  - Solo se muestra en el **perfil y los posteos** (decisión del 2026-12-02). No va en comentarios, likes, seguidores ni favoritos, porque esos endpoints no la traen.
  - La grilla del perfil no trae el autor: `ImageModal` recibe la insignia por `insigniasAutor`, que viene de `GET /api/usuarios/:url`.
  - Junto a un nombre se usa `InsigniaFundadorUsuario`, siempre **fuera** del `<Link>` (es un botón). Sin la insignia no muestra nada.
  - El dibujo existe dos veces: `SelloFundador` (SVG en línea) y `public/assets/insignias/insignia-fundador.svg`. Si cambia uno, cambiar el otro.
- **`ModalQueEsFundador`:** si la campaña está cerrada, o si no hay sesión, explica en pasado cómo se obtenía la insignia.
- **Beneficios:** los que lista `ModalQueEsFundador` son una promesa pública. No cambiarlos sin aprobación humana.
- **Botón «Beneficios» y su modal** (Fase 8; contrato: `SPECS/SPECS-FRONTEND-APP-BENEFICIOS-FUNDADORES.md`, copia del que vive en el backend; plan: `reports/plans/2026-12-18-plan-beneficios-fundadores.md`):
  - `BotonBeneficiosFundador` va junto a «Editar perfil», solo con `isOwnProfile && tieneInsigniaFundador(usuario.insignias)`. Abre `ModalBeneficiosFundador`, que también se abre con «Ver mis beneficios» en `ModalQueEsFundador`. No volver a ponerlo como tarjeta fija en el perfil: estorbaba (decisión del 2026-12-18).
  - El enlace del grupo lo da `GET /api/usuarios/fundadores/grupo` (`obtenerGrupoFundadores`, `src/lib/fundadoresApi.ts`). Se pide al abrir el modal, nunca al tocar «Unirme al grupo» (Safari en iOS bloquea abrir otra pestaña tras un `await`), y `pedidoRef` evita repetirlo al reabrir (límite de 10 / 15 min).
  - El enlace vive solo en memoria: nunca en el código, el almacenamiento del navegador, la caché del service worker ni los logs. Sin enlace (`404`, `403`, `429`, `5xx` o host no permitido) se muestra «Muy pronto».
  - Los textos no nombran la plataforma del grupo (hoy WhatsApp), porque puede cambiar. Un host nuevo se agrega en el backend y en `HOSTS_GRUPO`.
- **Regla permanente: toda función grande se estrena primero con Usuarios Fundadores** (decisión del 2026-12-22) y se abre a todos después de al menos una semana completa de prueba y con aprobación humana. Al abrirla, primero el backend quita `requiereInsignia` y después la app quita `SoloFundadores`.
- **Funciones en prueba para fundadores:** todavía no hay ninguna; la primera será Explorar (`reports/plans/2026-12-22-plan-explorar.md`). Se envuelven en `SoloFundadores` (su comentario explica cómo usarlo y retirarlo). El backend las protege con `requiereInsignia('fundador')`, que responde `403 INSIGNIA_REQUIRED`: no es un error de sesión, y `getUserMessage` ya da su mensaje.

## Seguir y «A quién seguir»

Plan: `reports/plans/2026-12-10-plan-feed-siguiendo.md`.

- **`FollowContext` es la fuente de verdad durante la sesión:** `isFollowingMap` manda sobre el `isFollowing` que trajo cada endpoint, así que al seguir a alguien cambian todos sus botones a la vez.
  - `toggleFollow` devuelve `true` solo si el backend guardó el cambio. Si falla, el propio provider muestra el aviso: no repetirlo en los componentes.
  - El mapa se limpia al cambiar `user.uid`. No quitarlo: el provider vive en el layout raíz y sin eso otra cuenta en la misma pestaña heredaría a quién seguía la anterior.
- **`FollowButton`:** la variante `compacto` («Seguir» / «Siguiendo») es para el feed y las sugerencias; pasarle `nombreUsuario` para el `aria-label`. Perfiles, modales y menús usan la normal.
- **`PosteoCard`:** muestra «Seguir» si no se seguía al autor al cargar (tras tocarlo queda «Siguiendo») o si se dejó de seguir en esta sesión. Nunca en posteos propios ni sin sesión.
- **`SugerenciasSeguir`:** va en `/inicio` después del tercer posteo (o al final si hay menos), con `GET /api/followers/sugerencias`.
  - Es contenido secundario: si carga, falla o llega vacío, no muestra nada.
  - Se pide una sola vez al montar, para que las tarjetas no cambien de lugar al seguir a alguien.
- **Pestaña «Siguiendo»** (`FeedInicio`, Fase 2; backend `a683e78`):
  - `/inicio` tiene las pestañas «Todos / Siguiendo». «Siguiendo» se marca con `?vista=siguiendo`, que se cambia con `history.replaceState` (sin pedir la página al servidor). «Todos» es la vista por defecto y también incluye a las cuentas seguidas.
  - La URL inicial lleva `GET /api/posteos?siguiendo=true`; después se sigue `pagination.next` tal cual, que ya conserva el filtro. `useInfinitePosts` solo toma la URL inicial: el feed se remonta con `key` por vista.
  - Estado vacío (`EstadoVacioSiguiendo`): el backend responde igual (`data: []`) si no sigue a nadie o si sus cuentas no tienen posteos. Se distingue con el `FollowContext` y, si no basta, con `totalSeguidos` del perfil propio (solo al aparecer el estado vacío). Muestra `SugerenciasSeguir`, pero «A quién seguir» no va a mitad de esta vista.
  - Al dejar de seguir a alguien desde esta vista, sus posteos se quedan hasta recargar o cambiar de pestaña.

## Feed de `/inicio`: volver al mismo punto

- **Caché en memoria** (`src/lib/cacheFeed.ts`): al volver de una publicación con «Atrás» o «Adelante», o al cambiar de pestaña, el feed recupera sus posteos y su scroll sin pedirlos otra vez.
  - Es una variable del módulo en la pestaña del navegador: no va al servidor ni a `localStorage`/`sessionStorage` y se pierde al recargar. Hay una entrada por vista (`inicio:todos`, `inicio:siguiendo`).
  - Topes: `MAX_POSTEOS_CACHE` (100) y `TTL_CACHE_FEED_MS` (10 min). Con más posteos o pasado ese tiempo, el feed empieza de cero.
  - Solo se restaura tras `popstate` o `marcarCambioDePestana()`. Un enlace a `/inicio`, como el del menú o el `router.push` tras reportar, carga desde el principio.
- **`useInfinitePosts(url, { claveCache })`:** solo para feeds que ocupan la página entera, porque usa el scroll de `window`. Guarda al desmontar en un `useLayoutEffect`, cuya limpieza corre antes de que Next lleve la página nueva arriba. Restaura con `behavior: "instant"`: Bootstrap pone `scroll-behavior: smooth` y si no, el feed se recorre desde arriba.
- **Mantener la caché al día:** un cambio a un posteo fuera del feed llama a `actualizarPosteoEnFeeds` o `quitarPosteoDeFeeds`, que actualizan la caché y los feeds montados. Ya lo hacen `useLikes`, `useComentarios` (`totalComentarios`), `FavoritoContext` y `ModalOpcionesPublicacion` (eliminar, reportar, editar y activar comentarios). Una acción nueva sobre posteos debe hacerlo también.
  - `borrarFeeds()` vacía la caché. Lo llama `useCrearPosteo` al publicar y `AuthContext` en un efecto sobre `user.uid` (cerrar sesión o cambiar de cuenta). Va en un efecto para correr después de la última vez que el feed se guarda.
  - Los seguimientos no necesitan aviso: `FollowContext` ya manda sobre `isFollowing`.
- Probado con `.claude/skills/verificar-pantalla/escenarios/inicio-cache.mjs`.
- **Verificado en iPhone** (2026-12-17, PWA instalada): pestañas, barra fija y vuelta al mismo punto. En la PWA no hay botón «Atrás», pero el gesto de deslizar desde el borde dispara `popstate` y restaura el feed, así que el detalle no necesita un botón «Volver».

## Error Handling

- **All API calls must go through `src/lib/apiClient.ts`** (`apiGet`, `apiPost`, `apiPut`, `apiPatch`, `apiDelete`). Raw `fetch` is only allowed inside `fetchWithAuth`.
- The backend returns RFC 9457 error objects with `code`, `detail`, `status`, etc. Use the helpers exported by `apiClient.ts`:
  - `isApiError(err)` / `getApiErrorCode(err)` / `getApiErrorMessage(err, fallback)`
  - `isNotFound(err)`, `isUnauthorized(err)`, `isForbidden(err)`, `isValidationFailed(err)`, `isRateLimit(err)`
- Never compare error message strings (e.g. `error === "La publicación no fue encontrada"`) to decide UI behavior like `notFound()`. Use boolean flags (`isNotFoundError`) or the error-type helpers from `apiClient.ts` instead.
- **Never use `data.status` from the response body to decide if a request failed.** The source of truth is `res.ok`, handled inside `handleApiResponse`.
- Data-fetching hooks and contexts should expose `{ error: string | null; clearError: () => void }` so UI components can display failures consistently.
- Anti-enumeration endpoints (e.g. password recovery) return a generic 200 message on purpose; do not add frontend checks that reveal whether an email/account exists.

## Gestión documental

Sistema de documentación del proyecto. Dos zonas con roles distintos:

- **Oficial / referencia** (vigente, nunca se auto-archiva ni auto-elimina): `README.md`, `CHANGELOG.md`, `AGENTS.md`, `QUE-ES-TLAXAPP.md`, `QUE-NO-ES-TLAXAPP.md`, `SPECS/`, y **`docs/api/`** (referencia completa de endpoints del backend).
- **Trabajo** (`reports/`): documentos generados durante desarrollo (análisis, planes, auditorías, snapshots de `documentador`). Histórico archivado en `reports/archive/`.

### Dónde guardar documentos (agentes IA)

| Tipo de documento | Ubicación | Nombre |
|---|---|---|
| Plan de implementación / fix | `reports/plans/` | `YYYY-MM-DD-plan-{tema}.md` |
| Code review | `reports/code-reviews/` | `YYYY-MM-DD-code-review-{tema}.md` |
| Bug investigation | `reports/bug-investigations/` | `YYYY-MM-DD-bug-{tema}.md` |
| Hallazgos de análisis puntuales | subcarpeta de `reports/` existente (ej. `technical-analysis/`) | `YYYY-MM-DD-{tipo}-{tema}.md` |
| Especificación vigente (contrato estable) | `SPECS/` | `SPECS-FRONTEND-{tema}.md` con `Fecha` y `Estado` en el cuerpo — **requiere aprobación humana** |

- Nunca escribir a la raíz del repo ni modificar documentación oficial sin autorización explícita del humano.
- No eliminar ni sobrescribir documentos existentes: crear uno nuevo (agregar fecha) o actualizar `status` del front matter. Archivar/eliminar requiere autorización explícita.

### Front matter obligatorio (documentos de `reports/`, excluye `docs/api/` y los subagentes de OpenCode que ya definieron su propio formato)

```yaml
---
title: "Título descriptivo"
type: plan            # plan | code-review | technical-analysis | bug-investigation | feature-spec | dependency-auditor
status: working       # working → completed → archived
created: "YYYY-MM-DD"
---
```

Opcionales: `completed`, `expires` (retención 90 d para plans, 180 d para análisis), `related`, `branch`.

### Reglas de vigencia

- El registro canónico de cambios termina en `CHANGELOG.md`; los documentos de `reports/` son evidencia/complemento.
- `docs/api/` es la única fuente de verdad del contrato del backend. No generan reemplazos de esa referencia salvo solicitud del humano.
- Un hallazgo estable que afecta contratos va a `AGENTS.md` o a un spec vigente de `SPECS/` (con aprobación humana), no queda solo en un reporte.
- Snapshots de `documentador`: como máximo 2 vigentes + archivadas en `reports/archive/documentador/` (con revisión humana al archivar).
- Antes de reanalizar un tema, consultar `reports/archive/` y la corrida más reciente de `reports/` — puede que ya esté estudiado.
