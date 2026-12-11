---
title: "Migración del código existente al estándar de diseño"
type: plan
status: working
created: "2026-12-09"
branch: desarrollo
---

# Migración al estándar de diseño

El estándar vive en `.claude/skills/estandar-diseno/SKILL.md` y sus variables en `src/app/ui/globals.css`. Aquí se registra lo ya migrado y el código anterior que falta.

## Decisiones (2026-12-09)

- Open Sans en toda la app.
- Acción principal en beige; sin azul en la interfaz.
- Texto café `#4A3B2A` sobre beige, nunca blanco.

## Ya aplicado

En producción desde el 2026-12-09, salvo los marcados como pendientes de revisar. Los puntos sin commit indicado entraron con `e940a81`.

- Variables `--tlx-*` y Open Sans en `body`.
- `button { color: inherit }`: corrige el texto azul de iOS en el menú de opciones de una publicación.
- Botones azules a `btn-tlx` (clase compartida en `globals.css`): cambiar contraseña, restablecer contraseña y acción de `ToastGlobal`. «Reintentar» de sesiones activas usa `btn-outline-secondary`.
- Texto blanco sobre beige a café en los botones en uso, incluidos `PosteoPublicoCTA` y `PosteoDetalle`.
- Imports repetidos de Bootstrap eliminados en `ProtectedRoute.tsx` y la página de login: se cargaban después de `globals.css` y anulaban `btn-tlx` y Open Sans.
- Botones con letra beige sobre blanco: los de las pantallas de cuentas y `not-found` pasan a `btn-tlx`; «Iniciar sesión» de `PosteoPublicoCTA` y «Cambiar foto» conservan el borde beige con letra café. En producción (`db578b5`).
- Ajustes para iPhone: campos de comentario a 16 px (`ImageModal`, `ComentariosModal`, `ComentariosSection`); `min-vh-100` y espacio para el menú inferior en `Configuraciones`, `EditarPerfil` y FAQ; `dvh` en `EditarPosteoModal`. Probado en un iPhone y en producción (`90b77e6`).
- Azules restantes y letra beige sobre blanco: color base de los enlaces y del foco de los campos en `globals.css`, `border-tlx` en la visibilidad del posteo, «Seguir», «Galería», «Emoji», «Cargar más» de favoritos, indicadores de carga, icono de seguridad, recuadro «Tip» de contacto (`alert-tlx`) e iconos de enviar y emoji en comentarios. El menú principal se queda en beige por decisión de marca. En producción (`c55a3d5`).
- Limpieza interna, sin cambio visual salvo tres iconos y dos enlaces: se borraron las clases CSS sin uso (incluido `Inicio.module.css` completo), los `font-family` repetidos y los hex que coincidían con una variable `--tlx-*`. `✕` y `▼` pasan a `FiX` y `FiChevronDown` en la vista previa de crear publicación, el aviso flotante y las preguntas frecuentes. Los dos enlaces de la verificación de cuenta pasan de beige a café. En producción (`2479364`).
- League Gothic retirada de `fonts.ts`, de las variables y de la skill: ninguna clase en uso la aplicaba. En producción (`ad1d9bf`).
- Pantallas de cuentas: colores y tamaños con variables `--tlx-*`; títulos a 1.5rem en todas (la regla apuntaba a `h3` y no se aplicaba a los `h1`/`h2`); campos a 16 px en todos los anchos (en crear cuenta bajaban a 14.4 px en iPad horizontal); enlaces en café; `btn-tlx` en la verificación de cuenta; iconos Feather en lugar de emojis. La flecha de «Volver» también cambia en las páginas legales, de contacto y «¿Qué es TlaxApp?». En producción (`5e7f72f`).
- Páginas públicas que comparten `PrivacidadTerminosCondiciones.module.css` (contacto, privacidad, términos, preguntas frecuentes y «¿Qué es TlaxApp?»): colores y tamaños con variables; los `h4` de términos dejan de ser más grandes que los `h2`. Iconos Feather en los avisos de contacto y privacidad, y en el inicio sin publicaciones. **Pendiente de revisar en staging.**

## Pendiente

### 1. Colores y tamaños sin variable

- Hex sin equivalente exacto (`#000`, `#555`, `#2b2b2b`, `#28a745` del aviso de éxito, entre otros) y tamaños de letra fuera de la escala. Unificarlos **sí cambia el aspecto**: hay que decidirlo pantalla por pantalla. Las de cuentas y las páginas públicas ya están hechas.

### 2. Emojis usados como iconos

Cambiarlos por iconos Feather:

- Crear publicación (`CrearPosteoModal.tsx`): `📸` al elegir la foto; `📍`, `✨` y `🖐️` en la ubicación; `📍` en la ayuda de Google Maps.
- Editar publicación (`EditarPosteoModal.tsx`): `📍`, `✨` y `🖐️` en la ubicación; `📍` en la ayuda de Google Maps.

Por decidir: `📍` de «Ver en Google Maps» (`TextoConEnlaces.tsx`), que está descrito así en `AGENTS.md`.

Se quedan los que forman parte de un mensaje (`🎉`, `🔔`, `🔕`, `🎟`, `❌`) y los del selector de emojis.

### 3. Teclado en iPhone (opcional)

- En Safari, el teclado tapa un poco los botones de `EditarPosteoModal`; se llega con scroll. Se arreglaría con `visualViewport`.
