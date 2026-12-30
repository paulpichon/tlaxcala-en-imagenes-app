# Panel — Campañas (Fase 7 + Fase 8 T9/T10) — [admin-campanas.md](admin-campanas.md)

Documentación de los **11 endpoints** del módulo «Campañas» del panel de administración, montados en `/api/v1/admin/campanas` desde `admin/routes/campanas.js` (wiring en `admin/routes/index.js:148`). Fuente de verdad: `admin/routes/campanas.js`, `admin/controllers/campanas.js`, `admin/models/EnvioCampana.js`, `admin/campanas/index.js`, las definiciones `admin/campanas/mensaje-libre.js` / `admin/campanas/desarrollo.js`, `admin/helpers/contenido-campana.js` (texto libre T9), `admin/helpers/correo-campana.js`, `admin/helpers/cuota-correo.js`, `admin/helpers/estimacion-correo.js` y `admin/helpers/prioridad-obligatorio.js` (correo/obligatorios T10). La forma que debe tener una campaña vive en los JSDoc `DefinicionCampana`/`DefinicionAccion` de `admin/campanas/index.js:40-89`.

**Generado:** 2026-12-04 18:35:39 (última revisión: **2026-12-29**)

> **Revisión 2026-12-29 (cuota de `info` con reserva para los avisos de eventos — V4b; delta del sincronizador).** Sin endpoints nuevos ni eliminados (siguen 11; total 116). Cambia solo la **cuota diaria de correo** que se observa en `GET /:campana/estado`, `GET /:campana/vista-previa`, `POST /:campana/vista-previa` y `GET /:campana/envios/:id`: `correo.buzones[].dia.max` ya no es siempre 100. En el buzón **`info`**, una campaña normal (`uso: 'campana'`) ve `max(1, CAMPANAS_CORREO_MAX_DIA − CORREO_RESERVA_AVISOS)` = **60** con los defaults (`CORREO_RESERVA_AVISOS` default 40; `0`/vacío/negativo/inválido usa 40, no se puede desactivar por env; `admin/helpers/cuota-correo.js:24,36-41`); `legal` y `soporte` ven 100; con un obligatorio activo los tres ven 100 (`uso: 'obligatorio'`). Los avisos de eventos de Explorar (`helpers/correos-eventos.js`) usan `uso: 'aviso'` sobre `info` (40/h, tope diario 100) y **comparten `usados`** con las campañas: `usados` puede **pasar de `max`** (barras al 100 % en el frontend, nunca negativas). `reservarCuota`/`estadoCuota` reciben `uso: 'campana' | 'obligatorio' | 'aviso'` (`admin/helpers/cuota-correo.js:27,110,190`; `admin/helpers/correo-campana.js:28` `usoCorreo`); prueba y worker reservan con `usoCorreo(correo.obligatorio)` (`admin/controllers/campanas.js:467`, `admin/helpers/worker-campanas.js:388`). Re-baseline de las citas de `admin/controllers/campanas.js` (+1), `admin/helpers/correo-campana.js` (+2/+3) y `admin/helpers/cuota-correo.js`. Detalle en `2026-12-29_20-46-19_documentacion-endpoints.md`.
>
> **Corrida 2026-12-24:** tres revisiones del sincronizador el 2026-12-24.
- **(a) Delta principal** (`2026-12-24_12-35-25_documentacion-endpoints.md`, HEAD `fcc416d`): actualiza el contrato a **11 rutas** — agrega `POST /:campana/vista-previa` (T9) y `POST /:campana/envios/:id/inciertos` (T10.6b), documenta el registro **no vacío** (`mensaje_libre` siempre; `desarrollo_correo` solo en desarrollo con `CAMPANAS_DEV_URLS`), los campos aditivos de T10 (`canales`, `buzones`, `buzonPredeterminado`, `obligatorio`, `motivoObligatorio`, `ritmo`, `correo`, `reanudarAt`, `pausadoPorEnvioId`/`pausadoPorCampana`, `contenido`, `decisionIncierto`, `buzon`, `correo`, `inciertos`) y los errores nuevos.
- **(b) Delta `/{perfil}`** (`2026-12-24_15-18-17_documentacion-endpoints.md`, HEAD `d762f3f`, commits `3eb5835`/`b22c966`/`d762f3f`): la marca `"/{perfil}"` en `contenido.boton.enlace` del texto libre (cada destinatario recibe su perfil en correo, in-app y push), el rechazo de llaves codificadas fuera de la marca exacta (`422 ENLACE_NO_PERMITIDO`) y el re-baseline de las citas de `admin/helpers/contenido-campana.js` y `admin/campanas/mensaje-libre.js`.
- **(c) Delta `textoCorto`** (`2026-12-24_16-54-12_documentacion-endpoints.md`, HEAD `f2df5fe`, commits `0ae60cc`/`f2df5fe`; code review `engineering/working/code-reviews/2026-12-24-code-review-texto-corto-campanas.md`): el texto libre gana `contenido.textoCorto` **opcional** (máx. 200, multilínea), que reemplaza a `mensaje` en el aviso in-app y en el push; el correo lleva siempre `mensaje` completo. `textoLibre.campos` de `GET /` y `GET /:campana/estado` añade la entrada entre `mensaje` y `boton.texto`. Sin endpoints nuevos ni eliminados (siguen 11; total 103). Re-baseline de las citas de `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js` y `admin/models/EnvioCampana.js`.

La revisión previa (2026-12-14) retiró `fundadores`; se conserva la nota histórica. Las líneas de `admin/controllers/campanas.js`, `admin/helpers/correo-campana.js`, `admin/helpers/cuota-correo.js` y `admin/helpers/worker-campanas.js` están re-baselizadas al HEAD `7cb1e9b` (delta V4b, 2026-12-29); las de `admin/routes/campanas.js`, `errors/error-classes.js`, `admin/campanas/index.js` y `admin/middlewares/rate-limiter.js` no cambian desde `fcc416d`; las de `admin/helpers/contenido-campana.js`, `admin/campanas/mensaje-libre.js` y `admin/models/EnvioCampana.js`, al HEAD `f2df5fe`.

## Modelo de dominio (lo que hay que saber antes de llamar)

- **Campañas y acciones genéricas.** El router es genérico: `:campana` y `accion` se validan contra el registro en memoria `admin/campanas/index.js` (`obtenerCampana`, `obtenerAccion`). Una campaña nueva = un archivo de definición en `admin/campanas/` + `registrarCampana()` en el registro (`admin/campanas/index.js:279-284`); su forma está en los JSDoc `DefinicionCampana` (`:84-89`) y `DefinicionAccion` (`:40-81`). El permiso de cada acción lo define su `DefinicionAccion.permiso` (`:42-43`) y se descubre con `GET /campanas`.
- **Estado del registro (2026-12-24): NO vacío.**
  - **`mensaje_libre`** («Mensaje libre», `admin/campanas/mensaje-libre.js:157-172`) se registra en **todos los entornos** (`admin/campanas/index.js:279`). Dos acciones: **`fundadores`** (`titulo: 'Usuarios Fundadores'`, audiencia `insignias.tipo: 'fundador'`) y **`todos`** (`titulo: 'Todos los usuarios activos'`, cualquier cuenta activa con correo validado). Ambas: `permiso: 'campanas:enviar'` (solo `SUPERADMIN` vía `'*'`), `textoLibre: true`, `admitePrueba: true`, `repetible: true`, `canales: ['app', 'push', 'correo']`, `buzones: ['info', 'soporte']`, `buzonPredeterminado: 'info'`, `lote: 10`, `pausaSeg: 1800` (20 correos/h por buzón), `columnas: [{ clave: 'push', etiqueta: 'Push' }]`, `permitida: () => ({ permitido: true })` y `sigueVigente: () => true`. En `NODE_ENV=development` solo selecciona/permite las cuentas de `CAMPANAS_DEV_URLS` (`filtroDeEntorno`, `admin/campanas/mensaje-libre.js:77-79`); en los demás entornos, sin límite. Su `contenido` es obligatorio (`textoLibre`, ver más abajo) y `contenido.textoCorto` es opcional.
  - **`desarrollo_correo`** («Pruebas de correo (desarrollo)», `admin/campanas/desarrollo.js:90-111`) se registra **solo** si `NODE_ENV=development` y `CAMPANAS_DEV_URLS` tiene URLs de perfil válidas (`urlsDeDesarrollo`, `desarrollo.js:22-26`; registro en `admin/campanas/index.js:283-284`). Acciones: **`aviso_normal`** (`permiso: 'campanas:enviar'`, no obligatoria; `lote: 1`, `pausaSeg: 180` = 20/h; `buzones` por defecto los tres, `buzonPredeterminado: 'info'`) y **`aviso_obligatorio`** (`permiso: 'campanas:correo_obligatorio'`, `obligatorio: true`, `motivo: 'Simulacro de aviso obligatorio en desarrollo.'`, `lote: 1`, `pausaSeg: 90` = 40/h por buzón, `buzones` los tres, `buzonPredeterminado: null`). Ambas: `admitePrueba: true`, `repetible: true`, `canales: ['app', 'push', 'correo']`, `textoLibre: null` (texto fijo), y solo alcanzan a las cuentas de `CAMPANAS_DEV_URLS`.
  - **`fundadores`** (campaña retirada el 2026-12-14) ya no está registrada: cualquier petición con `fundadores` responde 404. **`beneficios_fundadores`** existe como archivo (`admin/campanas/beneficios-fundadores.js`) pero **no se importa ni registra** en `admin/campanas/index.js`: no es visible por la API.
  - Una clave `:campana` no registrada responde **404 `NOT_FOUND`** «La campaña «<campana>» no existe» en los 10 endpoints con `:campana` (`campanaOError`, `admin/controllers/campanas.js:225-229`); una `accion` desconocida responde **422 `VALIDATION_FAILED`** con `errors[0].code: CAMPANA_ACCION_DESCONOCIDA` (`accionOError`, `:231-239`).
