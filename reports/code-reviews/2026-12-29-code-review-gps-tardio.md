---
title: "Code review — GPS tardío y ubicación elegida a mano"
type: code-review
status: working
created: "2026-12-29"
related:
  - "reports/code-reviews/2026-12-29-code-review-recordar-municipio-fresh.md (C1/C2, corregidos por este commit)"
  - "AGENTS.md — «Ubicación al crear una publicación»"
---

# Code review — GPS tardío y ubicación elegida a mano

**Revisado:** `09acd9e` — `fix(publicar): el GPS que responde tarde ya no cambia lo elegido a mano` · **Rama:** `desarrollo`
**Propósito:** (supuesto, deducido del asunto y del commit; no hay plan en `reports/plans/` para este fix) descartar la detección GPS en curso cuando la persona elige/quita la ubicación o cambia de foto, guardar `lat`/`lng` solo junto al municipio detectado, y dejar de mostrar un fallo viejo del GPS al quitar el municipio; incluye escenarios nuevos en `publicar.mjs`. Corrige C1 y C2 de la revisión de `e7d3b3b` y S1 de la revisión de `recordar-municipio`.

## Veredicto

Se puede desplegar. El commit resuelve la carrera del GPS tanto al crear como al editar (crear y editar comparten `useObtenerUbicacion`), ya no guarda coordenadas si el reverse no devuelve municipio y limpia el aviso de error al cambiar o quitar la ubicación. `pnpm exec tsc --noEmit` pasa limpio y no encontré regresiones introducidas por el diff. Queda un seguimiento preexistente menor (la detección no se cancela al desmontar el modal de edición).

| ID | Severidad | Hallazgo | Ubicación |
|---|---|---|---|
| S1 | 🔵 Seguimiento (preexistente) | Cerrar el modal de edición con un GPS en curso no cancela la detección: al volver la geolocalización se llama a `POST /api/ubicacion/reverse` con el modal ya desmontado | `src/app/hooks/useObtenerUbicacion.ts:43-106`; `src/app/components/posteo/EditarPosteoModal.tsx:183-219` |

## Hallazgos

### S1 — 🔵 Seguimiento (preexistente): la detección en curso sobrevive al cierre del modal de edición

- **Evidencia:** `src/app/hooks/useObtenerUbicacion.ts:44-45` (`propia`/`cancelada` dependen solo de `deteccion.current`), `src/app/components/posteo/EditarPosteoModal.tsx:183-219` (el efecto cancela al cambiar `posteo`, pero no devuelve limpieza) y `src/app/components/ModalOpcionesPublicacion.tsx:412-432` (el modal se desmonta al cerrar).
- **Cómo falla:** en «Editar», la persona toca «Detectar mi ubicación» y cierra el modal (Escape/X/fondo) antes de que responda el GPS. `cerrar()` no está bloqueado por `loadingUbicacion` y `hayCambios()` es falso, así que el modal se desmonta sin llamar a `cancelarDeteccion`. Cuando el navegador responde, `obtenerUbicacion` sigue su curso y hace `POST /api/ubicacion/reverse` (gasta un intento del endpoint y los `setState` caen en un hook desmontado, que React ignora). Es preexistente; el commit no lo empeora ni lo introduce.

## Verificación

