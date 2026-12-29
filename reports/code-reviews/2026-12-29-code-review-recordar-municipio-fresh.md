---
title: "Code review — recordar municipio al publicar (e7d3b3b)"
type: code-review
status: working
created: "2026-12-29"
---

# Code review — recordar el municipio al publicar (`e7d3b3b`)

**Revisado:** `e7d3b3b` — «feat(publicar): recordar el municipio y aclarar la sección de ubicación» · **Rama:** `desarrollo`
**Propósito:** (supuesto; deducido del mensaje del commit y de `AGENTS.md` §«Ubicación al crear una publicación», sin consultar planes ni reportes previos) mostrar un recordatorio de ubicación una sola vez por foto al publicar en público sin municipio, renombrar la sección de ubicación («¿Dónde tomaste la foto?», «Estoy aquí ahora», «Elegir municipio») y no enviar datos de ubicación cuando no hay municipio.

> Alcance: se revisó el diff `e7d3b3b^..e7d3b3b` y el código actual. En `HEAD` existe después el commit `09acd9e` («fix(publicar): el GPS que responde tarde ya no cambia lo elegido a mano»), que toca los mismos archivos y corrige C1 y C2; no forma parte de la revisión de `e7d3b3b`.

## Veredicto

`e7d3b3b` cumple lo esencial de `AGENTS.md` (recordatorio solo en visibilidad `publico`, una vez por foto, cerrar cuenta como visto; sin municipio no se envía ningún campo de ubicación; editar no se toca) y `tsc --noEmit` pasa. Evaluado aislado, sin embargo, el commit no debería desplegarse: en su estado persiste C1, un fallo de privacidad **preexistente** que este flujo de GPS y selección manual puede provocar (coordenadas reales asociadas a un municipio elegido a mano, al crear y al editar), más C2, una regresión menor introducida por el nuevo aviso condicional. Ambos ya están corregidos en el `HEAD` actual por `09acd9e`, que queda fuera de esta corrida.

| ID | Severidad | Hallazgo | Ubicación |
|---|---|---|---|
| C1 | 🔴 | (preexistente) El GPS que responde tarde sobrescribe la ubicación manual y envía coordenadas reales junto con un municipio elegido a mano | `e7d3b3b:src/app/hooks/useObtenerUbicacion.ts:48-49`, `:65-66`; `e7d3b3b:src/app/hooks/useCrearPosteo.ts:201-210`; `e7d3b3b:src/app/components/CrearPosteoModal.tsx:363-368` |
| C2 | 🟡 | (introducido por `e7d3b3b`) Un fallo anterior del GPS reaparece al pulsar «Quitar» después de elegir municipio | `e7d3b3b:src/app/components/CrearPosteoModal.tsx:351-355`, `:95-102` |

## Hallazgos

### C1 — 🔴 (preexistente) El GPS que responde tarde sobrescribe la ubicación manual y envía coordenadas reales junto con un municipio elegido a mano

- **Evidencia:**
  - `e7d3b3b:src/app/hooks/useObtenerUbicacion.ts:48-49` guarda las coordenadas en cuanto responde el navegador, antes de consultar `/api/ubicacion/reverse` y sin controlar si la persona ya cambió la ubicación:
    ```ts
    setLat(coords.latitude);
    setLng(coords.longitude);
    ```
  - `e7d3b3b:src/app/hooks/useObtenerUbicacion.ts:65-66` escribe el resultado del reverse (municipio y ciudad) después del `await`, sin comprobar cancelación:
    ```ts
    setMunicipioId(data.data.municipio?._id || null);
    setCiudad(data.data.municipio?.nombreMunicipio || null);
    ```
  - `e7d3b3b:src/app/hooks/useCrearPosteo.ts:201-210` envía `lat`/`lng` siempre que haya `municipioId`:
    ```ts
    if (municipioId && !sinUbicacion) {
      formData.append("municipio", municipioId);
      // …
      if (lat) formData.append("lat", String(lat));
      if (lng) formData.append("lng", String(lng));
    ```
  - `e7d3b3b:src/app/components/CrearPosteoModal.tsx:363-368`: la selección manual sólo limpia coordenadas en ese momento; el select de municipio sigue habilitado mientras `loadingUbicacion` (ver `src/app/components/ManualMunicipioSelector.tsx:135-148`, no depende de `loadingUbicacion`).
    ```tsx
    onSelect={(id, data, localidadSel) => {
      // Cambiar de municipio abandona el GPS detectado …
      if (id !== municipioId) {
        setLat(null);
        setLng(null);
      }
    ```
