# Changelog

Todos los cambios notables de este proyecto se documentarán en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

> **Nota sobre el versionado:** este repositorio **no cuenta con etiquetas de Git (`git tags`) ni versiones publicadas**, por lo que este archivo **no inventa números de versión**. Las secciones se organizan por **rangos de fechas** derivados directamente del historial de commits (de la más reciente a la más antigua), agrupando los grandes ciclos de trabajo del proyecto. La sección `[No publicado]` corresponde al ciclo de trabajo en curso (agosto de 2026). Al momento de generar este archivo el árbol de trabajo estaba limpio y la rama `desarrollo` estaba sincronizada con `origin/desarrollo`, por lo que **no hay cambios sin confirmar** que documentar.

---

## 2026-12-18 · Beneficios de los Usuarios Fundadores (Fase 8) — sin desplegar

Plan `reports/plans/2026-12-18-plan-beneficios-fundadores.md`. Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-APP-BENEFICIOS-FUNDADORES.md`. Usa `GET /api/usuarios/fundadores/grupo` (backend `715c5b5`, `91a120b` y `cbf266e`). Se despliega después del backend. Probado en Chrome a 360, 390, 768 y 1280 px con la API simulada; falta probarlo con una cuenta fundadora real y en un iPhone.

### Añadido

- **Botón «Beneficios»** junto a «Editar perfil», solo en el perfil propio y con la insignia. Abre un modal con los beneficios: «Unirme al grupo» de la Comunidad de Usuarios Fundadores, probar primero las funciones nuevas y aparecer en el Instagram de TlaxApp. Los textos no nombran la plataforma del grupo, por si cambia. El enlace se pide al abrir el modal, una sola vez por visita al perfil, y solo vive en memoria. Si el grupo aún no está configurado, o la petición falla, se muestra «Muy pronto» en lugar del botón.
- **«Ver mis beneficios»** en el modal «¿Qué es un Usuario Fundador?» para quien tiene la insignia: abre el mismo modal de beneficios.
- **Funciones en prueba para fundadores:** `SoloFundadores`, `useEsFundador` y `EtiquetaSoloFundadores` (sin uso hasta que exista una función). `403 INSIGNIA_REQUIRED` en `apiClient.ts` (`esInsigniaRequerida`, `MENSAJE_SOLO_FUNDADORES`): no cierra la sesión y `getUserMessage` muestra «Esta función está disponible por ahora solo para Usuarios Fundadores».

---

## 2026-12-17 · Feed «Siguiendo» y volver al mismo punto del feed

Fase 2 del plan `reports/plans/2026-12-10-plan-feed-siguiendo.md`. Usa `GET /api/posteos?siguiendo=true` (backend `a683e78`). Desplegado a producción hasta `0808713` el 2026-12-17, después del backend. Probado en Chrome a 360, 390, 768 y 1280 px con la API simulada y en un iPhone con la PWA instalada, donde el gesto de deslizar desde el borde vuelve del detalle al feed.

### Añadido

- **Pestañas «Todos / Siguiendo» en `/inicio`** (`3ecc727`). «Siguiendo» muestra solo las publicaciones de las cuentas que sigues y se abre con `?vista=siguiendo`. «Todos» sigue siendo la vista por defecto.
- **Estado vacío de «Siguiendo»** (`3ecc727`): distingue «Aún no sigues a nadie» de «Todavía no hay publicaciones» y muestra sugerencias de a quién seguir. Tras seguir a alguien desde ahí, «Ver sus publicaciones» recarga el feed.
- **Volver al mismo punto del feed:** al regresar de una publicación con «Atrás», o al cambiar de pestaña, el feed aparece donde te quedaste, sin volver a cargarse. Se guarda en la memoria de la pestaña, hasta 100 publicaciones y 10 minutos. Los «Me gusta», comentarios, favoritos, ediciones y eliminaciones hechos mientras tanto se ven al volver.

---

## 2026-12-17 · Reporte «No es una imagen de Tlaxcala» y nota de moderación

Parte de la app de un cambio en tres repositorios (backend `36e0d45` y `574050f`, panel y app). Spec: `SPECS/SPECS-FRONTEND-APP-NO-TLAXCALA-NOTA-RESOLUCION.md`. Desplegado a producción hasta `6561ee1` el 2026-12-17, después del backend y su migración de prioridades, y probado de punta a punta.

### Añadido

- **Motivo de reporte «No es una imagen de Tlaxcala»** (`no_es_tlaxcala`, prioridad 7), sin descripción obligatoria. «Otro» sigue al final y pasa a prioridad 8 (`1f46f6e`).
- **Anclas en los Términos y condiciones** que enlaza el correo de eliminación por moderación: `contenido-del-usuario`, `apelaciones`, `enfoque-de-contenido`, `conducta-del-usuario`, `monitoreo-y-moderacion` y `medidas-de-cumplimiento`. Son contrato con el backend: no renombrarlas (`1f46f6e`).

### Cambiado

- **Aviso de publicación eliminada por moderación:** la nota que escribe el equipo de moderación se muestra en un párrafo aparte. En «Otro», la nota es el motivo y ya no aparece la etiqueta «Otro» (`1f46f6e`).

### Corregido

- **Notificaciones:** marcar como leída una notificación que ya se había eliminado en otro dispositivo mostraba un error. Ahora simplemente desaparece de la lista (`592f2c6`).

### Documentación

- `docs/api/reportes.md`, `docs/api/admin-moderacion.md` y `SPECS/SPECS-BACKEND-REPORTES.md`: 8 categorías, `nota` al resolver y formas del mensaje al autor. Se tomaron del código del backend, porque sus documentos aún no lo recogen.
- Contrato API del 2026-12-17 con nota de corrección: A3 era un falso positivo y B7 quedó corregido.

---

## 2026-12-16 · Interfaz unificada en toda la app

Inicio, publicaciones, comentarios, notificaciones, favoritos y configuración siguen ahora el mismo estándar visual y se adaptan mejor al móvil. Desplegado a producción hasta `d6b1b82` y probado en un iPhone. Plan: `reports/plans/2026-12-16-plan-mejoras-interfaz-tlaxapp.md`.

### Añadido

- **Confirmación antes de eliminar un comentario** (`32996e2`). Antes se borraba al instante.
- **Confirmación al salir de «Editar publicación»** con cambios sin guardar (`478f3a4`).
- **Cerrar con la X, el fondo o `Escape`** en el menú de una publicación y la lista de «Me gusta» (`9d062f5`), los comentarios (`f2262d7`), y crear y editar publicación (`478f3a4`).
- **Copiar el enlace** de una publicación cuando el navegador no tiene menú para compartir (`9d062f5`).
- **Edad mínima de 18 años** al indicar la fecha de nacimiento en «Editar perfil» (`e87219f`).

### Cambiado

- **Publicaciones del inicio y foto abierta:** nombre del autor arriba y `@url` abajo (`edbbc33`, `9d062f5`).
- **Marco de las pantallas:** encabezados y fondos llegan al borde, y el menú «Más opciones» solo contiene Favoritos (`f56e959`).
- **Configuración:** mismo encabezado con «Volver» y mismas tarjetas en sus 8 pantallas (`1c9ffbc`). Los campos de contraseña son iguales en todas (`162aff6`).
- **Editar perfil:** solo se marcan los campos con error, y «Guardar cambios» se activa cuando hay cambios (`e87219f`).
- **Notificaciones:** filtro activo en beige, y las no leídas con fondo beige suave y un punto café (`6720e60`).
- **Emojis:** con menos de 8 recientes se abre en «Frecuentes», y el botón que los abre también los cierra (`f2262d7`).
- **Crear, editar y reportar:** título y botones fijos al desplazarse, iconos en lugar de emojis, y «Publicar» atenuado mientras falta la foto (`478f3a4`).
- **Textos públicos:** el acceso anticipado ya cerró y TlaxApp abrirá pronto al público (`9c79635`).
- **Política de Privacidad:** exige 18 años, igual que los Términos. Antes admitía a menores con consentimiento de sus padres o tutores (`5a4a519`).

### Corregido

- **Ubicación de otra publicación:** las coordenadas detectadas al crear una publicación se enviaban también con la siguiente, aunque no se eligiera ubicación (`478f3a4`).
- **Vista previa en WhatsApp:** la imagen de una publicación subida en PNG era demasiado pesada. Ahora siempre se envía en JPG (`11342c8`). Los enlaces compartidos antes pueden seguir mostrando la imagen anterior, guardada por WhatsApp.
- **Errores que no se veían:** si fallaba la carga de notificaciones (`6720e60`), comentarios (`f2262d7`) o favoritos (`8a070f6`), parecía que no había nada. Ahora se muestra el error con «Reintentar».
- **Notificaciones:** si fallaba eliminar una, la app decía que se había eliminado (`6720e60`).
- **Favoritos:** si fallaba quitar uno, la foto desaparecía igual y no había aviso. Tampoco lo había al guardar (`1fc1624`).
- **Perfil bloqueado:** tras reportar una foto desde un perfil, la página no se podía desplazar (`9d062f5`).
- **Guardado doble** al editar una publicación (`478f3a4`).
- **Azul en el menú:** al presionar «Favoritos» se veía el color de Bootstrap. Ahora es beige (`d6b1b82`).
- **Emojis cortados u ocultos** al comentar en el detalle y en la foto abierta (`f2262d7`).
- **Eliminar cuenta** llevaba al final a una página que no existe (`162aff6`).
- **Menú inferior en móvil:** tapaba el final de las pantallas de configuración (`1c9ffbc`).

### Interno

- **Skill `verificar-pantalla`** (`9f6fe54`): prueba las pantallas en Chrome a varios anchos con la API simulada. `AGENTS.md` la exige antes de cada commit con cambios visuales.

## 2026-12-15 · Perfil de usuario renovado

Mejoras visuales, de uso y correcciones en el perfil, desplegadas a producción: `4d178ca`, `735bcc5`, `4717d55` y `225ed3b`. Plan: `reports/plans/2026-12-15-plan-mejoras-perfil-usuario.md`.

### Añadido

- **Botón «Editar perfil»** e icono de cámara sobre la foto en el perfil propio (`735bcc5`).
- **Indicador al abrir una foto** de la cuadrícula: la miniatura tocada muestra que está cargando (`4d178ca`).
- **Cerrar con la X, el fondo o `Escape`** en Seguidores, Siguiendo (`4717d55`) y cambiar foto (`225ed3b`).
- **Uso con teclado:** las fotos de la cuadrícula (`4d178ca`), la foto de perfil propia y los contadores de Seguidores y Siguiendo (`735bcc5`) son botones.

### Cambiado

- **Cuadrícula de 3 columnas** en todos los tamaños, sin bordes de tarjeta y con fotos a mayor resolución (`4d178ca`). `gridLoader` pasa de 400 a 600 px, lo que también afecta a Favoritos.
- **Encabezado del perfil:** el nombre completo es el título, con `@url` debajo (`7005a10`). En móvil va centrado, y el municipio solo aparece si existe (`735bcc5`).
- **Insignia de Fundador en el perfil:** se ve solo el sello junto al nombre. En PC, la palabra «Fundador» se despliega al pasar el cursor; al tocar el sello se abre la explicación (`735bcc5`).
- **«Dejar de seguir» ya no es rojo** en el perfil (`735bcc5`), en «Nuevos usuarios» ni en las listas de seguidores (`4717d55`).
- **Listas de Seguidores y Siguiendo** adaptadas a pantallas de 360 px, con el nombre arriba y `@url` abajo (`4717d55`).
- **Cambiar foto:** botones del estándar, y el selector solo ofrece JPG, PNG y WebP (`225ed3b`).

### Corregido

- **Fotos pixeladas** en la cuadrícula (`4d178ca`).
- **Marco gris en PC:** el contenido se salía del borde al desplazarse (`4d178ca`).
- **Contador de publicaciones:** al eliminar o reportar una con páginas sin cargar, podía saltar, por ejemplo, de 40 a 11 (`4d178ca`).
- **Error al cargar seguidores sin aviso:** la lista parecía vacía. Ahora muestra el error y «Reintentar» (`4717d55`).
- **«Nuevos usuarios»** recargaba toda la página al abrir un perfil (`4717d55`).
- **Cambiar foto:** elegir un archivo no válido impedía guardar la foto elegida antes (`225ed3b`).

## 2026-12-10 · «Seguir» a la vista y «A quién seguir»

Facilita descubrir cuentas, paso previo al feed «Siguiendo» (`ca3f604`). Desplegada después del backend (`acaa7ae`) y probada en un iPhone el 2026-12-17. Plan: `reports/plans/2026-12-10-plan-feed-siguiendo.md`.

### Añadido

- **Botón «Seguir» en cada publicación** del feed y del detalle, si aún no sigues al autor. Antes solo estaba en el menú de opciones.
- **Bloque «A quién seguir»** en `/inicio`, después del tercer posteo y en todos los tamaños de pantalla.

### Corregido

- **Error al seguir sin aviso:** si el cambio no se guardaba, la app no decía nada. Ahora muestra un mensaje.
- **Cambio de cuenta sin recargar:** la cuenta nueva veía como seguidas a las personas que siguió la anterior.

## 2026-12-09 · Estándar de diseño y colores en iPhone

Desplegado a producción en siete partes: `e940a81`, los botones de acceso (`db578b5`), los ajustes para iPhone (`90b77e6`), los azules restantes (`c55a3d5`), la limpieza interna (`2479364`), las pantallas de cuentas (`5e7f72f`, con `ad1d9bf`) y, el 2026-12-10, contacto y las páginas legales (`33ce61d`). Quedan decisiones menores de diseño; plan: `reports/plans/2026-12-09-plan-migracion-estandar-diseno.md`.

### Añadido

- **Variables de diseño `--tlx-*`** en `globals.css` (`d3b96a5`): colores, fuentes, tamaños de letra y radios.
- **Clase `btn-tlx`** para el botón de acción principal (`3f80749`), `border-tlx` para la opción seleccionada y `alert-tlx` para recuadros informativos (`c55a3d5`).
- **Skill `estandar-diseno`** (`d3b96a5`) para los agentes de IA, con reglas de estilo y de compatibilidad con iPhone y iPad. `AGENTS.md` obliga a cargarla antes de tocar la interfaz.

### Cambiado

- **Open Sans en toda la app:** antes, parte de los textos usaba la letra del sistema.
- **Botones principales en beige con texto café** (`3f80749`): sustituyen a los azules de Bootstrap y al texto blanco sobre beige, que se leía mal.
- «Cambiar contraseña» y «Enviar solicitud» tienen ahora el mismo aspecto (`e940a81`).
- **Botones de acceso** (`db578b5`): iniciar sesión, registrarse, recuperar y restablecer contraseña, y la página no encontrada usan el botón principal beige. Antes tenían letra beige sobre blanco, que se leía mal.
- «Cambiar foto» y el «Iniciar sesión» de las publicaciones vistas sin sesión conservan el borde beige, ahora con letra café (`db578b5`).
- **Sin azul en la interfaz** (`c55a3d5`): los enlaces pasan a café, y el resplandor de los campos, la visibilidad elegida al publicar, los indicadores de carga y el recuadro «Tip» de contacto, a beige.
- «Seguir», «Galería», «Emoji», «Cargar más» en favoritos y los iconos de enviar y emoji de los comentarios pasan de beige a café (`c55a3d5`). El menú principal sigue en beige por marca.
- **Iconos en lugar de caracteres** (`2479364`): la «X» de la vista previa al publicar y de los avisos flotantes, y la flecha de las preguntas frecuentes.
- Los enlaces de la pantalla de verificación de cuenta fallida pasan de beige a café (`2479364`).
- **Limpieza interna** (`2479364`): se eliminan los estilos sin uso y los colores repetidos pasan a variables `--tlx-*`, sin cambio visual.
- **Pantallas de cuentas** (`5e7f72f`): mismos colores y tamaños en iniciar sesión, crear cuenta, verificación y recuperar contraseña. Los títulos miden igual en todas, los enlaces van en café y los emojis pasan a iconos.
- La flecha de «Volver» es un icono en las pantallas de cuentas, las legales, contacto y «¿Qué es TlaxApp?» (`5e7f72f`).
- **Contacto y páginas legales** (`33ce61d`): contacto, privacidad, términos, preguntas frecuentes y «¿Qué es TlaxApp?» usan los colores y tamaños del estándar, con el texto a 16 px. Los emojis de los avisos de contacto y privacidad, y el del inicio sin publicaciones, pasan a iconos.
- **League Gothic retirada** (`ad1d9bf`): ningún texto la usaba y la app la seguía cargando.

### Corregido

- **Opciones en azul en iPhone** (`d3b96a5`): en el menú de una publicación, «Añadir a favoritos», «Cerrar» y otras opciones salían de un color distinto al resto.
- **Bootstrap se cargaba dos veces** (`e940a81`) en el login y en las pantallas con sesión, y anulaba estilos propios de la app.
- **Ajustes para iPhone** (`90b77e6`): campos de comentario a 16 px para que Safari no acerque la pantalla; el menú inferior ya no tapa el final de configuración, editar perfil y preguntas frecuentes; la ventana de editar publicación descuenta la barra de Safari.
- **Letra de los campos en iPad** (`5e7f72f`): los de crear cuenta bajaban de 16 px en horizontal, lo que puede provocar el zoom de Safari.
- **Subtítulos de términos y condiciones** (`33ce61d`): algunos se veían más grandes que el título de su sección.

## 2026-12-04 · Usuarios Fundadores: progreso e insignia

Campaña para reconocer a quienes publiquen 3 fotos o más hasta el 13 de diciembre de 2026. Desplegado a producción en dos partes: progreso y navegación de avisos el 2026-12-01 (`bfab70b`, con el backend `1ed4466`) e insignia el 2026-12-04 (`7fcf517`, con el backend `5647e37`). **Pendiente:** verificar la insignia en producción después del otorgamiento del 14 de diciembre; antes nadie la tiene. Plan: `reports/plans/2026-11-30-plan-usuarios-fundadores-backend.md`.

### Añadido

- **Tarjeta de progreso** en el perfil propio (`da59264`) y en `/inicio` (`c2e0ad4`): fotos publicadas, cuántas faltan, fecha de cierre en hora de Tlaxcala y botón «Publicar una foto». Se actualiza al crear o eliminar un posteo.
- **Modal «¿Qué es un Usuario Fundador?»** (`e1ccb27`): cómo se obtiene la insignia, cuándo se entrega y sus beneficios.
- **Insignia de Usuario Fundador** (`89d15c2`) junto al nombre en el perfil, el feed, el detalle del posteo y el modal de imagen. Al tocarla se abre el modal explicativo; también la ven los visitantes sin sesión.
- `refrescarUsuario()` en `AuthContext`, helpers en `src/lib/fundadores.ts` y tipos `ProgresoFundador` e `Insignia`.

### Cambiado

- **Notificaciones con `enlace`** (`c2e0ad4`): si el aviso trae una ruta interna, el clic la abre, con prioridad sobre la navegación por tipo. Aplica a los avisos de la campaña, la bienvenida y el inicio de sesión nuevo. Verificado en producción el 2026-12-03 con el aviso de arranque.

## 2026-11-27 · Enlaces de Google Maps y comentarios en orden cronológico

Implementado (`6d604df`, `c1f1e5c`) en la rama `Feat-agregar-links-google-maps-posteo-comentarios`. Requiere el backend `d14a611` (enlaces) y `25899bf` (orden y cursor). **Pendiente de probar en la app y de desplegar.** Plan: `reports/plans/2026-11-27-plan-comentarios-orden-cursor.md`.

### Añadido

- **Enlaces de Google Maps** en posteos y comentarios: se muestran como «📍 Ver en Google Maps» y abren el mapa en otra pestaña. Cualquier otra URL se rechaza al publicar con el mensaje «Solo se permiten enlaces de Google Maps».
- **Leyenda** bajo la descripción al crear y editar un posteo, que sugiere agregar el enlace de Google Maps de un negocio o lugar.

### Cambiado

- **Comentarios en orden cronológico:** el más antiguo arriba y el más reciente abajo, para que una respuesta aparezca después de la pregunta. El comentario nuevo se agrega al final y la lista baja hasta él.
- El texto de comentarios y de edición de posteos ya no se bloquea por contener «http» o «www» en cualquier parte: solo se rechazan las URLs que no son de Google Maps.
- Al **crear** un posteo, que antes aceptaba cualquier URL, ahora también se rechazan las que no son de Google Maps.

### Corregido

- **«Cargar más» duplicaba comentarios** cuando alguien comentaba mientras otro leía: ahora pagina por cursor.

## 2026-11-25 · Notificaciones: avisos de sistema y publicaciones nuevas (Fase 6)

Implementado (`ce83790`), probado en local junto con el backend de la Fase 6 y **desplegado con el backend el 2026-11-25; probado en producción: funciona correctamente.** Plan: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

### Añadido

- **Avisos de sistema** en `/notificaciones`, sin nombre de emisor y con icono propio: resultado de tus reportes (`reporte_resuelto`, `reporte_descartado`), avisos de seguridad de la cuenta (`seguridad`: cambio de contraseña e inicio de sesión desde un navegador nuevo) y bienvenida (`sistema`).
- **Publicaciones de quienes sigues** (`nueva_publicacion`): se muestran con el nombre del autor y el clic abre el posteo.
- **Interruptores nuevos** en la tarjeta «Qué te avisamos» de `/configuracion/notificaciones`: «Publicaciones de quienes sigues» (solo Push, desactivado por defecto) y «Avisos de TlaxApp» (Push y Correo).

### Cambiado

- El clic en el aviso de inicio de sesión nuevo abre `/configuracion/sesiones`. Los avisos de reporte, contraseña y bienvenida no navegan; los de reporte nunca abren la publicación reportada.
- El texto de la tarjeta de preferencias aclara que los avisos de seguridad, de moderación y el resultado de tus reportes siempre se envían.

## 2026-11-24 · Notificaciones: baja del push al cerrar sesión

Desplegado junto con el backend (`904f67c`) y probado en producción el 2026-11-24: funciona correctamente (`74c1051`). Plan: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

### Corregido

- **El push seguía llegando tras cerrar sesión o cambiar de cuenta.** Al cerrar sesión, el navegador da de baja su suscripción push antes del logout, y el backend deja cada dispositivo en una sola cuenta. Un dispositivo ya no recibe los avisos de la cuenta que salió. Al volver a entrar hay que reactivar las notificaciones en `/configuracion/notificaciones`.

## 2026-11-24 · Notificaciones: likes agrupados (Fase 3)

Desplegado junto con el backend de la Fase 3 y probado en producción el 2026-11-24: funciona correctamente (`8f87b00`). Plan: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

### Añadido

- **Notificaciones de «me gusta»** en `/notificaciones`: una por posteo, con el avatar de la última persona y un corazón. El texto llega redactado del backend («y N−1 más dieron me gusta a tu publicación»). Tipo `Notificacion.contador`.
- **Chip «Me gusta»** en el filtro por tipo (`?tipo=like`).
- **Interruptor «Me gusta en tus publicaciones»** en la tarjeta «Qué te avisamos» de `/configuracion/notificaciones`. Solo hay Push: los likes nunca envían correo.

### Corregido

- El clic en una notificación `like` abre el posteo. Sin este cambio, habría abierto el perfil de la última persona que dio like.

## 2026-11-23 · Notificaciones: preferencias por tipo y canal (Fase 4)

Desplegado junto con el backend de la Fase 4 y probado en producción el 2026-11-23: las preferencias y las pantallas de configuración funcionan como se espera. Plan: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

### Añadido

- **Tarjeta «Qué te avisamos»** en `/configuracion/notificaciones` (`e221723`): interruptores Push y Correo para nuevos seguidores y comentarios, sobre `GET`/`PUT /api/notificaciones/preferencias`. El cambio se guarda al instante, se revierte si falla, y un texto aclara que los avisos de moderación siempre se envían.
- Hook `usePreferenciasNotificaciones`, tipos `PreferenciasNotificaciones` / `CanalNotificacion` y operaciones `cargar_preferencias` / `guardar_preferencias`.

### Corregido

- **Pantallas de configuración** (`a508e66`): notificaciones, sesiones activas, cambiar contraseña, eliminar cuenta y ayuda usaban `vh-100`, y el contenido que pasaba del alto de la ventana se salía del fondo y del borde de la columna central. Ahora usan `min-vh-100`.
- **Título fijo** en `/configuracion/notificaciones` (`a508e66`): queda pegado bajo el encabezado superior al hacer scroll.

## 2026-11-20 · Notificaciones: acciones masivas y filtro por tipo (Fase 5)

Requiere el backend de la Fase 5 desplegado (los endpoints nuevos dan `404` antes). Plan: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

### Añadido

- **Marcar todas como leídas** (`PATCH /api/notificaciones/marcar-todas-leidas`) y **Eliminar todas** (`DELETE /api/notificaciones`, con confirmación inline) en `/notificaciones`. Ambas ponen `totalNoLeidas` en 0 y actúan sobre todas, no solo sobre el filtro activo.
- **Filtro por tipo** (`GET /api/notificaciones?tipo=`): Todas, Seguidores, Comentarios y Moderación. Cambiarlo reinicia la paginación; «Ver más» conserva el filtro y se descartan respuestas obsoletas. `like` y `nueva_publicacion` se añadirán al renderizarse (Fases 3 y 6).
- Tipo `TipoNotificacion` y operaciones `marcar_todas_leidas` / `eliminar_todas_notificaciones`.

### Cambiado

- **Eliminar una notificación:** un `404` (ya eliminada, ahora soft delete) se trata como éxito y no muestra error.

## 2026-11-20 · Notificaciones: estado y lista de dispositivos (Fase 7)

Cierra la tarea opcional de la Fase 7 del backend. Plan: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

### Añadido

- **Reconciliación con `GET /api/notificaciones/estado`** (`usePushNotifications`): se calcula `SHA-256(endpoint)` (`hashEndpoint`, `src/lib/dispositivos.ts`) y se compara con `dispositivos[].endpointHash`. Si el navegador tiene suscripción y el backend no, se repite `POST /subscribe`. Si `/estado` falla, se conserva el `POST` a ciegas de antes.
- **Lista «Dispositivos con notificaciones»** en `/configuracion/notificaciones` con «Este dispositivo» y botón **Desactivar** (con confirmación) para los demás, vía `DELETE /api/notificaciones/dispositivos/:id` (`404` = ya cerrado, no es error).
- Tipo `DispositivoPush`, operaciones `cargar_dispositivos` / `cerrar_dispositivo` en `apiClient.ts` y `describirUserAgent` para nombres legibles.
- `/estado` se pide solo al abrir la pantalla y tras activar, desactivar o cerrar un dispositivo (sin polling).

## 2026-11-20 · PWA en iOS: pantallas de arranque e iconos

Seguimiento de la prueba en iPhone de la activación de notificaciones (todo el flujo funciona). Plan: `reports/plans/2026-11-18-plan-notificaciones-backend.md`.

### Añadido

- **Pantallas de arranque de iOS** (`934df31`): 22 imágenes en `public/assets/splash/` (logo beige sobre blanco, solo vertical), declaradas con `appleWebApp.startupImage` desde `src/lib/pwa.ts`. iOS ignora el manifest en el arranque y antes mostraba solo blanco.
- **Iconos del manifest** 192, 512 y maskable (`public/assets/pwa/`) para que Android ofrezca instalar la app con su pantalla de arranque.

### Cambiado

- **Icono de pantalla de inicio de iOS:** `apple-touch-icon` de 180×180 con fondo blanco opaco; el PNG transparente anterior se veía sobre fondo negro.

## 2026-11-19 · Notificaciones: service worker, comentarios y activación en iOS

Plan de seguimiento: `reports/plans/2026-11-18-plan-notificaciones-backend.md`. Contrapartida frontend de las Fases 1, 2 y 7 del rediseño de notificaciones del backend.

### Añadido

- **Web app manifest** (`src/app/manifest.ts`, `af4a5c6`): `display: standalone`, necesario para que la PWA instalada en iOS (16.4+) pueda recibir push. `layout.tsx` añade el icono de Apple y `appleWebApp`.

### Cambiado

- **Activación de notificaciones push** (`usePushNotifications`, `ConfiguracionNotificaciones`, `af4a5c6`):
  - Nuevos estados `no_soportado`, `instalar_pwa`, `permiso_pendiente`, `bloqueado` y `activo`, con instrucciones para instalar la PWA y para desbloquear el permiso.
  - El SW y la clave VAPID se precargan; `requestPermission` es la primera operación asíncrona del click (requisito de iOS).
  - Si `POST /subscribe` falla, se deshace la suscripción local. Al abrir la pantalla se repite `subscribe` (idempotente) para restaurar el registro.
  - La confirmación usa `registration.showNotification` en lugar de `new Notification()`, que lanzaba `Illegal constructor` en móviles y dejaba al usuario suscrito con un error. Los toasts reflejan el resultado real.

- **Service worker** (`public/sw.js`, `2ab094b`): adopta el payload estándar (`tag` con `renotify`, `badge`, `data.tipo`). Muestra la notificación aunque el payload sea inválido o vacío (requisito de iOS), solo abre `url` del mismo origen y reutiliza la ventana abierta al hacer click.
- **`/notificaciones`** (`5da0349`): una notificación de tipo `comentario` abre el posteo comentado (`/posteo/<referencia._id>`). Si el posteo ya no existe, solo se marca como leída. `Notificacion.referencia` tipa `_id`.

## 2026-11-18 · Polling y manejo de 429 (topes por IP del backend)

Plan: `reports/plans/2026-11-18-plan-polling-y-429-rate-limiting.md`. Contrapartida frontend de los topes por IP (NAT/CGNAT) del backend.

### Cambiado

- **Notificaciones:** el polling se pausa con la pestaña oculta y hace un fetch al volver (`NotificacionesContext`). Antes corría siempre.
- **Nuevos usuarios:** polling de 60 s a 3 min (`NuevosUsuariosContext`).
- **Ambos contextos respetan el 429:** tras un `429` no vuelven a consultar hasta la espera indicada por `Retry-After` o `RateLimit-Reset` (acotada a 15 min; 30 s si el header no viene). El intervalo lleva jitter de ±10 %.
- **`ApiError`** expone `retryAfterMs` (solo en `429`), leído en `handleApiResponse`. Utilidad nueva en `src/lib/polling.ts`.

## 2026-11-11 a 2026-11-17 · Rediseño de sesiones (Fase E del backend, F1–F8)

Contrapartida frontend del rediseño de sesiones del backend (`SPECS-SESIONES.md`). Se desplegó en producción en cuatro olas coordinadas con el backend; la última (F6) el 2026-11-17. Plan (archivado): `reports/archive/plans/2026-11-11-plan-frontend-rediseno-sesiones.md`. Contrato: `SPECS/SPECS-FRONTEND-SESION-Y-CONTRATOS.md` §3.

### Añadido

- **Pantalla «Cambiar contraseña»** (`/configuracion/cambiar-password`, F2, `e51cece`):
  - Campos de contraseña actual, nueva y confirmación. Llama a `PUT /api/usuarios/password`.
  - Al terminar avisa cuántas otras sesiones se cerraron.
  - Errores por `code`: `INVALID_CURRENT_PASSWORD`, `SAME_AS_CURRENT` y `PASSWORD_BLOCKED`.
- **Pantalla «Sesiones activas»** (`/configuracion/sesiones`, F6, `b1b4483`):
  - Lista de dispositivos con IP enmascarada y última actividad. La sesión actual va primero, con la insignia «Este dispositivo».
  - Permite cerrar una sesión o todas las demás (pide la contraseña actual).
  - Hook `useSesionesActivas`, tipo `SesionActiva`, `ApiErrorCode.SESIONES_BLOCKED` y `cerrarOtrasSesionesSchema`.
- **Aviso en el login tras un cierre forzado** (F8 / F5, `eb4b135`): el aviso amarillo explica si la sesión se cerró desde otro dispositivo o por cambio de contraseña (`sesion_revocada`) o si la cuenta está restringida (`cuenta_restringida`). El motivo vive en `sessionStorage` (`motivoCierreSesion`) y se muestra una sola vez.
- **Revalidación al volver a la pestaña** (F8c): `GET /api/auth/me` vía `fetchWithAuth`, como máximo una vez cada 30 s, para que una pestaña en segundo plano detecte la revocación.
- **Nuevos `ApiErrorCode`:** `INVALID_CURRENT_PASSWORD`, `ACCOUNT_RESTRICTED`, `PASSWORD_BLOCKED` (F1, `d92e3a8`), `SESSION_REVOKED` (F8) y `SESIONES_BLOCKED` (F6).

### Cambiado

- **El perfil ya no edita la contraseña** (F2): `PerfilForm` y `useEditarPerfil` dejaron de enviar `password` a `PUT /api/usuarios/update`. Esa ruta ahora responde `422 USE_PASSWORD_ENDPOINT`.
- **Eliminar cuenta pide la contraseña actual** (F3, `7452b0b`): `DELETE /api/usuarios/delete` con `{ passwordActual }`, además de la confirmación escrita `ELIMINAR`. `apiDelete` acepta body.
- **Configuración → Cuenta:** nuevas entradas «Cambiar contraseña» y «Sesiones activas».

### Corregido

- **Una contraseña actual incorrecta ya no dispara un refresh** (F1, `d92e3a8`). Antes, `INVALID_CURRENT_PASSWORD` entraba al ciclo de refresh, rotaba las cookies y gastaba `refreshLimiter`. Ahora está en `CODIGOS_401_SIN_REFRESH`.
- **Un `409` en `/api/auth/refresh` ya no se ve como «problema de conexión»** (F4, `5850264`). Ahora se trata como una carrera legítima (otra petición ya renovó): se espera y se reintenta una vez.
- **La revocación de sesión se aplica de inmediato** (F8 / F5, `eb4b135`):
  - `401 SESSION_REVOKED` y `403 ACCOUNT_RESTRICTED` cierran la sesión local sin intentar un refresh.
  - Además se llama a `POST /api/auth/logout` para borrar las cookies httpOnly, así el aviso no se repite en cada recarga.
  - Un `5xx` en `/api/auth/me` al montar (incluido el `500` del backend por fallo de BD) ya no deja al usuario sin sesión: se reintenta y se muestra el mensaje de conexión.

### Documentación

- `SPECS/SPECS-FRONTEND-SESION-Y-CONTRATOS.md`:
  - Se sincronizó con la versión E8 del backend: §3 reescrita y H22–H24 y H3 resueltos.
  - Se conservaron las notas «En la app» (F7).
- `AGENTS.md`: sección Auth actualizada con el modelo de sesiones nuevo (F7).
- Planes del ciclo, con las pruebas manuales de cada ola: `2026-11-11-plan-frontend-rediseno-sesiones.md` y `2026-11-12-plan-revocacion-inmediata-sesiones.md`. Se archivaron el 2026-11-17 en `reports/archive/plans/`, junto con el borrador reemplazado `2026-11-12-texto-specs-sesiones-revocacion-inmediata.md`.

---

## 2026-11-05 a 2026-11-10 · Rate limiting, enlaces de correo y reorganización documental

Ciclo de corrección de `429` falsos y de los flujos de enlaces de correo (verificación de cuenta y restablecer contraseña), más la reorganización de la documentación del repo. Plan (archivado): `reports/archive/plans/PLAN-FIX-RATE-LIMITING.md`.

### Corregido

- **`429 READ_BLOCKED` en el feed** (`36a4fce`):
  - `PosteoCard` usa el `totalComentarios` del backend y `useComentarios` ya no pide `/count` al montar. Eso evitaba 2 `GET /count` por tarjeta.
  - Se quitó el `setInterval` duplicado de notificaciones en `MenuPrincipal`, y el `429` del polling de notificaciones ya no muestra error.
  - `useInfinitePosts` tiene un guard con `useRef` contra el doble fetch del observer.
  - Nuevo `ApiErrorCode.FLOOD_BLOCKED` con un mensaje propio («demasiadas solicitudes desde tu red»).
- **Verificar correo y validar el token de reset ahora se hacen desde el navegador** (H5, `d6faaf8`):
  - Antes eran Server Components y el backend veía la IP del servidor de Next, así que todos los usuarios compartían el techo por IP (`flujoTokenIpLimiter`).
  - Nuevos Client Components `VerificacionCuenta` y `ValidarTokenReset`, con estados de carga, éxito, límite, inválido y error.
  - Un `429` al validar el token ya no se muestra como «enlace inválido».
  - `PasswordOlvidadaClient` aplica un cooldown de 15 min ante `RECOVERY_BLOCKED`.
  - Nuevo `ApiErrorCode.VERIFICATION_BLOCKED`.
- **Errores de red o `5xx` al validar el enlace de reset** (`7863bcd`):
  - Ya no se tratan como enlace inválido: la pantalla «No pudimos comprobar tu enlace» ofrece reintentar.
  - Con bloqueo por `429`, el botón dice «Demasiados intentos» y el motivo sobrevive a una recarga.
- **Enlace vencido frente a enlace inválido** (H6, `0b5f27c`):
  - El backend responde `401 TOKEN_EXPIRED` o `401 UNAUTHORIZED` en lugar de `500`.
  - Nuevo helper `isTokenExpired()`.
  - Pantallas «Este enlace expiró» (con opción de pedir uno nuevo) separadas de «enlace no válido». Se decide siempre por `code`.
- **Reenvíos de correo decididos por `code`** (`aeffda1`):
  - Se quitaron las ramas por `detail` que el backend ya no produce (anti-enumeración).
  - Vuelve a mostrarse el `detail` del `429` («Espera N minutos…»).
  - La red caída o un `5xx` ya no dejan el modal sin mensaje (operación `reenviar_correo`).
  - `fetchWithAuth` devuelve un `401 TOKEN_EXPIRED` sin llamar a `renovarSesion()`.

### Documentación

- **Referencia de la API:** pasó de `reports/api/` a `docs/api/`, conservando el historial (`9f51c90`).
- **`AGENTS.md`:** nueva sección «Gestión documental» (`e568d85`).
- **Ciclo de vida en `reports/`** (`8ca921b`):
  - Front matter de ciclo de vida en `reports/`.
  - Se versionó el plan de rate limiting y se archivaron las corridas viejas de `documentador`.
- **`SPECS/`** (`9595449`):
  - Los cuatro SPECS de la raíz se consolidaron en `SPECS/` como `SPECS-BACKEND-*`.
  - El plan de rate limiting quedó `completed`.

---

## [No publicado] - 2026-10-28 — Sesión: refresh entre pestañas, errores de red y contratos de error

Ciclo derivado de `SPECS/SPECS-FRONTEND-SESION-Y-CONTRATOS.md` (cambios del backend del 2026-10-27). Sin cambios de rutas ni de formas de respuesta: se corrige el consumo de la sesión y de los códigos de error.

### Corregido

- **Refresh serializado entre pestañas** (`src/context/AuthContext.tsx`): `refreshToken` se ejecuta dentro de un Web Lock (`tlaxapp:auth-refresh`). `/api/auth/refresh` rota el token, y dos pestañas enviando el mismo token disparaban el falso positivo de reuso del backend, que revoca **todas** las sesiones. Dentro del lock se reintenta primero la petición original; si ya no devuelve `401`, otra pestaña renovó la cookie y no se hace un segundo refresh. Sin Web Locks, se conserva la deduplicación en memoria.
- **Un fallo de red ya no cierra la sesión** (`src/context/AuthContext.tsx`): antes cualquier error del refresh limpiaba el usuario. Ahora solo un `401`/`403` del refresh cierra sesión; un corte de red (o un `5xx`/`429`) expone `error` en el contexto y conserva la sesión. La hidratación inicial (`GET /api/auth/me`) reintenta ante errores de red en lugar de redirigir al login.
- **Logout limpia `sessionStorage`** (`src/context/AuthContext.tsx`): se eliminan `registroToken`, `passForgetToken`, `passwordResetSuccess` y `reporteExitoso` para que otro usuario en el mismo navegador no herede estado. No se tocan `lastPasswordRequest` ni `bloqueoReenvioCorreo` (temporizadores anti-abuso).
- **Duplicados leídos de `errors[0].code`** (`src/lib/apiClient.ts` + `FormularioRegistro.tsx`): nuevo helper `isDuplicateKey(err, field)` que exige `409 CONFLICT` **y** `errors[].code === 'DUPLICATE_KEY'`. Un `CONFLICT` que no sea duplicado de correo ya no muestra "este correo ya existe"; se muestra el `detail` del backend.
- **Icono por defecto de Web Push** (`public/sw.js`): el fallback apuntaba a `/icon-192x192.png`, que no existe en `public/`. Ahora usa `/assets/icono-tlaxapp-beige.png`, así las notificaciones sin `icon` (payload sin la clave) muestran una imagen.

### Añadido

- `IAuthContext.error` / `clearError` (`src/types/types.ts` y `AuthContext.tsx`) para informar fallos transitorios de sesión sin cerrarla.

### Documentación

- `SPECS/SPECS-FRONTEND-SESION-Y-CONTRATOS.md`: §3.2 (Web Locks, errores de red), §3.4 (limpieza de `sessionStorage`), §4.1 (`INVALID_CURRENT_PASSWORD`), §5 (icono por defecto), §7 (H23 mitigado) y checklist actualizado.

## [No publicado] - 2026-10-15 · Texto de posteos y comentarios — emojis y caracteres extendidos + emoji picker

Ciclo centrado en adoptar el nuevo contrato del backend para el campo `texto` de posteos y comentarios: ahora se aceptan emojis, hashtags (`#`), menciones (`@`), comillas tipográficas, guion largo (`—`), elipsis (`…`), la `ü` y texto en otros alfabetos. El frontend elimina su regex restrictivo y deja al backend como la única fuente de validación de caracteres. Además se añade un selector de emojis propio para escritorio.

