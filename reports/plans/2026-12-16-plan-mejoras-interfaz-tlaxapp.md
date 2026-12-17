---
title: "Mejoras visuales y de consistencia de interfaz en TlaxApp"
type: plan
status: completed
created: "2026-12-16"
completed: "2026-12-16"
expires: "2027-03-16"
related: "reports/plans/2026-12-09-plan-migracion-estandar-diseno.md, reports/plans/2026-12-15-plan-mejoras-perfil-usuario.md"
branch: desarrollo
---

# Plan: mejoras visuales y de consistencia de interfaz en TlaxApp

Plan elaborado a partir de las 14 capturas de escritorio en `imagenes_interfaz_tlaxapp/` (`2026-12-16 124136` a `125050`), contrastadas archivo por archivo contra el código fuente (`src/`) y las guías `.claude/skills/estandar-diseno/SKILL.md` y `.claude/skills/verificar-pantalla/SKILL.md`.

> **Sobre capturas de móvil/tablet:** al cruzar las vistas de escritorio con los `.tsx` y `.css`, ya quedaron identificados también los problemas responsivos de `< 768px` (espacio inferior para el menú `fixed-bottom`, tamaños de campo en iOS, áreas táctiles < 44 px y columnas apretadas a 360 px). Durante la implementación, cada tarea se comprobará automáticamente a **360, 390, 768 y 1280 px** con `verificar-pantalla`, dejando para revisión humana en dispositivo físico únicamente el comportamiento nativo de Safari en iPhone.

---

## 1. Diagnóstico completo (capturas + código)

### A. Shell global, columna central y navegación (transversal a todas las capturas)

1. **Anillo de foco azul en botones de cierre `.btn-close` (`124459.png`)**
   - **Qué se ve:** Al abrir `ComentariosModal`, el botón `X` aparece rodeado de un recuadro **azul brillante** de Bootstrap.
   - **Causa en código:** `src/app/ui/globals.css:88-93` personalizó `:focus` en `.form-control`, `.form-select` y `.form-check-input`, pero no en `.btn-close:focus` ni en botones estándar, conservando el `rgba(13, 110, 253, 0.25)` azul prohibido por `estandar-diseno`.

2. **Canaletas blancas de `10px` dentro del marco gris central (`124615.png`, `124714.png`–`125050.png`)**
   - **Qué se ve:** En `Notificaciones`, `Configuración` y todas sus subpáginas, las barras blancas de título (`border-bottom`) y el fondo gris (`bg-light`) no llegan hasta las líneas verticales grises de la columna central: queda una franja blanca de `10px` a cada lado y abajo.
   - **Causa en código:** `src/app/ui/globals.css:413-418` aplica `padding: 0 10px 10px 10px;` a `div.contenedor_central_contenido` desde `768px`. Ese padding solo tenía sentido para separar las tarjetas de `/inicio`, pero recorta todos los encabezados y fondos internos del resto de pantallas.

3. **Marco gris central cortado a mitad de pantalla en `/notificaciones` (y `/favoritos`) (`124615.png`)**
   - **Qué se ve:** En `124615.png`, con 3 notificaciones, el borde gris central y el fondo `bg-light` terminan a mitad del monitor.
   - **Causa en código:** `src/app/notificaciones/page.tsx:136` y `src/app/components/notifications/Notificaciones.tsx:94` no aplican `min-vh-100`. Además, `src/app/components/favoritos/Favoritos.tsx:63, 73` aún usa `vh-100` y `overflow-auto` (doble scroll prohibido en `AGENTS.md`).

4. **Menú lateral izquierdo (`MenuPrincipal.tsx`) en todas las capturas**
   - **Estado activo perdido en subpáginas (`124756.png`–`125050.png`):** Al entrar a cualquier ruta `/configuracion/*`, el icono de *Configuraciones* deja de verse activo porque `MenuPrincipal.tsx:79` compara `pathname === href` en lugar de contemplar subrutas (`pathname.startsWith("/configuracion")`).
   - **Dropdown «Más opciones» (`☰`):** Repite *Mi perfil* y *Notificaciones* (que ya están visibles justo arriba en la misma barra; solo *Favoritos* aporta navegación nueva) y en `globals.css:167, 447` tiene `width: 100%; left: 50px; bottom: 60px;`.
   - **Efecto colateral en el scroll global:** `MenuPrincipal.tsx:57` fuerza `document.body.style.overflow = "auto"` cuando `showCrearPost` es `false`, pudiendo sobrescribir el bloqueo de scroll de otros modales.

---

### B. Inicio / Feed, Opciones de Publicación y Comentarios (`124136.png`–`124526.png`)

5. **Tarjetas del Feed (`PosteoCard.tsx` y `LikeButton.tsx` — `124136.png`)**
   - **Fondos grises apagados:** `.card-header` (`PosteoCard.tsx:126`) y `.card-body` (`línea 253`) usan `bg-light` (`#f8f9fa`) sin borde exterior (`border-0`), restando contraste frente a las fotos y al fondo blanco de la columna.
   - **Autor sin `@` ni nombre consistente y avatar sin `object-fit-cover`:** `PosteoCard.tsx:138, 149, 296` muestra `magaly-jimenez` (slug crudo sin `@`), a diferencia de perfiles, comentarios y sugerencias; al `<Image>` del avatar le falta `object-fit-cover`.
   - **Fila de *Me gusta* y *Comentarios* desalineada y poco accesible:**
     - `globals.css:318` aplica `padding: 15px 0 15px 10px; margin: 5px 0;` a `button.like-button`, desplazando los iconos a la derecha.
     - `LikeButton.tsx:31, 35` usa `color="red"` / `"black"` literal (fuera de `--tlx-*`), la clase inexistente `cursor-pointer`, y un `<div onClick>` no accesible por teclado para abrir `ModalLikesUsuarios` (incluso con `0 Me gusta`).
     - `PosteoCard.tsx:278` usa un `<span onClick>` separado del botón para `"1 comentario"`, y el botón `•••` (`línea 187`, `btn-sm`) mide menos de 44×44 px.

