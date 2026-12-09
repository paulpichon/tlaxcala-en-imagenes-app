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

- Variables `--tlx-*` y Open Sans en `body`.
- `button { color: inherit }`: corrige el texto azul de iOS en el menú de opciones de una publicación. Verificado en un iPhone (staging, 2026-12-09).
- Botones azules a `btn-tlx` (clase compartida en `globals.css`): cambiar contraseña, restablecer contraseña y acción de `ToastGlobal`. «Reintentar» de sesiones activas usa `btn-outline-secondary`. **Pendiente de revisar en staging.**
- Texto blanco sobre beige a café en los botones en uso, incluidos `PosteoPublicoCTA` y `PosteoDetalle`. **Pendiente de revisar en staging.**

## Pendiente

### 1. Azul en la interfaz (sin contar botones)

- `text-primary`: `PublicacionesUsuarioGrid.tsx` (indicadores de carga), `contacto/page.tsx`, `VerificacionCuenta.tsx`, `politica-de-privacidad/page.tsx`, `que-es-tlaxapp/page.tsx`.
- Icono de `seguridad` en `NotificacionItem.tsx:20` y fondos azulados de `CrearPosteoModal.module.css`.

### 2. CSS sin uso (candidato a eliminarse)

- `globals.css`: `a.postear` y los dos `.btn-sidebar.btn_*_usuario`. Estos últimos nunca se aplican: `FollowButton` usa la clase del CSS Module, cuyo nombre cambia al compilar.
- `Inicio.module.css`: `.btnCerrarModal` y `.btnGuardarCambiarMedium`.

### 3. Texto beige sobre blanco

- `CrearPosteoModal.tsx:347`, `EditarPosteoModal.tsx:522`, `PosteoPublicoCTA.tsx:26`, `.btn_seguir_usuario` de `perfil.module.css` y `.cameraBtn`.
- Estado normal de `boton_registrarse` (iniciar sesión, crear cuenta, recuperar y restablecer contraseña, `not-found`) y `.btnGuardarCambiar` («Cambiar foto»).

### 4. Posibles problemas en iPhone

- Campos de comentario con `form-control-sm`: `ImageModal.tsx:362` y `:513`.
- `vh-100` en pantallas con contenido largo: `Configuraciones.tsx:17`, `EditarPerfil.tsx:34`, `faq/page.tsx:119`.
- `100vh` en `EditarPosteoModal.module.css:11` y `:29`.

### 5. Consistencia menor

- Caracteres usados como iconos: `✕` en `CrearPosteoModal.tsx:229` y `ToastGlobal.tsx:85`; `▼` en `faq/page.tsx:148`.
- Valores hex sueltos, tamaños de letra fuera de la escala y `font-family` repetidos en los CSS Modules.

## Orden sugerido

3 (incluye el botón de iniciar sesión), 4, 1, 5 y 2. Revisar cada pantalla en móvil después de cambiarla.