### Añadido

- Componente `EmojiPicker` (`src/app/components/EmojiPicker.tsx`) con lista curada de ~200 emojis, categorías y sección de "recientes" persistida en `localStorage`.
- Módulo de datos y helper `insertEmojiAtCursor` en `src/app/lib/emoji.ts` para insertar emojis en la posición del cursor respetando `maxLength` UTF-16.
- Botón de emoji en: `CrearPosteoModal`, `EditarPosteoModal`, `ComentariosSection`, `ComentariosModal` e `ImageModal` (mobile + desktop inputs). El picker está visible en todos los dispositivos.

### Cambiado

- `validaciones.ts`: eliminado el regex allow-list `[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ.,!?¡¿()\s-]` de `posteoBaseSchema`, `editarPosteoSchema` y `comentarioSchema`; el backend es ahora la fuente única de validación de caracteres.
- `validaciones.ts`: límite de `texto` en posteos subido de 200 a 500 caracteres UTF-16 (`MAX_TEXTO_POSTEO = 500`); comentarios se mantienen en 250 (`MAX_TEXTO_COMENTARIO = 250`).
- `CrearPosteoModal.tsx` y `EditarPosteoModal.tsx`: `maxLength` y contador actualizados a 500.
- `ComentariosSection.tsx`, `ComentariosModal.tsx` e `ImageModal.tsx`: `maxLength` de comentarios usa la constante `MAX_TEXTO_COMENTARIO`.