6. **Menú de opciones de publicación (`ModalOpcionesPublicacion.tsx` — `124350.png`)**
   - **Líneas divisorias corridas `7px` a la derecha:** En `124350.png` se nota cómo los separadores horizontales casi tocan el borde derecho del modal y dejan hueco a la izquierda. Lo causa `margin: 7px; width: 100%;` en `.btn_opciones_publicaciones` (`src/app/ui/perfil/perfil.module.css:321, 334`).
   - **Separador extra debajo de `"Cerrar"`** (última fila) y espaciado distinto entre posteos propios (sin `<div className="mb-2">`, `líneas 178-197`) y posteos ajenos (`líneas 201-236`), con alturas menores a 44 px.
   - **Sin cierre al tocar el fondo oscuro ni con `Escape`**, y el submodal de eliminar (`línea 323`) usa `btn-secondary` en lugar de `btn-outline-secondary`.
   - **Bug al copiar enlace en escritorio (`líneas 77-81`):** tanto el `if` como el `else` llaman a `navigator.share(shareData)`. En navegadores de PC sin Web Share API (donde el botón promete *"Copiar enlace de la publicación"*), lanza error en vez de copiar al portapapeles con `navigator.clipboard.writeText(link)` y confirmar con `ToastGlobal`.

7. **Modal de Comentarios y Selector de Emojis (`124459.png` y `124526.png`)**
   - **`ComentariosModal.tsx`:**
     - No cierra al hacer clic en el fondo oscuro ni con `Escape`.
     - Renderiza `<div className="px-3 pb-2">` siempre debajo del campo (`línea 214`), dejando aire extra aunque `EmojiPicker` esté cerrado.
     - En `ComentarioItem.tsx:75-87`, el botón de borrar (`FiTrash2 size={14}`) tiene `p-0` (~14×14 px), muy inferior a los 44×44 px requeridos en móvil.
   - **`EmojiPicker.tsx` (`124526.png`):**
     - Si el usuario solo ha usado 4 emojis, abre en la pestaña *Recientes* usando `😍` como icono de pestaña (confundiéndose con una categoría normal) y mostrando un panel casi vacío.
     - Tocar de nuevo el icono `FiSmile` para cerrar el picker dispara primero el `mousedown` externo de `EmojiPicker` (que lo cierra) y enseguida el `onClick` del botón `FiSmile` (que lo vuelve a abrir).
     - `src/app/ui/EmojiPicker.module.css:19, 45, 49, 78` contiene hex sueltos (`#f0f0f0`, `#f5f5f5`, `#fff3e0`) fuera de `--tlx-*`.

---

### C. Pantalla de Notificaciones (`124615.png`)

8. **Filtros, acciones masivas y tarjetas en `/notificaciones` (`Notificaciones.tsx` y `NotificacionItem.tsx`)**
   - **Píldora activa en negro (`btn-dark`):** En `124615.png`, el filtro activo `"Todas"` sale negro con texto blanco (`Notificaciones.tsx:111`), ajeno a la paleta `--tlx-beige` / `--tlx-cafe`.
   - **Contraste invertido / confuso en tarjetas:** Las notificaciones ya leídas usan `bg-light text-muted` (`NotificacionItem.tsx:72`) sobre un fondo que también es `bg-light`, perdiendo contraste; las no leídas agregan un badge rojo `<span className="badge bg-danger">No leído</span>` (`línea 118`), color reservado en el estándar para errores y acciones destructivas (`--tlx-peligro`).
   - **Menú `⋮` de un solo ícono sin texto (`NotificacionItem.tsx:127-157`):** Abre un recuadro flotante con solo `<FiTrash2 />` sin la palabra *"Eliminar"*, no se cierra al hacer clic fuera y el botón disparador `btn-sm` no llega a 44×44 px.
   - **Avatar del emisor (`NotificacionItem.tsx:93`):** Falta `object-fit-cover`.

---

### D. Modal Crear Publicación y Editar Publicación (`124646.png`)

9. **`CrearPosteoModal.tsx` y `EditarPosteoModal.tsx` (`124646.png`)**
   - **Emojis como iconos de interfaz:** En `124646.png` aparece el emoji `📸` con animación `bounce` infinita (`CrearPosteoModal.tsx:156`, `CrearPosteoModal.module.css:20`). Al elegir foto, también aparecen `📍`, `✨` y `🖐️` (`CrearPosteoModal.tsx:281-288, 342` y `EditarPosteoModal.tsx:456-464, 516`), listados como pendientes en `2026-12-09-plan-migracion-estandar-diseno.md`.
   - **Botones del pie fuera del estándar:**
     - `"Cancelar"` usa `btn btn-secondary` (gris oscuro sólido) en lugar de `btn btn-outline-secondary` (también en `EditarPosteoModal.tsx:590` y `ModalReportePublicacion.tsx:233`).
     - `"Publicar"` / `"Guardar"` / `"Descartar"` usan `.btnPublicarDescartar` (`38px` de alto y sin opacidad `:disabled`, por lo que en `124646.png` *"Publicar"* parece habilitado aunque no se ha elegido ninguna foto) en lugar de `btn btn-tlx`.
   - **Tarjetas de *Visibilidad* y scroll del modal:** Las opciones *Público* y *Solo perfil* son `<div className="... btn">` (sin semántica `<button type="button" aria-pressed>`) dispuestas siempre en 2 columnas horizontales (apretadas a 360 px), y a `CrearPosteoModal.tsx:140` le falta `modal-dialog-scrollable`.

---

### E. Familia de pantallas `/configuracion` (`124714.png`–`125050.png`)

