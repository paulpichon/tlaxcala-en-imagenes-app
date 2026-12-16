---
title: "Mejoras visuales, de UX y técnicas en el perfil de usuario"
type: plan
status: completed
created: "2026-12-15"
completed: "2026-12-15"
expires: "2027-03-15"
related: "reports/plans/2026-12-09-plan-migracion-estandar-diseno.md"
branch: desarrollo
---

# Plan: mejoras visuales, de UX y técnicas en el perfil de usuario

Plan derivado de la revisión visual de las capturas en `imagenes_perfil_usuario/` (`perfil_768px (2).png` y `perfil_usuario_PC_.png`) contrastada contra el código actual de `/(perfil)/[url]` y la guía `.claude/skills/estandar-diseno/SKILL.md`.

---

## 1. Diagnóstico completo (análisis visual + código)

### A. Problemas visuales observados en las capturas

1. **Miniaturas de la cuadrícula pixeladas / «aserradas» (`perfil_768px (2).png` y `perfil_usuario_PC_.png`)**
   - **Síntoma:** Los bordes diagonales de las fotos (torre, rostro, tirantes) se ven dentados y con poca definición, sobre todo en `< 768px` donde cada columna ocupa media pantalla.
   - **Causa en código:**
     - `src/app/ui/perfil/perfil.module.css:66` define `image-rendering: pixelated;`, desactivando el suavizado al escalar.
     - `src/app/components/perfil/PublicacionesUsuarioGrid.tsx:239-240` pide `<Image width={200} height={200}>` sin prop `sizes`, mientras que `gridLoader` (`src/lib/cloudinary/cloudinaryLoader.ts:84-87`) limita `cap: 400`. En pantallas Retina/2x–3x una celda de media pantalla requiere ~500–750 px físicos.
     - `PublicacionesUsuarioGrid.tsx:244` pone `priority` en **todas** las imágenes del `.map()`, anulando el *lazy loading* de la galería completa.

2. **Marco gris central en PC con hueco inferior y desborde con scroll (`perfil_usuario_PC_.png`)**
   - **Síntoma:** En escritorio, las líneas verticales grises de `.contenedor_central_contenido` llegan hasta el borde inferior de la ventana (`100dvh`), pero la sección `.publicaciones_usuario.bg-light` termina antes dejando un bloque blanco vacío dentro del marco; y cuando hay muchas publicaciones, el contenido se desborda por debajo del borde gris al hacer scroll.
   - **Causa en código:** `src/app/components/perfil/PerfilUsuarioContainer.tsx:79` fija `style={{ height: "100dvh" }}` (y la línea `56` usa `vh-100` en el estado `loading`). Contradice la convención de `AGENTS.md` (pantallas con `HeaderSuperior` usan `min-vh-100`, nunca altura fija, como hace `src/app/inicio/page.tsx:88`).

3. **Desequilibrio de alineación en móvil / tablet `< 768px` (`perfil_768px (2).png`)**
   - **Síntoma:** El avatar aparece centrado arriba (`col-12 text-center`), pero justo debajo el nombre (`Sam Flores` + insignia `Fundador`), `@sam-flores` y las estadísticas (`Publicaciones · Seguidores · Siguiendo`) quedan pegados a la izquierda.
   - **Causa en código:** `src/app/components/perfil/InformacionUsuarioPerfil.tsx:76-155` centra únicamente la columna de la foto (`text-center`), dejando la columna de información con alineación izquierda en todos los breakpoints.

4. **Bordes de `.card` en las celdas de la galería y franja gris vacía bajo el encabezado**
   - **Síntoma:** Cada foto muestra un borde gris con esquinas redondeadas individuales a pesar de estar pegadas (`row g-0`), generando líneas dobles entre miniaturas. Además, entre la línea divisoria beige del encabezado y las fotos aparece una franja gris (`bg-light`) sin contenido.
   - **Causa en código:**
     - `PublicacionesUsuarioGrid.tsx:234` envuelve cada imagen en `<div className="card position-relative">` (heredando `border` y `border-radius` de Bootstrap `.card`) sin forzar `aspect-ratio: 1 / 1` ni `object-fit: cover`.
     - `PerfilUsuarioContainer.tsx:95-102` aplica `bg-light`, `mt-3`, `mb-5` y deja un `<div className="titulo_contenedor text-center"></div>` vacío.