- **Cómo falla:** la persona elige una foto, toca «Estoy aquí ahora» y, mientras se ve «Obteniendo ubicación…», elige un municipio a mano (p. ej. Apizaco). `onSelect` limpia `lat/lng` y guarda el municipio manual. Cuando responde el GPS:
  - si el reverse devuelve un municipio, pisa el municipio/ciudad elegidos a mano; o
  - si el reverse falla (p. ej. `404` por estar fuera de Tlaxcala), los `lat/lng` del GPS quedan guardados con el municipio manual de Apizaco.
  
  Al pulsar «Publicar», `municipioId` existe y el código envía `municipio` + `ciudad`/`estado`/`pais` elegidos a mano y además `lat`/`lng` reales de la persona, que nunca vio en pantalla (y en el caso del reverse fallido, `UbicacionElegida` llega a mostrar el municipio manual como «Detectada automáticamente»). Es el mismo problema en `EditarPosteoModal`, que comparte `useObtenerUbicacion`; `e7d3b3b` no tocó editar pero el fallo está en el hook compartido. El nuevo texto «Si tomaste la foto en otro lado, elige el municipio» y el recordatorio de `e7d3b3b` hacen más probable ese camino.
- **Recomendación:** descartar la detección en curso cuando la persona elige o quita la ubicación, cambia de foto o resetea el formulario (token/ref de detección como `deteccion` en el `HEAD` actual, o `AbortController`), y guardar `lat`/`lng` sólo junto con el municipio confirmado por el reverse. En el envoltorio `detectarUbicacion` no tocar `localidad`/ubicación si la detección devolvió `null` por fallo o cancelación. Al estar en `useObtenerUbicacion`, el arreglo cubre crear y editar; verificar que editar conserva su comportamiento y que `ManualMunicipioSelector` (usado en ambos) no cambia su texto por defecto. En `HEAD` actual esto ya está implementado por el commit posterior `09acd9e` (`useObtenerUbicacion.ts:36-40`, `:62`, `:75`, `:80-81`; `CrearPosteoModal.tsx:97`, `:366`).

### C2 — 🟡 (introducido por `e7d3b3b`) Un fallo anterior del GPS reaparece al pulsar «Quitar» después de elegir municipio

- **Evidencia:**
  - `e7d3b3b:src/app/components/CrearPosteoModal.tsx:351-355` (actual `:353-357`): el aviso de fallo sólo se muestra sin municipio, pero no se limpia el error al elegir uno:
    ```tsx
    {ubicacionError && !municipioId && (
      <div className="alert alert-warning py-2 px-3 mb-2" role="alert">
        No pudimos detectarla. Elige el municipio aquí abajo
      </div>
    )}
    ```
  - `e7d3b3b:src/app/components/CrearPosteoModal.tsx:95-102`: `eliminarUbicacion` limpia municipio/ciudad/estado/país/localidad/lat/lng, pero no `ubicacionError` (en `e7d3b3b`, `setUbicacionError(null)` sólo se llama en `resetForm`, `useCrearPosteo.ts:80`, y el hook no expone el setter a la vista).
- **Cómo falla:** el GPS falla (permiso denegado o fuera de Tlaxcala) y se muestra «No pudimos detectarla…». La persona elige un municipio a mano: el aviso se oculta porque `!municipioId` ya es falso. Después pulsa «Quitar» (aparece al haber `ciudad`): `municipioId` pasa a `null` y el `ubicacionError` viejo sigue en el estado, así que el aviso «No pudimos detectarla. Elige el municipio aquí abajo» reaparece como si el fallo actual fuera del GPS recién tocado, induciendo a error sobre qué pasó. Es una regresión de la condición nueva de `e7d3b3b`; antes el aviso estaba siempre visible.
- **Recomendación:** limpiar `ubicacionError` en `eliminarUbicacion` (o al cambiar la selección de municipio) exponiendo el setter o una función de cancelación/limpieza desde `useObtenerUbicacion`/`useCrearPosteo`. Revisar que no se borre un error relevante de una detección todavía en curso en otros usos; en el `HEAD` actual `09acd9e` ya lo resuelve llamando a `cancelarDeteccion()` en `eliminarUbicacion` (`CrearPosteoModal.tsx:97`).

## Verificación