10. **Desalineación de encabezados y falta de uniformidad estructural en las 8 pantallas de `/configuracion/*`**
    - **Título `"Configuración"` descentrado a la izquierda (`124714.png`):** `Configuraciones.tsx:21-24` (igual que `Favoritos.tsx:76-79`) tiene un `<div style={{ width: '32px' }}></div>` a la derecha del `<h1>` sin elemento equivalente a la izquierda.
    - **Títulos de las 7 subpáginas ligeramente descentrados (`124756.png`–`125050.png`):** Usan un botón `FiArrowLeft` (~40 px) a la izquierda compensado a ojo con `pe-5` (`48px`) en el `<h2>`, sin `aria-label="Volver"` en 6 de las 7 pantallas. Además, solo `/configuracion/notificaciones` mantiene su barra `sticky` bajo `HeaderSuperior` (`top: 56`); las otras 7 se ocultan al hacer scroll.
    - **Menú inferior móvil (`fixed-bottom`):** `CambiarPassword`, `SesionesActivas`, `EliminarCuenta`, `ConfiguracionNotificaciones` y `AyudaSoporte` carecen de `pb-5 pb-md-0`, arriesgando que el menú inferior tape el botón final en móvil.
    - **Tarjetas dispares:** `/configuracion` usa `container-fluid` con `card border`; 5 subpáginas usan `maxWidth: 500px` con `bg-white shadow-sm rounded-4 p-4 border` (unas con `mt-4` y otras sin él); `AyudaSoporte` y `FAQ` usan `card shadow-sm border-0` (radio pequeño).
    - **Detalles en `/configuracion` (`124714.png`):**
      - Clase huérfana `material-symbols-outlined` en todos los `FiChevronRight` (`Configuraciones.tsx:42-105`).
      - Etiqueta `"FAQ (Preguntas frecuentes)"` redundante (la pantalla se llama *"Preguntas frecuentes"*).
      - Modal *"Confirmar cierre de sesión"* con `btn-secondary` en vez de `btn-outline-secondary` y sin cierre por backdrop/`Escape`.

11. **Editar perfil (`124756.png` — `EditarPerfil.tsx`, `PerfilHeader.tsx`, `PerfilForm.tsx`, `useEditarPerfil.ts`)**
    - **Alerta azul celeste (`alert-info`) prohibida por `estandar-diseno`:** *"Tu URL de perfil es @usuario-cinco..."* (`PerfilForm.tsx:116, 139`) usa Bootstrap `alert-info` azul en lugar de `alert-tlx`.
    - **Bordes y textos verdes (`is-valid` + `"Válido"`) permanentes sin haber editado (`124756.png`):** `PerfilForm.tsx:41, 53, 57` marca `is-valid` todo campo no vacío desde la carga inicial, saturando el formulario de verde y encimando el check con el icono de calendario en *Fecha de nacimiento*.
    - **Fecha de nacimiento sin tope de edad (`15/12/2026` en la captura):** `useEditarPerfil.ts:28-31` acepta cualquier fecha válida (incluso hoy o fechas futuras) y el `<input type="date">` no define `max` ni `min`.
    - **Mezcla de alturas y alineación centrada:** Combina `form-control-lg` / `form-select-lg` en unos campos con `form-control` / `form-select` en otros, y hereda `text-center` desde `EditarPerfil.tsx:51` (centrando todos los `<label>`).
    - **Encabezado y botón Guardar:** `@usuario-cinco` aparece en cursiva `<em>` (`PerfilHeader.tsx:19`) y el avatar usa `object-cover` (Tailwind, `línea 29`) en vez de `object-fit-cover`; el botón `"Guardar cambios"` queda más angosto que los inputs por un `<div className="border-top p-4">` extra (`PerfilForm.tsx:209`), usa `.btnGuardarCambiarMedium` en vez de `btn btn-tlx w-100`, y sigue habilitado aunque no haya cambios en el formulario.

12. **Cambiar contraseña, Sesiones activas, Eliminar cuenta, Ayuda y FAQ (`124828.png`–`125050.png`)**
    - **`CambiarPassword.tsx` (`124828.png`):** Un `<div className="mt-3" />` fijo (`línea 211`) deja una separación mayor entre el 2.° y el 3.° campo cuando los requisitos están ocultos; el botón `FiEye` (`líneas 142-162`) tiene `tabIndex={-1}` y área táctil < 44×44 px.
    - **`SesionesActivas.tsx` (`124856.png`):** Muestra `IP 0:0:x:x:x:x:x:x` tal cual cuando se accede en entorno local IPv6; el botón `FiEye` del formulario de cerrar otras sesiones (`líneas 290-310`) tampoco llega a 44×44 px ni permite foco por teclado.
    - **`EliminarCuenta.tsx` (`124946.png`):**
      - Menciona que se borrarán tus **"mensajes"** (`línea 128`), funcionalidad que no existe en TlaxApp (`QUE-NO-ES-TLAXAPP.md`).
      - Usa `<p>` centrados e inputs centrados sin `<label htmlFor>`, rompiendo la alineación izquierda del resto de formularios.
      - El campo `"Contraseña actual"` no incluye botón `FiEye` / `FiEyeOff` para revisar la contraseña antes de consumir intentos del límite `429 PASSWORD_BLOCKED`.
    - **`AyudaSoporte.tsx` (`125031.png`) y `faq/page.tsx` (`125050.png`):**
      - En `AyudaSoporte`, los `<label>` no tienen `htmlFor`/`id` y usan `small text-muted` en vez de `fw-medium`.
      - En `FAQ`, cada respuesta tiene `maxHeight: isOpen ? "200px" : "0px"` (`línea 154`), que puede truncar respuestas largas en pantallas de 360 px; a los botones les falta `aria-expanded={isOpen}`, y los textos sobre *reportar* y *eliminar cuenta* no reflejan del todo el flujo actual de reporte de publicaciones en `•••` y eliminación directa en *Configuración > Eliminar cuenta*.