5. **Hueco muerto bajo `@usuario` sin municipio y leyenda redundante con pocas fotos**
   - **Síntoma:**
     - Entre `@sam-flores` y el separador de estadísticas queda un espacio vacío excesivo.
     - Con solo 3 publicaciones ya se muestra *"No hay más publicaciones para mostrar."* al pie.
   - **Causa en código:**
     - `InformacionUsuarioPerfil.tsx:128-130` renderiza siempre `<p className="text-muted small">{usuario.lugar_radicacion?.nombreMunicipio || ""}</p>`, conservando márgenes aunque venga vacío.
     - `PublicacionesUsuarioGrid.tsx:270-274` muestra el texto de fin de lista siempre que `!nextUrl && posteos.length > 0`, incluso cuando nunca hubo una segunda página.

### B. Carencias de UX e inconsistencias con el estándar visual

6. **Perfil propio sin acceso a «Editar perfil» ni pista visual para cambiar foto**
   - **Síntoma:** En ambas capturas (perfil propio) no existe botón para editar datos del perfil ni indicador de que tocar el avatar abre el cambio de foto.
   - **Causa en código:** En `InformacionUsuarioPerfil.tsx:13, 34, 78-98` están declarados `FiCamera` y el estado `hover`, pero **nunca se usan en el JSX**. Además, en pantallas táctiles (iPhone/Android) el hover no existe y el contenedor de la foto es un `<div>` con `onClick` (inaccesible por teclado y lectores de pantalla).

7. **Botón «Dejar de seguir» en rojo puro en «Nuevos usuarios» (`perfil_usuario_PC_.png`) y en encabezado**
   - **Síntoma:** En la barra derecha de PC, el botón *"Dejar de seguir"* de *Usuario Cinco* aparece en rojo brillante (`red`), desentonando con la paleta beige/café y compitiendo visualmente con el contenido principal.
   - **Causa en código:**
     - `src/app/components/NuevosUsuariosRegistrados.tsx:56-60` usa `FollowButton` normal con `className="btn-sidebar"` en lugar de la variante `compacto` (`"Seguir"` / `"Siguiendo"`), y en las líneas `36` y `48` usa `<a href>` en vez de `<Link href>` (provocando recarga completa del navegador).
     - `src/app/ui/perfil/perfil.module.css:18-21` usa `color: red; border: 1px solid red;` literal (fuera de las variables `--tlx-*`) y sin `border-radius` ni padding propios en `btn_seguir_usuario` / `btn_dejarSeguir_usuario`.

8. **Falta de feedback al tocar una miniatura de la cuadrícula**
   - **Causa en código:** `PublicacionesUsuarioGrid.tsx:160-172` ejecuta `await apiGet('/api/posteos/post/:id')` **antes** de abrir `ImageModal`. En conexiones lentas no hay spinner ni cambio visual sobre la foto tocada (y permite toques repetidos mientras carga).

### C. Bugs y deuda técnica detectados en los componentes del perfil

9. **Clases de Tailwind inexistentes en un proyecto Bootstrap 5.3**
   - `InformacionUsuarioPerfil.tsx:141, 149` usa `cursor-pointer` en *Seguidores* y *Siguiendo*: esa clase no existe ni en Bootstrap 5.3 ni en `globals.css`, por lo que en escritorio no aparece el cursor de mano; además son `<div>` con `onClick` en lugar de `<button type="button">`.
   - `InformacionUsuarioPerfil.tsx:95` usa `object-cover` (Tailwind) en lugar de `object-fit-cover` (Bootstrap 5.3).

10. **Bug en el contador «Publicaciones» al eliminar o reportar con paginación**
    - `PublicacionesUsuarioGrid.tsx:186` llama `onPostCountChange?.(posteos.length - 1)`. Si el perfil tiene 40 publicaciones en total pero solo se cargó la primera página (ej. 12), al borrar o reportar una el contador del encabezado salta de **40** a **11**.