### Corregido

- Error de consola `Encountered two children with the same key` provocado por emojis duplicados dentro de las categorías `objetos` (🎀, 🎊, 🎉) y `simbolos` (🏳️, 🏴, 🚩) en `src/app/lib/emoji.ts`: se eliminaron los duplicados y el grid ahora se renderiza con `Array.from(new Set(...))` como red de seguridad contra futuras repeticiones.
- El botón de emoji ahora se muestra siempre (antes se ocultaba en móvil); se eliminó `src/app/hooks/useIsMobile.ts` y sus imports en los componentes que solo lo usaban para la condición del picker.

### Documentación

- `AGENTS.md`: nueva sección "Texto de posteos y comentarios".
- `api/API_REFERENCE_2026-08-27.md`: actualizado el contrato de `texto` en `POST /api/posteos` y `PUT /api/posteos/:id` (regex Unicode, max 500, mensaje de error).
- `README.md`: la sección Documentación ahora incluye specs en `SPECS/` además de `SPECS-*.md` raíz.

*Verificación: `pnpm build` exitoso (Next.js 16.2.12 · Turbopack, compilación + TypeScript, 26 páginas generadas).*

---

## [No publicado] — 2026-10-09 · Actualización de la información "¿Qué es TlaxApp?"

Ciclo centrado en renovar la copia de la página `/que-es-tlaxapp` a partir de `QUE-ES-TLAXAPP.md` (nueva fuente de verdad del posicionamiento de la plataforma): una red social de Tlaxcala hecha por y para tlaxcaltecas —comunidad, fotos con ubicación y conexión local— sin prometer un directorio de negocios ni una guía turística. Se alinearon el FAQ y la sección de servicio de los Términos con el mismo posicionamiento, se reflejó el acceso anticipado por invitación vigente en producción y se saneó la documentación referenciada en el README.