---

## 2. Reglas obligatorias para cada tarea

1. Cargar **`estandar-diseno`** antes de editar cualquier `.tsx` o `.css` (solo variables `--tlx-*`, cero azul, cero hex sueltos nuevos, iconos `react-icons/fi`, áreas táctiles >= 44×44 px, `:hover` llamativos dentro de `@media (hover: hover)`).
2. Al terminar cada tarea, compilar y ejecutar **`verificar-pantalla`** a `360, 390, 768 y 1280 px` (ampliando o creando el escenario en `.claude/skills/verificar-pantalla/escenarios/`) e inspeccionar visualmente las capturas generadas antes de hacer commit.
3. Correr la validación de `git diff` de `estandar-diseno` para confirmar que no entraron colores ni clases fuera de norma.

---

## 3. Plan de tareas independientes

### Tarea 1 — Shell global, foco sin azul y marco central (`globals.css`, `MenuPrincipal`, `/notificaciones`, `/favoritos`)

- **Objetivo:** Quitar el anillo de foco azul en botones de cierre, eliminar las canaletas blancas de `10px` dentro del marco central en PC, completar `min-vh-100` en pantallas cortas y pulir el estado activo del menú lateral.
- **Archivos a modificar:**
  - `src/app/ui/globals.css`
  - `src/app/inicio/page.tsx`
  - `src/app/notificaciones/page.tsx`
  - `src/app/components/notifications/Notificaciones.tsx`
  - `src/app/favoritos/page.tsx` y `src/app/components/favoritos/Favoritos.tsx`
  - `src/app/components/MenuPrincipal.tsx`
- **Cambios detallados:**
  - [x] En `globals.css`, redefinir `.btn-close:focus` y `:focus-visible` con la variable nueva `--tlx-foco` (aprobada el 2026-12-16) para erradicar el recuadro azul visto en `124459.png`.
  - [x] En `globals.css:413-418`, cambiar `padding: 0 10px 10px 10px` de `div.contenedor_central_contenido` a `padding: 0`, trasladando el margen horizontal (`px-2 px-md-3`) únicamente al contenedor de tarjetas en `src/app/inicio/page.tsx` para que los headers y fondos de `Notificaciones`, `Configuración`, `Perfil` y `Favoritos` lleguen de borde a borde.
  - [x] Añadir `min-vh-100` a la columna/contenedor de `/notificaciones` y `/favoritos`, y eliminar `vh-100` + `overflow-auto` de `Favoritos.tsx:63, 73` (corrigiendo también el `<div style={{ width: 32 }}>` que descentra el título `"Favoritos"`).
  - [x] En `MenuPrincipal.tsx`:
    - Marcar activo `Configuraciones` también en subrutas (`pathname === href || pathname.startsWith(\`${href}/\`)`).
    - Corregir el `useEffect` de `document.body.style.overflow` para que solo bloquee cuando `showCrearPost` está abierto y restaure el valor previo en el cleanup (sin forzar `"auto"` sobre otros modales).
    - Simplificar o alinear el posicionamiento del dropdown de `Más opciones` en desktop para que no quede desplazado. Decisión del 2026-12-16: además se quitan *Mi perfil* y *Notificaciones* (repetidos en el menú); queda solo *Favoritos*.
- **Criterio de aceptación:** Ningún `.btn-close` muestra foco azul; el marco gris central de todas las pantallas llega hasta abajo y sin canaletas blancas laterales; `/configuracion/*` mantiene iluminado su icono en el menú lateral.

---

### Tarea 2 — Tarjetas del Feed (`PosteoCard.tsx` y `LikeButton.tsx`)

- **Objetivo:** Dar acabado limpio y consistente a las tarjetas del feed, alineando iconos de interacción, colores `--tlx-*` y áreas táctiles de 44×44 px.
- **Archivos a modificar:**
  - `src/app/components/PosteoCard.tsx`
  - `src/app/components/LikeButton.tsx`
  - `src/app/ui/posteos/PosteoCard.module.css`
  - `src/app/ui/globals.css` (bloque `button.like-button`)
- **Cambios detallados:**
  - [x] Cambiar `bg-light` del header y body de `PosteoCard` por fondo blanco `--tlx-fondo` con borde sutil `1px solid var(--tlx-borde)` y `shadow-sm`.
  - [x] Agregar `object-fit-cover` al avatar del autor en `PosteoCard.tsx:138` y revisar la presentación del autor (nombre arriba y `@url` abajo, decisión del 2026-12-16) para mantener consistencia con el resto de la app.
  - [x] Asegurar que el botón `•••` (`FiMoreHorizontal`) tenga área táctil mínima de **44×44 px**.
  - [x] En `LikeButton.tsx` y `PosteoCard.tsx`:
    - Quitar `color="red"` / `"black"` literal y `cursor-pointer`; usar `--tlx-peligro` (con relleno al estar activo) y `--tlx-texto`, envolviendo el hover del corazón en `@media (hover: hover)` para que no se quede pegado en iOS.
    - Convertir el contador `"N Me gusta"` en un `<button type="button">` accesible (deshabilitado o sin abrir modal vacío cuando `count === 0`) y unificar el icono + texto `"N comentarios"` en controles accesibles con alineación simétrica y área táctil >= 44 px.
- **Criterio de aceptación:** Las tarjetas de `/inicio` lucen limpias sobre fondo blanco, los botones de *Me gusta*, *Comentarios* y `•••` están perfectamente alineados, cumplen 44×44 px y no contienen colores literales fuera de `--tlx-*`.

---

### Tarea 3 — Menú de opciones de publicación y Modal de Likes (`ModalOpcionesPublicacion.tsx` y `ModalLikesUsuarios.tsx`)