11. **Modales del perfil fuera del estándar (`FollowersModal`, `FollowingModal`, `CambiarImagenModal`)**
    - `src/app/components/perfil/FollowersModal.tsx:81` y `FollowingModal.tsx:81`: tienen `width: "400px"` fijo (sin `maxWidth` para pantallas de 360 px), carecen de botón `FiX` y soporte de tecla `Escape`, muestran `url` sin `@` arriba y el nombre abajo (invertido respecto al resto de la app), usan `FollowButton` ancho en vez de `compacto`, y silencian errores de red solo en `console.error`.
    - `src/app/components/CambiarImagenModal.tsx:187, 204, 211`: usa `btn-secondary`, `btnPublicarDescartar` y `btn-light btn-sm` en lugar de `btn btn-outline-secondary` y `btn btn-tlx`, no cierra con `Escape`/backdrop/`FiX`, y no libera el blob previo con `URL.revokeObjectURL`.

---

## 2. Reglas transversales al implementar

Antes de ejecutar cualquiera de las tareas siguientes, cargar la skill **`estandar-diseno`** (`.claude/skills/estandar-diseno/SKILL.md`):

- Usar exclusivamente variables `--tlx-*` de `src/app/ui/globals.css` (cero hex nuevos, cero `red`/`white` literales, cero clases azules `*-primary`).
- Iconos únicamente de `react-icons/fi` (Feather).
- Áreas táctiles mínimas de **44×44 px** en botones e iconos interactivos.
- Efectos `:hover` llamativos dentro de `@media (hover: hover)`.
- Altura `min-vh-100` en pantallas con `HeaderSuperior`; en modales con tope de alto usar `vh` seguido de `dvh`.

---

## 3. Plan de tareas independientes

Cada tarea está diseñada para poder implementarse y probarse en un commit propio sin dejar la app en estado intermedio.

### Tarea 1 — Layout del contenedor del perfil (`min-vh-100` y limpieza del marco en PC)

- **Objetivo:** Corregir el hueco inferior y el desborde del borde gris en escritorio, y limpiar contenedores vacíos entre encabezado y cuadrícula.
- **Archivos a modificar:**
  - `src/app/components/perfil/PerfilUsuarioContainer.tsx`
- **Independencia:** Total (no choca con estilos internos del encabezado ni de las tarjetas).
- **Cambios detallados:**
  - [x] En el estado `loading` (`línea 56`), cambiar `vh-100` por `min-vh-100`.
  - [x] En `.contenedor_central_contenido` (`línea 79`), eliminar `style={{ height: "100dvh" }}` y agregar la clase `min-vh-100` para que el borde lateral de escritorio acompañe toda la altura real del contenido (igual que `/inicio`).
  - [x] En `.publicaciones_usuario` (`líneas 95-115`), quitar `bg-light`, el `<div className="titulo_contenedor text-center"></div>` vacío y el exceso de wrappers/márgenes, dejando un padding inferior suficiente (`pb-5 mb-4 mb-md-0`) para que la barra `fixed-bottom` en móvil nunca tape la última fila de fotos.
- **Criterio de aceptación:** En PC (`>= 768px`), con 0, 3 o 30 fotos, el marco gris llega limpio hasta el final de la página sin huecos grises ni contenido desbordado fuera del borde.

---

### Tarea 2 — Encabezado del perfil: alineación responsive, municipio condicional y estadísticas accesibles

- **Objetivo:** Lograr simetría visual en móvil (`< 768px`), eliminar el hueco cuando no hay municipio y hacer accesibles los contadores de *Seguidores* y *Siguiendo*.
- **Archivos a modificar:**
  - `src/app/components/perfil/InformacionUsuarioPerfil.tsx`
  - `src/app/ui/perfil/perfil.module.css`