### Cambiado

- `/que-es-tlaxapp`: contenido reescrito con la copia oficial — ¿Qué es TlaxApp?, Propósito, Misión, Visión, Objetivo (ahora antes de Valores), Valores (6 ítems), nueva sección "¿Qué puedes hacer en TlaxApp?" (9 funciones reales), ¿Qué problema resuelve?, ¿Para quién es TlaxApp?, nuevas secciones "Sobre negocios y turismo" (disclaimer honesto) y "Acceso" (anticipado por invitación, con el CTA existente). Fecha visible a Octubre 2026; se retiraron la lista vieja del Propósito y el box `alert-info`.
- `/que-es-tlaxapp`: `metadata.description`, `keywords`, OG/Twitter y `description` del JSON-LD `AboutPage` alineados con el posicionamiento nuevo (sin "negocios locales"/"turismo" como promesa).
- `/legal/preguntas-frecuentes`: respuesta de "¿Qué es TlaxApp?" con el posicionamiento nuevo; "¿Cómo creo una cuenta?" refleja el acceso anticipado por invitación; "¿Cómo puedo reportar contenido inapropiado?" corregido al flujo real (menú de opciones de la publicación, no "sección de ayuda y soporte"). Fecha a Octubre 2026.
- `/legal/terminos-y-condiciones` §2 "Descripción del Servicio": reescrita con las funciones reales (fotos con ubicación municipio/localidad, visibilidad, seguir perfiles, likes/comentarios/favoritos, notificaciones, reportes); eliminadas funciones inexistentes (videos, mensajes, "comunidades y grupos de interés"). Fecha a Octubre 2026.
- `sitemap.ts`: agregadas `/que-es-tlaxapp` (priority 0.5) y `/legal/preguntas-frecuentes` (0.3), ausentes del sitemap.

### Documentación

- `README.md`: sección Documentación apunta a los archivos reales (`QUE-ES-TLAXAPP.md`, `SPECS-*.md`, `api/API_REFERENCE_*.md`, `CHANGELOG.md`, `AGENTS.md`); antes referenciaba `DOCUMENTACION.md`, `API.md` y `DOCUMENTACION-BACKEND.md`, inexistentes en el repo. Añadida `/que-es-tlaxapp` a la tabla de rutas principales.

*Verificación: `pnpm build` exitoso (26 páginas generadas, sin errores de TypeScript).*

---

## [No publicado] — 2026-09-09 · Moderación de reportes (Fase 2) — adopción frontend

Ciclo centrado en adoptar del backend de moderación el impacto de visibilidad y notificaciones en TlaxApp. La moderación vive en el **panel de administración** (`/api/v1/admin/moderacion`, identidad `Admin` con rol `MODERADOR`), un sistema aparte fuera de este repo; el sistema legado (`/api/moderacion`, colección `Moderador`, middleware `verificarModerador`) fue **eliminado**, así que este ciclo solo toca la experiencia del usuario final.

### Añadido