- **Objetivo:** Corregir los separadores desplazados de `124350.png`, el botón de copiar enlace en PC y llevar `ModalLikesUsuarios` al mismo nivel que `ModalListaUsuarios`.
- **Archivos a modificar:**
  - `src/app/components/ModalOpcionesPublicacion.tsx`
  - `src/app/components/ModalLikesUsuarios.tsx`
  - `src/app/ui/perfil/perfil.module.css` (reglas `.btn_opciones_publicaciones`)
- **Cambios detallados:**
  - [x] En `perfil.module.css:313-337`, quitar `margin: 7px` de `a.btn_opciones_publicaciones` y `button.btn_opciones_publicaciones`, usar `width: 100%; min-height: 48px; padding: 12px 16px;` centrados sin desbordar a la derecha, y quitar el `border-bottom` en la última opción (`"Cerrar"`).
  - [x] Unificar la estructura de lista entre posteos propios, ajenos y vista pública en `ModalOpcionesPublicacion.tsx` para que todas las filas tengan idéntica altura y separación.
  - [x] Añadir cierre al hacer clic en el backdrop oscuro y al pulsar `Escape`, y cambiar `btn-secondary` a `btn-outline-secondary` en el modal de confirmar eliminación (`línea 323`).
  - [x] Corregir `handleShare` (`líneas 77-81`): si `navigator.share` no está disponible, copiar `link` con `navigator.clipboard.writeText(link)` y mostrar toast `"Enlace copiado al portapapeles"`.
  - [x] Actualizar `ModalLikesUsuarios.tsx` siguiendo el patrón de `ModalListaUsuarios`: botón `FiX` de 44×44 px (sin `btn-close` azul), cierre por backdrop y `Escape`, ancho `min(420px, 92vw)`, `object-fit-cover` en avatar y jerarquía **Nombre Apellido** + `@url`.
  - [x] Añadido el 2026-12-16: nombre arriba y `@url` abajo en la foto abierta (`ImageModal.tsx`).
- **Criterio de aceptación:** El menú `•••` muestra líneas divisorias centradas de extremo a extremo sin raya bajo *"Cerrar"*, cierra con `Escape`/backdrop y copia el enlace correctamente en escritorio.

---

### Tarea 4 — Modal de Comentarios y Selector de Emojis (`ComentariosModal`, `ComentarioItem`, `EmojiPicker`)

- **Objetivo:** Pulir la interacción, el aspecto del selector de emojis visto en `124526.png` y la accesibilidad táctil en comentarios.
- **Archivos a modificar:**
  - `src/app/components/ComentariosModal.tsx`
  - `src/app/components/ComentarioItem.tsx`
  - `src/app/components/EmojiPicker.tsx`
  - `src/app/ui/EmojiPicker.module.css`
  - `src/app/ui/posteos/ComentariosModal.module.css`
- **Cambios detallados:**
  - [x] En `ComentariosModal.tsx`:
    - Añadir cierre por clic en el backdrop y tecla `Escape` (cuando `showEmojiPicker` sea `false`), y reemplazar `.btn-close` por un botón con `FiX` (`size={20}`, 44×44 px) consistente con los demás modales.
    - Renderizar el contenedor `<div className="px-3 pb-2">` del `EmojiPicker` solo cuando `showEmojiPicker` sea `true`.
    - Sustituir `#ccc` en `ComentariosModal.module.css:24` por `var(--tlx-borde)` o `var(--tlx-texto-secundario)` con opacidad.
  - [x] En `ComentarioItem.tsx`: ampliar el área táctil del botón eliminar (`FiTrash2`) a 44 px (decisión del 2026-12-16) (usando padding o pseudo-elemento sin ensanchar la fila).
  - [x] En `EmojiPicker.tsx` y `EmojiPicker.module.css`:
    - Distinguir la pestaña *Recientes* con un icono Feather `FiClock` (`size={16}`) en lugar de repetir el primer emoji reciente (`😍`), y abrir por defecto en *Frecuentes* si *Recientes* tiene menos de 8 emojis (evitando que el panel se vea vacío como en `124526.png`).
    - Evitar que hacer clic en el botón `FiSmile` mientras el picker está abierto lo cierre y reabra en el mismo evento.
    - Reemplazar `#f0f0f0`, `#f5f5f5` y `#fff3e0` por `var(--tlx-borde)`, `var(--tlx-fondo-gris)` y `var(--tlx-beige-suave)`, encapsulando `:hover` en `@media (hover: hover)`.
- **Criterio de aceptación:** `ComentariosModal` y `EmojiPicker` cierran limpiamente con `FiX`, backdrop, `Escape` y segundo clic en `FiSmile`, sin colores fuera de `--tlx-*` ni panel vacío al abrir emojis.

---

### Tarea 5 — Pantalla de Notificaciones (`/notificaciones`)

- **Objetivo:** Alinear los chips de filtro, el estado leído/no leído y el menú de cada notificación en `124615.png` al estándar visual de TlaxApp.
- **Archivos a modificar:**
  - `src/app/components/notifications/Notificaciones.tsx`
  - `src/app/components/notifications/NotificacionItem.tsx`