- **Independencia:** Puede hacerse por separado; si se ejecuta junto con la Tarea 3 (mismo archivo), aplicar en secuencia.
- **Cambios detallados:**
  - [x] **Alineación simétrica:** centrar bloque de nombre + insignia, `@url`, municipio y fila de estadísticas en `< 768px` (`text-center`, `justify-content-center`) y alinearlos a la izquierda desde `768px` (`text-md-start`, `justify-content-md-start`).
  - [x] **Avatar con Bootstrap real:** reemplazar `object-cover` por `object-fit-cover` en `<Image>` (`línea 95`), con un borde sutil `1px solid var(--tlx-borde)`.
  - [x] **Municipio condicional:** renderizar el municipio **solo si** `usuario.lugar_radicacion?.nombreMunicipio` tiene valor, acompañado del icono `FiMapPin` (`size={14}`) en `--tlx-texto-secundario`. Si no hay municipio, no renderizar etiqueta vacía.
  - [x] **Contadores accesibles:** convertir *Seguidores* y *Siguiendo* de `<div className="stat-item cursor-pointer">` a `<button type="button" className={perfil.btn_estadistica}>` sin borde ni fondo, con `cursor: pointer`, altura mínima táctil de 44 px y feedback sutil en `@media (hover: hover)`. Mantener *Publicaciones* como elemento no interactivo con la misma tipografía y alineación.
- **Criterio de aceptación:** A 360 px y 767 px el encabezado se ve equilibrado y sin huecos muertos; en PC (`>= 768px`) mantiene el layout horizontal a dos columnas y los contadores muestran cursor de mano y responden a `Tab` + `Enter`.

---

### Tarea 3 — Acciones de perfil propio («Editar perfil» + `FiCamera`) y botón «Seguir» del perfil ajeno

- **Objetivo:** Hacer evidente cómo cambiar la foto y editar los datos en el perfil propio, y alinear el botón *Seguir / Siguiendo* de perfiles ajenos al estándar `--tlx-*`.
- **Archivos a modificar:**
  - `src/app/components/perfil/InformacionUsuarioPerfil.tsx`
  - `src/app/components/FollowButton.tsx`
  - `src/app/ui/perfil/perfil.module.css`
- **Independencia:** Independiente de la cuadrícula y modales; comparte `InformacionUsuarioPerfil.tsx` y `perfil.module.css` con la Tarea 2.
- **Cambios detallados:**
  - [x] **Avatar en perfil propio:** cuando `isOwnProfile` sea `true`, envolver la foto en un `<button type="button" aria-label="Cambiar foto de perfil">` sin estilos nativos de caja y mostrar en la esquina inferior derecha una insignia circular fija (32×32 px, fondo `--tlx-beige`, icono `FiCamera` `size={16}` en `--tlx-cafe`, borde `2px solid var(--tlx-fondo)`), visible siempre sin depender de hover. Eliminar el estado `hover` sin uso (`línea 34`).
  - [x] **Botón «Editar perfil»:** cuando `isOwnProfile` sea `true`, mostrar junto al nombre (en la misma posición donde aparece `FollowButton` en perfiles ajenos) un `<Link href="/configuracion/editar-perfil">` con estilo secundario acorde al estándar (borde `--tlx-borde`, texto `--tlx-texto`, radio `--tlx-radio-pildora` o `btn btn-outline-secondary`, área táctil >= 44 px, con icono `FiEdit2` `size={14}` opcional).
  - [x] **Estilos de `FollowButton` no compacto (`perfil.module.css:12-22`):** eliminar `color: red; border: 1px solid red;`. Dar a `.btn_seguir_usuario` y `.btn_dejarSeguir_usuario` forma consistente (altura mínima táctil, `padding: 6px 16px`, `border-radius: var(--tlx-radio-pildora)`, `font-weight: 600`, `font-size: var(--tlx-letra-sm)`):
    - *Seguir:* fondo `--tlx-beige`, borde `--tlx-beige`, texto `--tlx-cafe` (hover `--tlx-beige-hover` dentro de `@media (hover: hover)`).
    - *Dejar de seguir / Siguiendo:* fondo `--tlx-fondo`, borde `--tlx-borde`, texto `--tlx-texto-secundario` (en hover de escritorio puede cambiar borde/texto a `--tlx-peligro` sutilmente, sin quedar rojo chillón en reposo).