- **Estados de envío** (`ESTADOS_ENVIO`, `admin/models/EnvioCampana.js:43-45`): `pendiente` | `en_curso` | `en_pausa` | `esperando_cuota` | `completado` | `cancelado` | `fallido` | `requiere_revision`. **Activos** (`ESTADOS_ACTIVOS`, `:49`), los que ocupan la acción y el buzón vía índice único parcial sobre `activo: true`: `pendiente`, `en_curso`, `en_pausa` (pausado por un obligatorio) y `esperando_cuota` (sin cuota en su buzón; el worker lo retoma en `reanudarAt`). `ESTADOS_PAUSABLES`: `pendiente`, `en_curso` (`:51`). `actualizacionDeEstado()` (`:85-89`) sincroniza `activo` en escrituras directas.
- **Estados de destinatario** (`ESTADOS_DESTINATARIO`, `:59`): `pendiente` | `enviando` | `enviado` | `fallido` | `omitido` | `incierto`. **Estado de correo** (`ESTADOS_CORREO`, `:61`): `enviando` | `enviado` | `omitido_preferencia` | `fallido` | `incierto` (o ausente/null si no aplica). `incierto`: el proceso murió mientras salía el correo o hubo timeout sin respuesta; **no se reenvía solo** (D9), lo decide un admin con `POST /:campana/envios/:id/inciertos`.
- **Decisiones sobre inciertos** (`DECISIONES_INCIERTO`, `:55`): `reenviar` | `dar_por_enviado`; **tope 200** `usuarioIds` por llamada (`MAX_DECISION_INCIERTOS`, `:57`).
- **Topes del modelo:** `MAX_DESTINATARIOS = 2000` (`:67`), `MAX_EXCLUIDOS = 200` (`:68`), `REGEX_URL_PERFIL = /^[a-z0-9-]{1,60}$/` (`:72`); validadores de `destinatarios` (tope y unicidad de `usuarioId`) y `excluidos` (`:230-237,294-307`) corren en `create()/save()`, no en `updateOne`.
- **Índices únicos parciales** (`:326-340`): `envio_activo_unico` (`campana + accion`, `activo: true`), `correo_activo_por_buzon` (`buzon`, `activo: true` y `buzon` string), `obligatorio_activo_unico` (`obligatorio: true`, `activo: true`). Un E11000 se traduce a `409 CAMPANA_ENVIO_ACTIVO`, `CAMPANA_BUZON_OCUPADO` (con `envioActivoId`/`envioActivoCampana`) o `CAMPANA_OBLIGATORIO_ACTIVO` (`errorDeDuplicado`, `admin/controllers/campanas.js:154-164`).
- **Buzones de campaña (D6):** lista blanca `BUZONES_CAMPANA = ['info', 'legal', 'soporte']` (`admin/campanas/index.js:97-103`), remitentes `MAILER_USER_INFO` / `MAILER_USER_LEGAL` / `MAILER_USER_AYUDA_SOPORTE` (`admin/helpers/correo-campana.js:15-19`). Un envío normal sale de **un** buzón (el pedido o el predeterminado); un **obligatorio** ignora preferencias, sale por **todos** (`buzones` = los tres, `buzon: null` en el envío, reparto en turno en `destinatarios[].buzon` con `repartirBuzones`, `admin/helpers/prioridad-obligatorio.js:23-26`) y **pausa** los envíos normales activos de esos buzones (`en_pausa`, `pausadoPorEnvioId`, `pausadoPorCampana`, `pausadoDesde`); al terminar/cancelar se reanudan (`reanudarEnviosPausados`, `:60-76`).
- **Cuota de correo (T10.2, D7/D8; reserva de avisos V4b):** cada correo (prueba incluida) reserva cupo atómico en el documento `CuotaCorreo` del buzón (`admin/helpers/cuota-correo.js:110-153`): tope por hora en ventana deslizante de 60 min (20 normal; 40 si es obligatorio o hay un obligatorio activo en ese buzón; `maxHoraCorreo`, `admin/helpers/correo-campana.js:25`) y tope diario por buzón en día de Tlaxcala (`CAMPANAS_CORREO_MAX_DIA`, default 100; `cuota-correo.js:23,30`), **con reserva para los avisos de eventos de Explorar**: en `info`, `uso: 'campana'` (campaña normal) ve `max(1, total − CORREO_RESERVA_AVISOS)` = **60** con los defaults; `legal`/`soporte` ven 100 y los usos `'aviso'` y `'obligatorio'` ven 100 (`maxDiaPorUso`, `cuota-correo.js:24,27,36-41`; `CORREO_RESERVA_AVISOS` default 40, `enteroPositivoEnv`: `0`/vacío/negativo/inválido usan 40, no se desactiva; `helpers/entero-env.js`). `reservarCuota` y `estadoCuota` reciben `uso` (sin `uso` = `'campana'`; `cuota-correo.js:110-120,190-195`); `admin/helpers/correo-campana.js:27-28` exporta `usoCorreo(obligatorio)` (`'campana'`/`'obligatorio'`) y lo usan la prueba (`admin/controllers/campanas.js:467`), el worker (`admin/helpers/worker-campanas.js:388`) y el detalle/vista previa/estado (`admin/controllers/campanas.js:201`). `usados` (hora y día) **incluye** los correos de avisos (`uso: 'aviso'`, 40/h, tope diario 100 en `info`) y por eso puede **pasar de `max`** en una campaña normal (p. ej. `usados: 65, max: 60`); el frontend debe limitar la barra al 100 % y no asumir `usados ≤ max`. Un rechazo `550 5.4.6` de Titan bloquea el buzón hasta la hora indicada (o 1 h si no se entiende; `horaDesbloqueo`, `correo-campana.js:78-83`). Sin cuota no sale nada y el envío pasa a `esperando_cuota` con `reanudarAt`.
- **Elegibilidad de correo** (`elegibilidadCorreo`, `admin/helpers/correo-campana.js:38-43`): nunca a cuentas `isDeleted`, sin `correo` o `email_validated !== true`. Normal: solo `estatus: 1` y respetando `correo.sistema` (`omitido_preferencia` si lo apagó). Obligatorio: también estatus 2 y 3 e ignora preferencias. Los avisos de eventos (V4b) usan su propia elegibilidad en `helpers/correos-eventos.js:37-39` (estatus 1, correo validado, no eliminada; **no** mira `correo.sistema`).
- **Texto libre (T9):** solo acciones con `textoLibre: true` (hoy `mensaje_libre/fundadores` y `mensaje_libre/todos`). El contenido lo escribe un admin y se valida en `admin/helpers/contenido-campana.js` con `crearValidadorTexto` (texto plano Unicode, topes en **unidades UTF-16**, sin caracteres de control/zero-width/bidi, solo enlaces de Google Maps dentro del texto; una sola línea en asunto/título/texto de botón; el enlace del botón es una ruta interna de TlaxApp, una URL del mismo origen que `FRONTEND_URL` normalizada a ruta, o la marca exacta `"/{perfil}"`). Se guarda normalizado, **inmutable**, en `EnvioCampana.contenido` (`admin/models/EnvioCampana.js:148-165,259-265`, con `immutable: true` en cada subcampo, incluido `textoCorto` `:155`). El worker y «reintentar fallidos» usan siempre el texto guardado, nunca el body. Una acción `textoLibre` **no se combina** con `obligatorio` (`admin/campanas/index.js:240-243`).
  - Campos y máximos (`LIMITES_CONTENIDO`, `admin/helpers/contenido-campana.js:16-24`; entrada del formulario en `CAMPOS`, `:36-43`): `asunto` 120 (1 línea, obligatorio), `titulo` 80 (1 línea, obligatorio), `mensaje` 1000 (multilínea, obligatorio; `\r\n`/`\r` → `\n`), `textoCorto` 200 (multilínea, **opcional**; ver viñeta siguiente), `boton.texto` 40 (1 línea) y `boton.enlace` 200 (ruta interna o la marca `/{perfil}`); botón es **los dos campos o ninguno** (ambos vacíos = sin botón; con uno solo, el otro es obligatorio). `infoTextoLibre` (`:46-48`) expone `{ campos: [{ campo, etiqueta, obligatorio, max, multilinea }] }` en `GET /` y `GET /:campana/estado`, en este orden: `asunto`, `titulo`, `mensaje`, `textoCorto`, `boton.texto`, `boton.enlace`.
  - **`contenido.textoCorto` (2026-12-24):** campo **opcional** (máx. 200 unidades UTF-16 tras `trim`, `multilinea: true`, misma política de `crearValidadorTexto` que `mensaje`: Unicode/emojis, rechaza controles/invisibles/bidi y URLs que no sean de Google Maps) que reemplaza a `mensaje` en el aviso **in-app** y en el **push**; el **correo lleva siempre `mensaje` completo** y nunca `textoCorto` (`admin/campanas/mensaje-libre.js:64-74`). `\r\n`/`\r` se normalizan a `\n` corriendo el normalizado antes de validar (`admin/helpers/contenido-campana.js:156-157`); omitido, `null`, vacío o solo espacios tras `trim` = sin texto corto, y `contenido` se guarda y se devuelve **sin** el campo (`:157,165`; lo reciben el controlador, el worker y «reintentar fallidos»). En `validarContenido`, la cadena de `textoCorto` es opcional porque `cadenaDeTexto` deriva `opcional = !obligatorio && !esBoton` (`:81-89`), mientras `asunto`/`titulo`/`mensaje` y los campos del botón (cuando hay botón) siguen siendo obligatorios. Un `textoCorto` inválido produce `422 VALIDATION_FAILED` con `errors[].field: 'contenido.textoCorto'` y los `code` ya existentes (`field`, `URL_NOT_ALLOWED`, `invalid`); sin códigos nuevos.
    - **Regla de canales** (`admin/campanas/mensaje-libre.js`): el aviso in-app lleva `Notificacion.mensaje` = `` `${titulo}\n\n${textoParaApp(contenido)}` `` (`:57`, `textoParaApp` `:44-47`): `textoCorto` si existe; sin él, `mensaje` completo si mide hasta 200 unidades, o si es más largo un **resumen en una línea de hasta 200** (`resumenPush(mensaje, LIMITES_CONTENIDO.textoCorto)`). El push lleva `push.title = titulo` y `push.body = resumenPush(textoCorto || mensaje)` (`:60`): colapsa espacios/saltos a una línea, recorta a **140 unidades** por grafemas (`Intl.Segmenter`, nunca parte un emoji compuesto) y solo agrega «…» si hubo que recortar (`resumenPush`, `:24-33`; `MAX_CUERPO_PUSH = 140`, `:19`). Un `textoCorto` de 200 unidades cabe completo en el in-app y se recorta a 140 (con «…») en el push; un `mensaje` de 201+ unidades se resume a 200 en el in-app y a 140 en el push. `contenido` legacy guardado sin `textoCorto` funciona sin migración.
  - **Marca `"/{perfil}"` en `contenido.boton.enlace` (2026-12-24):** la marca exacta `ENLACE_PERFIL = '/{perfil}'` (`admin/helpers/contenido-campana.js:30`; `REGEX_PERFIL = /^\/(?:\{|%7B)perfil(?:\}|%7D)$/i`, `:31`) hace que cada destinatario reciba el enlace a **su** perfil (`/<url>`) en el correo, el aviso in-app y el push (`enlacePara`, `:75-79`; uso en `admin/campanas/mensaje-libre.js:52` para el aviso/push y `:71` para el botón del correo). Sin botón, el aviso y el push abren `/notificaciones` (`ENLACE_POR_DEFECTO`, `mensaje-libre.js:21`). `contenido` se guarda y se devuelve con la marca tal cual (también si llegó como `/%7Bperfil%7D`, `rutaInterna` devuelve `ENLACE_PERFIL`, `:69`); la vista previa la resuelve para el destinatario del ejemplo y la prueba para la cuenta de prueba. La marca **no se combina** con otra ruta ni parámetros, y cualquier llave codificada (`%7B`/`%7D`, una o más veces de `%25`) fuera de la marca exacta se rechaza (`REGEX_LLAVE_CODIFICADA = /%(?:25)*7[BD]/i`, `:33,70`) → `422 VALIDATION_FAILED` con `errors[].field: 'contenido.boton.enlace'` y `errors[].code: 'ENLACE_NO_PERMITIDO'` (`:95-96`); ejemplos rechazados: `https://…/{perfil}/x`, `/{perfil}?a=1`, `/{url}`, `/%7Bperfil%7D/x`, `/%257Bperfil%257D`. Trade-off aceptado (QA r2): también se rechaza `%7B`/`%7D` en la query de un enlace normal (`/inicio?q=%7B`). El resto de percent-encodings legítimos (`%C3%A9`, `%20`, `%2F`, `%25`) se conservan. `textoCorto` es ortogonal a la marca: no cambia el enlace, el botón ni el `tag` del push (`mensaje-libre-<id>` / `mensaje-libre-prueba`).
  - En una acción con texto libre, `contenido` es **obligatorio** en `POST /:campana/prueba`, `POST /:campana/envios` y `POST /:campana/vista-previa` (en la vista previa GET no viaja, así que el GET de una acción `textoLibre` responde **422 `CAMPANA_TEXTO_REQUERIDO`**); en una acción de texto fijo, `contenido` está **prohibido** (`422 CAMPANA_TEXTO_NO_PERMITIDO`) salvo `undefined`/`null`.
- **El worker procesa los envíos** (`admin/helpers/worker-campanas.js`): crear/reintentar/reenviar inciertos solo encola/actualiza y despierta al worker; el progreso se consulta con polling sobre `GET .../envios/:id`.
- **Privacidad:** ninguna respuesta del módulo expone correos, nombres ni endpoints push; los destinatarios exponen `usuarioId`, `url`, `campos` y estado (`admin/controllers/campanas.js:9-10`); `error` de un correo se sanea con `mensajeErrorCorreo` (quita direcciones, `admin/helpers/correo-campana.js:71-72`).
- **Contrato frontend:** `docs/specs/SPECS-FRONTEND-CAMPANAS-PANEL.md` y `docs/specs/SPECS-FRONTEND-PANEL-CAMPANAS-CORREO.md`.

### Nota histórica — campaña `fundadores` (retirada; NINGÚN ejemplo con esa clave es ejecutable hoy)

La campaña **`fundadores`** («Usuarios Fundadores») existió del 2026-11-30 al 2026-12-13 (cierre `CIERRE_FUNDADORES = 2026-12-14T05:59:59.999Z`, `helpers/usuarios-fundadores.js:15`) con dos acciones: **`aviso_recordatorio`** (permiso `campanas:enviar`, `admitePrueba: true`, no repetible) y **`otorgamiento`** (permiso `campanas:otorgar`, sin prueba, repetible, con paso previo `preparar`). Las insignias se otorgaron el **2026-12-14** y la campaña se retiró del registro (commits `7e5d6fe` + `bb01144`); su definición (`admin/campanas/fundadores.js`) y sus helpers/scripts solo existen en el historial de git (p. ej. `git show 7e5d6fe^:admin/campanas/fundadores.js`).

- Cualquier petición con `fundadores` responde hoy **404** (`campanaOError`, `admin/controllers/campanas.js:225-229`), **también `GET .../envios`**: los envíos históricos de la campaña siguen en la colección `EnvioCampana` (no se borraron) pero quedaron **API-invisibles** — ninguna ruta del módulo los expone (derivado del código; no ejecutado).
- Lo de fundadores que SIGUE vivo (fuera de este módulo, **sin cambio de contrato**): `GET /api/auth/me` devuelve `data.fundador` (tras el cierre, `abierto: false` siempre; `helpers/usuarios-fundadores.js:54-66`) e `insignias` en el perfil y en el autor de posteos (`PROYECCION_INSIGNIAS`, `helpers/usuarios-fundadores.js:23`). Documentados en `auth.md`, `usuarios.md` y `posteos.md`. La campaña `mensaje_libre` tiene una acción llamada `fundadores` (audiencia por insignia), que no es la campaña retirada.

## Errores propios del módulo (clases en `errors/error-classes.js:125-203`)

| Status | Clase | `code` | `title` | `detail` default | Línea |
|---|---|---|---|---|---|
| 409 | `CampanaEnvioActivoError` | `CAMPANA_ENVIO_ACTIVO` | Conflict | "Ya hay un envío en curso de esta acción" | `:129-133` |
| 409 | `CampanaBuzonOcupadoError` | `CAMPANA_BUZON_OCUPADO` (extras `envioActivoId`, `envioActivoCampana`) | Conflict | "Ya hay un envío por correo activo en ese buzón" | `:136-140` |
| 409 | `CampanaCuotaAgotadaError` | `CAMPANA_CUOTA_AGOTADA` (extras `reanudarAt`) | Conflict | "El buzón no tiene cuota de correo en este momento" | `:143-147` |
| 409 | `CampanaObligatorioActivoError` | `CAMPANA_OBLIGATORIO_ACTIVO` (extras `envioActivoId`, `envioActivoCampana`) | Conflict | "Ya hay un aviso obligatorio en curso" | `:150-154` |
| 409 | `CampanaFueraDeFechaError` | `CAMPANA_FUERA_DE_FECHA` | Conflict | "La acción no está permitida en este momento" | `:157-161` |
| 409 | `CampanaYaEnviadaError` | `CAMPANA_YA_ENVIADA` | Conflict | "Esta acción ya se envió; para repetirla envía repetir: true" | `:164-168` |
| 409 | `CampanaEstadoInvalidoError` | `CAMPANA_ESTADO_INVALIDO` (a veces con `extras.usuarioIds`) | Conflict | "El envío no está en un estado que permita esta operación" | `:171-175` |
| 422 | `CampanaConfirmacionError` | `CAMPANA_CONFIRMACION_NO_COINCIDE` (extras `total`) | Validation Failed | "La confirmación no coincide con el número de destinatarios" | `:178-182` |
| 422 | `CampanaTextosInvalidosError` | `CAMPANA_TEXTOS_INVALIDOS` (extras `problemas`) | Validation Failed | "Hay avisos mal armados; no se envía nada" | `:185-189` |
| 422 | `CampanaSinDestinatariosError` | `CAMPANA_SIN_DESTINATARIOS` | Validation Failed | "No hay destinatarios para esta acción" | `:192-196` |
| 422 | `CampanaDemasiadosDestinatariosError` | `CAMPANA_DEMASIADOS_DESTINATARIOS` (extras `total`, `maximo`) | Validation Failed | "Hay más destinatarios de los que admite un envío" | `:199-203` |

**Códigos dentro de `422 VALIDATION_FAILED`** (en `errors[].code`, con `errors[].field`, `errors[].message`):
- `CAMPANA_ACCION_DESCONOCIDA` — `accionOError` (`admin/controllers/campanas.js:231-239`), `field: 'accion'`, detalle general "La acción no existe en esta campaña".
- `CAMPANA_SIN_PRUEBA` — `prueba` (`:431-435`), `field: 'accion'`, detalle "Esta acción no admite envío de prueba".
- `CAMPANA_CONFIRMACION_OBLIGATORIO` — `crearEnvio` (`:563-571`), `field: 'confirmacionObligatorio'`, detalle "Para un aviso obligatorio escribe la palabra OBLIGATORIO"; exige el texto exacto `OBLIGATORIO`.
- `CAMPANA_BUZON_NO_PERMITIDO` — `buzonNoPermitido` (`:115-117`, lanzado por `resolverBuzon` `:171-184`), `field: 'buzon'`, `message: "Buzón no permitido: <buzon>"`; `detail` es el motivo: "Esta acción no manda correo", "Un aviso obligatorio sale por todos los buzones: no se elige" o "El buzón no está entre los de esta acción".
- `CAMPANA_TEXTO_REQUERIDO` — `contenidoDeAccion` (`admin/helpers/contenido-campana.js:119`), `field: 'contenido'`, detalle "Esta acción necesita el contenido del mensaje" (acción con `textoLibre` y sin `contenido`).
- `CAMPANA_TEXTO_NO_PERMITIDO` — `contenidoDeAccion` (`admin/helpers/contenido-campana.js:115`), `field: 'contenido'`, detalle "Esta acción tiene un texto fijo: no admite contenido" (acción de texto fijo con `contenido` no `undefined`/`null`).
- `TEXTO_UNA_LINEA` — `admin/helpers/contenido-campana.js:88` (`cadenaDeTexto`, `:82-89`), field `contenido.asunto`/`contenido.titulo`/`contenido.boton.texto`, mensaje «El asunto/título/texto del botón debe ir en una sola línea.».
- `ENLACE_NO_PERMITIDO` — `admin/helpers/contenido-campana.js:95-96`, `field: 'contenido.boton.enlace'`, mensaje "El enlace debe ser una página de TlaxApp (por ejemplo /inicio).". Cubre el enlace que no es ruta interna/URL del mismo origen y **cualquier llave codificada (`%7B`/`%7D`, también doble o triple) fuera de la marca exacta `/{perfil}`** (`rutaInterna`, `:58-72`; `REGEX_PERFIL` `:31`, `REGEX_LLAVE_CODIFICADA` `:33,70`).
- `URL_NOT_ALLOWED` — `middlewares/validar-texto.js:24-27,78-81` (en `contenido.asunto`/`titulo`/`mensaje`/`textoCorto`/`boton.texto`), mensaje "Solo se permiten enlaces de Google Maps (https://maps.app.goo.gl/...)."
- `field` (tipo de express-validator) — longitud máxima en UTF-16, carácter no permitido, campo en blanco; field `contenido.*` (incluye `contenido.textoCorto`: máx. 200); mensajes «<etiqueta> no puede exceder <max> caracteres.», «<etiqueta> contiene caracteres no permitidos.», «<etiqueta> no puede ir en blanco.».
- `invalid` — `validarContenido` (`admin/helpers/contenido-campana.js:131-172`): `contenido` no es objeto (`field: 'contenido'`, detalle "contenido debe ser un objeto", `:136`), `boton` no es objeto (`field: 'contenido.boton'`, detalle "El botón debe ser un objeto", `:138`) o un campo no es texto (`field: 'contenido.<campo>'`, detalle "Debe ser texto", `:151`; también para `textoCorto` con arreglo/objeto/número/booleano).
- Los errores del middleware `validarContenido` salen con `detail: "La solicitud contiene errores de validación"` (`middlewares/validar-texto.js:88-99`), `code: 'VALIDATION_FAILED'`, `errors[]` con `field`, `code`, `message` (`reunirErrores`, `contenido-campana.js:99,162-168`). El contrato son `field`/`code`/`message`.