- **Cambios detallados:**
  - [x] **Chips de filtro (`Notificaciones.tsx:106-119`):** cambiar el filtro activo de `btn-dark` (negro) a píldora de marca (fondo `var(--tlx-beige)`, borde `var(--tlx-beige)`, texto `var(--tlx-cafe)`, `fw-semibold`) e inactivos con fondo `var(--tlx-fondo)`, borde `var(--tlx-borde)` y texto `var(--tlx-texto)`, con área táctil >= 44 px (o pseudo-elemento vertical).
  - [x] **Acciones masivas (`Notificaciones.tsx:123-168`):** estilizar *"Marcar todas como leídas"* y *"Eliminar todas"* de forma limpia y equilibrada (ocultando o atenuando la barra cuando la lista total está vacía, y evitando que el borde rojo domine la pantalla en reposo).
  - [x] **Tarjetas (`NotificacionItem.tsx`):**
    - No leídas: fondo `var(--tlx-beige-suave)` con un punto indicador circular (`8×8 px` en `var(--tlx-beige-hover)` o `var(--tlx-cafe-enlace)`) en lugar del badge rojo `bg-danger` *"No leído"*.
    - Leídas: fondo blanco `var(--tlx-fondo)` con texto normal (no apagado sobre gris).
    - Añadir `object-fit-cover` al avatar (`línea 93`) y mostrar nombre + apellido cuando estén disponibles.
    - En el menú `⋮`: asegurar botón de **44×44 px** con `aria-label="Opciones de notificación"`, cerrar el menú al hacer clic fuera o pulsar `Escape`, y mostrar texto explícito `<FiTrash2 size={16} /> Eliminar` dentro de la opción.
  - [x] Mejorar el estado vacío con icono `FiBell` (`size={40}`, `--tlx-texto-secundario`).
- **Criterio de aceptación:** La pantalla `/notificaciones` usa la paleta beige/café en sus filtros y estados no leídos, sus avatares no se deforman y el menú contextual muestra *"Eliminar"* y cierra al hacer clic fuera.

---

### Tarea 6 — Modales Crear, Editar y Reportar Publicación (`124646.png`)

- **Objetivo:** Sustituir los emojis usados como iconos de interfaz, estandarizar botones (`btn-tlx` / `btn-outline-secondary`) y mejorar el comportamiento responsivo a 360 px.
- **Archivos a modificar:**
  - `src/app/components/CrearPosteoModal.tsx`
  - `src/app/ui/posteos/CrearPosteoModal.module.css`
  - `src/app/components/posteo/EditarPosteoModal.tsx`
  - `src/app/components/reportes/ModalReportePublicacion.tsx`
  - `src/app/ui/globals.css` (retirar `.btnPublicarDescartar` si queda sin uso)
- **Cambios detallados:**
  - [x] Reemplazar emojis de interfaz por iconos Feather (`react-icons/fi`):
    - En la zona de arrastrar imagen (`CrearPosteoModal.tsx:156`): cambiar `📸` y la animación `bounce` infinita por `<FiCamera size={40} />` en `var(--tlx-cafe-enlace)`.
    - En ubicación y ayuda de Google Maps (`CrearPosteoModal.tsx:281, 286, 288, 342` y `EditarPosteoModal.tsx:456, 462, 464, 516`): cambiar `📍`, `✨` y `🖐️` por `FiMapPin`, `FiNavigation` y `FiCheck`.
  - [x] Estandarizar botones de pie de modal:
    - Cambiar todos los `btn btn-secondary` de *"Cancelar"* a `btn btn-outline-secondary` (en `CrearPosteoModal`, submodal *Descartar*, `EditarPosteoModal` y `ModalReportePublicacion`).
    - Cambiar `.btnPublicarDescartar` por `btn btn-tlx` (con opacidad reducida clara cuando `disabled={!file || loading}` para que en `124646.png` se distinga que falta elegir imagen; en el submodal *Descartar*, usar `btn btn-danger`).
  - [x] Añadir `modal-dialog-scrollable` en `CrearPosteoModal.tsx:140`, cierre con `Escape`/backdrop (respetando la confirmación de descarte si hay archivo o texto), y restringir `accept="image/jpeg,image/png,image/webp"` en los inputs de archivo (salvo cámara móvil si requiere `image/*` en iOS).
  - [x] Convertir las opciones de *Visibilidad* (*Público* / *Solo perfil*) en `<button type="button" aria-pressed={...}>` reales con layout `flex-column flex-sm-row` para que no se aprieten a 360 px.
- **Criterio de aceptación:** `CrearPosteoModal` y `EditarPosteoModal` no tienen emojis de interfaz ni botones grises `btn-secondary`, muestran *"Publicar"* claramente deshabilitado sin imagen y se desplazan sin cortarse a 360 px.

---

### Tarea 7 — Unificación de encabezados y estructura de `/configuracion` y sus 7 subpáginas (`124714.png`–`125050.png`)

- **Objetivo:** Corregir el título descentrado de `Configuración`, unificar la barra superior `sticky` con botón *Volver* de las 7 subpáginas, homogeneizar las tarjetas y asegurar espacio para el menú inferior en móvil.
- **Archivos a modificar:**
  - `src/app/components/Configuraciones.tsx`
  - `src/app/components/EditarPerfil.tsx`
  - `src/app/components/configuracion/cambiar-password/CambiarPassword.tsx`
  - `src/app/components/configuracion/sesiones-activas/SesionesActivas.tsx`
  - `src/app/components/configuracion/eliminar-cuenta-usuario/EliminarCuenta.tsx`
  - `src/app/components/configuracion/notificaciones/ConfiguracionNotificaciones.tsx`
  - `src/app/components/configuracion/ayuda-y-soporte/AyudaSoporte.tsx`
  - `src/app/configuracion/faq/page.tsx`
  - (Opcional recomendado) Crear componente compartido `src/app/components/configuracion/HeaderConfiguracion.tsx`
- **Cambios detallados:**
  - [x] Crear/aplicar un encabezado único para las pantallas de configuración:
    - `position: sticky; top: 56px; z-index: 1010;` sobre `var(--tlx-fondo)` con `border-bottom`.
    - En `/configuracion` (sin botón *Volver*): título `<h1>` centrado real (eliminar `<div style={{ width: '32px' }}></div>` de `Configuraciones.tsx:23`).
    - En las 7 subpáginas (con botón *Volver*): botón `<button type="button" aria-label="Volver">` de **44×44 px** a la izquierda y un espaciador simétrico de `44px` (`aria-hidden="true"`) a la derecha para que el título `<h1>` quede matemáticamente centrado en cualquier ancho (con fallback a `router.push("/configuracion")` si no hay historial interno).
  - [x] Asegurar `min-vh-100 pb-5 pb-md-0` y el mismo contenedor de tarjeta (`maxWidth: 520px`, `bg-white shadow-sm rounded-4 p-4 border`, mismo `py-4 px-3`) en todas las subpáginas.
  - [x] En `Configuraciones.tsx`:
    - Quitar la clase inexistente `material-symbols-outlined` de los `FiChevronRight`.
    - Cambiar `"FAQ (Preguntas frecuentes)"` por `"Preguntas frecuentes"`.
    - En el modal *"Confirmar cierre de sesión"*, cambiar `btn-secondary` a `btn-outline-secondary` y añadir cierre con `FiX`, backdrop y tecla `Escape`.