- Tipo `Posteo.ocultoPorModeracion?: boolean` (`types.ts`): posteo oculto globalmente por moderación; el backend solo lo expone al propio autor.
- Badge "En revisión" para el autor en el grid del perfil (`PublicacionesUsuarioGrid`, clase `badge_en_revision` en `perfil.module.css`).
- Banner "En revisión" al abrir un posteo oculto en `ImageModal` y en el detalle (`PosteoCard`, rama `isDetail`).
- Bloqueo de compartir para posteos ocultos: `ModalOpcionesPublicacion` usa `bloquearShare = esSoloPerfil || ocultoPorModeracion` con warning inline dinámico (patrón reutilizado de "Solo perfil").
- Render de la notificación de sistema `'posteo_eliminado_moderacion'`: `NotificacionItem` no antepone nombre de emisor (ícono `FiShield`), y `Notificaciones.tsx` no navega a un perfil si `urlUsuario` está vacío. Se endureció con optional-chaining el acceso a `emisor` (anti-crash si el backend manda la notificación sin identidad).
- Deshabilitación del botón "Reportar" tras un `409` ("Ya reportaste esta publicación"): `ModalReportePublicacion` comunica `onFinish(false, true)` y `ModalOpcionesPublicacion` muestra el botón deshabilitado (estado local por sesión de UI; el backend no expone `isReportado` en los GETs).

### Documentación

- `AGENTS.md`: sección "Moderación de posteos (Fase 2) — impacto en el frontend" (actualizada: la moderación migró al panel `/api/v1/admin/moderacion`; el sistema legado `/api/moderacion` fue eliminado).
- `SPECS-REPORTES.md` §9: actualizado al contrato del panel y al renderer tolerante de la notificación de sistema.
- `CHANGELOG.md`: corregida la referencia al backend de moderación (de `/api/moderacion/**` a `/api/v1/admin/moderacion`).

### Corregido

- `types.ts`: `Notificacion.emisor` ahora es opcional y se añadió `referencia?: { public_id?: string; texto?: string } | null` con el contrato documentado (el `$lookup` del backend omite `emisor` cuando es `null` y `referencia` puede desaparecer tras el hard-delete del cron).
- `NotificacionItem.tsx`: documentado explícitamente el contrato tolerante (no asumir `emisor`/`referencia`; sin render de "undefined" si en el futuro se añade un preview del posteo).

*Verificación: `pnpm build` exitoso. Pendiente fuera de código: matriz de pruebas con posteos ocultos reales contra el backend de desarrollo.*

---

## [No publicado] — 2026-09-08 · Reportar publicaciones (Fase 1)

Ciclo centrado en la adopción del endpoint `POST /api/reportes/:posteoId` (SPECS-REPORTES.md). Los usuarios autenticados pueden reportar publicaciones ajenas por 7 motivos predefinidos; el posteo reportado se oculta inmediatamente del feed y del perfil del autor para el reportante (sin eliminarse).

### Añadido

- Botón "Reportar publicación" en `ModalOpcionesPublicacion` (solo posteo ajeno con sesión activa; nunca en vista pública ni en posteos propios).
- Componente `ModalReportePublicacion` con formulario react-hook-form + Zod (7 categorías, descripción condicional para "otro"), con bloqueo del backdrop durante el envío, flag anti-race (`activoRef`), cierre con Escape, bloqueo de scroll del fondo, autofocus y atributos ARIA (`role="dialog"`, `aria-modal`, `aria-labelledby`).
- Hook `removePost` en `useInfinitePosts` para ocultamiento optimista del feed.
- Props `onPostDeleted`/`onPostReported` en `PosteoCard`, `ImageModal` y `PublicacionesUsuarioGrid`.
- `REPORTE_BLOCKED` en `ApiErrorCode`; operación `'reportar'` en `getUserMessage`.
- Tipos `ReporteResponse`, `CategoriaReporteSlug`, `ReporteFormData`.
- Constante `CATEGORIAS_REPORTE`, `MENSAJE_REPORTE_EXITOSO` y schema `reporteSchema` en `validaciones.ts`.
- Toast post-navegación: flag `reporteExitoso` en `sessionStorage` (en `PosteoCard`) leído/limpiado en `PerfilUsuarioContainer` para confirmar el reporte hecho desde `/posteo/[id]`.

### Corregido

- Gap de eliminación en el feed: `PosteoCard` ahora propaga `onPostDeleted` al padre, que remueve el posteo de la lista (antes quedaba visible hasta recargar).

### Documentación

- `AGENTS.md`: sección "Reportes de publicación (Fase 1)".

*Verificación: `pnpm build` exitoso. Pendiente fuera de código: ejecutar la matriz de pruebas contra el backend de desarrollo.*

---

## [No publicado] — 2026-08-27 · Visibilidad de posteos (`posteo_publico` → `visibilidad`)

Ciclo centrado en migrar por completo el frontend del campo booleano `posteo_publico` al enum `visibilidad` (`'publico' | 'perfil'`) adoptando el contrato del backend (SPECS-VISIBILIDAD-POSTEOS). Un posteo `perfil` ya no aparece en el feed, y su link directo exige sesión (el backend responde `401 AUTHENTICATION_ERROR` sin token); el frontend bloquea el compartir por link para estos posteos.

### Añadido

- **Selector de visibilidad en la creación** (`CrearPosteoModal`): opciones **Público** (`'publico'`) y **Solo perfil** (`'perfil'`) con descripción *"Solo se muestra en tu perfil; no aparece en el inicio."*; el envío usa `formData.append('visibilidad', …)`.
- **Selector de visibilidad en la edición** (`EditarPosteoModal`): sección "Privacidad" con las mismas opciones, hidratada desde `posteo.visibilidad`; el PUT envía `visibilidad` solo cuando el usuario la modifica (dirty tracking, igual que texto/ubicación) y se sincroniza vía `fusionarCambios`.
- **Bloqueo de compartir para posteos `perfil`** (`ModalOpcionesPublicacion`): el botón compartir aparece atenuado (opacity) y al intentarlo no genera link; muestra una advertencia inline pequeña (*"Este posteo solo se puede ver dentro de TlaxApp porque está configurado como 'Solo perfil'."*) que se oculta sola a los 5 s o al cerrarla.
- **Pantalla de "Inicia sesión para ver este posteo"** (`PosteoDetalle`): el `401` con código `AUTHENTICATION_ERROR` en `GET /api/posteos/post/:id` se interpreta como recurso restringido (no como error fatal), con acción **Ir a login**; al iniciar sesión el `useEffect` re-ejecuta el fetch y el mismo link funciona.
- `isUnauthorized()` en `apiClient.ts` ahora reconoce también el código `AUTHENTICATION_ERROR` (además de `UNAUTHORIZED`), y se agregó la constante `ApiErrorCode.AUTHENTICATION_ERROR`.
- Tipo `Visibilidad = 'publico' | 'perfil'` y campo `visibilidad` requerido en `Posteo` (`types.ts`); schemas Zod actualizados (`posteoBaseSchema` con `z.enum` default `'publico'`, `editarPosteoSchema` con `visibilidad` opcional).

### Cambiado

- Se eliminó `posteo_publico` de tipos, validaciones, hooks y UI (transición completa; el frontend ya no lo envía ni lo lee).

### Corregido

- (Sin regresiones) El build pasa con los tipos migrados.

### Documentación

- `AGENTS.md`: sección "Posteo visibility (`visibilidad`)" con la semántica, el envío, el bloqueo de compartir y el manejo del `401`.
- `README.md`: fila `/posteo/[id]` actualizada (pública para posteos públicos; exige login para "Solo perfil").

*Verificación: `pnpm build` exitoso (Next.js 16.2.12 · Turbopack, compilación + TypeScript, 26 páginas estáticas generadas). Pendiente fuera de código: ejecutar la matriz de pruebas §10 de `SPECS-VISIBILIDAD-POSTEOS.md` contra el backend de desarrollo.*

---

## [No publicado] — 2026-08-26 · Edición parcial de posteos y eliminación de ubicación

Ciclo centrado en adoptar del backend el nuevo contrato de edición de posteos (`PUT /api/posteos/:id` parcial) y el endpoint dedicado de eliminación de ubicación (`DELETE /api/posteos/:id/ubicacion`). Resuelve el caso donde editar solo el texto de un posteo sin ubicación respondía `422 VALIDATION_FAILED` por el eco de campos vacíos, y el flujo deprecado de "quitar ubicación" con un trío de nulls que ahora significa "no tocar".

### Añadido

- **Edición parcial con dirty tracking** en `EditarPosteoModal`: comparación del formulario contra la ubicación guardada (`snapshotDesdePosteo` + `esMismaUbicacion`) para clasificar si la ubicación queda intacta, se modifica o se elimina; el PUT solo lleva los campos realmente tocados.
- **Endpoint `DELETE /api/posteos/:id/ubicacion`** integrado vía `apiDelete`: el botón "Quitar" limpia el formulario y al presionar Guardar ejecuta la eliminación real (idempotente), junto al PUT de texto solo cuando este cambió.
- **Sincronización con `data.posteo` vía merge selectivo**: las respuestas del PUT y del DELETE traen el documento real post-escritura, pero el frontend aplica únicamente los campos que la edición controla (`texto`, `ubicacion`, `posteo_publico`, `fecha_actualizacion`, `comentariosCount`) mediante el helper `fusionarCambios`; el resto del objeto ya cargado en memoria se conserva intacto. Se eliminó el objeto optimista construido en cliente. Confirmación del contrato backend (2026-08-26): `_idUsuario` viene **siempre poblado** en las escrituras; `likesCount`, `hasLiked`, `isFavorito` e `isFollowing` **no se computan** (solo GETs con sesión) y se conservan del estado previo por construcción; `comentariosCount` **sí** viene autoritativo y se sincroniza desde la respuesta.
- **Defaults de flags al crear posteo** (`useCrearPosteo`): el POST no computa flags de sesión, por lo que el posteo nuevo se inicializa con `likesCount: 0`, `hasLiked: false`, `isFavorito: false` e `isFollowing: false` antes de invocar `onPostCreated`, dándole shape completo en memoria.
- **Propagación de ediciones a listas**: nuevo `updatePost(postId, posteo)` en `useInfinitePosts` (feed de inicio) consumido desde `PublicacionUsuario`; `PosteoCard` acepta prop opcional `onPostUpdated` y la invoca tras cada edición; `PublicacionesUsuarioGrid` actualiza su estado por `_id` y pasa el callback al `ImageModal` (grid de perfil). Antes las listas quedaban desincronizadas hasta recargar.
- `esExacta?: boolean` en `Posteo.ubicacion` (`types.ts`).
- Operación de error dedicada `'quitar_ubicacion'` en `Operacion`/`getUserMessage` (`apiClient.ts`): mensaje "No se pudo quitar la ubicación…" para fallos del DELETE.

### Cambiado

- Payload del `PUT /api/posteos/:id`: envía `{ texto }` cuando la ubicación quedó intacta o no hubo selección; incluye `municipio`/`localidadClave`/`ciudad`/`estado`/`pais` únicamente si el usuario modificó la ubicación; `lat`/`lng` solo si hay coordenadas GPS (con checks estrictos contra `null`, a diferencia del truthy anterior que descartaba valores `0`).
- Regla conservada: cambiar de municipio abandona las coordenadas GPS (el backend guarda `coordinates: null` / `esExacta: false`); cambiar solo la localidad las conserva.
- Manejo de errores del guardado: mensaje específico para `403 FORBIDDEN` (no dueño), operación dinámica según fase fallida (`editar_posteo` / `quitar_ubicacion`) y toasts de error siempre en tipo `danger`.
- Toast diferenciado al guardar: "Ubicación eliminada correctamente" cuando la única acción fue quitarla; "Publicación actualizada correctamente" en el resto.
- Al guardar una edición con éxito se cierra también el modal de opciones de la publicación (además del de edición): los cambios quedan visibles detrás y se evita reabrir el formulario con snapshots intermedias desactualizadas.

### Corregido

