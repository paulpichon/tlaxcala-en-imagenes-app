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

En producción (`e940a81`) y revisado en un iPhone el 2026-12-09.

- Variables `--tlx-*` y Open Sans en `body`.
- `button { color: inherit }`: corrige el texto azul de iOS en el menú de opciones de una publicación.
- Botones azules a `btn-tlx` (clase compartida en `globals.css`): cambiar contraseña, restablecer contraseña y acción de `ToastGlobal`. «Reintentar» de sesiones activas usa `btn-outline-secondary`.
- Texto blanco sobre beige a café en los botones en uso, incluidos `PosteoPublicoCTA` y `PosteoDetalle`.
- Imports repetidos de Bootstrap eliminados en `ProtectedRoute.tsx` y la página de login: se cargaban después de `globals.css` y anulaban `btn-tlx` y Open Sans.
- Botones con letra beige sobre blanco: los de las pantallas de cuentas y `not-found` pasan a `btn-tlx`; «Iniciar sesión» de `PosteoPublicoCTA` y «Cambiar foto» conservan el borde beige con letra café. **Pendiente de revisar en staging.**

## Pendiente

### 1. Azul en la interfaz (sin contar botones)

- `text-primary`: `PublicacionesUsuarioGrid.tsx` (indicadores de carga), `contacto/page.tsx`, `VerificacionCuenta.tsx`, `politica-de-privacidad/page.tsx`, `que-es-tlaxapp/page.tsx`.
- Icono de `seguridad` en `NotificacionItem.tsx:20` y fondos azulados de `CrearPosteoModal.module.css`.

### 2. CSS sin uso (candidato a eliminarse)

- `globals.css`: `a.postear` y los dos `.btn-sidebar.btn_*_usuario`. Estos últimos nunca se aplican: `FollowButton` usa la clase del CSS Module, cuyo nombre cambia al compilar.
- `Inicio.module.css`: `.btnCerrarModal` y `.btnGuardarCambiarMedium`.

### 3. Texto beige sobre blanco

- `CrearPosteoModal.tsx:347`, `EditarPosteoModal.tsx:522`, `.btn_seguir_usuario` de `perfil.module.css` y `.cameraBtn`.

### 4. Posibles problemas en iPhone

- Campos de comentario con `form-control-sm`: `ImageModal.tsx:362` y `:513`.
- `vh-100` en pantallas con contenido largo: `Configuraciones.tsx:17`, `EditarPerfil.tsx:34`, `faq/page.tsx:119`.
- `100vh` en `EditarPosteoModal.module.css:11` y `:29`.

### 5. Consistencia menor

- Caracteres usados como iconos: `✕` en `CrearPosteoModal.tsx:229` y `ToastGlobal.tsx:85`; `▼` en `faq/page.tsx:148`.
- Valores hex sueltos, tamaños de letra fuera de la escala y `font-family` repetidos en los CSS Modules.

## Orden sugerido

3, 4, 1, 5 y 2. Revisar cada pantalla en móvil después de cambiarla.
