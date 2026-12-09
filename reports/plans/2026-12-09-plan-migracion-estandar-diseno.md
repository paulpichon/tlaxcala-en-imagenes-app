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
- `button { color: inherit }`: corrige el texto azul de iOS en el menú de opciones de una publicación. **Pendiente de probar en un iPhone.**

## Pendiente

### 1. Azul en la interfaz

- `btn-primary`: `CambiarPassword.tsx:214`, `ToastGlobal.tsx:65`, `ValidarTokenReset.tsx:77`, `:106` y `:154`.
- `btn-outline-primary`: `SesionesActivas.tsx:232` y `:246`.
- Botón Seguir de la barra lateral: `.btn-sidebar.btn_seguir_usuario` en `globals.css`.
- `text-primary`: `PublicacionesUsuarioGrid.tsx` (indicadores de carga), `contacto/page.tsx`, `VerificacionCuenta.tsx`, `politica-de-privacidad/page.tsx`, `que-es-tlaxapp/page.tsx`.
- Icono de `seguridad` en `NotificacionItem.tsx:20` y fondos azulados de `CrearPosteoModal.module.css`.

### 2. Texto blanco sobre beige

- `globals.css`: `a.postear`, `.btnPublicarDescartar`.
- `Inicio.module.css`: `.btnCerrarModal`, `.btnGuardarCambiarMedium`.
- `EditarPerfil.module.css`: `.iconoCambiarImgPerfil`, `.btnGuardarCambiar:hover`, `.btnGuardarCambiarMedium`.
- `AyudaSoporte.module.css`: `.btnGuardarCambiarMedium`.
- `CrearPosteoModal.module.css`: `.cameraBtn:hover`, `.primary`.
- `CuentaVerificada.module.css`: `.boton_login`.
- `boton_registrarse:hover` en las pantallas de cuentas y en `not-found.css`.

### 3. Texto beige sobre blanco

- `CrearPosteoModal.tsx:347`, `EditarPosteoModal.tsx:522`, `PosteoPublicoCTA.tsx:26`, `.btn_seguir_usuario` de `perfil.module.css` y `.cameraBtn`.

### 4. Posibles problemas en iPhone

- Campos de comentario con `form-control-sm`: `ImageModal.tsx:362` y `:513`.
- `vh-100` en pantallas con contenido largo: `Configuraciones.tsx:17`, `EditarPerfil.tsx:34`, `faq/page.tsx:119`.
- `100vh` en `EditarPosteoModal.module.css:11` y `:29`.

### 5. Consistencia menor

- Caracteres usados como iconos: `✕` en `CrearPosteoModal.tsx:229` y `ToastGlobal.tsx:85`; `▼` en `faq/page.tsx:148`.
- Valores hex sueltos, tamaños de letra fuera de la escala y `font-family` repetidos en los CSS Modules.

## Orden sugerido

1 y 2 juntos (son los botones), luego 4, 3 y 5. Revisar cada pantalla en móvil después de cambiarla.
