---
title: "Migración del código existente al estándar de diseño"
type: plan
status: working
created: "2026-12-09"
branch: desarrollo
---

# Migración al estándar de diseño

El estándar vive en `.claude/skills/estandar-diseno/SKILL.md` y sus variables en `src/app/ui/globals.css`. Aquí se lista el código anterior que no cumple. Nada de esto está aplicado.

## Decisiones (2026-12-09)

- Open Sans en toda la app.
- Acción principal en beige; sin azul en la interfaz.
- Texto café `#4A3B2A` sobre beige, nunca blanco.

## Ya aplicado

Todo en producción desde el 2026-12-09. Los puntos sin commit indicado entraron con `e940a81`.

- Variables `--tlx-*` y Open Sans en `body`.
- `button { color: inherit }`: corrige el texto azul de iOS en el menú de opciones de una publicación.
- Botones azules a `btn-tlx` (clase compartida en `globals.css`): cambiar contraseña, restablecer contraseña y acción de `ToastGlobal`. «Reintentar» de sesiones activas usa `btn-outline-secondary`.
- Texto blanco sobre beige a café en los botones en uso, incluidos `PosteoPublicoCTA` y `PosteoDetalle`.
- Imports repetidos de Bootstrap eliminados en `ProtectedRoute.tsx` y la página de login: se cargaban después de `globals.css` y anulaban `btn-tlx` y Open Sans.
- Botones con letra beige sobre blanco: los de las pantallas de cuentas y `not-found` pasan a `btn-tlx`; «Iniciar sesión» de `PosteoPublicoCTA` y «Cambiar foto» conservan el borde beige con letra café. En producción (`db578b5`).
- Ajustes para iPhone: campos de comentario a 16 px (`ImageModal`, `ComentariosModal`, `ComentariosSection`); `min-vh-100` y espacio para el menú inferior en `Configuraciones`, `EditarPerfil` y FAQ; `dvh` en `EditarPosteoModal`. Probado en un iPhone y en producción (`90b77e6`).
- Azules restantes y letra beige sobre blanco: color base de los enlaces y del foco de los campos en `globals.css`, `border-tlx` en la visibilidad del posteo, «Seguir», «Galería», «Emoji», «Cargar más» de favoritos, indicadores de carga, icono de seguridad, recuadro «Tip» de contacto (`alert-tlx`) e iconos de enviar y emoji en comentarios. El menú principal se queda en beige por decisión de marca. En producción (`c55a3d5`).
- Limpieza interna, sin cambio visual salvo tres iconos y dos enlaces: se borraron las clases CSS sin uso (incluido `Inicio.module.css` completo), los `font-family` repetidos y los hex que coincidían con una variable `--tlx-*`. `✕` y `▼` pasan a `FiX` y `FiChevronDown` en la vista previa de crear publicación, el aviso flotante y las preguntas frecuentes. Los dos enlaces de la verificación de cuenta pasan de beige a café. **Pendiente de revisar en staging.**

## Pendiente

### 1. Colores y tamaños sin variable

- Hex sin equivalente exacto (`#000`, `#555`, `#2b2b2b`, `#28a745` del aviso de éxito, entre otros) y tamaños de letra fuera de la escala. Unificarlos **sí cambia el aspecto**: hay que decidirlo pantalla por pantalla.

### 2. League Gothic sin uso

- Ninguna clase en uso la aplica, pero `fonts.ts` la sigue cargando. Decidir si se retira o se reserva para títulos de marca, y ajustar la skill según la decisión.

### 3. Teclado en iPhone (opcional)

- En Safari, el teclado tapa un poco los botones de `EditarPosteoModal`; se llega con scroll. Se arreglaría con `visualViewport`.