- **Criterio de aceptación:** Al navegar entre `/configuracion` y cualquiera de sus 7 subpáginas, el encabezado permanece fijo a la misma altura con el título perfectamente centrado, las tarjetas comparten ancho/bordes/espaciado y el menú inferior móvil nunca tapa el final.

---

### Tarea 8 — Formulario de Editar Perfil (`124756.png`)

- **Objetivo:** Eliminar la alerta azul `alert-info` y los estados verdes `is-valid` en reposo, unificar los campos del formulario y validar fechas coherentes.
- **Archivos a modificar:**
  - `src/app/components/configuracion/editar-perfil/PerfilHeader.tsx`
  - `src/app/components/configuracion/editar-perfil/PerfilForm.tsx`
  - `src/app/hooks/useEditarPerfil.ts`
  - `src/app/ui/configuracion/editar-perfil/EditarPerfil.module.css`
- **Cambios detallados:**
  - [x] **Sin azul (`PerfilForm.tsx:65-145`):** cambiar `type="info"` (`alert-info`) en `CollapsibleAlert` por `alert-tlx` (y `alert-warning` / `alert-success` alineados a variables de aviso/éxito).
  - [x] **Quitar verde permanente (`PerfilForm.tsx:41-60`):** eliminar `is-valid` y `<div className="valid-feedback">Válido</div>` en campos no modificados; mostrar estado de error (`is-invalid`) solo cuando exista `errors[name]`.
  - [x] **Unificar campos y alineación:**
    - Alinear `<label>` y mensajes de error a la izquierda (`text-start`) en lugar de heredar `text-center`.
    - Usar `form-control` y `form-select` estándar (`1rem` = 16 px, seguro en Safari iOS) en **todos** los campos del formulario, eliminando la mezcla con `form-control-lg` / `form-select-lg`, y agregar `htmlFor` / `id` en *Correo*, *Entidad*, *Municipio* y *Género*.
  - [x] **Validación de `fecha_nacimiento` (`useEditarPerfil.ts:28-31` y `PerfilForm.tsx:147`):** añadir atributo `max` (y `min`, ej. `1900-01-01`) en el `<input type="date">` y validación en `perfilSchema` para impedir fechas futuras o menores a la edad mínima permitida: **18 años**, según los Términos §3.1 (decisión del 2026-12-16) (evitando casos como `15/12/2026`).
  - [x] **Encabezado del formulario (`PerfilHeader.tsx`):** quitar la cursiva `<em>` en `@usuario` (usar texto normal en `--tlx-texto-secundario`), corregir `object-cover` → `object-fit-cover`, y añadir `type="button"` y `aria-label="Cambiar foto de perfil"` al botón circular `FiCamera` (44×44 px).
  - [x] **Botón `"Guardar cambios"` (`PerfilForm.tsx:209-218`):** quitar el padding horizontal extra `p-4` que lo hace más angosto que los inputs (usar `pt-3 mt-4 border-top`), reemplazar `.btnGuardarCambiarMedium` por `btn btn-tlx w-100`, y deshabilitarlo también cuando el usuario no haya hecho ningún cambio respecto a los datos iniciales (`!hayCambios`).
- **Criterio de aceptación:** `Editar perfil` cumple 100 % el estándar sin azul ni verde innecesario, todos sus campos miden lo mismo con labels a la izquierda, rechaza fechas futuras y el botón *Guardar cambios* ocupa todo el ancho de la tarjeta.

---

### Tarea 9 — Subpáginas de Seguridad y Soporte (`CambiarPassword`, `SesionesActivas`, `EliminarCuenta`, `AyudaSoporte`, `FAQ`)

- **Objetivo:** Corregir los detalles visuales, de accesibilidad y de copy en las 5 subpáginas restantes (`124828.png`–`125050.png`).
- **Archivos a modificar:**
  - `src/app/components/configuracion/cambiar-password/CambiarPassword.tsx`
  - `src/app/components/configuracion/sesiones-activas/SesionesActivas.tsx`
  - `src/app/components/configuracion/eliminar-cuenta-usuario/EliminarCuenta.tsx`
  - `src/app/components/configuracion/ayuda-y-soporte/AyudaSoporte.tsx`
  - `src/app/configuracion/faq/page.tsx`