- Coordenadas fantasma al re-editar: pasar de GPS a selección manual ya no conserva `coordinates` previas — antes el objeto optimista copiaba las coordenadas antiguas cuando no había nuevas, degradando el posteo; ahora se sincroniza con la respuesta del servidor (que devuelve `coordinates: null` / `esExacta: false` para selección manual).
- **Corrupción del posteo al guardar una edición**: el merge ciego (`{ ...posteo, ...data.posteo }`) pisaba el `_idUsuario` poblado con el ObjectId crudo que devolvían las escrituras, rompiendo avatar, nombre/URL, contadores y el menú de opciones (que dejaba de reconocer el posteo como propio, `ModalOpcionesPublicacion` compara `_idUsuario._id`). Resuelto con el merge selectivo de `fusionarCambios`, que nunca toca `_idUsuario` ni flags de sesión/contadores desde la respuesta de escritura. El backend posteriormente completó el ticket de poblar `_idUsuario` en POST/PUT/DELETE-ubicacion, eliminando el riesgo a nivel contrato (el merge selectivo se mantiene por los flags).
- El eco de campos vacíos de ubicación ya no reconstruye ni borra datos guardados (contrato "los vacíos = no tocar"); el caso del bug (editar solo texto con `municipio: null, lat: null, lng: null`) ya no produce `422`.
- Interfaz obsoleta `EditarPosteoModalProps` eliminada de `types.ts`: estaba desincronizada con las props reales del modal y nadie la consumía.
- **Selects de municipio/localidad vacíos al reabrir el editor tras guardar la ubicación**: el populate de escrituras devolvía `ubicacion.municipio` como **objeto** (`{ _id, nombreMunicipio, … }`) en lugar del string ObjectId de los GETs; al reabrir "Editar" sin cerrar, el `<select value={objeto}>` no matcheaba ninguna opción y la cascada de localidades quedaba vacía. Resuelto con el helper `normalizarUbicacionBackend` (aplica en `fusionarCambios` y en `snapshotDesdePosteo`), el tipo ampliado `municipio?: string | { _id: string }` y la sincronización de `selectedImage` en el grid de perfil. Además evita un `400 BAD_REQUEST` latente al re-guardar con el municipio corrupto.
- **Trazabilidad del doble shape de `ubicacion.municipio`** (GETs string vs escrituras objeto): el backend revisó el ticket de consistencia y confirmó que no hay nada obligatorio que cambiar; la normalización del frontend se conserva como blindaje ante regresiones futuras (revisión backend, 2026-08-26).

### Documentación

- `api/2026-08-13_12-50-21_03-posteos.md`: contrato parcial del PUT (Regla de Oro, `400 BAD_REQUEST` por `localidadClave` sin `municipio`, redondeo a 3 decimales), sincronización con `data.posteo` actualizada a la confirmación del contrato (`_idUsuario` poblado, flags de sesión no computados, `comentariosCount` autoritativo), validadores tolerantes `optional({ values: 'falsy' })` en POST/PUT para `lat`/`lng` (+ filas de `municipio` isMongoId y `localidadClave`), ejemplo de POST con `_idUsuario` poblado y sección nueva del endpoint `DELETE /api/posteos/:id/ubicacion`. Nota deprecada "para eliminar la ubicación enviar nulls" retirada.

### Eliminado

- `SPECS-EDICION-POSTEOS.md`: specs backend ya consumidos por esta implementación.

*Verificación: `pnpm build` exitoso (Next.js 16.2.12 · Turbopack, compilación + TypeScript, 26 páginas estáticas generadas). Sin cambios de dependencias. Hashes de commit pendientes de asignar al crear los commits. Pendiente fuera de código: ejecutar la matriz de pruebas §5 de las specs (escenarios 1–10) contra el backend de desarrollo.*

---

## [No publicado] — 2026-08-25 · Rediseño visual de los modales de crear/editar posteo

Ciclo corto de diseño sobre los modales de creación y edición de publicaciones: sustitución de los emojis de los títulos de sección por íconos Feather (`react-icons/fi`) coherentes con la paleta monocromática de la marca (`#EBCA9A`) y rediseño del botón de detección automática de ubicación (GPS). Sin cambios funcionales ni de API.

### Cambiado

- Títulos de sección con íconos Feather en lugar de emojis: en `CrearPosteoModal.tsx`, "📍 Ubicación" → `FiMapPin`, "📝 Descripción" → `FiEdit3` y "🔐 Privacidad" → `FiLock`; en `EditarPosteoModal.tsx`, "📍 Ubicación" → `FiMapPin` y "📝 Descripción" → `FiEdit3` (este modal no tiene título de Privacidad). Todos con `size={18}`, color de marca `#EBCA9A` y clase `me-1`, para uniformidad con los íconos Feather ya usados en la app y consistencia de renderizado entre plataformas. Se conservó intencionalmente el emoji del hint informativo "📍 Cerca de…" del reverse geocoding (no es un título). (`2273c55`)
- Rediseño del botón GPS "Detectar mi ubicación" (clase `.iconLocationBtn` en `src/app/ui/globals.css`): pasó de un círculo pequeño de solo ícono (`FiMapPin` gris `#555` sobre fondo `#EBCA9A`, contraste pobre y sin texto, poco visible en móvil) a un **botón píldora** — `display: inline-flex`, `gap: 6px`, `border-radius: 999px`, `padding: 8px 16px`, `font-size: 14px`, `font-weight: 600`, `white-space: nowrap` — con ícono `FiNavigation` de 16 px más etiqueta de texto "**Detectar mi ubicación**"; fondo `#EBCA9A` con texto e ícono en marrón oscuro `#4a3b2a` (contraste alto), hover `#e2b579`, active `#d4a866` con `transform: scale(0.97)`. En ambos modales se conserva `title="Detectar ubicación automáticamente"` y la lógica de visibilidad previa (`!ciudad && !loadingUbicacion`). (`8a3e634`)
- Reubicación del botón GPS bajo el título "Ubicación": el contenedor de la cabecera de la sección pasó de una fila `justify-content-between align-items-center` (título y píldora se encimaban en pantallas pequeñas, ej. iPhone SE ~375 px) a una columna siempre apilada `d-flex flex-column gap-2 mb-2` (`align-items-center` en `CrearPosteoModal.tsx`; `align-items-start` en `EditarPosteoModal.tsx`), con título arriba y botón debajo alineados a la izquierda en todos los tamaños de pantalla; la misma columna agrupa también el botón "Quitar" que aparece cuando ya hay ubicación seleccionada. (`8a3e634`)

*Verificación: `pnpm build` exitoso tras cada cambio (Next.js 16.2.12 · Turbopack, compilación + TypeScript, 26 páginas estáticas generadas).*

---

## [No publicado] — 2026-08-21 a 2026-08-24 · Localidades INEGI en la ubicación de posteos

Ciclo centrado en adoptar del backend el catálogo de municipios/localidades INEGI (localidades embebidas por municipio): selector en cascada **municipio → localidad**, envío de la **clave INEGI** de 4 dígitos (el nombre lo resuelve siempre el backend), sugerencia de localidad cercana en el reverse geocoding y etiquetas "Municipio · Localidad". Cambios aditivos y retrocompatibles: los posts antiguos devuelven `localidadClave` / `localidadNombre` como `null` y se muestran igual que antes.

### Añadido

- Tipos espejo del backend en `types.ts`: `localidadClave` / `localidadNombre` en `Posteo.ubicacion` y nuevas interfaces `Localidad`, `SeleccionLocalidad` y `LocalidadCercana`. (`d8b900f`)
- Módulo de caché de catálogos `src/lib/catalogos.ts`: `getMunicipios` / `getLocalidades(claveMunicipio)` con caché en memoria del tab (sin `localStorage`) y deduplicación de peticiones en vuelo — varios consumidores simultáneos comparten una sola request —, además de `invalidarCatalogos(claveMunicipio?)` para refrescar un catálogo obsoleto. (`e36f4de`)
- Validación espejo client-side en `validaciones.ts`: regex `REGEX_CLAVE_LOCALIDAD` (`/^\d{4}$/`) y función `validarUbicacionPost(municipioId?, localidadClave?)`; la validación autoritativa sigue siendo el backend. (`d8b900f`)
- Selector en cascada municipio → localidad reescrito (`ManualMunicipioSelector`): segundo `<select>` habilitado al elegir municipio, carga de localidades a partir de `claveMunicipio`, guard anti-carrera que descarta respuestas tardías del effect y reset obligatorio de la localidad al cambiar de municipio. (`d8b900f`)
- Lectura de `localidad_cercana` en el reverse geocoding (`useObtenerUbicacion`): nuevo estado expuesto e incluido en el retorno de `obtenerUbicacion()`. (`d8b900f`)
- Envío de `localidadClave` al **crear** publicación (`FormData`, sólo si hay municipio y localidad seleccionada) mediante el wrapper `detectarUbicacion()`, que adopta la localidad sugerida por GPS o limpia la selección si no hay sugerencia. (`d8b900f`)
- Soporte de localidades al **editar** publicación (`EditarPosteoModal`): hidratación desde `posteo.ubicacion`, cascada manual para cambiarla y PUT que reenvía todos los campos de ubicación más `localidadClave`. (`d8b900f`)
- Hint informativo "📍 Cerca de X (~N m)" con la distancia reportada por el backend, bajo la alerta de ubicación en los modales de crear y editar. (`d8b900f`)
- Helper compartido `src/lib/etiquetaUbicacion.ts` con `formatearEtiquetaUbicacion(ubicacion)` para la etiqueta de ubicación de cards y modales. (`e36f4de`)

### Cambiado

- Etiquetas de ubicación en `PosteoCard` e `ImageModal` adoptan el formato "**Municipio · Localidad**" vía el helper compartido, eliminando sus funciones duplicadas `obtenerTextoUbicacion()`; los posts sin localidad conservan el formato histórico "ciudad, estado, país". (`d8b900f`)
- Regla de ubicación en crear/editar: cambiar de **municipio** limpia las coordenadas GPS detectadas; cambiar sólo la **localidad** las conserva. (`d8b900f`)
- Manejo del error 400 `BAD_REQUEST` al publicar/editar (municipio inexistente o clave de localidad ajena al municipio): se invalidan los catálogos en memoria y se muestra el mensaje del backend con `getApiErrorMessage`. (`d8b900f`)

### Corregido

- Al quitar la ubicación en edición se enviaba `lat: null` pero no `lng: null`; ahora ambos se limpian sin residuos. (`d8b900f`)
- El objeto optimista tras editar incluye ahora `coordinates` (conserva las coordenadas previas cuando no hay nuevas); antes se perdían al actualizar, lo que degradaba silenciosamente un posteo con GPS a selección manual al re-editarlo. (`d8b900f`)

### Eliminado

- Documentación antigua de especificaciones: `SPECS.md`, `SPECS-CAMBIOS-SUBIDA-IMG.md` y `subida-imagenes.md`. (`b9b4b0a`)

### Documentación

- Creación de este `CHANGELOG.md` (formato Keep a Changelog, secciones por ciclos fechados) junto con el reporte del documentador en `reports/documentador/`. (`fa0649f`)

*Verificación: `pnpm build` exitoso (Next.js 16.2.12 · Turbopack, compilación + TypeScript, 26 rutas generadas). Sin cambios de dependencias. Pendiente fuera de código: ejecutar contra el backend de desarrollo la matriz de pruebas de ubicación (cascada completa, clave de localidad ajena → 400, GPS con `esExacta`, edición limpiando la ubicación por completo).*

---

## [No publicado] — 2026-08-04 a 2026-08-19 · Sistema de entregas de imágenes Cloudinary

Ciclo centrado en la infraestructura de imágenes: loaders propios de `next/image`, transformaciones de Cloudinary y hardening de la subida de imágenes.

### Añadido

- Loader personalizado para `next/image` (`src/lib/cloudinary/cloudinaryLoader.ts`) que evita que el optimizador de Next.js re-optimice las imágenes provenientes de Cloudinary. (`3d33f64`)
- Soporte de **DPR** (device pixel ratio) en `getCloudinaryUrl.ts` (transformación `dpr_`) y su tipo correspondiente en `types.ts`. (`849689e`, `2b22654`)
- Loaders especializados por contexto de renderizado — avatares de perfil y miniatura, feed, detalle, grid y modal de imagen — aplicados en los componentes que muestran imágenes. (`407af81`)
- Manejo del nuevo rate limiter `IMAGEN_BLOCKED` en `apiClient.ts`, devuelto por el backend cuando se abusa de la subida de imagen de perfil. (`8f9b367`)
- Helper `getUserMessage` para mensajes de error orientados al usuario, junto con un `console.error` para diagnóstico. (`9f850e5`)
- Variables de entorno para las imágenes de PUBLICIDAD en `PublicidadContext.tsx`. (`12766a5`)