- **Criterio de aceptación:** En el perfil propio se distingue de inmediato cómo cambiar foto y cómo ir a editar perfil tanto en iPhone como en PC; en un perfil ajeno los estados *Seguir* y *Dejar de seguir* respetan la paleta `--tlx-*`.

---

### Tarea 4 — Cuadrícula de publicaciones: nitidez, diseño limpio, estado de apertura y fix del contador

- **Objetivo:** Eliminar el pixelado de las miniaturas, limpiar los bordes de la galería, dar respuesta visual inmediata al tocar una foto y corregir el conteo al eliminar/reportar con paginación.
- **Archivos a modificar:**
  - `src/lib/cloudinary/cloudinaryLoader.ts`
  - `src/app/ui/perfil/perfil.module.css`
  - `src/app/components/perfil/PublicacionesUsuarioGrid.tsx`
  - `src/app/components/perfil/PerfilUsuarioContainer.tsx`
  - `src/types/types.ts`
- **Independencia:** Independiente de las Tareas 2, 3, 5, 6 y 7.
- **Cambios detallados:**
  - [x] **Nitidez de imagen:**
    - Borrar `image-rendering: pixelated;` de `img.imagen_grid_perfil_usuario` en `perfil.module.css:66` y añadir `object-fit: cover; aspect-ratio: 1 / 1; display: block;`.
    - Subir `cap` de `gridLoader` (`cloudinaryLoader.ts:84-87`) de `400` a `600`.
    - En `PublicacionesUsuarioGrid.tsx:235-245`, pasar `sizes="(max-width: 767px) 33vw, 200px"` (o `50vw` si se conservan 2 columnas en móvil) y aplicar `priority={index < 6}` únicamente a las primeras 6 fotos.
  - [x] **Diseño de cuadrícula limpia:**
    - Quitar la clase Bootstrap `card` de cada celda (`línea 234`, que metía borde gris y `border-radius`).
    - Usar una cuadrícula CSS o `row` con separación fina (`gap: 2px` o `3px` sobre `--tlx-fondo`), evaluando `3 columnas` desde móvil (`grid-template-columns: repeat(3, 1fr)`) para estándar de galería fotográfica y menor estiramiento de miniaturas.
  - [x] **Feedback al abrir publicación:**
    - Agregar estado `openingPostId: string | null` en `PublicacionesUsuarioGrid`. Mientras `openFirstModal` espera `GET /api/posteos/post/:id`, bloquear clics adicionales y mostrar un velo semitransparente con un `spinner-border spinner-border-sm` centrado sobre la miniatura tocada.
  - [x] **Mensaje de fin de lista:**
    - Mostrar *"No hay más publicaciones para mostrar."* **solo** si el usuario llegó a paginar al menos una vez (`fetchedPages.current.size > 0`), ocultándolo cuando un perfil tiene pocas fotos que caben en la primera carga. Mejorar también el estado vacío (*"Este usuario aún no tiene publicaciones"*) con un icono `FiCamera` o `FiImage` (`size={40}`) en `--tlx-texto-secundario`.
  - [x] **Fix del contador al eliminar o reportar:**
    - Cambiar `onPostCountChange` (o agregar `onPostRemoved?: () => void` / aceptar actualizador funcional en `PublicacionesUsuarioProps`) para que `removerPosteoDelGrid` reste `1` al `totalPosteos` real (`setTotalPosteos((prev) => Math.max(0, (prev ?? 1) - 1))`) en lugar de enviar `posteos.length - 1`.
- **Criterio de aceptación:** Las fotos se ven nítidas en pantallas Retina y escritorio, sin bordes `.card` duplicados, con indicador inmediato al tocar una foto y sin desajustar el total cuando hay más de una página.

---

### Tarea 5 — Modales de Seguidores y Seguidos (`FollowersModal` y `FollowingModal`)