- **Archivos leídos completos:** `src/app/hooks/useObtenerUbicacion.ts`, `src/app/hooks/useCrearPosteo.ts`, `src/app/components/CrearPosteoModal.tsx`, `src/app/components/posteo/EditarPosteoModal.tsx`, `src/app/components/posteo/UbicacionElegida.tsx`, `src/app/components/ManualMunicipioSelector.tsx`, `.claude/skills/verificar-pantalla/escenarios/publicar.mjs`.
- **Leídos parcialmente (callers y contexto):** `src/app/components/ModalOpcionesPublicacion.tsx` (1-466), `src/app/components/MenuPrincipal.tsx` (120-169), `src/app/components/PosteoCard.tsx` (250-309), `src/app/components/perfil/ImageModal.tsx` (500-559), `.claude/skills/verificar-pantalla/escenarios/datos.mjs` (1-50).
- **Callers buscados con grep:** `useObtenerUbicacion` (solo `useCrearPosteo` y `EditarPosteoModal`); `cancelarDeteccion` (solo `useCrearPosteo` y `CrearPosteoModal`/`EditarPosteoModal`); `setUbicacionError` (ya no se expone ni lo usa ningún componente; `tsc` sin errores); `useCrearPosteo` (solo `CrearPosteoModal`); `EditarPosteoModal` (solo `ModalOpcionesPublicacion`); `ManualMunicipioSelector` (crear y editar, sin cambio de props). Ningún uso quedó roto.
- **Tipos:** `pnpm exec tsc --noEmit` → salida vacía, código de salida 0, sobre el árbol de trabajo actual. El árbol tiene cambios ajenos sin commit (`M src/app/prototipos/README.md`, `?? src/app/prototipos/negocios/`, `?? reports/code-reviews/2026-12-29-code-review-recordar-municipio-fresh.md`); `git diff 09acd9e HEAD --stat` y `git diff 09acd9e HEAD -- src/app/hooks/... src/app/components/...` no muestran cambios en `src` de la app entre el commit y `HEAD` (solo el commit posterior `244ea94`, de agentes/docs). El código revisado coincide con el del árbol que pasó `tsc`.
- **Lógica comprobada por lectura (no hay funciones puras nuevas):**
  - `deteccion` (ref) se incrementa al iniciar `obtenerUbicacion` y en `cancelarDeteccion`; las dos comprobaciones posteriores al `await` (geolocalización y reverse) y el `catch`/`finally` descartan respuestas canceladas sin pisar el estado ni mostrar error (`useObtenerUbicacion.ts:36-45`, `:62`, `:75`, `:97-105`).
  - `lat`/`lng` solo se escriben si el reverse devuelve `municipio` (`useObtenerUbicacion.ts:80-81`), por lo que un `404` fuera de Tlaxcala ya no deja coordenadas colgadas. En crear se enviarán solo si `municipioId` existe (`useCrearPosteo.ts:202-212`); en editar solo si `putConUbicacion` (`EditarPosteoModal.tsx:316-353`).
  - Los envoltorios `detectarUbicacion` de crear y editar hacen `if (!resultado) return null` y ya no tocan `localidad` si falló o se canceló (`useCrearPosteo.ts:150-158`; `EditarPosteoModal.tsx:276-284`).
  - `cancelarDeteccion` se llama al elegir municipio/localidad y al quitar ubicación en ambos modales (`CrearPosteoModal.tsx:96-105`, `:365-379`; `EditarPosteoModal.tsx:264-273`, `:514-527`), al cambiar de foto/resetear (`useCrearPosteo.ts:80`, `processFile` llama a `resetForm` al elegir archivo válido en `:113`) y al cargar otro `posteo` en editar (`EditarPosteoModal.tsx:184`). Quitar imagen (`processFile(null)`) no cancela por sí mismo, pero no hay forma de publicar sin elegir nueva foto y esa elección resetea y cancela; al cerrar, `handleClose`/`confirmDiscard` resetean.
  - El aviso de fallo del GPS desaparece al elegir municipio o quitar la ubicación porque `cancelarDeteccion` hace `setUbicacionError(null)`.
  - `resetForm` referencia `cancelarDeteccion` declarada más abajo en el hook; no hay TDZ porque solo se invoca tras el render (eventos).
  - Escenarios nuevos de `publicar.mjs`: `gps-tardio-fuera`, `gps-tardio-dentro`, `gps-tardio-otra-foto` y `gps-tardio-editar` cubren cancelación durante geolocalización y durante reverse, cambio de foto y edición; verificados por lectura, no ejecutados.
- **Checklists aplicados:**
  - A (lógica y React): revisado; carrera/cancelación, `finally`, doble detección (la segunda invalida la primera), estado de carga/error, `resetForm`, `processFile`. Único seguimiento: S1 (unmount en editar, preexistente).
  - B (sesión y API): sin cambios en sesión/refresh/logout; `POST /api/ubicacion/reverse` sigue por `apiPost(fetchWithAuth, …)`, sin decisiones por `detail`/`status`. Sin almacenamiento de sesión nuevo.
  - C (iPhone/PWA): sin cambios en notificaciones/SW; la geolocalización sigue pidiéndose solo en el click del botón (no en efectos); sin enlaces externos tras `await`.
  - D (feed, seguimientos y caché): sin cambios en posteos ni en `cacheFeed`; publicar sigue llamando a `borrarFeeds()` (`useCrearPosteo.ts:233`).
  - E (privacidad y seguridad): el fix mejora la privacidad; sin municipio no se envían coordenadas y las respuestas tardías ya no asocian coordenadas reales a una elección manual. Sin HTML crudo ni secretos nuevos.
  - F (imágenes, interfaz y rendimiento): sin UI/estilos/imágenes nuevos; sin dependencias ni `"use client"` añadidos; sin renders/llamadas de más (solo se incrementa un ref y setStates de cancelación).
  - No aplicaban: `contrato-api` (no cambia payload del contrato salvo omitir coordenadas cuando no hay municipio, que ya era regla de AGENTS), metadata/rutas/server components/configuración, anclas legales, imágenes Cloudinary.
- **No se pudo comprobar:** no ejecuté `publicar.mjs` ni `verificar-pantalla` ni `pnpm build` (requieren servidor/build y el flujo pide no correr `pnpm dev`/`pnpm build`); no se probó en iPhone real ni el permiso de GPS nativo. No se ejecutó prueba contra el backend real.
- **Fuera del alcance:** commit posterior `244ea94` (configuración de agentes/docs) y los cambios sin commit listados arriba.

## Pendientes

- [ ] `verificar-pantalla`: ejecutar los escenarios nuevos de `publicar.mjs` (`gps-tardio-fuera`, `gps-tardio-dentro`, `gps-tardio-otra-foto`, `gps-tardio-editar`) en el build.
- [ ] Prueba en iPhone real del flujo de GPS tardío con permiso de ubicación concedido/denegado (la skill visual no sustituye iPhone).
- [ ] `changelog-writer`: incluir este fix en la próxima entrada de `CHANGELOG.md`.
