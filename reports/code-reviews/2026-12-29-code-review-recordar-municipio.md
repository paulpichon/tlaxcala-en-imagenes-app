---
title: "Code review — recordar municipio y aclarar la sección de ubicación al publicar"
type: code-review
status: working
created: "2026-12-29"
related:
  - "AGENTS.md — «Ubicación al crear una publicación» (789bce9)"
---

# Code review — recordar municipio y aclarar la sección de ubicación al publicar

**Revisado:** `e7d3b3b` — `feat(publicar): recordar el municipio y aclarar la sección de ubicación` · **Rama:** `desarrollo` (HEAD local `af6d813`, 8 commits después, todos de docs/agentes; sin cambios en `src/app` de la app)
**Propósito:** (deducido del asunto y del diff; no hay plan en `reports/plans/`) pedir una sola vez por foto el municipio al publicar en público sin ubicación, aclarar la sección con «Estoy aquí ahora» / «Elegir municipio», dejar de enviar coordenadas o cualquier dato de ubicación si no hay municipio, y no tocar la edición. Las reglas estaban después en `AGENTS.md` (`789bce9`).

## Veredicto

Se puede desplegar. La lógica principal (recordatorio una vez por foto, envío sin ubicación cuando no hay municipio, bloqueo de doble envío con `ref`, compatibilidad de `ModalConfirmar` y `ManualMunicipioSelector` con sus otros usos) es correcta y `tsc --noEmit` pasa limpio. Solo hay un detalle menor de estado de UI y un seguimiento preexistente de carrera con el GPS.

| ID | Severidad | Hallazgo | Ubicación |
|---|---|---|---|
| C1 | 🟡 Menor | El aviso de fallo del GPS reaparece «fresco» al quitar un municipio elegido manualmente | `src/app/components/CrearPosteoModal.tsx:351` |
| S1 | 🔵 Seguimiento (preexistente) | El GPS en curso puede sobrescribir la selección manual o dejar `lat`/`lng` colgados de un municipio elegido a mano | `src/app/hooks/useObtenerUbicacion.ts:48` |

## Hallazgos

### C1 — 🟡 El aviso de fallo del GPS reaparece al quitar un municipio elegido manualmente

- **Evidencia:** `src/app/components/CrearPosteoModal.tsx:351`
  ```tsx
  {ubicacionError && !municipioId && (
    <div className="alert alert-warning py-2 px-3 mb-2" role="alert">
      No pudimos detectarla. Elige el municipio aquí abajo
    </div>
  )}
  ```
  `ubicacionError` solo se limpia al iniciar otro intento de GPS (`useObtenerUbicacion.ts:32`) y en `resetForm` (`useCrearPosteo.ts:80`). Ni el `onSelect` del selector (`CrearPosteoModal.tsx:363-376`) ni `eliminarUbicacion` (`CrearPosteoModal.tsx:95-103`) lo limpian.
- **Cómo falla:** La persona toca «Estoy aquí ahora», niega el permiso → aparece el aviso amarillo. Elige un municipio en el selector → el aviso se oculta (bien). Luego toca «Quitar» para dejar la publicación sin ubicación → el aviso «No pudimos detectarla. Elige el municipio aquí abajo» vuelve a aparecer, aunque el fallo del GPS fue de un intento anterior y ya no se está intentando detectar nada; si después cambia de visibilidad o publica, el aviso sigue ahí hasta elegir municipio o cambiar de foto.
- **Recomendación:** limpiar `ubicacionError` cuando se elige/limpia el municipio: exponer `setUbicacionError` desde `useCrearPosteo` (ya se obtiene de `useObtenerUbicacion` en la línea 128) y llamarlo en el `onSelect` de `ManualMunicipioSelector` y en `eliminarUbicacion`; o, más simple, un `useEffect` en `useCrearPosteo` que haga `setUbicacionError(null)` cuando cambia `municipioId`. Hoy `setUbicacionError` solo se usa en `resetForm`; `EditarPosteoModal` usa su propio `useObtenerUbicacion` y no se ve afectado.

## Verificación