- **Objetivo:** Adaptar ambos modales a móviles de 360 px, unificar su jerarquía visual con el resto de la app y añadir controles de cierre y manejo de errores.
- **Archivos a modificar:**
  - `src/app/components/perfil/FollowersModal.tsx`
  - `src/app/components/perfil/FollowingModal.tsx`
- **Independencia:** 100 % independiente de todas las demás tareas.
- **Cambios detallados:**
  - [x] Reemplazar estilos en línea rígidos (`width: "400px"`, `maxHeight: "500px"`, `background: "white"`) por dimensiones responsivas (`width: "min(420px, 92vw)"`, `maxHeight: "80vh"` con `80dvh` en clase CSS, fondo `var(--tlx-fondo)`, radio `var(--tlx-radio-tarjeta)`).
  - [x] Agregar cabecera con título (`Seguidores` / `Siguiendo` —unificar con la etiqueta *"Siguiendo"* del perfil—) y botón de cierre `<button type="button" aria-label="Cerrar">` con `FiX` (`size={20}`) de 44×44 px, además de cerrar al pulsar `Escape`.
  - [x] Unificar cada fila de usuario con el resto de TlaxApp:
    - Avatar `44×44` con `rounded-circle object-fit-cover` y `onClick={onClose}` al navegar a otro perfil.
    - **Nombre Apellido** arriba (`fw-semibold`, `--tlx-texto`) y **`@url`** abajo (`--tlx-letra-sm`, `--tlx-texto-secundario`), con `text-truncate` para que nombres largos no empujen al botón.
    - Usar `<FollowButton compacto nombreUsuario={...} />` para que quepa holgadamente a 360 px.
  - [x] Agregar estado `error: string | null` visible dentro del modal (con opción de reintentar) en lugar de enviar los fallos únicamente a `console.error`.
- **Criterio de aceptación:** Ambos modales se ven sin cortes horizontales a 360 px, tienen botón `FiX`, muestran `@url` con arroba debajo del nombre y manejan estados de carga, vacío y error.

---

### Tarea 6 — Modal «Cambiar imagen de perfil» (`CambiarImagenModal`) alineado al estándar

- **Objetivo:** Migrar los botones y controles de cierre de `CambiarImagenModal` al estándar de diseño y evitar fugas de URLs blob.
- **Archivos a modificar:**
  - `src/app/components/CambiarImagenModal.tsx`
- **Independencia:** 100 % independiente (también beneficia a `/configuracion/editar-perfil` si reutiliza o comparte patrón).
- **Cambios detallados:**
  - [x] Agregar botón `FiX` (`size={20}`, 44×44 px, `aria-label="Cerrar"`) en la esquina superior derecha del modal, cierre al hacer clic en el fondo oscuro y soporte de tecla `Escape` (deshabilitados mientras `loading === true`).
  - [x] Cambiar botones a las clases estándar:
    - *Seleccionar imagen:* botón secundario con borde `--tlx-beige` y texto `--tlx-cafe-enlace` (`FiCamera` `size={18}`), mínimo 44 px de alto (sin `btn-sm`).
    - *Cancelar:* `className="btn btn-outline-secondary"`.
    - *Guardar:* `className="btn btn-tlx"` (en lugar de `btnPublicarDescartar`).
  - [x] Restringir el atributo `accept` del `<input type="file">` a `image/jpeg,image/png,image/webp` (coherente con `src/lib/validaciones.ts`).
  - [x] Revocar con `URL.revokeObjectURL` cualquier blob anterior creado por `URL.createObjectURL` al elegir otra foto o al cerrar el modal.
- **Criterio de aceptación:** El modal cumple el estándar `--tlx-*`, se puede cerrar con `FiX`/backdrop/`Escape` y sus botones tienen 44 px de alto en iOS.

---

### Tarea 7 — Columna derecha en PC («Nuevos usuarios» y bloque lateral)

- **Objetivo:** Eliminar el botón rojo «Dejar de seguir» de la barra lateral vista en `perfil_usuario_PC_.png`, evitar recargas completas al navegar desde sugerencias y limpiar estilos heredados.
- **Archivos a modificar:**
  - `src/app/components/NuevosUsuariosRegistrados.tsx`
  - `src/app/ui/globals.css` (verificar si `.btn-sidebar` queda sin uso para retirarla)