Más los genéricos de sesión del panel (401 `UNAUTHORIZED` "No hay sesión del panel en la petición" / "Sesión del panel no válida" / "Sesión del panel expirada - inicia sesión nuevamente", 403 `FORBIDDEN` "Cuenta de administrador desactivada" y "No tienes el permiso requerido: <permiso>", `admin/middlewares/verificar-sesion.js:38,42,49,53,57` y `admin/middlewares/verificar-permiso.js:23,26`) y el 429 `ADMIN_CAMPANAS_BLOCKED` de los limiters (`admin/middlewares/rate-limiter.js:153-187`). La sesión del panel es la misma de `admin-auth-totp.md` (cookie `adminAccessToken`, JWT HS256 fijo).

## Rate limiting del módulo

| Limiter | Archivo:línea | Ventana | Máximo | Clave | Código |
|---|---|---|---|---|---|
| `adminCampanasLecturaLimiter` | `admin/middlewares/rate-limiter.js:153-168` | 15 min | 300 | `Admin._id` (fallback IP real) | `ADMIN_CAMPANAS_BLOCKED` |
| `adminCampanasEscrituraLimiter` | `admin/middlewares/rate-limiter.js:172-187` | 15 min | 30 | `Admin._id` (fallback IP real) | `ADMIN_CAMPANAS_BLOCKED` |

Sin cambios en esta corrida: las **6 lecturas** (`GET /`, `GET /estado`, `GET /vista-previa`, `POST /vista-previa`, `GET /envios`, `GET /envios/:id`) usan el de lectura; las **5 escrituras** (`POST /prueba`, `POST /envios`, `POST /cancelar`, `POST /reintentar-fallidos`, `POST /inciertos`) el de escritura (`test/admin-campanas-rutas.test.js`). El 429 no incluye `retry_after` en el cuerpo; leer `Retry-After` (cabecera expuesta por CORS). El panel hace polling cada ~10 s durante un envío (~90 peticiones en 15 min por pestaña, `admin/middlewares/rate-limiter.js:151-152`), por eso la lectura tiene 300. El cuerpo del 429 de lectura es "Demasiadas consultas a campañas, intentalo de nuevo en 15 minutos"; el de escritura, "Demasiadas acciones de campañas, intentalo de nuevo en 15 minutos" (`:158-162,177-181`).

---

## GET /api/v1/admin/campanas

**Descripción:** Lista las campañas registradas con sus acciones. Es la navegación del panel: las claves que devuelve (`campana`, `accion`) son las que aceptan los demás endpoints.
**Archivo de ruta:** `admin/routes/campanas.js:71`
**Controlador:** `admin/controllers/campanas.js` — `listar` (`:263`), delega en `listarCampanas` (`admin/campanas/index.js:262-273`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí** (`verificarSesionAdmin`, `admin/middlewares/verificar-sesion.js:35-64`)
- Permiso: **`campanas:leer`** (`verificarPermisoAdmin`, `admin/middlewares/verificar-permiso.js:18-29`)
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` (`admin/routes/campanas.js:63,71`)
- `SUPERADMIN` pasa por `['*']`; un rol con solo `moderacion:*` recibe 403.

### Parámetros de entrada
Ninguno.

### Ejemplo de request
```
GET /api/v1/admin/campanas
```

### Ejemplo de response — éxito
- Código: **200**
- Respuesta vigente en cualquier entorno: la campaña `mensaje_libre` (registrada siempre). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (estructura de `listarCampanas` + `infoTextoLibre` + `infoCorreoAccion`, `admin/campanas/index.js:262-273`, `151-158`, `admin/helpers/contenido-campana.js:46-48`; el orden de `campos` con `textoCorto` en cuarto lugar está verificado por `test/integration/texto-corto-campanas.test.js:128-149`):

```json
{
  "success": true,
  "data": [
    {
      "campana": "mensaje_libre",
      "titulo": "Mensaje libre",
      "acciones": [
        {
          "accion": "fundadores",
          "titulo": "Usuarios Fundadores",
          "permiso": "campanas:enviar",
          "admitePrueba": true,
          "textoLibre": {
            "campos": [
              { "campo": "asunto", "etiqueta": "Asunto del correo", "obligatorio": true, "max": 120, "multilinea": false },
              { "campo": "titulo", "etiqueta": "Título", "obligatorio": true, "max": 80, "multilinea": false },
              { "campo": "mensaje", "etiqueta": "Mensaje", "obligatorio": true, "max": 1000, "multilinea": true },
              { "campo": "textoCorto", "etiqueta": "Texto corto para la app", "obligatorio": false, "max": 200, "multilinea": true },
              { "campo": "boton.texto", "etiqueta": "Texto del botón", "obligatorio": false, "max": 40, "multilinea": false },
              { "campo": "boton.enlace", "etiqueta": "Enlace del botón", "obligatorio": false, "max": 200, "multilinea": false }
            ]
          },
          "canales": ["app", "push", "correo"],
          "buzones": ["info", "soporte"],
          "buzonPredeterminado": "info",
          "obligatorio": false,
          "motivoObligatorio": null,
          "ritmo": { "lote": 10, "pausaSeg": 1800, "porHora": 20 }
        },
        {
          "accion": "todos",
          "titulo": "Todos los usuarios activos",
          "permiso": "campanas:enviar",
          "admitePrueba": true,
          "textoLibre": {
            "campos": [
              { "campo": "asunto", "etiqueta": "Asunto del correo", "obligatorio": true, "max": 120, "multilinea": false },
              { "campo": "titulo", "etiqueta": "Título", "obligatorio": true, "max": 80, "multilinea": false },
              { "campo": "mensaje", "etiqueta": "Mensaje", "obligatorio": true, "max": 1000, "multilinea": true },
              { "campo": "textoCorto", "etiqueta": "Texto corto para la app", "obligatorio": false, "max": 200, "multilinea": true },
              { "campo": "boton.texto", "etiqueta": "Texto del botón", "obligatorio": false, "max": 40, "multilinea": false },
              { "campo": "boton.enlace", "etiqueta": "Enlace del botón", "obligatorio": false, "max": 200, "multilinea": false }
            ]
          },
          "canales": ["app", "push", "correo"],
          "buzones": ["info", "soporte"],
          "buzonPredeterminado": "info",
          "obligatorio": false,
          "motivoObligatorio": null,
          "ritmo": { "lote": 10, "pausaSeg": 1800, "porHora": 20 }
        }
      ]
    }
  ]
}
```

- En `NODE_ENV=development` con `CAMPANAS_DEV_URLS` válida, `data` agrega **`desarrollo_correo`** («Pruebas de correo (desarrollo)`) con acciones `aviso_normal` (permiso `campanas:enviar`, `textoLibre: null`, `canales: ['app','push','correo']`, `buzones: ['info','legal','soporte']`, `buzonPredeterminado: 'info'`, `obligatorio: false`, `motivoObligatorio: null`, `ritmo: { lote: 1, pausaSeg: 180, porHora: 20 }`) y `aviso_obligatorio` (permiso `campanas:correo_obligatorio`, `textoLibre: null`, `canales: ['app','push','correo']`, `buzones: ['info','legal','soporte']`, `buzonPredeterminado: null`, `obligatorio: true`, `motivoObligatorio: 'Simulacro de aviso obligatorio en desarrollo.'`, `ritmo: { lote: 1, pausaSeg: 90, porHora: 40 }`). En producción no aparecen.

Nota: `listarCampanas` **no** incluye `repetible` (a diferencia de `GET /:campana/estado`, que sí lo expone por acción). `permiso` es el `DefinicionAccion.permiso` de cada acción (`admin/campanas/index.js:42-43,268-271`).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 401 | `UNAUTHORIZED` | Authentication Required | "No hay sesión del panel en la petición" / "Sesión del panel no válida" / "Sesión del panel expirada - inicia sesión nuevamente" | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | "Cuenta de administrador desactivada" / "No tienes el permiso requerido: campanas:leer" | `verificar-sesion.js:53`; `verificar-permiso.js:26` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:158-162` |

### Notas para el Frontend
- Cookie `adminAccessToken` (`credentials: 'include'`, `sameSite: none`; `path: /api/v1/admin`).
- Hoy `data` **no** está vacía: trae `mensaje_libre` en todos los entornos (y `desarrollo_correo` en desarrollo). El panel debe manejar igual el estado vacío si no hay campañas.
- `textoLibre` es `null` en acciones de texto fijo; cuando existe, los límites y campos del formulario salen de `textoLibre.campos` (`max` en unidades UTF-16, `multilinea`). Desde el 2026-12-24 incluye `textoCorto` («Texto corto para la app», opcional, `max: 200`, `multilinea: true`) entre `mensaje` y `boton.texto`: píntalo como campo opcional multilínea y no hardcodees su límite.
- `ritmo.porHora` es la estimación redondeada hacia abajo (`lote * 3600 / pausaSeg`), `null` si `lote`/`pausaSeg` no permiten calcularlo.
- Respuesta estable: el registro de campañas vive en memoria por proceso; si se despliega una campaña nueva, conviene re-pedir la lista tras un deploy.

---

## GET /api/v1/admin/campanas/:campana/estado

**Descripción:** Hora del servidor, acciones permitidas ahora (con `forzable`), envío activo que ocupa cada acción, conteo de envíos completados por acción y la **cuota de correo por buzón** (los tres buzones siempre, es global). Es el primer paso del flujo de envío y la forma de comprobar que **no hay un envío activo antes de desplegar**.
**Archivo de ruta:** `admin/routes/campanas.js:74`
**Controlador:** `admin/controllers/campanas.js` — `estado` (`:267-322`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:leer`**
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` (`admin/routes/campanas.js:63,74`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación |
|---|---|---|---|---|
| params | `:campana` | string | Sí | Debe existir en el registro; si no → 404 (`admin/controllers/campanas.js:225-229`) |

Query: ninguna.

### Ejemplo de request
```
GET /api/v1/admin/campanas/mensaje_libre/estado
```

### Ejemplo de response — éxito
- Código: **200**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (estructura en `admin/controllers/campanas.js:289-317`; campos por acción `:289-304`; `correo.buzones` `:308,191-211`; `textoLibre.campos` con `textoCorto` verificado por `test/integration/texto-corto-campanas.test.js:128-149`):

```json
{
  "success": true,
  "data": {
    "ahora": "2026-12-24T18:35:25.000Z",
    "campana": "mensaje_libre",
    "titulo": "Mensaje libre",
    "extra": {},
    "acciones": [
      {
        "accion": "fundadores",
        "titulo": "Usuarios Fundadores",
        "permiso": "campanas:enviar",
        "admitePrueba": true,
        "repetible": true,
        "textoLibre": {
          "campos": [
            { "campo": "asunto", "etiqueta": "Asunto del correo", "obligatorio": true, "max": 120, "multilinea": false },
            { "campo": "titulo", "etiqueta": "Título", "obligatorio": true, "max": 80, "multilinea": false },
            { "campo": "mensaje", "etiqueta": "Mensaje", "obligatorio": true, "max": 1000, "multilinea": true },
            { "campo": "textoCorto", "etiqueta": "Texto corto para la app", "obligatorio": false, "max": 200, "multilinea": true },
            { "campo": "boton.texto", "etiqueta": "Texto del botón", "obligatorio": false, "max": 40, "multilinea": false },
            { "campo": "boton.enlace", "etiqueta": "Enlace del botón", "obligatorio": false, "max": 200, "multilinea": false }
          ]
        },
        "canales": ["app", "push", "correo"],
        "buzones": ["info", "soporte"],
        "buzonPredeterminado": "info",
        "obligatorio": false,
        "motivoObligatorio": null,
        "ritmo": { "lote": 10, "pausaSeg": 1800, "porHora": 20 },
        "permitido": true,
        "motivo": null,
        "forzable": false,
        "envioActivo": null,
        "completados": { "total": 0, "ultimoId": null, "ultimoTerminadoAt": null }
      }
    ],
    "correo": {
      "buzones": [
        {
          "buzon": "info",
          "hora": { "usados": 0, "max": 20 },
          "dia": { "usados": 0, "max": 60 },
          "envioActivoId": null,
          "envioActivoCampana": null,
          "bloqueadoHasta": null
        },
        {
          "buzon": "legal",
          "hora": { "usados": 0, "max": 20 },
          "dia": { "usados": 0, "max": 100 },
          "envioActivoId": null,
          "envioActivoCampana": null,
          "bloqueadoHasta": null
        },
        {
          "buzon": "soporte",
          "hora": { "usados": 0, "max": 20 },
          "dia": { "usados": 0, "max": 100 },
          "envioActivoId": null,
          "envioActivoCampana": null,
          "bloqueadoHasta": null
        }
      ]
    }
  }
}
```

Semántica: `permitido` sale de `accion.permitida({ ahora, entorno })`; `forzable` es `true` si la acción pasaría con `forzar: true` en el entorno actual (`admin/controllers/campanas.js:284-286`; por convención del módulo las definiciones solo honran `forzar` con `NODE_ENV=development`, AGENTS.md). `envioActivo` es el resumen del envío con `activo: true` de esa acción (o `null`); `completados` agrega los envíos no-prueba en `completado` (`$match` en `:274-278`). `extra` es opcional y lo define cada campaña (`DefinicionCampana.extra`); `{}` si no lo define (`:314`). `correo.buzones` (`:308,191-211`): ventana de últimos 60 min (`hora`) y día de Tlaxcala (`dia`); `hora.max` es **40** en los buzones de un aviso obligatorio activo (o en los tres si `obligatorio` de la vista previa/detalle) y 20 en normal; **`dia.max`** depende del uso (`maxDiaPorUso`, `admin/helpers/cuota-correo.js:36-41`): **60** en `info` para una campaña normal (`CAMPANAS_CORREO_MAX_DIA` 100 − `CORREO_RESERVA_AVISOS` 40) y **100** en `legal`/`soporte` o cuando hay un obligatorio activo (los tres pasan a `uso: 'obligatorio'`); `usados` incluye los avisos de eventos de `info` y **puede superar `max`** (limitar la barra al 100 %); mientras un obligatorio está activo, su `envioActivoId`/`envioActivoCampana` lo ocupan los tres buzones; `bloqueadoHasta` es la hora de desbloqueo si Titan bloqueó el buzón (o `null`). `cuota` cruda no se expone aquí (`sinCrudo`, `:212`).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" | `admin/controllers/campanas.js:227` |
| 401 | `UNAUTHORIZED` | Authentication Required | idem tabla común | `admin/middlewares/verificar-sesion.js:38,42,49,57` |
| 403 | `FORBIDDEN` | Forbidden | idem tabla común | `verificar-sesion.js:53`; `verificar-permiso.js:26` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:158-162` |

### Notas para el Frontend
- `ahora` es la **hora del servidor** (UTC en ISO); úsala para decidir si una acción de fecha se puede lanzar, no la del navegador.
- Decidir siempre por `permitido`/`code`, no por `motivo` (el texto del motivo no es contrato).
- Antes de desplegar backend, verificar aquí que `envioActivo` sea `null` en todas las acciones y que no haya envíos en `en_pausa`/`esperando_cuota`/`en_curso`.
- `correo.buzones` siempre trae los tres (`info`, `legal`, `soporte`) porque la cuota es global entre campañas; úsalo para mostrar cuota disponible/bloqueo de Titan.
- Un aviso obligatorio activo sube `hora.max` a 40 y `dia.max` a 100 en los tres buzones y aparece como ocupante de cada uno.
- **`dia.max` de `info` es 60 en una campaña normal** (desde 2026-12-29; 100 en `legal`/`soporte`). Los 40 restantes están apartados para los avisos de eventos de Explorar (`CORREO_RESERVA_AVISOS`; no se puede desactivar por env). `usados` es global del buzón e incluye esos avisos: puede llegar a `usados > max`; limita la barra al 100 % y no muestres un porcentaje negativo.
- `textoLibre.campos` de cada acción de texto libre incluye `textoCorto` (`obligatorio: false`, `max: 200`, `multilinea: true`) en cuarto lugar, igual que en `GET /`; el panel debe leer los campos de aquí para el formulario de envío.