- **Archivos leídos completos:** `src/app/components/CrearPosteoModal.tsx`, `src/app/hooks/useCrearPosteo.ts` (versión del commit y `e7d3b3b^` para confirmar qué es preexistente), `src/app/components/ManualMunicipioSelector.tsx`, `src/app/components/ModalConfirmar.tsx`, `src/app/hooks/useObtenerUbicacion.ts`, `src/app/hooks/useModal.ts`, `src/app/ui/posteos/CrearPosteoModal.module.css`, `docs/agent-workflows.md`.
- **Leídos parcialmente (callers y referencias):** `src/app/components/posteo/EditarPosteoModal.tsx` (490-619; usa `ManualMunicipioSelector` sin las props nuevas y `ModalConfirmar` sin `alternativa`: sin cambios de comportamiento), `src/app/components/ComentarioItem.tsx` (85-107; `ModalConfirmar` sin cambios), `src/lib/validaciones.ts` (`validarUbicacionPost`), `src/app/ui/globals.css` (`--tlx-beige`, `--tlx-foco`, `.btn-tlx`), `src/app/ui/perfil/perfil.module.css` (`boton_confirmar` 44 px, `opciones_fondo` z-index), `CHANGELOG.md`, `.claude/skills/estandar-diseno/SKILL.md`, diff de `.claude/skills/verificar-pantalla/escenarios/publicar.mjs`.
- **Callers buscados con grep:** `ModalConfirmar` (solo `ComentarioItem`, `EditarPosteoModal` y `CrearPosteoModal`), `ManualMunicipioSelector` (solo crear y editar), `useCrearPosteo` (solo `CrearPosteoModal`), `setUbicacionError`/`useObtenerUbicacion` (crear y editar). Ninguno roto por los cambios de props/retorno.
- **Tipos:** `pnpm exec tsc --noEmit` → sin errores (exit 0) sobre el árbol de trabajo actual. Ese árbol incluye cambios sin commit ajenos al alcance (`AGENTS.md`, `docs/agent-workflows.md`, `src/app/prototipos/README.md` y el directorio sin seguimiento `src/app/prototipos/negocios/`); fuera de `prototipos/` el `src` es idéntico al del commit revisado (`git diff e7d3b3b HEAD -- src/` vacío).
- **Funciones puras:** el commit no agrega ni cambia funciones puras; la lógica del recordatorio y del envío condicional se verificó por lectura (y coincide con los casos de `publicar.mjs`: una vez por foto, doble clic en «Publicar sin ubicación», GPS fuera de Tlaxcala, visibilidad `perfil`, edición intacta).
- **Checklists aplicados:** A (lógica y React), B (sesión/API: no hay llamadas nuevas ni cambios de manejo de error; `apiPost` existente), C (iPhone/PWA: sin cambios de notificaciones/SW; modal y foco revisados), D (feed: `borrarFeeds()` sigue tras publicar; sin acciones nuevas sobre posteos), E (privacidad: ahora no se envía nada de ubicación sin municipio; sin HTML crudo ni secretos), F (imágenes/UI/rendimiento: colores y foco desde `--tlx-*`, cambios de componentes compartidos retrocompatibles, sin dependencias nuevas ni polling).
- **No se pudo comprobar:** render visual real a 360/390/768/1280 px y prueba en iPhone (no ejecuto `pnpm dev`/`pnpm build` ni los escenarios de `verificar-pantalla`; `AGENTS.md` declara esta pantalla probada con `publicar.mjs` y en iPhone en diciembre de 2026). No se corrió `pnpm build` por instrucción del flujo y porque el diff no toca rutas, metadata, componentes de servidor ni configuración.
- **Fuera del alcance revisado:** los 8 commits posteriores a `e7d3b3b` (`be67f10`..`af6d813`, docs/agentes/API) y los cambios sin commit mencionados.

## Pendientes

- [ ] `changelog-writer`: no hay entrada en `CHANGELOG.md` posterior al 2026-12-18; incluye este commit si la función se cierra.
- [ ] `contrato-api`: el payload de `POST /api/posteos` ya no envía `ciudad`/`estado`/`pais`/`lat`/`lng` cuando no hay municipio; confirmar que los campos ausentes son aceptados por el contrato (todo apunta a que sí, son opcionales).