- **Independencia:** 100 % independiente (impacta positivamente tanto en `/(perfil)/[url]` como en `/inicio`).
- **Cambios detallados:**
  - [x] En `NuevosUsuariosRegistrados.tsx:36, 48`, sustituir `<a href={\`/${u.url}\`}>` por `<Link href={\`/${u.url}\`}>` de `next/link`.
  - [x] Añadir `object-fit-cover` al `<Image>` del avatar (`línea 43`) y `text-truncate` (`min-width: 0` en el contenedor flex) al nombre y `@url` para que nombres largos no deformen la fila.
  - [x] Reemplazar `<FollowButton ... className="btn-sidebar" />` por `<FollowButton userId={u._id} initialFollowing={u.isFollowing} compacto nombreUsuario={u.url} />` (píldora estándar *"Seguir"* / *"Siguiendo"* con área táctil de 44 px).
  - [x] Verificar con `grep` si `.btn-sidebar` (`globals.css:264-271`) se usa en algún otro archivo; si no tiene más usos, eliminarla.
  - [x] Revisar el contenedor de `<Publicidad />` en la columna derecha para asegurar que la etiqueta `PUBLICIDAD` y la tarjeta queden centradas y alineadas con la lista de arriba.
- **Criterio de aceptación:** En escritorio (`>= 1200px`), los botones de *Nuevos usuarios* usan la píldora compacta beige/neutra (*Seguir* / *Siguiendo*) sin rojo, y hacer clic en un usuario navega vía SPA sin recargar la pestaña.

---

## 4. Orden sugerido y matriz de independencia

| Orden sugerido | Tarea | Archivos compartidos con otra tarea | ¿Se puede implementar sola? |
|---|---|---|---|
| 1 | **Tarea 1** — Layout y marco `min-vh-100` | `PerfilUsuarioContainer.tsx` (solo cambio mínimo con Tarea 4) | Sí |
| 2 | **Tarea 4** — Cuadrícula, nitidez Cloudinary y contador | `perfil.module.css` (sección grid), `PerfilUsuarioContainer.tsx` | Sí |
| 3 | **Tarea 2** — Encabezado responsive, municipio y stats | `InformacionUsuarioPerfil.tsx`, `perfil.module.css` (con Tarea 3) | Sí |
| 4 | **Tarea 3** — Perfil propio (`FiCamera` + *Editar perfil*) y *Seguir* | `InformacionUsuarioPerfil.tsx`, `perfil.module.css` (con Tarea 2) | Sí |
| 5 | **Tarea 7** — Columna derecha *Nuevos usuarios* | Ninguno | Sí (paralelizable) |
| 6 | **Tarea 5** — `FollowersModal` y `FollowingModal` | Ninguno | Sí (paralelizable) |
| 7 | **Tarea 6** — `CambiarImagenModal` | Ninguno | Sí (paralelizable) |

---

## 5. Checklist de verificación final (cuando se implemente)

- [x] Ejecutar la auditoría de estilos nuevos de `estandar-diseno`:
  ```bash
  git diff -U0 -- src | grep -E '^\+' | grep -nEi '#[0-9a-f]{3,8}\b|rgba?\(|btn-(outline-)?primary|(text|bg)-primary|form-control-sm|100vh|font-family|react-icons/(fa|md|bs|io|ai)'
  ```
- [x] Ejecutar `pnpm build` sin errores de TypeScript ni de Next.js.
- [x] Revisar visualmente a **360 px**, **390 px**, **768 px** y **1280 px** (sin scroll horizontal):
  - Perfil propio con y sin foto, con y sin municipio, con 0, 3 y >12 publicaciones.
  - Perfil ajeno (siguiendo y sin seguir).
  - Modales de *Seguidores*, *Siguiendo* y *Cambiar imagen de perfil*.
- [x] Probar manualmente en un **iPhone real (Safari / PWA)** colores de `<button>`, áreas táctiles de 44×44 px, apertura de selector de foto y que el menú inferior no tape la última fila del grid.