---

## GET /api/v1/admin/campanas/:campana/vista-previa

**Descripción:** Vista previa de la selección que se enviaría: mismo cálculo que el envío, sin escribir nada. `total` de la respuesta es el valor que debe ir en `confirmacion` del POST `/envios`. Agrega `maxDestinatarios` (2000) y, si la acción tiene canal `correo`, el bloque `correo` (elegibilidad, cuota, estimación y ejemplo renderizado).
**Archivo de ruta:** `admin/routes/campanas.js:77-87`
**Controlador:** `admin/controllers/campanas.js` — `vistaPrevia` (`:409-414`) → `responderVistaPrevia` (`:372-406`); la selección la calcula `DefinicionAccion.vistaPrevia` de la acción (`admin/campanas/index.js:57`) y el bloque de correo `vistaPreviaCorreo` (`admin/controllers/campanas.js:331-369`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:leer`**
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` → validaciones express-validator → `validarCampos` (`admin/routes/campanas.js:77-87`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `accion` | string | Sí | `matches(/^[a-z0-9_]{1,40}$/)` (`admin/routes/campanas.js:25,34-35`); debe existir en la campaña → si no, 422 `CAMPANA_ACCION_DESCONOCIDA` (`admin/controllers/campanas.js:232-238`) |
| query | `excluir` | string | No (`optional({ values: 'falsy' })`) | Hasta `MAX_EXCLUIDOS` = **200** URLs de perfil separadas por coma; cada una debe cumplir `^[a-z0-9-]{1,60}$` tras `trim` (`excluirValido`, `:29-32`); no pasa a minúsculas en la validación (una URL con mayúsculas da 422) |
| query | `forzar` | string | No | `'true'` \| `'false'` (`:84`); se pasa a `accion.permitida` (`admin/controllers/campanas.js:379`) y, por convención del módulo, solo surte efecto con `NODE_ENV=development` en acciones de fecha (AGENTS.md) |
| query | `buzon` | string | No | `optional({ values: 'falsy' }).isString()` (`:85`); debe ser uno de los `buzones` de la acción (default el predeterminado; en acción obligatoria no se elige → 422 `CAMPANA_BUZON_NO_PERMITIDO`); en acción sin correo, cualquier valor → 422 `CAMPANA_BUZON_NO_PERMITIDO` (`resolverBuzon`, `admin/controllers/campanas.js:171-184`) |

### Ejemplo de request
```
GET /api/v1/admin/campanas/desarrollo_correo/vista-previa?accion=aviso_normal&excluir=url-a,url-b&buzon=info&forzar=false
```
(En `mensaje_libre` el GET responde **422 `CAMPANA_TEXTO_REQUERIDO`**: usar `POST /:campana/vista-previa`.)

### Ejemplo de response — éxito
- Código: **200**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (estructura en `admin/controllers/campanas.js:387-402,331-368`; forma de `resumen`/`ejemplos`/`problemas` en el typedef `VistaPrevia`, `admin/campanas/index.js:24-30`):

```json
{
  "success": true,
  "data": {
    "accion": "aviso_normal",
    "ahora": "2026-12-24T18:35:25.000Z",
    "permitido": true,
    "motivo": null,
    "total": 2,
    "maxDestinatarios": 2000,
    "resumen": [
      { "clave": "destinatarios", "etiqueta": "Destinatarios", "valor": 2 }
    ],
    "ejemplos": [
      { "etiqueta": "Aviso", "texto": "Aviso de prueba del módulo de campañas (desarrollo)." }
    ],
    "columnas": [],
    "destinatarios": [
      { "usuarioId": "65f0…", "url": "url-a", "campos": {} },
      { "usuarioId": "65f1…", "url": "url-b", "campos": {} }
    ],
    "problemas": [],
    "correo": {
      "destinatarios": 2,
      "sinCorreoPorPreferencia": 0,
      "buzon": "info",
      "buzones": ["info"],
      "cuota": [
        { "buzon": "info", "hora": { "usados": 0, "max": 20 }, "dia": { "usados": 0, "max": 60 }, "envioActivoId": null, "envioActivoCampana": null, "bloqueadoHasta": null }
      ],
      "estimacion": { "horas": 1, "dias": 1, "terminaAprox": "2026-12-24T19:35:25.000Z" },
      "ejemplos": [
        { "etiqueta": "Ejemplo", "url": "url-a", "asunto": "Asunto del correo", "html": "<!doctype html>…" }
      ]
    }
  }
}
```

- `resumen`, `ejemplos` y `destinatarios[].campos` los define cada acción en su `vistaPrevia`. En `mensaje_libre`, `resumen` incluye `destinatarios`, `excluidos`, `sin_url` (si hay URLs inválidas omitidas) y `push` (con push estimado); `ejemplos` incluye «Aviso en la app» y «Push» (si hay al menos un destinatario).
- El bloque `correo` (`admin/controllers/campanas.js:357-366`) solo está si `correo.canales.includes('correo')`: `destinatarios` = cuántos recibirían correo (`elegible === 'ok'`), `sinCorreoPorPreferencia` = cuántos quedarían `omitido_preferencia`, `buzon` = buzón resuelto (`null` en obligatorio), `buzones` = array de buzones que usa el envío (`[buzon]` normal; los tres en obligatorio), `cuota` = filas de cuota sin el campo crudo (`dia.max` **60** en `info` normal, **100** en `legal`/`soporte` o con obligatorio activo; `usados` puede superar `max` porque comparte el buzón `info` con los avisos de eventos), `estimacion` = `{ horas, dias, terminaAprox }` (`admin/helpers/estimacion-correo.js:70-79`), `ejemplos` = `[{ etiqueta: 'Ejemplo', url, asunto, html }]` (uno solo; el HTML se muestra en un iframe con `sandbox=""`; no se valida como HTML seguro, es contenido de admin). Una plantilla de correo que lanza se reporta como `{ url, problemas: ["Correo: <mensaje>"] }` en `problemas` (sin 500), salvo que la acción ya haya reportado el mismo mensaje (`reportados`, `:351-355`).
- Si `problemas` **no** está vacío, el envío será rechazado (`POST /envios` responde 422 `CAMPANA_TEXTOS_INVALIDOS` con esos `problemas`, `admin/controllers/campanas.js:595`).
- `total` puede superar `maxDestinatarios` (2000): la vista previa no falla, pero `POST /envios` responde 422 `CAMPANA_DEMASIADOS_DESTINATARIOS` y el panel debe deshabilitar «Enviar» cuando `total > maxDestinatarios`.
- En una acción con `textoLibre`, este GET responde **422 `CAMPANA_TEXTO_REQUERIDO`** (`contenidoDeAccion`, `admin/helpers/contenido-campana.js:112-121` vía `admin/controllers/campanas.js:376`): hay que usar `POST /:campana/vista-previa` (el `textoCorto` del texto libre viaja solo en el body del `POST` y el GET no lo puede recibir).
- Nota: la vista previa **no** exige `permitido: true` para responder; la condición se informa (el bloqueo real ocurre en `POST /envios` y `POST /prueba`).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" | `admin/controllers/campanas.js:227` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" + `errors[].field` (accion/excluir/forzar/buzon) | `middlewares/validar-campos.js:28` vía `validarCampos` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La acción no existe en esta campaña", `errors[0].code: CAMPANA_ACCION_DESCONOCIDA` | `admin/controllers/campanas.js:234-236` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje", `errors[0].code: CAMPANA_TEXTO_REQUERIDO`, `field: 'contenido'` | `admin/helpers/contenido-campana.js:119` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción tiene un texto fijo: no admite contenido" (`CAMPANA_TEXTO_NO_PERMITIDO`) — no aplica al GET (no envía `contenido`) | `contenido-campana.js:115` |
| 422 | `VALIDATION_FAILED` | Validation Failed | Motivo de `buzonNoPermitido` ("Esta acción no manda correo" / "Un aviso obligatorio sale por todos los buzones: no se elige" / "El buzón no está entre los de esta acción"), `errors[0].code: CAMPANA_BUZON_NO_PERMITIDO`, `field: 'buzon'` | `admin/controllers/campanas.js:115-117,171-184,381` |
| 401 / 403 | tabla común | — | — | `verificar-sesion.js`; `verificar-permiso.js:26` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:158-162` |

### Notas para el Frontend
- Flujo obligatorio antes de `POST /envios`: pedir la vista previa con la misma `accion` y los mismos excluidos, y usar `data.total` como `confirmacion`. Si `problemas` trae algo o `total > maxDestinatarios`, no habilitar el envío.
- `excluir` como query es un string `a,b,c`; en `POST /envios` el equivalente es el arreglo `excluidos`. En el GET la validación es sensible a mayúsculas (422 si la URL tiene mayúsculas); el controlador normaliza a minúsculas lo ya válido (`parsearExcluir`, `admin/controllers/campanas.js:103-105`).
- `buzon` en query solo se admite si la acción tiene correo normal (no obligatoria); un valor no permitido responde 422 `CAMPANA_BUZON_NO_PERMITIDO` con `detail` de motivo.
- Sin correos, nombres ni endpoints push (privacidad por diseño). `correo.ejemplos[0].html` es HTML de plantilla del servidor: renderízalo en iframe `sandbox=""`.

---

## POST /api/v1/admin/campanas/:campana/vista-previa

**Descripción:** La misma vista previa que el GET pero con los datos en el body (el texto libre no cabe en la URL ni debe quedar en logs). **Obligatoria** en acciones con `textoLibre` (`contenido`); no escribe nada, así que usa permiso y limiter de **lectura**.
**Archivo de ruta:** `admin/routes/campanas.js:91-99`
**Controlador:** `admin/controllers/campanas.js` — `vistaPreviaConTexto` (`:418-424`) → `responderVistaPrevia` (`:372-406`); valida `contenido` con `validarContenido` (`admin/helpers/contenido-campana.js:131-172`) montado tras `validarCampos`

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:leer`**
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` → `validarAccion(body)` → `validarExcluidos` → `forzar` booleano → `buzon` texto|null → `validarCampos` → `validarContenido` → controlador (`admin/routes/campanas.js:63,91-99`; `test/admin-campanas-texto-libre-cableado.test.js`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `accion` | string | Sí | `isString().matches(/^[a-z0-9_]{1,40}$/)`; debe existir en la campaña (422 `CAMPANA_ACCION_DESCONOCIDA`) |
| body | `excluidos` | string[] | No | `optional().isArray({ max: 200 })`; cada elemento `isString().trim().toLowerCase().matches(/^[a-z0-9-]{1,60}$/)` (`admin/routes/campanas.js:37-43`); error de elemento con `field` tipo `excluidos[0]` |
| body | `forzar` | boolean | No | `typeof valor === 'boolean'` estricto (`esBooleano`, `:26,95`); solo surte efecto con `NODE_ENV=development` en acciones de fecha |
| body | `buzon` | string \| null | No | `optional({ values: 'null' }).isString()` (`:96`); debe ser uno de los buzones de la acción; en acción obligatoria se rechaza; en acción sin correo, cualquier valor se rechaza (422 `CAMPANA_BUZON_NO_PERMITIDO`) |
| body | `contenido` | object | **Sí en acciones con `textoLibre`**; prohibido en acciones de texto fijo (`CAMPANA_TEXTO_NO_PERMITIDO`) | Ver detalle abajo: `asunto` (string, 120, 1 línea, obligatorio), `titulo` (string, 80, 1 línea, obligatorio), `mensaje` (string, 1000, multilínea, obligatorio), `textoCorto?` (string, **200**, multilínea, **opcional**), `boton?` `{ texto (string, 40, 1 línea), enlace (string, 200, ruta interna o la marca exacta "/{perfil}") }` (los dos o ninguno) |

Validación de `contenido` (solo se ejecuta si la acción tiene `textoLibre` y `contenido` no es `undefined`/`null`; `admin/helpers/contenido-campana.js:131-172`):
- Debe ser objeto (si no, 422 `field: 'contenido'`, `code: 'invalid'`, "contenido debe ser un objeto"); `boton` si viene debe ser objeto (`field: 'contenido.boton'`, "El botón debe ser un objeto").
- Cada campo presente no vacío debe ser `string` (`field: 'contenido.<campo>'`, `code: 'invalid'`, "Debe ser texto"; también `contenido.textoCorto` no admite arreglo/objeto/número/booleano); se descartan campos desconocidos.
- `boton` es los dos campos o ninguno: si ambos vienen vacíos/nulos/omitidos no hay botón; si viene uno solo, el otro es obligatorio.
- Normalización: `trim` de cada texto; `mensaje` y `textoCorto` convierten `\r\n` y `\r` a `\n`; `boton.enlace` acepta una ruta `/...`, una URL del mismo origen que `FRONTEND_URL` (sin credenciales) o la marca exacta `"/{perfil}"` (`rutaInterna`, `:58-72`): la marca se devuelve canónica como `ENLACE_PERFIL = '/{perfil}'` (`:30,69`, también si llega como `/%7Bperfil%7D` o como URL completa `https://<FRONTEND>/{perfil}`), las rutas/URLs se guardan como ruta normalizada.
- `textoCorto` es **opcional** (`cadenaDeTexto` deriva `opcional = !obligatorio && !esBoton`, `:81-89`): `asunto`, `titulo`, `mensaje` y, cuando hay botón, los dos campos del botón siguen siendo obligatorios. Omitido, `null`, vacío o solo espacios tras `trim` = sin texto corto: `contenido` se guarda y se devuelve **sin el campo** (`:157,165`). En `POST /:campana/prueba` y `POST /:campana/envios` se aplica la misma validación y normalización.
- La marca solo vale **exacta** (`REGEX_PERFIL = /^\/(?:\{|%7B)perfil(?:\}|%7D)$/i`, `:31`): no se combina con otra ruta ni parámetros (`/{perfil}/x`, `/{perfil}?a=1`, `/{perfil}#x`, `//{perfil}` → rechazados). Cualquier llave codificada (`%7B`/`%7D`, una o más veces de `%25`: `%257B`, `%25257B`…) fuera de la marca exacta se rechaza (`REGEX_LLAVE_CODIFICADA = /%(?:25)*7[BD]/i`, `:33,70`), también en la query de una ruta normal (`/inicio?q=%7B`; trade-off aceptado de QA r2). Ambas cosas dan `422 VALIDATION_FAILED` con `field: 'contenido.boton.enlace'`, `code: 'ENLACE_NO_PERMITIDO'` (`:95-96`).
- Se aplica `crearValidadorTexto` (`middlewares/validar-texto.js:44-104`): texto plano Unicode (regex `^[\p{L}\p{N}\p{P}\p{S}\p{M}\p{Z}\t\n\r\u200D\uFE0F\uFE0E]*$`), topes en **unidades UTF-16** (`String.prototype.length`), y solo enlaces de Google Maps dentro del texto (`URL_NOT_ALLOWED`). Asunto, título y texto de botón no admiten saltos `\n`, `\r`, `\t`, U+2028, U+2029 (`REGEX_SALTO` `:34`; `TEXTO_UNA_LINEA`, `contenido-campana.js:88`). El enlace del botón usa la regex `^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$` (`REGEX_ENLACE`, `:27`) y máximo 200 (`:71`); si no cumple, `ENLACE_NO_PERMITIDO` (`:95-96`).
- Entrada inválida de `contenido` cuando se esperaba (o `undefined`/`null`): el middleware no toca el body y lo rechaza el controlador con `CAMPANA_TEXTO_REQUERIDO` (`contenidoDeAccion`, `:112-121`).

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
    "textoCorto": "Cambios en tu perfil y en la app 👋",
    "boton": { "texto": "Ver mi perfil", "enlace": "/{perfil}" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`contenido.textoCorto` es opcional: el ejemplo lo incluye para mostrar la regla de canales; los `ejemplos` de la respuesta muestran el aviso in-app y el push armados con `textoCorto`, `admin/campanas/mensaje-libre.js:44-62`)

### Ejemplo de response — éxito
- Código: **200**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] — misma forma que el GET (`admin/controllers/campanas.js:387-402`), con `maxDestinatarios` y bloque `correo` si la acción tiene canal correo; en `mensaje_libre` (con `boton.enlace: "/{perfil}"`, la vista previa resuelve el botón al perfil del destinatario del ejemplo — `url-b` abajo — y en `correo.ejemplos[0]`; también se admiten rutas internas como `"/inicio"` o `"/inicio?orden=recientes"`):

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
      { "etiqueta": "Aviso en la app", "texto": "Hola, comunidad 👋\n\nCambios en tu perfil y en la app 👋" },
      { "etiqueta": "Push", "texto": "Hola, comunidad 👋\nCambios en tu perfil y en la app 👋" }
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
        { "buzon": "info", "hora": { "usados": 0, "max": 20 }, "dia": { "usados": 0, "max": 60 }, "envioActivoId": null, "envioActivoCampana": null, "bloqueadoHasta": null }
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
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" | `admin/controllers/campanas.js:227` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" + `errors[].field` (accion/excluidos/forzar/buzon) | `middlewares/validar-campos.js:28` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La acción no existe en esta campaña", `errors[0].code: CAMPANA_ACCION_DESCONOCIDA` | `admin/controllers/campanas.js:234-236` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje", `errors[0].code: CAMPANA_TEXTO_REQUERIDO`, `field: 'contenido'` | `admin/helpers/contenido-campana.js:119` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción tiene un texto fijo: no admite contenido", `errors[0].code: CAMPANA_TEXTO_NO_PERMITIDO`, `field: 'contenido'` | `contenido-campana.js:115` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" + `errors[]` de `contenido` (`field` `contenido.asunto`/`titulo`/`mensaje`/`textoCorto`/`boton.texto`/`boton.enlace`, codes `field`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `ENLACE_NO_PERMITIDO` —también para variantes combinadas de `/{perfil}` y llaves codificadas `%7B`/`%7D` fuera de la marca exacta—, `invalid`) | `admin/helpers/contenido-campana.js:131-172` (`ENLACE_NO_PERMITIDO` en `:95-96`, `rutaInterna` `:58-72`, `textoCorto` máx. 200 en `:20,40`); `middlewares/validar-texto.js:88-99` |
| 422 | `VALIDATION_FAILED` | Validation Failed | Motivo de `buzonNoPermitido`, `errors[0].code: CAMPANA_BUZON_NO_PERMITIDO`, `field: 'buzon'` | `admin/controllers/campanas.js:115-117,171-184,381` |
| 401 / 403 | tabla común | — | — | `verificar-sesion.js`; `verificar-permiso.js:26` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas consultas a campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:158-162` |

### Notas para el Frontend
- Es la única vista previa para acciones con texto libre (`mensaje_libre/fundadores`, `mensaje_libre/todos`): el `GET` responde 422 `CAMPANA_TEXTO_REQUERIDO` en esos casos. Para acciones de texto fijo sirve cualquiera de las dos; el POST acepta `contenido: null`/ausente.
- Enviar `contenido` con los 5 campos ya limpios (`asunto`, `titulo`, `mensaje`, `textoCorto?`, `boton?`); el servidor vuelve a validar y normaliza (trim, saltos, ruta del botón). Decide por `errors[].field` y `errors[].code`, no por `detail` (es neutro en este validador).
- `contenido.textoCorto` es **opcional** (máx. 200 unidades UTF-16 tras `trim`, multilínea): úsalo para acortar el aviso in-app y el push; el correo sigue llevando `mensaje` completo. Omitido, `null`, vacío o solo espacios = sin texto corto y no aparece en `contenido`. `data.ejemplos` ya refleja la regla de canales: con `textoCorto`, «Aviso en la app» es `titulo\n\ntextoCorto` y «Push» es `titulo\n` + hasta 140 unidades de `textoCorto`; sin él, `mensaje` si cabe en 200 (in-app) o un resumen de 200 en una línea (con «…» solo si hubo que recortar), y 140 en el push.
- `boton.enlace` admite la marca exacta `"/{perfil}"` para que cada destinatario reciba el enlace a **su** perfil en el correo, el aviso in-app y el push; la vista previa la resuelve para el destinatario del ejemplo (`data.correo.ejemplos[0].url`/`html`; el aviso y el push de `data.ejemplos` solo muestran texto). La marca no se combina con otra ruta ni parámetros, y cualquier llave codificada (`%7B`/`%7D`) fuera de la marca exacta —incluida la query de un enlace normal— responde 422 `ENLACE_NO_PERMITIDO` (`field: 'contenido.boton.enlace'`). La marca se guarda y se devuelve tal cual en `contenido`; no la sustituyas en el panel por la URL de un usuario.
- Muestra `data.ejemplos` para in-app/push y `data.correo.ejemplos[0]` (HTML) en un iframe con `sandbox=""`; si `problemas` no está vacío o `total > maxDestinatarios`, no habilitar el envío.
- El permiso y el limiter son de **lectura** (no escribe nada y no se rechaza por `limiter` de escritura); el formulario del panel no debe consumir el cupo de escritura por previsualizar.

---

## POST /api/v1/admin/campanas/:campana/prueba

**Descripción:** Envía el aviso real (canales de la acción; in-app + push + correo si la acción tiene correo) a **una sola cuenta activa** y registra el envío con `prueba: true` — nunca ocupa la acción, ni el buzón, ni cuenta como «ya enviada». Con correo consume 1 de cuota del buzón (sin cuota: `409 CAMPANA_CUOTA_AGOTADA`, no sale nada).
**Archivo de ruta:** `admin/routes/campanas.js:102-110`
**Controlador:** `admin/controllers/campanas.js` — `prueba` (`:427-550`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:enviar`** (fijo, `admin/routes/campanas.js:66,102`) **+** si la acción es `obligatorio`, además **`campanas:correo_obligatorio`** (`permisoDePrueba`, `admin/controllers/campanas.js:886-890`; `admin/routes/campanas.js:104`) — no pide la palabra `OBLIGATORIO`.
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:enviar')` → `adminCampanasEscrituraLimiter` → `permisoDePrueba` → validaciones → `validarCampos` → `validarContenido` → controlador (`admin/routes/campanas.js:66,102-110`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `accion` | string | Sí | `matches(/^[a-z0-9_]{1,40}$/)`; debe existir en la campaña (422 `CAMPANA_ACCION_DESCONOCIDA`) y tener `admitePrueba: true` (422 `CAMPANA_SIN_PRUEBA`, `admin/controllers/campanas.js:431-435`) |
| body | `url` | string | Sí | `isString().trim().toLowerCase().matches(/^[a-z0-9-]{1,60}$/)` (`admin/routes/campanas.js:106`) |
| body | `buzon` | string \| null | No | `optional({ values: 'null' }).isString()` (`:107`); normal: uno de los buzones de la acción (default predeterminado); obligatoria: uno de los tres (default `info`); sin correo: prohibido (422 `CAMPANA_BUZON_NO_PERMITIDO`) |
| body | `contenido` | object | **Sí en acciones con `textoLibre`**; prohibido en acciones de texto fijo | Igual que en `POST /:campana/vista-previa` (validación y normalización en `admin/helpers/contenido-campana.js:131-172`; se normaliza también aquí; `textoCorto` opcional máx. 200 multilínea y `boton.enlace` admite la marca exacta `"/{perfil}"`) |

Condiciones de negocio (antes de enviar; `admin/controllers/campanas.js:436-472`): acción permitida (`exigirPermitida`, 409 `CAMPANA_FUERA_DE_FECHA`); si tiene correo y el destinatario es elegible (`elegible === 'ok'`) reserva 1 de cuota del buzón (`reservarCuota`, `admin/helpers/cuota-correo.js:110-153`) con tope `maxHoraCorreo(correo.obligatorio)` (20 o 40) y `uso: usoCorreo(correo.obligatorio)` (`'campana'` o `'obligatorio'`; `admin/helpers/correo-campana.js:28`, usado en `admin/controllers/campanas.js:467`): en `info` una prueba normal consume del tope diario de **60** (no del apartado para avisos); si la notificación in-app falla no se envía el correo y se libera la reserva; si el envío de correo falla se clasifica el error (`clasificarErrorCorreo`, `admin/helpers/correo-campana.js:54-62`): cuota → se bloquea el buzón hasta `horaDesbloqueo`, no `incierto` → se libera la reserva; el estado final del destinatario es `enviado` salvo fallo.

### Ejemplo de request
```json
{
  "accion": "todos",
  "url": "nombre-url-del-usuario",
  "buzon": "info",
  "contenido": {
    "asunto": "Prueba de mensaje",
    "titulo": "Hola",
    "mensaje": "Un mensaje de prueba.",
    "textoCorto": "Mensaje de prueba para la app.",
    "boton": { "texto": "Abrir", "enlace": "/notificaciones" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código: **201**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`resumenEnvio` + `destinatarios` en `admin/controllers/campanas.js:60-100,542-546`):

```json
{
  "success": true,
  "msg": "Aviso de prueba enviado",
  "data": {
    "_id": "6931…",
    "campana": "mensaje_libre",
    "accion": "todos",
    "prueba": true,
    "estado": "completado",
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
    "contenido": {
      "asunto": "Prueba de mensaje",
      "titulo": "Hola",
      "mensaje": "Un mensaje de prueba.",
      "textoCorto": "Mensaje de prueba para la app.",
      "boton": { "texto": "Abrir", "enlace": "/notificaciones" }
    },
    "creadoPor": "68a1…",
    "canceladoPor": null,
    "referenciaAt": "2026-12-24T18:35:25.000Z",
    "totales": {
      "destinatarios": 1, "enviados": 1, "fallidos": 0, "omitidos": 0, "conPush": 1,
      "correosEnviados": 1, "correosOmitidos": 0, "inciertos": 0
    },
    "iniciadoAt": "2026-12-24T18:35:25.000Z",
    "terminadoAt": "2026-12-24T18:35:26.000Z",
    "error": null,
    "createdAt": "2026-12-24T18:35:26.000Z",
    "updatedAt": "2026-12-24T18:35:26.000Z",
    "destinatarios": [
      {
        "usuarioId": "65f0…",
        "url": "nombre-url-del-usuario",
        "campos": { "push": true },
        "buzon": "info",
        "correo": "enviado",
        "decisionIncierto": null,
        "estado": "enviado",
        "push": true,
        "error": null,
        "enviadoAt": "2026-12-24T18:35:26.000Z"
      }
    ]
  }
}
```

- `destinatarios[0].campos` son las columnas propias de la acción (`DefinicionAccion.columnas`, `admin/campanas/index.js:52`); el destinatario de prueba lo construye `destinatarioDePrueba` (`:63-64`, exigido por `registrarCampana` si `admitePrueba`, `:232-234`). En `mensaje_libre`, `campos` es `{ push: true|false }` (`admin/campanas/cuentas-activas.js:21-25`).
- Si la notificación no se crea (`notificar()` falla) responde **201 igual** con `msg: "El aviso de prueba no se pudo enviar completo"`, `estado: "fallido"`, `totales.fallidos: 1`, `destinatarios[0].estado: "fallido"` y `error` (hasta 500 chars, sin direcciones). El frontend debe mirar `data.estado`, no solo el status HTTP.
- Un fallo de correo con `calificarErrorCorreo` `incierto` deja `destinatarios[0].correo: "incierto"` y `totales.inciertos: 1` (`:500-502,525-527`); `omitido_preferencia` deja `correo: "omitido_preferencia"` y `totales.correosOmitidos: 1` (`:490-492`).
- En acción obligatoria, `notificar()` se llama con `soloActivos: false` (`:478`) y `totales` / `destinatarios` reflejan los tres canales; el reparto entre buzones aplica solo al **envío**, la prueba sale por un único buzón (`:443`).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" | `admin/controllers/campanas.js:227` |
| 404 | `NOT_FOUND` | Resource Not Found | "No hay una cuenta activa con la URL «<url>»" | `admin/controllers/campanas.js:446` |
| 409 | `CAMPANA_FUERA_DE_FECHA` | Conflict | motivo literal de la acción (`accion.permitida`) | `admin/controllers/campanas.js:260,438` |
| 409 | `CAMPANA_CUOTA_AGOTADA` | Conflict | "Sin cuota de correo en <buzon> hasta <ISO>" (extras `reanudarAt`) | `admin/controllers/campanas.js:468` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La acción no existe en esta campaña" (`errors[0].code: CAMPANA_ACCION_DESCONOCIDA`) | `admin/controllers/campanas.js:234-236` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción no admite envío de prueba", `errors[0].code: CAMPANA_SIN_PRUEBA` | `admin/controllers/campanas.js:432-434` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" / "Esta acción tiene un texto fijo: no admite contenido" (`CAMPANA_TEXTO_REQUERIDO` / `CAMPANA_TEXTO_NO_PERMITIDO`) | `admin/helpers/contenido-campana.js:112-121` vía `:436` |
| 422 | `VALIDATION_FAILED` | Validation Failed | Errores de `contenido` (`field` `contenido.*`, incluido `contenido.textoCorto`; codes `field`, `TEXTO_UNA_LINEA`, `URL_NOT_ALLOWED`, `ENLACE_NO_PERMITIDO` —también por variantes combinadas de `/{perfil}` o llaves codificadas `%7B`/`%7D`—, `invalid`) | `contenido-campana.js:131-172` (`ENLACE_NO_PERMITIDO` `:95-96`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | Motivo de `buzonNoPermitido`, `errors[0].code: CAMPANA_BUZON_NO_PERMITIDO` | `admin/controllers/campanas.js:115-117,171-184,443` |
| 422 | `CAMPANA_TEXTOS_INVALIDOS` | Validation Failed | mensaje literal del error de `armarAviso`/`armarCorreo` lanzado por la definición, con `extras.problemas: [{ url, problemas: [mensaje] }]` (`campana` `CampanaTextosInvalidosError`, no `ValidationError`: no trae `errors[]`) | `admin/controllers/campanas.js:448-454` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (accion/url/buzon) | `validarCampos` (`middlewares/validar-campos.js:28`) |
| 401 / 403 | tabla común | — | "No tienes el permiso requerido: campanas:enviar" / "No tienes el permiso requerido: campanas:correo_obligatorio" (prueba de acción obligatoria sin permiso) | `verificar-sesion.js`; `verificar-permiso.js:26`; `admin/controllers/campanas.js:886-890` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:177-181` |

### Notas para el Frontend
- **Efecto secundario real:** envía aviso(s) reales a la cuenta indicada: in-app + push (tipo `sistema`, con `enlace`) y, si la acción tiene canal `correo`, un correo real desde `buzon` (con cuota). Solo acciones con `admitePrueba: true` — hoy `mensaje_libre` (ambas) y `desarrollo_correo` (ambas, solo dev). Se descubre con `GET /campanas`.
- La prueba se guarda en el historial con `prueba: true` y **no** bloquea `POST /envios` (los índices únicos solo aplican a `activo: true`, y una prueba se crea ya terminada — `admin/controllers/campanas.js:515`).
- `GET /estado` sigue mostrando `completados: { total: 0 }` tras una prueba: el agregado de `completados` excluye `prueba: true` (`:275`).
- En acción obligatoria, la prueba exige `campanas:correo_obligatorio` (403 si falta) pero no la palabra `OBLIGATORIO`; el `buzon` de la prueba puede ser `info`, `legal` o `soporte` (default `info`).
- Con texto libre, enviar `contenido`; sin cuota en el buzón recibirás 409 `CAMPANA_CUOTA_AGOTADA` con `reanudarAt` (no salió nada, ni in-app).
- Con `boton.enlace: "/{perfil}"`, la prueba resuelve el enlace al perfil de la cuenta indicada en `url` en los tres canales (in-app, push y correo); `data.contenido` devuelve la marca canónica `"/{perfil}"`, no la URL resuelta.
- Con `contenido.textoCorto`, el aviso in-app y el push de la prueba usan `textoCorto` (el push recortado a 140) y el correo sigue llevando `mensaje` completo; `data.contenido` devuelve `textoCorto` normalizado solo si se envió (vacío, `null` o solo espacios = sin el campo). Sin `textoCorto`, el in-app lleva `mensaje` si cabe en 200 o un resumen en una línea de 200; el push hasta 140.

---

## POST /api/v1/admin/campanas/:campana/envios

**Descripción:** Crea un envío (202): valida ventana/estado de la acción, recalcula la selección en el servidor como snapshot y deja el envío `pendiente` para que el worker lo procese en segundo plano. Un envío obligatorio reparte destinatarios entre los tres buzones y pausa los envíos normales activos; el cuerpo debe llevar la palabra exacta `OBLIGATORIO` en `confirmacionObligatorio`.
**Archivo de ruta:** `admin/routes/campanas.js:113-128`
**Controlador:** `admin/controllers/campanas.js` — `crearEnvio` (`:553-651`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **según la acción**, resuelto en runtime por `c.permisoDeAccion(verificarPermisoAdmin)` (`admin/routes/campanas.js:115`; `admin/controllers/campanas.js:877-880`): el permiso lo define cada `DefinicionAccion.permiso` (`admin/campanas/index.js:42-43` — `campanas:enviar`, `campanas:otorgar` o `campanas:correo_obligatorio`) y se descubre con `GET /campanas`. Si la acción no existe, `permisoDeAccion` exige `campanas:enviar` y la validación posterior responde 422.
- Cadena: `verificarSesionAdmin` → `permisoDeAccion(verificarPermisoAdmin)` → `adminCampanasEscrituraLimiter` → validaciones → `validarCampos` → `validarContenido` → `crearEnvio` (`admin/routes/campanas.js:113-128`; `test/admin-campanas-texto-libre-cableado.test.js`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| body | `accion` | string | Sí | `matches(/^[a-z0-9_]{1,40}$/)`; debe existir en la campaña (422 `CAMPANA_ACCION_DESCONOCIDA`) |
| body | `confirmacion` | number (entero) | Sí | `isInt({ min: 0 }).toInt()` (`admin/routes/campanas.js:119`); debe **coincidir con `total` de la vista previa recalculada** (`admin/controllers/campanas.js:603-608`) |
| body | `excluidos` | string[] | No (`optional()`) | `isArray({ max: 200 })`; cada elemento `isString().trim().toLowerCase().matches(/^[a-z0-9-]{1,60}$/)` (`admin/routes/campanas.js:37-43,118`) |
| body | `repetir` | boolean | No | `typeof valor === 'boolean'` estricto (`:26,120`); obligatorio `true` para repetir una acción no repetible ya completada |
| body | `forzar` | boolean | No | idem (`:121`); por convención solo surte efecto con `NODE_ENV=development` (AGENTS.md) |
| body | `buzon` | string \| null | No | `optional({ values: 'null' }).isString()` (`:123`); normal: uno de los buzones de la acción (default predeterminado); obligatoria: **se rechaza** (sale por los tres); sin correo: prohibido (422 `CAMPANA_BUZON_NO_PERMITIDO`) |
| body | `confirmacionObligatorio` | string | Solo acciones obligatorias | `optional({ values: 'null' }).isString()` (`:125`); el controlador exige el texto exacto `OBLIGATORIO` (`PALABRA_OBLIGATORIO`, `admin/controllers/campanas.js:57,565-570`) |
| body | `contenido` | object | **Sí en acciones con `textoLibre`**; prohibido en texto fijo | Igual que `POST /:campana/vista-previa` (validación/normalización `admin/helpers/contenido-campana.js:131-172`; `textoCorto` opcional máx. 200 multilínea y `boton.enlace` admite la marca exacta `"/{perfil}"`) |

`datos` lo arma el servidor (`accion.datosIniciales?.({ ahora, forzar }) ?? {}`, `admin/controllers/campanas.js:619`); **nunca** se copia del body. El contenido se guarda validado e inmutable (ver modelo).

Condiciones de negocio (en orden; `admin/controllers/campanas.js:553-651`):
1. `campanaOError` → `accionOError` → `contenidoDeAccion` (422 de texto) → `exigirPermitida` (409 `CAMPANA_FUERA_DE_FECHA`).
2. Si `correo.obligatorio`: `confirmacionObligatorio === 'OBLIGATORIO'` (422 `CAMPANA_CONFIRMACION_OBLIGATORIO`) y no hay otro obligatorio activo (409 `CAMPANA_OBLIGATORIO_ACTIVO`).
3. Si ya hay un envío activo de la misma acción: 409 `CAMPANA_ENVIO_ACTIVO` **antes** de la vista previa (`:574-579`).
4. `resolverBuzon` (422 si no permitido); si hay buzón y ya hay un envío activo de correo en ese buzón: 409 `CAMPANA_BUZON_OCUPADO` (`:581-585`).
5. Si `!accion.repetible && repetir !== true` y ya existe un envío no-prueba `completado` de la acción: 409 `CAMPANA_YA_ENVIADA` (`:586-589`).
6. Recalcula `accion.vistaPrevia`; `problemas` no vacío → 422 `CAMPANA_TEXTOS_INVALIDOS`; `total === 0` → 422 `CAMPANA_SIN_DESTINATARIOS`; `total > MAX_DESTINATARIOS (2000)` → 422 `CAMPANA_DEMASIADOS_DESTINATARIOS` (`extras: { total, maximo }`); `confirmacion !== total` → 422 `CAMPANA_CONFIRMACION_NO_COINCIDE` (`extras: { total }`).
7. Crea el documento (`EnvioCampana.create`) con `destinatarios` (o `paso: 'por_preparar'` si la acción define `preparar`, en cuyo caso no lleva `destinatarios` ni `totales`), `datos`, `canales`, `contenido` si aplica. Si es obligatorio: `obligatorio: true`, `motivoObligatorio`, `buzones`, reparte destinatarios en turno con `repartirBuzones` (`admin/helpers/prioridad-obligatorio.js:23-26`). Un E11000 se traduce con `errorDeDuplicado` (409 `CAMPANA_OBLIGATORIO_ACTIVO` / `CAMPANA_BUZON_OCUPADO` / `CAMPANA_ENVIO_ACTIVO`).
8. Si es obligatorio, pausa los envíos normales de esos buzones (`pausarEnviosNormales`, `prioridad-obligatorio.js:35-49`); despierta al worker; responde 202.

### Ejemplo de request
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
    "textoCorto": "Novedades de diciembre, ya disponibles.",
    "boton": { "texto": "Ver", "enlace": "/inicio" }
  }
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código: **202**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`resumenEnvio`, `admin/controllers/campanas.js:647,60-87`):

```json
{
  "success": true,
  "msg": "Envío creado; el worker lo procesa en segundo plano",
  "data": {
    "_id": "6931abc…",
    "campana": "mensaje_libre",
    "accion": "todos",
    "prueba": false,
    "estado": "pendiente",
    "paso": null,
    "excluidos": ["nombre-url-excluido"],
    "canales": ["app", "push", "correo"],
    "buzon": "info",
    "buzones": ["info"],
    "obligatorio": false,
    "motivoObligatorio": null,
    "pausadoPorEnvioId": null,
    "pausadoPorCampana": null,
    "reanudarAt": null,
    "contenido": {
      "asunto": "Novedades de diciembre",
      "titulo": "Hola, comunidad 👋",
      "mensaje": "Texto del mensaje.",
      "textoCorto": "Novedades de diciembre, ya disponibles.",
      "boton": { "texto": "Ver", "enlace": "/inicio" }
    },
    "creadoPor": "68a1…",
    "canceladoPor": null,
    "referenciaAt": "2026-12-24T18:35:25.000Z",
    "totales": {
      "destinatarios": 2, "enviados": 0, "fallidos": 0, "omitidos": 0, "conPush": 0,
      "correosEnviados": 0, "correosOmitidos": 0, "inciertos": 0
    },
    "iniciadoAt": null,
    "terminadoAt": null,
    "error": null,
    "createdAt": "2026-12-24T18:35:25.000Z",
    "updatedAt": "2026-12-24T18:35:25.000Z"
  }
}
```

- Si la acción define paso previo (`preparar`, `DefinicionAccion.preparar`, `admin/campanas/index.js:60-62`), el envío se crea **sin** `destinatarios` ni `totales` y con `paso: "por_preparar"` (`admin/controllers/campanas.js:621-627`); la lista real la arma el worker. En ese caso `totales` puede venir con defaults `{ destinatarios: 0, … }` (`EnvioCampana.js:167-176`).
- En un envío obligatorio: `obligatorio: true`, `buzon: null`, `buzones: ["info","legal","soporte"]`, `motivoObligatorio` con el `motivo` de la acción, y los `destinatarios` quedan repartidos en turno (en `GET /envios/:id` se ve `destinatarios[].buzon`).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" | `admin/controllers/campanas.js:227` |
| 409 | `CAMPANA_FUERA_DE_FECHA` | Conflict | motivo literal de la acción | `admin/controllers/campanas.js:260` vía `:561` |
| 409 | `CAMPANA_OBLIGATORIO_ACTIVO` | Conflict | "Ya hay un aviso obligatorio en curso" (extras `envioActivoId`, `envioActivoCampana`; también por E11000 de `obligatorio_activo_unico`) | `admin/controllers/campanas.js:572,150-164` |
| 409 | `CAMPANA_ENVIO_ACTIVO` | Conflict | "Ya hay un envío en curso de esta acción" — se comprueba **antes** de la vista previa (`:578-580`); también si el `create` choca con el índice único parcial `envio_activo_unico` (E11000, `:328-329`) | `admin/controllers/campanas.js:579,638-641` |
| 409 | `CAMPANA_BUZON_OCUPADO` | Conflict | "Ya hay un envío por correo activo en ese buzón" (extras `envioActivoId`, `envioActivoCampana`; también por E11000 de `correo_activo_por_buzon`) | `admin/controllers/campanas.js:585,584-586,159-162` |
| 409 | `CAMPANA_YA_ENVIADA` | Conflict | "Esta acción ya se envió; para repetirla envía repetir: true" (acción no repetible con envío completado no-prueba y `repetir !== true`) | `admin/controllers/campanas.js:589` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La acción no existe en esta campaña" (`errors[0].code: CAMPANA_ACCION_DESCONOCIDA`) | `admin/controllers/campanas.js:234-236` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Para un aviso obligatorio escribe la palabra OBLIGATORIO", `errors[0].code: CAMPANA_CONFIRMACION_OBLIGATORIO`, `field: 'confirmacionObligatorio'` | `admin/controllers/campanas.js:565-570` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "Esta acción necesita el contenido del mensaje" / "Esta acción tiene un texto fijo: no admite contenido" / errores de campos de `contenido` (incluido `contenido.textoCorto`; incluye `ENLACE_NO_PERMITIDO` por variantes combinadas de `/{perfil}` o llaves codificadas `%7B`/`%7D`) | `admin/helpers/contenido-campana.js:112-121,131-172` (`ENLACE_NO_PERMITIDO` `:95-96`) |
| 422 | `VALIDATION_FAILED` | Validation Failed | Motivo de `buzonNoPermitido`, `errors[0].code: CAMPANA_BUZON_NO_PERMITIDO`, `field: 'buzon'` (p. ej. "Un aviso obligatorio sale por todos los buzones: no se elige") | `admin/controllers/campanas.js:115-117,171-184,582` |
| 422 | `CAMPANA_TEXTOS_INVALIDOS` | Validation Failed | "Hay avisos mal armados; no se envía nada" con extras `{ problemas }` | `admin/controllers/campanas.js:595` |
| 422 | `CAMPANA_SIN_DESTINATARIOS` | Validation Failed | "No hay destinatarios para esta acción" | `admin/controllers/campanas.js:596` |
| 422 | `CAMPANA_DEMASIADOS_DESTINATARIOS` | Validation Failed | "La selección tiene <total> destinatarios y un envío admite 2000" con extras `{ total, maximo: 2000 }` | `admin/controllers/campanas.js:597-602` |
| 422 | `CAMPANA_CONFIRMACION_NO_COINCIDE` | Validation Failed | "La confirmación (<n>) no coincide con los <total> destinatarios actuales: revisa la vista previa." con extras `{ total }` | `admin/controllers/campanas.js:603-608` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (campos del body) | `validarCampos` (`middlewares/validar-campos.js:28`) |
| 403 | `FORBIDDEN` | Forbidden | "No tienes el permiso requerido: <permiso de la acción>" (el que defina `DefinicionAccion.permiso`; `campanas:enviar` si la acción no existe) | `admin/middlewares/verificar-permiso.js:26` vía `permisoDeAccion` (`admin/controllers/campanas.js:877-880`) |
| 401 | `UNAUTHORIZED` | Authentication Required | idem tabla común | `verificar-sesion.js` |
| 429 | `ADMIN_CAMPANAS_BLOCKED` | Rate Limit Exceeded | "Demasiadas acciones de campañas, intentalo de nuevo en 15 minutos" | `admin/middlewares/rate-limiter.js:177-181` |

### Notas para el Frontend
- **Orden de comprobaciones relevante para el UX:** 409 de envío activo y de ya-enviada ocurren **antes** de la vista previa, y `CAMPANA_FUERA_DE_FECHA` antes que ambos; el obligatorio comprueba `confirmacionObligatorio` antes que todo lo demás. Si llega `CAMPANA_ENVIO_ACTIVO`, mostrar quién lo tiene con `GET /estado` (`envioActivo`); si llega `CAMPANA_BUZON_OCUPADO`, el `envioActivoId`/`envioActivoCampana` indica el envío de correo que ocupa ese buzón (puede ser de otra campaña). Si llega `CAMPANA_OBLIGATORIO_ACTIVO`, idem.
- `confirmacion` se recalcula contra la BD al momento: si la selección cambió desde la vista previa, 422 con `extras.total` — recargar la vista previa y reintentar.
- El envío no se procesa en línea: **polling** con `GET /envios/:id` hasta que `estado` sea terminal (`completado`, `cancelado`, `fallido`, `requiere_revision`). No desplegar el backend con un envío activo (`pendiente`, `en_curso`, `en_pausa`, `esperando_cuota`).
- `repetir: true` sobre una acción no repetible ya completada relanza el aviso in-app y **duplica** la notificación de tipo `sistema`: el único índice único parcial de `Notificacion` es `like_agrupado_unico` (`models/Notificacion.js:108-111`); no hay deduplicación para `sistema`. Es responsabilidad explícita del admin.
- Un aviso obligatorio ignora preferencias (`soloActivos: false`) y exige el permiso `campanas:correo_obligatorio` (lo resuelve `permisoDeAccion`) y la palabra `OBLIGATORIO`; al crearse pausa los envíos normales en `en_pausa` (siguen ocupando su buzón). El panel debe avisar de esto antes de confirmar.
- Con `boton.enlace: "/{perfil}"`, `data.contenido` guarda y devuelve la marca canónica; el worker resuelve `/<url>` por destinatario en el aviso in-app, el push y el botón del correo (`admin/campanas/mensaje-libre.js:52,71` con `enlacePara`, `admin/helpers/contenido-campana.js:75-79`), y «Reintentar fallidos» reutiliza ese `contenido` guardado (sin body). Con botón, el aviso/push usan el enlace del botón; sin botón, `/notificaciones`.
- `contenido.textoCorto` es opcional y queda guardado e **inmutable** junto al resto de `contenido` (`EnvioCampana.contenido.textoCorto` `maxlength: 200`, `immutable: true`, `admin/models/EnvioCampana.js:155`): el worker y «Reintentar fallidos» usan el texto guardado. Con `textoCorto`, el in-app y el push lo usan (push hasta 140) y el correo lleva `mensaje` completo; sin él, el in-app lleva `mensaje` si cabe en 200 o un resumen en una línea de 200 (con «…» solo si hubo que recortar) y el push hasta 140. `data.contenido` lo devuelve normalizado solo si se envió; vacío, `null` o solo espacios = sin el campo.

---

## GET /api/v1/admin/campanas/:campana/envios

**Descripción:** Historial paginado de envíos de la campaña (incluye pruebas), ordenado por `createdAt` desc, **sin** destinatarios ni `resultado`.
**Archivo de ruta:** `admin/routes/campanas.js:131-137`
**Controlador:** `admin/controllers/campanas.js` — `historial` (`:654-678`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:leer`**
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` → validaciones → `validarCampos` (`admin/routes/campanas.js:131-137`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| query | `page` | number | No (`optional({ values: 'falsy' })`) | `isInt({ min: 1, max: 10000 })` (422 si excede; default 1) |
| query | `limite` | number | No | `isInt({ min: 1, max: 100 })` (default **15**) |
| query | `limit` | number | No | alias de `limite` (`req.query.limite ?? req.query.limit`, `admin/controllers/campanas.js:658`) |

### Ejemplo de request
```
GET /api/v1/admin/campanas/mensaje_libre/envios?page=1&limite=15
```

### Ejemplo de response — éxito
- Código: **200**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`resumenEnvio` `admin/controllers/campanas.js:60-87` + `responderPaginado`):

```json
{
  "success": true,
  "data": [
    {
      "_id": "6931abc…",
      "campana": "mensaje_libre",
      "accion": "todos",
      "prueba": false,
      "estado": "completado",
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
      "contenido": {
        "asunto": "Novedades de diciembre",
        "titulo": "Hola, comunidad 👋",
        "mensaje": "Texto del mensaje.",
        "textoCorto": "Novedades de diciembre, ya disponibles."
      },
      "creadoPor": "68a1…",
      "canceladoPor": null,
      "referenciaAt": "2026-12-24T18:35:25.000Z",
      "totales": {
        "destinatarios": 42, "enviados": 40, "fallidos": 1, "omitidos": 0, "conPush": 30,
        "correosEnviados": 39, "correosOmitidos": 2, "inciertos": 1
      },
      "iniciadoAt": "2026-12-24T18:36:00.000Z",
      "terminadoAt": "2026-12-24T19:45:00.000Z",
      "error": null,
      "createdAt": "2026-12-24T18:35:25.000Z",
      "updatedAt": "2026-12-24T19:45:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 15,
    "total": 3,
    "totalPages": 1,
    "next": null,
    "prev": null
  }
}
```

Estados posibles en `estado`: `pendiente | en_curso | en_pausa | esperando_cuota | completado | cancelado | fallido | requiere_revision`. `contenido` es `null` si la acción no es de texto libre (`resumenEnvio` usa `envio.contenido ?? null`). `contenido` se devuelve normalizado y **con `textoCorto` solo si el admin lo envió** (los envíos sin texto corto, incluidos los anteriores al 2026-12-24, no traen la clave).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" | `admin/controllers/campanas.js:227` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El parametro PAGE debe ser un entero entre 1 y 10000" / "El parametro LIMITE debe ser un entero entre 1 y 100" / "El parametro LIMIT debe ser un entero entre 1 y 100" | `admin/routes/campanas.js:133-135` vía `validarCampos` (`middlewares/validar-campos.js:28`) |
| 401 / 403 / 429 | tabla común | — | — | `verificar-sesion.js`; `verificar-permiso.js:26`; `rate-limiter.js:158-162` |

### Notas para el Frontend
- Los links `next`/`prev` de `pagination` reconstruyen `page` + `limite` (nunca `limit`) sobre `basePath = /api/v1/admin/campanas/<campana>/envios` (`admin/controllers/campanas.js:673`; `helpers/responder.js:38-44,59-60`).
- Incluye las pruebas (`prueba: true`); filtrar en el panel si se quiere separarlas.
- **Campañas retiradas:** el 404 de campaña se comprueba antes de consultar la BD (`campanaOError` en `:656`), así que el historial de una campaña retirada (p. ej. `fundadores`) ya no es accesible por la API aunque sus envíos sigan en la colección (derivado del código).
- `totales` tiene ahora 8 campos (`correosEnviados`, `correosOmitidos`, `inciertos` además de los 5 previos).

---

## GET /api/v1/admin/campanas/:campana/envios/:id

**Descripción:** Detalle completo de un envío: resumen + `correo` (de los buzones de correo si aplica, con cuota y estimación mientras está activo) + `columnas` + `resultado` (propio de la acción) + `destinatarios` con su buzón, estado de correo, decisión de incierto, si salió por push y su error. Endpoint de **polling** del progreso del worker.
**Archivo de ruta:** `admin/routes/campanas.js:140`
**Controlador:** `admin/controllers/campanas.js` — `detalle` (`:681-689`) → `armarDetalle` (`:692-719`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:leer`**
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:leer')` → `adminCampanasLecturaLimiter` → `check('id').isMongoId()` → `validarCampos` (`admin/routes/campanas.js:45,140`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `:campana` | string | Sí | existente en el registro (404 si no) |
| params | `:id` | string | Sí | `isMongoId()` (422 si no es MongoId, `admin/routes/campanas.js:45`); además debe pertenecer a la campaña (404 si no, `envioOError` `admin/controllers/campanas.js:241-246`) |

### Ejemplo de request
```
GET /api/v1/admin/campanas/mensaje_libre/envios/6931abc…
```

### Ejemplo de response — éxito
- Código: **200**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`admin/controllers/campanas.js:692-719`):

```json
{
  "success": true,
  "data": {
    "_id": "6931abc…",
    "campana": "mensaje_libre",
    "accion": "todos",
    "prueba": false,
    "estado": "en_curso",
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
    "contenido": { "asunto": "Novedades de diciembre", "titulo": "Hola, comunidad 👋", "mensaje": "Texto del mensaje.", "textoCorto": "Novedades de diciembre, ya disponibles." },
    "creadoPor": "68a1…",
    "canceladoPor": null,
    "referenciaAt": "2026-12-24T18:35:25.000Z",
    "totales": {
      "destinatarios": 42, "enviados": 10, "fallidos": 0, "omitidos": 0, "conPush": 8,
      "correosEnviados": 5, "correosOmitidos": 0, "inciertos": 1
    },
    "iniciadoAt": "2026-12-24T18:36:00.000Z",
    "terminadoAt": null,
    "error": null,
    "createdAt": "2026-12-24T18:35:25.000Z",
    "updatedAt": "2026-12-24T18:41:00.000Z",
    "correo": {
      "buzones": [
        { "buzon": "info", "hora": { "usados": 5, "max": 20 }, "dia": { "usados": 5, "max": 60 }, "envioActivoId": "6931abc…", "envioActivoCampana": "mensaje_libre", "bloqueadoHasta": null }
      ],
      "estimacion": { "horas": 2, "dias": 1, "terminaAprox": "2026-12-24T20:35:00.000Z" }
    },
    "columnas": [{ "clave": "push", "etiqueta": "Push" }],
    "resultado": {},
    "destinatarios": [
      {
        "usuarioId": "65f0…",
        "url": "nombre-url",
        "campos": { "push": true },
        "buzon": "info",
        "correo": "enviado",
        "decisionIncierto": null,
        "estado": "enviado",
        "push": true,
        "error": null,
        "enviadoAt": "2026-12-24T18:40:05.000Z"
      },
      {
        "usuarioId": "65f1…",
        "url": "otra-url",
        "campos": { "push": false },
        "buzon": "info",
        "correo": "incierto",
        "decisionIncierto": null,
        "estado": "incierto",
        "push": false,
        "error": null,
        "enviadoAt": null
      },
      {
        "usuarioId": "65f2…",
        "url": "tercera-url",
        "campos": { "push": false },
        "buzon": "info",
        "correo": null,
        "decisionIncierto": { "decision": "dar_por_enviado", "porAdmin": "68a1…", "at": "2026-12-24T18:45:00.000Z" },
        "estado": "pendiente",
        "push": false,
        "error": null,
        "enviadoAt": null
      }
    ]
  }
}
```

- `correo` es `null` si la acción no tiene canal `correo` (`envio.canales` sin `'correo'`, `:696`). Si lo tiene: `buzones[]` (cuota de los buzones del envío: `[buzon]` normal; `envio.buzones` obligatorio) con la misma forma que `/estado` (`sinCrudo`): **`dia.max` es 60 en `info` para un envío normal** y 100 en `legal`/`soporte` o en un obligatorio; `usados` incluye los avisos de eventos de `info` y puede superar `max`; y `estimacion` (`{ horas, dias, terminaAprox }`) solo mientras `envio.activo` y la acción existe; si no, `null` (`:700-709`). La estimación cuenta pendientes + `enviando` por buzón y parte de `reanudarAt` si viene de `esperando_cuota` (`:701-708`).
- `resultado` es la salida propia de la acción (`EnvioCampana.resultado`, `admin/models/EnvioCampana.js:272-275`); `{}` cuando la acción no escribe nada. `columnas` es `DefinicionAccion.columnas` (`admin/campanas/index.js:52`).
- `destinatarios[].estado` ∈ `pendiente | enviando | enviado | fallido | omitido | incierto`; `correo` ∈ `enviando | enviado | omitido_preferencia | fallido | incierto | null`; `decisionIncierto` es `{ decision, porAdmin, at }` o `null`; `buzon` es el buzón asignado (obligatorio) o el del envío; `error` nunca contiene direcciones (`mensajeErrorCorreo`, hasta 500 chars).
- `destinatarios` puede venir vacío mientras `paso` sea `por_preparar` (acción con paso previo cuyo worker aún no escribió la lista, `admin/controllers/campanas.js:621-627`).
- `contenido` trae el texto guardado normalizado; `textoCorto` solo aparece si el admin lo envió (es opcional; sin él, el in-app/push del envío usan `mensaje` según la regla de canales).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" / "El envío no existe" | `admin/controllers/campanas.js:227,242,244` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID del envío no es válido" | `admin/routes/campanas.js:45` |
| 401 / 403 / 429 | tabla común | — | — | `verificar-sesion.js`; `verificar-permiso.js:26`; `rate-limiter.js:158-162` |

### Notas para el Frontend
- Progreso sin PII: sin correos, nombres ni endpoints push (`admin/controllers/campanas.js:9-10`).
- Estado terminal del envío: `completado`, `cancelado`, `fallido`, `requiere_revision`. Dejar de hacer polling al alcanzarlo.
- Estados activos adicionales desde T10: `en_pausa` (pausado por un aviso obligatorio; se reanuda solo al terminar) y `esperando_cuota` (sin cuota; el worker lo retoma en `reanudarAt`, visible en el resumen). No son terminales: seguir haciendo polling.
- Los destinatarios en `incierto` requieren decisión del admin con `POST /envios/:id/inciertos`; no desaparecen solos.

---

## POST /api/v1/admin/campanas/:campana/envios/:id/cancelar

**Descripción:** Cancela un envío activo (`pendiente`, `en_curso`, `en_pausa` o `esperando_cuota`): `estado → cancelado`, `canceladoPor` (Admin) y `terminadoAt`; limpia `reanudarAt` y los datos de pausa. Detiene los avisos pendientes; lo ya escrito por un paso previo (p. ej. insignias de una acción con `preparar`) **se queda**. Cancelar un envío obligatorio reanuda los envíos normales que había pausado.
**Archivo de ruta:** `admin/routes/campanas.js:143`
**Controlador:** `admin/controllers/campanas.js` — `cancelar` (`:803-825`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:enviar`** (fijo, independiente de la acción; **no** exige `campanas:correo_obligatorio` aunque el envío sea obligatorio — detener nunca es peligroso)
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:enviar')` → `adminCampanasEscrituraLimiter` → `isMongoId()` → `validarCampos` (`admin/routes/campanas.js:66,143`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `:campana` | string | Sí | existente en el registro (404 si no) |
| params | `:id` | string | Sí | `isMongoId()` (422 si no, `admin/routes/campanas.js:45`); el `findOneAndUpdate` solo matchea `estado ∈ ESTADOS_ACTIVOS` (`pendiente`, `en_curso`, `en_pausa`, `esperando_cuota`) |
| body | (ninguno) | — | — | Cuerpo vacío `{}` |

### Ejemplo de request
```json
{}
```

### Ejemplo de response — éxito
- Código: **200**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`admin/controllers/campanas.js:821`):

```json
{
  "success": true,
  "msg": "Envío cancelado",
  "data": {
    "_id": "6931abc…",
    "campana": "mensaje_libre",
    "accion": "todos",
    "prueba": false,
    "estado": "cancelado",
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
    "canceladoPor": "68a1…",
    "referenciaAt": "2026-12-24T18:35:25.000Z",
    "totales": {
      "destinatarios": 42, "enviados": 10, "fallidos": 0, "omitidos": 0, "conPush": 8,
      "correosEnviados": 5, "correosOmitidos": 0, "inciertos": 0
    },
    "iniciadoAt": "2026-12-24T18:36:00.000Z",
    "terminadoAt": "2026-12-24T18:42:00.000Z",
    "error": null,
    "createdAt": "2026-12-24T18:35:25.000Z",
    "updatedAt": "2026-12-24T18:42:00.000Z"
  }
}
```

El `$unset` de la cancelación quita `activo`, `reanudarAt`, `pausadoPorEnvioId`, `pausadoPorCampana` y `pausadoDesde` (`admin/controllers/campanas.js:808-809`).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" / "El envío no existe" | `admin/controllers/campanas.js:227,806,816` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "Solo se puede cancelar un envío pendiente, en curso o en pausa" (ya completado/cancelado/fallido/requiere_revision) | `admin/controllers/campanas.js:817` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID del envío no es válido" | `admin/routes/campanas.js:45` |
| 401 / 403 / 429 | tabla común | — | — | `verificar-sesion.js`; `verificar-permiso.js:26`; `rate-limiter.js:177-181` |

### Notas para el Frontend
- Sin body útil (vacío `{}`).
- Ahora también acepta `esperando_cuota` y `en_pausa` (antes solo `pendiente`/`en_curso`); el `detail` del 409 dice «pendiente, en curso o en pausa» pero `esperando_cuota` es activo y también se cancela.
- Cancelar un aviso obligatorio reanuda los envíos normales que había pausado (`reanudarEnviosPausados`, `admin/helpers/prioridad-obligatorio.js:60-76`).
- Carrera aceptada: entre el `cancelar` y que el worker note el cambio, algún destinatario en `enviando` puede completarse (quedará `enviado` aunque el envío diga `cancelado`).

---

## POST /api/v1/admin/campanas/:campana/envios/:id/reintentar-fallidos

**Descripción:** Reprocesa los destinatarios **fallidos** (y también los pendientes que quedaron) de un envío `completado` o `fallido`: los re-marca `pendiente`, limpia su `error` y `correo`, decrementa `totales.fallidos` y despierta al worker. No duplica avisos: `notificar()` no creó nada para un fallido. Los destinatarios `incierto` **no** entran aquí (se deciden con `POST .../inciertos`).
**Archivo de ruta:** `admin/routes/campanas.js:146`
**Controlador:** `admin/controllers/campanas.js` — `reintentarFallidos` (`:829-870`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:enviar`** (fijo, `admin/routes/campanas.js:66`) **+** si el envío es `obligatorio`, además **`campanas:correo_obligatorio`** (`exigirPermisoObligatorio`, `admin/controllers/campanas.js:252-256,833`; 403 `FORBIDDEN` "Reintentar un aviso obligatorio requiere el permiso campanas:correo_obligatorio")
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:enviar')` → `adminCampanasEscrituraLimiter` → `isMongoId()` → `validarCampos` (`admin/routes/campanas.js:66,146`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `:campana` | string | Sí | existente en el registro (404 si no) |
| params | `:id` | string | Sí | `isMongoId()` (422 si no); debe existir en la campaña (404) y estar en `completado` o `fallido` (`ESTADOS_REINTENTABLES`, `admin/controllers/campanas.js:55`) |
| body | (ninguno) | — | — | Cuerpo vacío `{}` |

Condiciones de negocio (todas antes de la escritura, `admin/controllers/campanas.js:833-846`): permiso reforzado si es obligatorio (403), no ser una prueba (`prueba: true` → 409), estado reintenable (409), `paso !== 'por_preparar'` (409), la acción debe seguir permitida con `forzar` del `datos` del envío (409 `CAMPANA_FUERA_DE_FECHA`), y `fallidos + pendientes > 0` (409).

### Ejemplo de request
```json
{}
```

### Ejemplo de response — éxito
- Código: **202**
- [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN] (`admin/controllers/campanas.js:866`):

```json
{
  "success": true,
  "msg": "Se reintentan 2 fallidos",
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
      "destinatarios": 42, "enviados": 40, "fallidos": 0, "omitidos": 0, "conPush": 30,
      "correosEnviados": 0, "correosOmitidos": 0, "inciertos": 0
    },
    "iniciadoAt": null,
    "terminadoAt": null,
    "error": null,
    "createdAt": "2026-12-24T18:35:25.000Z",
    "updatedAt": "2026-12-24T18:55:00.000Z"
  }
}
```

(Estado vuelve a `pendiente` con el envío re-activo — vuelve a ocupar la acción y su buzón; `totales.fallidos` decrece; `error` y `terminadoAt` se limpian con `$unset`, `admin/controllers/campanas.js:848-850`.) La respuesta es `resumenEnvio` (sin destinatarios ni resultado).

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" / "El envío no existe" | `admin/controllers/campanas.js:227,242,244` |
| 403 | `FORBIDDEN` | Forbidden | "Reintentar un aviso obligatorio requiere el permiso campanas:correo_obligatorio" | `admin/controllers/campanas.js:254,833` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "Un envío de prueba no se reintenta: manda otra prueba" | `admin/controllers/campanas.js:834` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "Solo se reintenta un envío completado o fallido" | `admin/controllers/campanas.js:836` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "El paso previo no terminó: revisa el error y usa el script de respaldo" | `admin/controllers/campanas.js:839` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "El envío no tiene destinatarios fallidos" | `admin/controllers/campanas.js:846` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "El envío cambió de estado; vuelve a cargarlo" (updateOne condicionado no matcheó) | `admin/controllers/campanas.js:862` |
| 409 | `CAMPANA_ENVIO_ACTIVO` | Conflict | "Ya hay un envío en curso de esta acción" (otra acción está activa, o E11000 de `envio_activo_unico`) | `admin/controllers/campanas.js:859-860,163` |
| 409 | `CAMPANA_BUZON_OCUPADO` | Conflict | "Ya hay un envío por correo activo en ese buzón" (otro envío de correo activo en el buzón, o E11000 de `correo_activo_por_buzon`) | `admin/controllers/campanas.js:859-860,159-162` |
| 409 | `CAMPANA_OBLIGATORIO_ACTIVO` | Conflict | "Ya hay un aviso obligatorio en curso" (si el envío es obligatorio y hay otro activo) | `admin/controllers/campanas.js:859-860,150-158` |
| 409 | `CAMPANA_FUERA_DE_FECHA` | Conflict | motivo literal de la acción (la ventana cerró desde el envío original) | `admin/controllers/campanas.js:260` vía `:842` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID del envío no es válido" | `admin/routes/campanas.js:45` |
| 401 / 429 | tabla común | — | — | `verificar-sesion.js`; `rate-limiter.js:177-181` |

### Notas para el Frontend
- Sin body útil (vacío `{}`).
- Tras el reintento, el envío vuelve a estar activo: si `GET /estado` se consulta ahora, `envioActivo` no es `null`. Reanudar el polling con `GET /envios/:id`.
- La condición de "acción permitida" se re-evalúa con el `forzar` original del envío (`envio.datos?.forzar`, `admin/controllers/campanas.js:842`); si la ventana cerró, el reintento queda bloqueado con 409 `CAMPANA_FUERA_DE_FECHA`.
- En un envío obligatorio exige `campanas:correo_obligatorio` además de `campanas:enviar` (403 si falta; nada cambia).
- Los `incierto` no se reintentan con este endpoint: usar `POST /envios/:id/inciertos`.

---

## POST /api/v1/admin/campanas/:campana/envios/:id/inciertos

**Descripción:** Decide los correos **`incierto`** de un envío (D9): `reenviar` los vuelve a `pendiente` (consume cuota; el destinatario podría recibir el correo dos veces; el in-app no se repite) o `dar_por_enviado` los marca `enviado` sin mandar nada. Es la única salida para los destinatarios `incierto`: el worker no los reenvía solo.
**Archivo de ruta:** `admin/routes/campanas.js:150-157`
**Controlador:** `admin/controllers/campanas.js` — `resolverInciertos` (`:726-799`)

### Autenticación y permisos
- Requiere sesión del panel: **Sí**
- Permiso: **`campanas:enviar`** (fijo, `admin/routes/campanas.js:66`) **+** si el envío es `obligatorio`, además **`campanas:correo_obligatorio`** (`exigirPermisoObligatorio`, `admin/controllers/campanas.js:252-256,730`; 403 `FORBIDDEN` "Resolver un aviso obligatorio requiere el permiso campanas:correo_obligatorio")
- Cadena: `verificarSesionAdmin` → `verificarPermisoAdmin('campanas:enviar')` → `adminCampanasEscrituraLimiter` → `validarId` (`isMongoId`) → validaciones de body → `validarCampos` → controlador (`admin/routes/campanas.js:150-157`)

### Parámetros de entrada
| Ubicación | Campo | Tipo | Requerido | Validación exacta |
|---|---|---|---|---|
| params | `:campana` | string | Sí | existente en el registro (404 si no) |
| params | `:id` | string | Sí | `check('id').isMongoId()` (`validarId`, `admin/routes/campanas.js:45,152`); 422 si no es MongoId; 404 si no existe o es de otra campaña |
| body | `usuarioIds` | string[] (MongoId) | Sí | `isArray({ min: 1, max: 200 })` (`MAX_DECISION_INCIERTOS = 200`, `admin/models/EnvioCampana.js:57`; mensaje "usuarioIds: de 1 a 200 IDs") y cada elemento `isMongoId()` (mensaje "usuarioIds: cada elemento debe ser un ID válido") (`admin/routes/campanas.js:153-154`) |
| body | `decision` | string | Sí | `isIn(['reenviar', 'dar_por_enviado'])` (`DECISIONES_INCIERTO`, `admin/routes/campanas.js:155`); mensaje "decision debe ser reenviar o dar_por_enviado" |

Condiciones de negocio (antes de escribir; `admin/controllers/campanas.js:730-770`):
- El envío no puede ser una prueba (`prueba: true` → 409 `CAMPANA_ESTADO_INVALIDO` "Un envío de prueba no se resuelve: manda otra prueba").
- **Todos** los `usuarioIds` indicados deben estar en estado `incierto`: si alguno no lo está → 409 `CAMPANA_ESTADO_INVALIDO` con `extras.usuarioIds` (los que no están inciertos) y no se aplica nada (`:733-738`).
- `reenviar` sobre un envío terminado (`!ESTADOS_ACTIVOS.includes(estado)`): solo si el estado es `completado` o `fallido`; un `cancelado` (o cualquier otro terminado) → 409 `CAMPANA_ESTADO_INVALIDO` "Un envío cancelado no se reactiva: da por enviados los inciertos o crea otro envío" (`:743-745`); además exige que la acción siga permitida con el `forzar` original del envío → 409 `CAMPANA_FUERA_DE_FECHA` (`:746-749`). Si el envío ya está activo, `reenviar` funciona sin reactivarlo (solo pone esos destinatarios `pendiente`).
- `dar_por_enviado` está permitido en cualquier estado, incluido `cancelado`.

Efectos (`:752-770`):
- `reenviar`: `destinatarios.$[d].estado = 'pendiente'`, guarda `decisionIncierto = { decision, porAdmin: req.admin._id, at }`, limpia `destinatarios.$[d].correo` y `destinatarios.$[d].error`, y `$inc: { 'totales.inciertos': -n }`. Si el envío estaba terminado (`completado`/`fallido`), lo reactiva con `actualizacionDeEstado('pendiente', ...)`: `activo: true`, limpia `error` y `terminadoAt`, y suma `$unset` de esos campos; el envío vuelve a ocupar la acción y su buzón.
- `dar_por_enviado`: `destinatarios.$[d].estado = 'enviado'`, `destinatarios.$[d].correo = 'enviado'`, guarda `decisionIncierto`; `$inc: { 'totales.inciertos': -n, 'totales.enviados': n, 'totales.correosEnviados': n }`; no cambia el estado del envío ni manda nada.
- La escritura es **atómica y condicionada**: el filtro exige `_id`, `campana`, `estado: envio.estado` y `$and` de `$elemMatch` `{ usuarioId, estado: 'incierto' }` por cada id; los `arrayFilters` tocan solo los destinatarios en `incierto` (`:772-783`). Si `matchedCount === 0` → 409 `CAMPANA_ESTADO_INVALIDO` "El envío cambió; vuelve a cargarlo" (`:789`). Si al reactivar choca un índice único (E11000) → `errorDeDuplicado`: 409 `CAMPANA_BUZON_OCUPADO` / `CAMPANA_ENVIO_ACTIVO` / `CAMPANA_OBLIGATORIO_ACTIVO` (con `envioActivoId`/`envioActivoCampana` cuando aplica) (`:784-787`). Si `reenviar`, despierta al worker (`:789`).

### Ejemplo de request
```json
{
  "usuarioIds": ["65f0…", "65f1…"],
  "decision": "reenviar"
}
```
[EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]

### Ejemplo de response — éxito
- Código: **200**
- `msg` es `"Se reenvían <n> correos inciertos"` o `"Se dan por enviados <n> correos inciertos"` (`admin/controllers/campanas.js:793`) y `data` es el **detalle completo** con la misma forma que `GET /:campana/envios/:id` (`armarDetalle`, `:791-795,692-719`). [EJEMPLO CONSTRUIDO A PARTIR DEL ESQUEMA — NO VERIFICADO EN EJECUCIÓN]:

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
        { "buzon": "info", "hora": { "usados": 1, "max": 20 }, "dia": { "usados": 1, "max": 60 }, "envioActivoId": "6931abc…", "envioActivoCampana": "mensaje_libre", "bloqueadoHasta": null }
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
      },
      {
        "usuarioId": "65f1…",
        "url": "url-ana",
        "campos": { "push": true },
        "buzon": "info",
        "correo": "incierto",
        "decisionIncierto": null,
        "estado": "incierto",
        "push": false,
        "error": null,
        "enviadoAt": null
      }
    ]
  }
}
```

Nota: en el paso a `pendiente` por `reenviar`, `correo` del destinatario queda ausente (`null` en la proyección) y `error` se limpia; el `avisoApp` no se borra para que el reintento no repita el in-app. En `dar_por_enviado`, `correo` pasa a `'enviado'`, `estado` a `'enviado'` y los totales de inciertos/enviados/correosEnviados se ajustan.

### Códigos de error posibles
| Status | code | title | detail | Dónde |
|---|---|---|---|---|
| 404 | `NOT_FOUND` | Resource Not Found | "La campaña «<campana>» no existe" / "El envío no existe" | `admin/controllers/campanas.js:227,242,244` |
| 403 | `FORBIDDEN` | Forbidden | "Resolver un aviso obligatorio requiere el permiso campanas:correo_obligatorio" | `admin/controllers/campanas.js:254,730` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "Un envío de prueba no se resuelve: manda otra prueba" | `admin/controllers/campanas.js:731` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "<k> de los destinatarios no están en estado incierto" (extras `{ usuarioIds }` con los no inciertos; no aplica nada) | `admin/controllers/campanas.js:736-738` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "Un envío cancelado no se reactiva: da por enviados los inciertos o crea otro envío" (`reenviar` sobre terminado que no es `completado`/`fallido`) | `admin/controllers/campanas.js:743-745` |
| 409 | `CAMPANA_ESTADO_INVALIDO` | Conflict | "El envío cambió; vuelve a cargarlo" (el update condicionado no matcheó) | `admin/controllers/campanas.js:788` |
| 409 | `CAMPANA_FUERA_DE_FECHA` | Conflict | motivo literal de la acción (al reactivar un envío terminado, la acción ya no está permitida) | `admin/controllers/campanas.js:260` vía `:748` |
| 409 | `CAMPANA_BUZON_OCUPADO` | Conflict | "Ya hay un envío por correo activo en ese buzón" (al reactivar; extras `envioActivoId`, `envioActivoCampana`) | `admin/controllers/campanas.js:784-787,159-162` |
| 409 | `CAMPANA_ENVIO_ACTIVO` | Conflict | "Ya hay un envío en curso de esta acción" (al reactivar; E11000 de `envio_activo_unico`) | `admin/controllers/campanas.js:784-787,163` |
| 409 | `CAMPANA_OBLIGATORIO_ACTIVO` | Conflict | "Ya hay un aviso obligatorio en curso" (al reactivar un obligatorio con otro activo; extras `envioActivoId`, `envioActivoCampana`) | `admin/controllers/campanas.js:784-787,150-158` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "El ID del envío no es válido" | `admin/routes/campanas.js:45` |
| 422 | `VALIDATION_FAILED` | Validation Failed | "La solicitud contiene errores de validación" (`usuarioIds` vacío / >200 / no array / elemento no MongoId; `decision` fuera del enum) | `admin/routes/campanas.js:153-156` vía `validarCampos` (`middlewares/validar-campos.js:28`) |
| 401 / 403 / 429 | tabla común | — | — | `verificar-sesion.js`; `verificar-permiso.js:26`; `rate-limiter.js:177-181` |

### Notas para el Frontend
- `usuarioIds` son los `usuarioId` de los destinatarios en estado `incierto` que muestra `GET /envios/:id`; máximo 200 por llamada. Si llega 409 `CAMPANA_ESTADO_INVALIDO` con `usuarioIds`, recargar el detalle: algunos ya no están en `incierto` y hay que decidir solo los restantes.
- La respuesta `200` ya es el detalle completo actualizado: sirve para refrescar la vista sin otra petición.
- `reenviar` consume cuota de correo (puede fallar la reactivación con 409 `CAMPANA_BUZON_OCUPADO`/`CAMPANA_ENVIO_ACTIVO`/`CAMPANA_OBLIGATORIO_ACTIVO` si otro envío ocupa la acción o el buzón) y **puede duplicar el correo** al usuario; el aviso in-app no se repite. Si el envío estaba terminado, vuelve a `pendiente` y el worker lo procesa (reanudar polling); si seguía activo, se despierta igualmente al worker.
- `dar_por_enviado` no manda nada y funciona en cualquier estado (también `cancelado`): cierra los inciertos como `enviado` sumando `totales.enviados`/`correosEnviados`.
- En un envío obligatorio exige `campanas:correo_obligatorio` además de `campanas:enviar` (403 si falta; nada cambia).
- El `detail` de los 409 y el `message` de los 422 de este módulo no son contrato: decidir por `code` y `errors[].code`/`field`.

---

## Matriz resumen

| # | Método | Ruta | Permiso | Limiter | Status éxito |
|---|---|---|---|---|---|
| 1 | GET | `/api/v1/admin/campanas` | `campanas:leer` | lectura 300/15 min | 200 |
| 2 | GET | `/api/v1/admin/campanas/:campana/estado` | `campanas:leer` | lectura | 200 |
| 3 | GET | `/api/v1/admin/campanas/:campana/vista-previa` | `campanas:leer` | lectura | 200 |
| 4 | POST | `/api/v1/admin/campanas/:campana/vista-previa` | `campanas:leer` | lectura (no escribe nada) | 200 |
| 5 | POST | `/api/v1/admin/campanas/:campana/prueba` | `campanas:enviar` (+ `campanas:correo_obligatorio` si la acción es obligatoria) | escritura 30/15 min | 201 |
| 6 | POST | `/api/v1/admin/campanas/:campana/envios` | **según `DefinicionAccion.permiso`** (`campanas:enviar` \| `campanas:otorgar` \| `campanas:correo_obligatorio`; `campanas:enviar` si la acción no existe) | escritura | **202** |
| 7 | GET | `/api/v1/admin/campanas/:campana/envios` | `campanas:leer` | lectura | 200 |
| 8 | GET | `/api/v1/admin/campanas/:campana/envios/:id` | `campanas:leer` | lectura | 200 |
| 9 | POST | `/api/v1/admin/campanas/:campana/envios/:id/cancelar` | `campanas:enviar` | escritura | 200 |
| 10 | POST | `/api/v1/admin/campanas/:campana/envios/:id/reintentar-fallidos` | `campanas:enviar` (+ `campanas:correo_obligatorio` si el envío es obligatorio) | escritura | 202 |
| 11 | POST | `/api/v1/admin/campanas/:campana/envios/:id/inciertos` | `campanas:enviar` (+ `campanas:correo_obligatorio` si el envío es obligatorio) | escritura | 200 |