### Cambiado

- Cambios de infraestructura en las transformaciones de imágenes en todos los componentes que las renderizan (avatares, posteos, notificaciones, modales, comentarios). (`34bda74`)
- Validación de imágenes subidas a **8 MB**, tipado TypeScript, centralización de avatares, fallbacks de `secure_url` hacia `obtenerImagenPerfilUsuario`, preloader y metadatos OG / Twitter (X). (`d8d0911`)
- Cap del loader del modal de imagen aumentado de 1400 a **1920 px**. (`ec2dd86`)
- Nueva forma de visualizar las imágenes del feed de inicio (`PosteoCard` + loader). (`c572c8e`)
- El modal de imagen se puede cerrar con la tecla **ESC** y se rediseñaron los estilos del botón de cerrar. (`a82f028`)
- Bloqueo del scroll del documento mientras el modal está abierto, restaurando el valor previo al cerrarlo. (`574b4d4`)
- Cloud name dinámico (variable de entorno) en `next.config.ts` en lugar de un valor fijo. (`61c7c21`)
- Implementación de los cambios del backend para la generación de URLs de usuario (**slugs**), incluyendo validaciones y tipos. (`97a207e`)
- Se quitó `image/jpg` de los tipos MIME permitidos al subir imágenes. (`b9e3846`)
- Limpieza menor de lógica en `useCrearPosteo`. (`6f33528`)

### Eliminado

- Componente `ImagePreloader` y sus importaciones. (`09b7331`, `c233789`)
- Documentación antigua, reemplazada por los nuevos documentos de endpoints y especificaciones. (`470a10c`)

### Documentación

- Documentación completa de **ENDPOINTS** y del archivo **SPECS-CAMBIOS-IMG**. (`eb7cd2d`)
- Especificaciones de subida de imagen (backend). (`b3e4449`)
- Actualización de AGENTS.md y de los comentarios históricos sobre el "bug" de imágenes rotas. (`9c7af65`, `867e50f`)

---

## 2026-07-07 a 2026-07-30 · Cliente API central y manejo estandarizado de errores

### Añadido

- Cliente API central `src/lib/apiClient.ts` (con métodos tipo `apiGet`, `apiPost`, etc.), al que se migraron todas las llamadas HTTP de la aplicación. (`86058ab`)
- Optimización de likes con los campos `hasLiked` y `likesCount` por posteo. (`65670b6`)
- Tipo `ApiErrorCode` y tipos adicionales para el manejo de errores y mensajes. (`59ed0da`, `13a0b06`)
- Especificaciones de **Error Handling** y archivo `SPECS.md` con los cambios del backend (verificación de cuenta y formato de respuesta). (`030f644`, `9abde9e`)
- **POLLING cada 60 s** para refrescar cambios en Nuevos Usuarios. (`0086c05`)
- Configuración y reporte del agente de **auditoría de dependencias**. (`27e3e69`, `8440eb7`, `38e8f24`)
- Configuración del agente escritor de changelog. (`d2eedf2`)
- Documentación de endpoints del backend y del proyecto. (`7d28712`, `a6da697`)

### Cambiado

- Todas las peticiones HTTP pasan por `handleApiResponse` en `apiClient.ts`, garantizando que los errores HTTP se manejen como `ApiError` con `status` y `data` consistentes. (`6132a83`)
- Migración del manejo de errores: `status` → `code` y `data.msg` → `data.detail`, con tipado de `ApiErrorData` y manejo de `NOT_FOUND`. (`b071a07`)
- El detalle de posteo (`posteo/[idposteo]`) ahora es **público**: no requiere autenticación, mediante los nuevos componentes `PosteoPageClient` y `PosteoPublicoCTA`. (`b1efeaa`, `ac46715`)
- Migración al formato de respuesta exitosa **estándar** del backend en toda la app. (`3683d45`)
- Se distingue entre casos esperados (usuario no existe, 404/`VALIDATION_FAILED`) y errores reales (red, 500, etc.). (`aedc687`)
- Se quitó `limit: 15` para que la API use su valor por defecto de 20. (`7b93f11`)
- Mensajes actualizados para las páginas `notFound()`. (`5c18db1`, `27142de`)
- Campo `uid` reemplazado por `_id`. (`3eb54cb`)
- Actualización de AGENTS.md con la sección de ERROR HANDLING. (`642d709`, `a714af8`)

### Corregido

- Bug de actualización de contraseña, con nuevo indicador de requisitos (`PasswordRequisitos`). (`07f7eed`)

### Eliminado

- Documentación antigua de APIs y de backend. (`47b9643`, `c7ac9df`, `80ee513`)
- Archivo TODO con tareas terminadas. (`2692f51`)

### Infraestructura

- Actualización de **Next.js**. (`8a92545`)
- Actualización de paquetes y de **TypeScript** a la última versión estable. (`0a483e0`)
- Declaración del package manager y aclaración de que no es un monorepo en `package.json`. (`b6c1ab2`)

---

## 2026-06-01 a 2026-06-29 · Agentes de OpenCode, auditorías y renombres de campos

### Añadido

- Agentes de **OpenCode** para contexto de IA (creación de AGENTS y subagente de auditoría). (`c1ad0d8`, `639b7eb`, `080a9b7`)
- Plantilla de `.env` y auditorías generadas a partir del subagente de auditoría. (`a463127`)
- Documentación del proyecto. (`190f335`)

### Cambiado

- Renombres de campos para alinear con el backend: `autor` → `autorId` y `_idPosteo` → `posteoId`. (`e973ea3`, `aa3d1dd`, `567c2a4`, `b023413`)
- Validación de contraseña reforzada: **8 caracteres con mayúscula, minúscula y números**. (`3df75bf`)
- Mensajes del frontend actualizados. (`7f79107`)
- Renombrado de variable de entorno y de la carpeta `.opencode` → `opencode`. (`ab6b4d9`, `71281c1`, `71918b4`)

### Eliminado

- Archivos de reportes y archivos `.md` obsoletos. (`9adce9e`, `1e4c1f8`)

### Infraestructura

- `pnpm-workspace.yaml` añadido tras la migración a la versión actual de pnpm. (`25bad4b`)

---

## 2026-04-06 a 2026-05-26 · Comentarios en posteos, ubicación GPS y actualización de dependencias

### Añadido

- Funcionalidad de **comentarios en posteos**: componentes, estilos y validaciones. (`b6a5932`, `17bd60a`, `136c6af`)
- Página **que-es-tlaxapp**. (`82c2522`)
- Agente para contexto de IA. (`b896089`)
- Alertas/warnings para **rate-limits** en formularios y creación de posteos. (`7c60ef6`)
- Propiedad `coordinates` en la interface `Posteo` para la ubicación GPS. (`15a372f`)

### Cambiado

- Obtención de la ubicación del usuario al editar posteo: coordenadas **lat/lng**, detección automática o manual según el usuario. (`60c9740`, `5d16176`, `3796ff3`, `2a5e8e5`)
- Texto opcional a la hora de editar un posteo. (`dba4bf4`)
- Propiedad `sizes` en imágenes de Editar Perfil. (`985ef41`)

### Corregido

- Bugs tras la actualización de **Zod** (`errorMap`/`error` → `errors`/`issues`). (`f7ae4cb`)
- Problemas de renderizado de nuevos usuarios. (`9120564`, `b9dda28`)
- Problemas de scroll infinito en el perfil de usuario al cargar los posteos. (`ed8a54b`)
- Bug al cambiar la imagen de perfil y reabrir el modal: mostraba la imagen anterior. (`10231d6`)
- Problema con la imagen de perfil en el modal de imagen de la página de perfil. (`0d7b11f`)

### Eliminado

- Variables de `localStorage` y `sessionStorage` al iniciar sesión. (`5b66154`, `103cc9e`)

### Infraestructura

- Actualización de paquetes a las últimas versiones. (`aef29a2`)
- Migración de archivos CSS a **CSS Modules**. (`71a1548`, `2235d9a`)

---

## 2026-02-02 a 2026-03-19 · SEO, accesibilidad y páginas informativas

### Añadido

- **SEO** completo: metadatos por página, `sitemap`, `robots`, og-image y documentación asociada; se eliminaron layouts intermedios para facilitar la generación de metadatos. (`2b16a4b`, `f6ebb89`, `0782ae9`, `01d008b` y commits relacionados)
- Página de **FAQ / preguntas frecuentes** (layout y page). (`58a37a8`, `76e4096`)
- Página de **ayuda y soporte** con validación del formulario. (`4170e71`, `190c954`)
- Favicon/ICO de TlaxApp para la pestaña de navegación. (`ff6a7f5`)
- Links de términos y condiciones, privacidad y contacto en ayuda y soporte. (`340fc31`)
- Link a preguntas frecuentes en el menú interno de la app. (`1cb1ac6`)
- Validación de extensiones de imagen al subir en `validaciones.ts`. (`185e930`)

### Cambiado

- Slogan cambiado a **"La red social de Tlaxcala."** (`0788acb`)
- Se muestra el nombre de usuario como URL en lugar del nombre completo en toda la app. (`34840a8`)
- `FollowProvider` centralizado solo en el layout principal para sincronizar el estado de follow. (`d23d1b5`)
- Límite de favoritos ahora lo decide el backend (se quitó el límite estático). (`b1626b9`)
- Icono de la web push notification cambiado por el de TlaxApp. (`556ed9f`)
- Longitud mínima de la contraseña cambiada de 6 a **8 caracteres**. (`142b59e`)
- `FormEvent` reemplazado por `SubmitEvent` en formularios de perfil. (`929d232`, `9bdb91e`)
- `loading=eager` para la carga inmediata de imágenes en la página de inicio. (`fc60c72`)
- Correos de contacto oficiales de TlaxApp. (`dd71e6e`, `d90d02b`)
- Botón para cerrar sesión eliminado del menú principal. (`77fa4ec`)
- `handleShare` refactorizado para compartir publicaciones. (`328458b`)

### Corregido

- Corregido ~60 % del problema de reescalado de imágenes en la página de inicio. (`8ff38d6`)
- Correcciones al `AuthContext` para sesiones de usuario abiertas. (`6b03641`)
- Corrección de la URL de la og-image para SEO. (`4152c7f`)
- Corrección de links internos. (`19df444`)
- Mejoras al `ProtectedRoute`. (`6514d93`)

### Infraestructura

- Actualización de **React y Next.js** a las versiones más actuales. (`f81db7d`)
- Mejoras de **rendimiento, accesibilidad (aria-label, role, alt) y optimizaciones** generales. (`1ed5215`, `84629e0`, `4eb3852`, `1a7dc05`, `66430ea`)

---

## 2026-01-23 a 2026-01-30 · Identidad TlaxApp y páginas legales

### Añadido

- Página de **contacto**. (`44d3209`)
- Páginas de **política de privacidad** y **términos y condiciones de servicio**. (`1092bb6`)
- Icono oficial de TlaxApp (assets) aplicado a la app y a la página de bienvenida. (`10510e5`, `90ca740`, `1959b82`, `4aeabc3`)

### Cambiado

- Rediseño de la página de cuenta-verificada. (`996ae85`)
- Longitud mínima de la contraseña extendida a 8 caracteres. (`0c6d8f7`)

---

## 2025-12-08 a 2025-12-19 · Seguridad, ubicación en posteos y eliminación de cuenta

### Añadido

- Página para **eliminar la cuenta de usuario**, con su componente y la función (endpoint) para hacerlo. (`15825b7`, `81c2f22`)
- Página `not-found` usada en `PosteoDetalle` cuando se busca un posteo que no existe o fue eliminado. (`290fce3`)
- **Ubicación en posteos**: obtención automática por GPS mediante el hook `useObtenerUbicacion` y **selector manual de municipio** (`ManualMunicipioSelector` con interface `DatosUbicacion`). (`f3f1274`, `baf3c98`, `9c2b0f4`, `d123997`, `d1abab6`)
- Mostrar la ubicación del posteo en el diseño de `PosteoCard`. (`5f18638`, `5efb797`)
- Propiedad `municipio` en la interface `Posteo.ubicacion`. (`88d2183`)