- **Archivos leídos completos:** `src/app/hooks/useCrearPosteo.ts`, `src/app/hooks/useObtenerUbicacion.ts`, `src/app/components/CrearPosteoModal.tsx`, `src/app/components/ManualMunicipioSelector.tsx`, `src/app/components/ModalConfirmar.tsx`, `src/app/ui/posteos/CrearPosteoModal.module.css`, `src/app/hooks/useModal.ts`, `src/app/components/posteo/UbicacionElegida.tsx`, y blobs del commit `e7d3b3b:src/app/hooks/useCrearPosteo.ts` y `e7d3b3b:src/app/hooks/useObtenerUbicacion.ts` (más `e7d3b3b^` del segundo). Lectura parcial de apoyo: `src/lib/validaciones.ts`, `src/app/ui/globals.css`, `src/app/components/posteo/EditarPosteoModal.tsx`, `src/app/components/posteo/SelectorVisibilidad.tsx` (imports), `src/app/components/ComentarioItem.tsx`, `src/app/components/MenuPrincipal.tsx`, `src/app/components/fundadores/ProgresoFundador.tsx`, `src/app/components/reportes/ModalReportePublicacion.tsx` (imports), `.claude/skills/verificar-pantalla/escenarios/publicar.mjs` (diff de e7d3b3b y HEAD).
- **Tipos:** `pnpm exec tsc --noEmit` → código de salida 0, sin salida. El árbol de trabajo tiene cambios ajenos sin commit (`M src/app/prototipos/README.md`, `?? src/app/prototipos/negocios/`); tsc pasó con ellos presentes y no pertenecen a `e7d3b3b`.
- **Funciones probadas:** no se ejecutaron pruebas unitarias ni `publicar.mjs` (el repo no tiene infraestructura de tests y no se levantó servidor ni Chrome). El diff no toca funciones puras de validación/regex/cálculo; la lógica nueva se verificó por lectura del código y del diff.
- **Checklists aplicados:**
  - A (lógica y React): revisado; C1 (respuesta tardía de GPS), doble envío con ref `enviando`, estados de carga/error, `resetForm` y recordatorio. Aceptado por `AGENTS.md`: el aviso se muestra una vez por foto, cerrarlo de cualquier forma cuenta como visto y sólo se reinicia en `resetForm`.
  - B (sesión y API): sin cambios en sesión/refresh/logout; las llamadas siguen por `apiClient` (`apiPost(fetchWithAuth, …)`), y `borrarFeeds()` se conserva al publicar. `ubicacion/reverse` no cambia su contrato salvo que ahora no se envían campos de ubicación sin municipio.
  - C (iPhone/PWA): el botón «Estoy aquí ahora» llama a `navigator.geolocation.getCurrentPosition` en el mismo click (antes de cualquier `await`), sin pedir permiso al montar; sin cambios en service worker ni notificaciones. No se repitió prueba en iPhone real en esta corrida (`AGENTS.md` la registra como probada en diciembre de 2026).
  - D (feed, seguimientos y caché): `borrarFeeds()` sigue llamándose en `useCrearPosteo` al publicar; no hay acciones nuevas sobre posteos ni cambios en `FollowContext`/scroll.
  - E (privacidad y seguridad): C1; verificado el texto y la condición `!sinUbicacion && !municipioId && visibilidad === "publico"`, el envío dentro de `if (municipioId && !sinUbicacion)` (sin municipio no sale `municipio`, `ciudad`, `estado`, `pais`, `localidadClave`, `lat` ni `lng`), y que `e7d3b3b` no toca `EditarPosteoModal` (el bug C1 sí le afecta por el hook compartido).
  - F (imágenes, interfaz y rendimiento): sin imágenes nuevas; se usan variables `--tlx-beige`, `--tlx-foco` existentes en `globals.css`; `ModalConfirmar` mantiene su rama destructiva (compatible con `ComentarioItem`/`EditarPosteoModal`) y `ManualMunicipioSelector` conserva sus valores por defecto para editar; sin dependencias nuevas ni `"use client"` añadido. El efecto de foco de `irAUbicacion` corre una sola vez por activación.
  - No aplicaban: rutas/metadata/server components/configuración, notificaciones push, comentarios/paginación, seguimientos, anclas legales, imágenes de Cloudinary.
- **Lo que no se pudo comprobar:** no se ejecutó `pnpm build` (el diff no toca rutas, metadata, componentes de servidor ni configuración; no aplicaba como pendiente obligatorio), no se ejecutó `verificar-pantalla` ni el escenario `publicar.mjs`, y no se repitió la prueba visual en 360/390/768/1280 ni en iPhone real (`AGENTS.md` da la prueba como hecha en diciembre de 2026). No se verificó contra el backend real; el cambio de payload es sólo omitir campos de ubicación sin municipio. Hay commits posteriores en la rama sin revisar en esta corrida, en especial `09acd9e`.

## Pendientes

- [ ] Revisar el commit posterior `09acd9e` en una corrida aparte (corrige C1 y C2 en el `HEAD` actual, pero no forma parte de esta revisión de `e7d3b3b`).