- **Cambios detallados:**
  - [x] **`CambiarPassword.tsx` (`124828.png`):**
    - Eliminar el `<div className="mt-3" />` suelto (`línea 211`) aplicando margen solo dentro de `PasswordRequisitos` cuando `visible === true`, para que los 3 campos tengan separación idéntica.
    - Usar `form-control` estándar (`1rem`), quitar `tabIndex={-1}` del botón `FiEye` y darle `width: 44px; height: 44px; right: 2px;` para cumplir área táctil y navegación por teclado.
  - [x] **`SesionesActivas.tsx` (`124856.png`):**
    - Si `sesion.ipUltima` corresponde a loopback local (`0:0:x:x:x:x:x:x`, `::1`, `127.0.0.1`), mostrar `"Red local"` (u omitir la línea críptica) y conservar `IP ...` para IPs públicas normales.
    - Ajustar el botón `FiEye` del formulario *Cerrar todas las demás sesiones* a 44×44 px sin `tabIndex={-1}`.
  - [x] **`EliminarCuenta.tsx` (`124946.png`):**
    - Corregir el texto descriptivo (`líneas 126-129`) quitando *"mensajes"* → *"se borrarán permanentemente tus publicaciones, comentarios, me gusta, seguidores y toda tu información asociada"*.
    - Cambiar los `<p>` por `<label htmlFor>` alineados a la izquierda (`text-start`) e inputs alineados a la izquierda, igual que en el resto de formularios.
    - Añadir botón `FiEye` / `FiEyeOff` (44×44 px) al campo `"Contraseña actual"`.
  - [x] **`AyudaSoporte.tsx` (`125031.png`):**
    - Asociar `<label htmlFor>` con `id` en ambos campos y usar `form-label fw-medium` (en lugar de `small text-muted`).
  - [x] **`faq/page.tsx` (`125050.png`):**
    - Quitar el tope rígido `maxHeight: "200px"` que puede cortar respuestas en 360 px (usar render condicional o transición CSS con `grid-template-rows: 0fr / 1fr`), añadir `type="button"`, `aria-expanded={isOpen}` y altura mínima de 44 px a cada pregunta.
    - Actualizar las respuestas de *"¿Cómo reporto una publicación o usuario?"* (explicando el botón *Reportar publicación* del menú `•••` en cada posteo) y *"¿Cómo elimino mi cuenta?"* (indicando la ruta directa *Configuración > Eliminar cuenta*).
- **Criterio de aceptación:** Los formularios de seguridad comparten alineación, tamaño de letra y botón `FiEye` accesible de 44×44 px; `Eliminar cuenta` y `FAQ` describen con exactitud las funciones reales de TlaxApp y ninguna respuesta del acordeón se corta en móvil.

---

### Pendientes detectados durante la implementación

- [x] **Error de carga en `/favoritos`** (detectado en la Tarea 1): `Favoritos.tsx` solo escribe el fallo en consola, así que un error de red o `500` se muestra como *"Aún no tienes favoritos guardados"*. Debe mostrar un mensaje de error y un botón *"Reintentar"* (regla de `estandar-diseno`: un error nunca se muestra como lista vacía).
- [x] **Ayuda pública desactualizada** (detectado en la Tarea 9): `/legal/preguntas-frecuentes` y `/que-es-tlaxapp` ya dicen que el acceso anticipado cerró y que TlaxApp abrirá pronto al público; el tiempo de respuesta de soporte es de 24 a 48 horas en todos los textos.
- [ ] **Textos del día del lanzamiento:** al abrir el registro, actualizar cómo crear una cuenta en `/legal/preguntas-frecuentes` y `/que-es-tlaxapp`.
- [x] **Edad mínima contradictoria en los textos legales** (detectado antes de la Tarea 8): los Términos (§3.1) exigen 18 años; la Política de Privacidad acepta también a menores con consentimiento de sus padres o tutores. Resuelto: la Política de Privacidad (§10) también exige 18 años.

---

## 4. Orden sugerido y matriz de independencia

| Orden | Tarea | Archivos compartidos con otra tarea | ¿Implementable por separado? |
|---|---|---|---|
| 1 | **Tarea 1** — Shell global, foco `.btn-close` y marco `min-vh-100` | `globals.css` (bloques distintos a Tarea 2 y 6), `Notificaciones.tsx` (1 clase con Tarea 5) | Sí (base recomendada) |
| 2 | **Tarea 7** — Encabezados `sticky` y tarjetas de `/configuracion/*` | Cabeceras de las vistas de Tareas 8 y 9 | Sí (recomendada antes de 8 y 9) |
| 3 | **Tarea 8** — Formulario `EditarPerfil` (sin azul ni verde fijo) | Solo `EditarPerfil.tsx` (cabecera en Tarea 7) | Sí |
| 4 | **Tarea 9** — `CambiarPassword`, `Sesiones`, `EliminarCuenta`, `Ayuda`, `FAQ` | Cabeceras en Tarea 7 | Sí |
| 5 | **Tarea 5** — Pantalla `/notificaciones` (chips y tarjetas) | `Notificaciones.tsx` (1 línea con Tarea 1) | Sí (paralelizable) |
| 6 | **Tarea 2** — `PosteoCard` y `LikeButton` en el feed | `globals.css` (solo `.like-button`) | Sí (paralelizable) |
| 7 | **Tarea 3** — `ModalOpcionesPublicacion` y `ModalLikesUsuarios` | Ninguno | Sí (paralelizable) |
| 8 | **Tarea 4** — `ComentariosModal` y `EmojiPicker` | Ninguno | Sí (paralelizable) |
| 9 | **Tarea 6** — `CrearPosteoModal`, `EditarPosteoModal` y `ModalReporte` | `globals.css` (solo retiro final de `.btnPublicarDescartar`) | Sí (paralelizable) |

---

## 5. Checklist de verificación por tarea y cierre

- [x] Auditoría automática de líneas nuevas (`estandar-diseno`):
  ```bash
  git diff -U0 -- src | grep -E '^\+' | grep -nEi '#[0-9a-f]{3,8}\b|rgba?\(|btn-(outline-)?primary|(text|bg)-primary|alert-info|form-control-sm|100vh|font-family|react-icons/(fa|md|bs|io|ai)'
  ```
- [x] Compilación limpia con `pnpm build`.
- [x] Ejecución de `verificar-pantalla` (`.claude/skills/verificar-pantalla/scripts/verificar.mjs`) a **360, 390, 768 y 1280 px** para cada pantalla/modal modificado y lectura visual de los `resumen-<caso>.png`.
- [x] Prueba manual final en un **iPhone real (Safari / PWA)**: foco sin zoom en campos (>= 16 px), botones sin texto azul de iOS, cierre de modales y barra inferior `fixed-bottom`.