### Cambiado

- Rebranding: **"Tlaxcala en Imágenes" → "TlaxApp"** en los textos de la app. (`3b1c932`, `4a61635`)
- Correo electrónico visible en editar perfil (solo lectura). (`2ab3c62`, `2458793`)
- Callback `onPostUpdated` para re-renderizar la información del posteo al actualizarlo. (`db70dab`, `ce26763`, `2e87570`)
- Toasts para errores/éxitos en formularios en lugar de listas de errores. (`ee7ddce`)
- Imagen de perfil por defecto referenciada por variable de entorno. (`09137c6`)
- Validación Zod para actualizar una publicación. (`ffcbe8f`)

### Corregido

- Distorsión del preview de imagen al actualizar la imagen de perfil. (`aac8d35`)

### Infraestructura

- Parche de seguridad de Vercel para **Next.js/React Flight RCE** (actualización de Next.js). (`d4f95a7`, merge `56eb608`)

---

## 2025-10-27 a 2025-11-25 · Web push, notificaciones, favoritos y modales de seguidores

### Añadido

- **Web push notifications**: service worker (`public/sw.js`), funciones de suscripción y envío. (`a0dd73a`, `5fb4d0f`)
- Página de **Notificaciones** con activar/desactivar y componente de configuración. (`6b0a751`, `7d3140e`, `a5c987a`)
- `NotificacionesContext`: contexto global con conteo de notificaciones no leídas en tiempo real y eliminación de notificaciones. (`e57dc8e`, `8e822bf`, `3e79ece`)
- Paginación de notificaciones con **agrupación por fecha** (hoy, semana, este mes). (`48875ab`)
- Página de **Favoritos** con los posteos guardados por el usuario y opción de eliminarlos. (`f24249c`, `5205e4d`)
- **Edición de posteos**: modal, esquema Zod y función para editar publicaciones propias. (`0c52e82`, `bf3d648`, `a3cc231`, `6cf5e6f`)
- Modales de **seguidores y seguidos** del usuario (interfaces `FollowerUserItemProps` y `FollowingUserItemProps`). (`ae3b5fe`, `1644890`)
- `NuevosUsuariosContext` para el estado global de nuevos usuarios registrados; el componente "Imágenes más votadas" fue sustituido por **NuevosUsuariosRegistrados**. (`8ccb2f5`, `cfc2791`, `337e561`)
- `PublicidadProvider` para el estado global de la publicidad, añadido al layout principal. (`ec28e48`, `fa3c487`)

### Cambiado

- Imagen de perfil en notificaciones con fallback a imagen por defecto. (`58a483f`)
- Propiedad `imagenUrl` eliminada de `FavoritoButton`, `FavoritoContext` y `FavoritoButtonProps`. (`eeb5145`, `9d63c90`, `ea00c99`, `6ae5d58`)
- Links a seguidores, seguidos y favoritos desde el menú. (`718a2fa`)
- Notificaciones leídas se descuentan en tiempo real al marcarlas con clic. (`0706734`, `e3e9c64`)

---

## 2025-09-29 a 2025-10-24 · Creación de posteos, perfil configurable y URLs dinámicas de Cloudinary

### Añadido

- **Crear posteos**: modal, función de creación y validación Zod (texto con máximo de caracteres y tipo de imágenes). (`7ae9f63`, `fc4ba46`, `072f806`, `63b6043`)
- Función para **tomar fotografía desde el móvil**. (`080cd16`)
- Helper `getCloudinaryUrl.ts` para construir **URLs dinámicas de Cloudinary** con presets según el contexto, junto con la interface `CloudinaryCustomOptions`. (`734fedf`, `0e9dd1e`, `ec4209a`)
- Función `obtenerImagenPerfilUsuario` para resolver si el usuario tiene imagen de perfil o se usa la imagen por defecto. (`c609386`, `33a2789`)
- Página de **configuraciones** y de **editar perfil** (hooks, formularios y estilos). (`75966f7`, `825f655`, `8f83900`, `e2003ca`)
- Modal para **cambiar la imagen de perfil** con actualización del estado global (`updateUser`). (`a1b4d04`, `ca31faf`, `c9600cc`, `da7da35`)
- **Eliminar publicación propia** con actualización del número de publicaciones del usuario. (`b8e1d7c`, `70098ef`)
- Componente **Toast global**. (`9c9b4bb`)
- `not-found.tsx` para perfiles de usuario inexistentes. (`06af726`)
- Validaciones al subir imagen de perfil. (`bea9a15`)
- **Scroll infinito** en el perfil de usuario con paginación. (`623e5e7`)

### Cambiado

- Renderizado de imágenes migrado de `secure_url` a **`public_id`** con presets responsivos de Cloudinary (modal, feed, menú principal, grid del perfil). (`4de6066`, `8b97905`, `91c8247`, `fd92dc1`, `87a8332`)
- Publicaciones del perfil paginadas. (`60bec6c`)
- Extensión **.png** permitida para subir imágenes a posteos. (`77b05b0`)
- Interfaces centralizadas en `types.ts` (CloudinaryPreset, LikeUsuario, props de modales). (`b3068c1`, `8a48870`, `7619562`)

### Corregido

- El modal se quedaba abierto después de crear un posteo. (`72507b5`)
- Doble llamada de posteos en la página de inicio que duplicaba las publicaciones. (`0f219dc`)

---

## 2025-08-13 a 2025-09-26 · Feed público, scroll infinito, likes y contexto global

### Añadido

- `fetchWithAuth` en `AuthContext`: actualiza el `accessToken` antes de cada petición cuando ha expirado. (`7206ef7`, `7c14ea3`)
- Feed de inicio con los **posteos de todos los usuarios** e **scroll infinito** con hook propio. (`5794f64`, `1ec6c6b`, `2e0cdf5`, `bef9e75`)
- **Likes a publicaciones**: función, contador de me gusta y modal con los usuarios que dieron like (interfaces `LikeUsuario`, `LikesUsuarioResponse`). (`fd1898d`, `4dd93ef`, `9d9533d`)
- Componentes y hooks de **seguir usuario** (`FollowButton`, `useFollow`) y **favoritos** (`FavoritoButton`). (`7092f55`, `4ca4ca9`, `f959f63`, `17fc1bf`)
- Página **posteo/[id]** (`PosteoDetalle`) con la interface `PosteoDetalleResponse`. (`cb66ada`, `23cff1d`, `9c68b9d`, `0e2d1b8`)
- Componente reutilizable **`PosteoCard`** para detalle y perfil. (`2253593`, `5acf311`)
- Página de **perfil de usuario** con su información y botón seguir/dejar de seguir. (`476f999`, `e69f44c`, `15ba3cc`)
- `FollowContext` y `FavoritoContext` para manejar de forma global el estado de seguir y favoritos (reemplazan a los hooks locales `useFollow`/`useFavorito`). (`628506f`, `2062325`, `1dec7d9`, `334e555`)
- Animaciones con **framer-motion** en modales y overlay de publicaciones. (`25ac59c`, `3b2f78f`)
- Spinner de carga de posteos. (`73536b6`, `aa83ff5`)

### Cambiado

- `next.config.ts` configurado para permitir imágenes remotas de Cloudinary. (`c3c75c8`)
- Etiquetas `<a>` sustituidas por el componente `Link` de Next.js en navegación interna. (`4283255`, `cbcc6e2`, `aa83ff5`, `d1df808`)
- URL del perfil de usuario simplificada a la URL principal más la url del usuario. (`f6bdcd0`, `24fd5d0`)
- Endpoints actualizados (incluye `api/likes`). (`e69f44c`, `8afd8df`, `8c22ffe`)

### Corregido

- Los likes del usuario con sesión activa no se marcaban correctamente. (`f7e6035`)

---

## 2025-03-03 a 2025-06-06 · Registro, verificación y restablecimiento de contraseña

### Añadido

- Validación de formularios con **Zod** y **react-hook-form** (`@hookform/resolvers`). (`d3c2ed7`, `f4511bd`, `a199f08`)
- Creación de usuario contra la API con redireccionamiento. (`1df79c9`, `1f4f4eb`, `aca3b15`)
- Flujo de **contraseña olvidada**: envío de correo, session storage y reenvío de correo con contador de 5 minutos. (`4ebcdf7`, `2537be0`, `51115fa`, `34c7b46`, `4aa3ef8`)
- Verificación de cuenta por **token** en rutas `[token]` con páginas de loading. (`cb17450`, `4823aca`, `5287039`, `c8ed322`)
- Restablecimiento de contraseña: formulario, esquema de password y validación del token. (`beac9a9`, `2d44050`, `83b6a5a`, `0c96abc`)
- **AuthContext** con hook `useAuth`, `ProtectedRoute` y `AlreadyAuthRedirect` (protección inversa para usuarios ya autenticados). (`45159e8`, `a131239`, `df228ad`, `e725a82`, `51cf0e0`)
- Manejo de sesión con **cookies** (`credentials: include`) y refresh de token ante 401. (`ad4a7c7`, `e242f2c`, `03f1d8c`)
- Componente **Spinner** para la carga de sesión. (`0f51a5f`, `6f72fcb`, `580d57f`)
- Dropdown de sub-menú "más opciones" con **cierre de sesión** y modal de confirmación (hook `useCerrarSesion`). (`caa6a5f`, `fea7cf3`, `c7859f3`, `79d1934`)
- Extracción del usuario de `useAuth` para mostrar su información en el frontend. (`a64d732`)

### Corregido

- Reenvío de correo al crear cuenta cuando el JWT expira (`jwt expired` en respuestas 500). (`841dae3`, `ee2f702`)

---

## 2025-01-07 a 2025-02-26 · Página de inicio, perfil de usuario y modales

### Añadido

- Página de **inicio**. (`e1f5995`)
- **Menú principal** de la app, header superior "Tlaxcala en Imágenes" y componente de publicaciones de usuario. (`827a356`, `a59441f`, `a313ac6`)
- **ModalOpciones** (opciones de cada publicación) y **grid de imágenes del usuario** con el modal que se abre al hacer clic en una imagen. (`0c39aca`, `6fd2197`, `6d81882`)
- Página **perfil/perfil de usuario** con componente de información del perfil. (`f19ac8c`, `e84489e`, `a706630`)
- Sección de **sugerencias**: imágenes más votadas, publicidad y footer de sugerencias. (`bd4bd9b`, `a313ac6`, `c73bf5d`)
- Página **not-found** y página global de **error**. (`513fb21`, `fd1d776`)
- Variable `link-activo` y estilos para el link activo del menú. (`622f10c`, `8ebf948`)

### Cambiado

- Migración de estilos a **CSS Modules** en todo el proyecto. (`eb91818` y ~40 commits de febrero)
- Estilos globales de header, footer, inicio y perfil. (`a964ccb`, `d246238`, `be7e595` y commits de estilos)

---

## 2024-11-21 a 2024-12-18 · Creación del proyecto

### Añadido

- Proyecto inicial creado con Create Next App y primeras configuraciones. (`f85ad16`, `a195a7e`)
- Proyecto **Tlaxcala en Imágenes**. (`a9edc32`)
- Páginas de **iniciar sesión**, **crear cuenta** (layout anidado), **contraseña olvidada**, **correo enviado**, **password restablecido** y **cuenta creada**. (`5bb5b6a`, `eed2ded`, `060045c`, `5ba9d8d`, `5af86cc`, `7636fbf`, `407274b`, `0551b3f`)
- Componentes **HeaderPrincipal** y **FooterMain**, con `Link` de Next.js en el footer. (`d57e721`, `cae2062`, `504d812`, `9bf0c4e`)
- Dependencias `react-icons` y `react-dialog` para iconos y modales. (`fee03e1`)
- Componente dinámico para crear cuenta y restablecer password. (`3db81eb`)

---

*Generado el 2026-08-20 a partir del historial de Git: 819 commits (incluyendo merges) del 2024-11-21 al 2026-08-19. Autor principal: Paúl Pichón (más un commit de Vercel). Los commits puramente cosméticos (estilos, renombres menores, ajustes de comentarios y pruebas de despliegue) se resumieron o omitieron de forma intencional.*
