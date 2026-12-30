---
title: "Code review — Explorar, capa Eventos (revisión independiente)"
type: code-review
status: completed
created: "2026-12-29"
completed: "2026-12-29"
related:
  - "reports/plans/2026-12-22-plan-explorar.md"
  - "reports/code-reviews/2026-12-29-code-review-explorar-eventos.md"
---

# Code review — Explorar, capa Eventos (revisión independiente)

**Revisado:** `1551323..f4d0571` (sin `d35f3e6`, que es documentación) · **Rama:** `desarrollo`
**Propósito:** capa Eventos de Explorar para Usuarios Fundadores (agenda, mapa, «Cerca de mí», recordatorio y entrada en el menú), contra el backend V1–V4. *(Supuesto deducido del plan `2026-12-22-plan-explorar.md`.)*

## Veredicto

Sin hallazgos 🔴 ni 🟠. Se puede desplegar después del backend V4 y de la prueba en un iPhone; los tres 🟡 son de estado de interfaz e historial y conviene corregirlos cuando toque. Se mantienen los hallazgos ya registrados en el informe del 2026-12-29: C1 (🟡, volver de un evento pierde «Cerca de mí») y C2 (🔵, `next` desactualizado).

| ID | Severidad | Hallazgo | Ubicación |
|---|---|---|---|
| I1 | 🟡 | La lista filtrada por un lugar queda atrapada si el mapa falla después de seleccionarlo | `src/app/components/explorar/Explorar.tsx:77` |
| I2 | 🟡 | `cacheExplorar` no se limpia al cambiar `user.uid` (a diferencia de `cacheFeed`) | `src/lib/cacheExplorar.ts:24` |
| I3 | 🟡 | La flecha «Volver» apila otra entrada y el «Atrás» del sistema reabre el evento | `src/app/components/explorar/DetalleEvento.tsx:102` |

## Hallazgos

### I1 — 🟡 La lista filtrada por un lugar queda atrapada si el mapa falla

- **Evidencia:** `src/app/components/explorar/Explorar.tsx:77-78,114`
  ```tsx
  const elegido = puntos.features.some((f) => f.properties.clave === seleccion) ? seleccion : null;
  const visibles = elegido ? eventos.filter((e) => claveLugar(e) === elegido) : eventos;
  ...
  {!mapaFallo && elegido && (
  ```
- **Cómo falla:** el mapa tarda más de 15 s en cargar el estilo; los marcadores ya existen y la persona toca uno (la lista se filtra al lugar). Al dispararse el tiempo máximo, `mapaFallo` pasa a `true`: el mapa se sustituye por el aviso y el recuadro con «Ver todos los lugares» desaparece, pero `elegido` sigue con valor y `visibles` sigue filtrada. Solo se sale cambiando a unas fechas donde ese lugar no tenga eventos o recargando la pantalla.
- **Recomendación:** anular la selección en el cálculo cuando el mapa no está disponible: `const elegido = !mapaFallo && puntos.features.some(...) ? seleccion : null;` (o mantener visible el recuadro que permite limpiarla). Solo lo usa `Explorar.tsx`.

### I2 — 🟡 `cacheExplorar` no se limpia al cambiar `user.uid`

- **Evidencia:** `src/lib/cacheExplorar.ts:24,28-29` y `src/context/AuthContext.tsx:195-198`
  ```ts
  let guardada: (ListaGuardada & { en: number }) | null = null;
  ...
  const listasMontadas = new Set<(cambios: CambiosEvento) => void>();
  const conteosRecientes = new Map<string, { asistentes: number | null; en: number }>();
  ```
  ```ts
  const uidActual = user?.uid;
  useEffect(() => {
    borrarFeeds();
  }, [uidActual]);
  ```
- **Cómo falla:** la cuenta A cierra sesión y B entra en la misma pestaña. `guardada` (con `voyAIr` y `recordatorioAt` de A) y `conteosRecientes` siguen en memoria. `leerLista` impide que B lea esa lista gracias al `uid`, pero `actualizarEvento`/`anotarAsistencia` no miran de quién es la lista: si B abre o marca «Voy a ir» en un evento que estaba en la lista guardada de A, se parchea la lista de A; y `conConteosRecientes` aplica a B, durante 60 s, los conteos de asistencia que guardó A. Además, la regla de `AGENTS.md` es limpiar las cachés al cambiar `user.uid`, como ya se hace con `borrarFeeds`.
- **Recomendación:** exportar `borrarExplorar()` en `src/lib/cacheExplorar.ts` (que ponga `guardada = null` y `conteosRecientes.clear()`) y llamarla junto a `borrarFeeds()` en el efecto de `AuthContext` sobre `uidActual`. La usan `AuthContext.tsx`, `useEventos.ts` y `DetalleEvento.tsx`; `listasMontadas` se vacía sola al desmontarse la lista.

### I3 — 🟡 La flecha «Volver» apila otra entrada en el historial

- **Evidencia:** `src/app/components/explorar/DetalleEvento.tsx:102-106`
  ```tsx
  <Link
    href={cuando ? `/explorar?cuando=${cuando}` : "/explorar?origen=aviso"}
    className={pantalla.volver}
    aria-label="Volver a los eventos"
    onClick={marcarVuelta}
  ```
- **Cómo falla:** desde la lista se abre un evento (push), y la flecha «Volver» hace otro push a `/explorar?cuando=…`. El historial queda `[lista, evento, lista]`. En Android o en el navegador, después de volver con la flecha, el botón «Atrás» reabre el mismo evento en lugar de salir de Explorar; en la PWA de iOS, el gesto de deslizar hacia atrás hace lo mismo. Cada uso de la flecha añade otra entrada.
- **Recomendación:** cuando se entra desde la lista (`cuando` presente), volver con `router.back()` (ya dispara `popstate`, que activa `vieneDeHistorial()` en `cacheExplorar`, así que la restauración sigue funcionando; habría que conservar `marcarVuelta` o confiar en `popstate`) y dejar el `<Link>` a `/explorar?origen=aviso` solo para aperturas desde un aviso o directas. Si se quiere tolerar un enlace directo con `?cuando=`, comprobar que haya historial interno antes de `router.back()`. Lo usan la lista (`ListaEventos`), `DetalleEvento` y la ficha de evento.

## Esperas

| Espera | Elige otra cosa | Envía | Cierra o sale | Repite |
|---|---|---|---|---|
| Lista (`useEventos.ts:32-47`) | Cambiar de fechas descarta la respuesta anterior (`vigente`) | — | Se descarta; al desmontar guarda lista y scroll (`:66-82`) | «Reintentar» solo tras error (`:84`) |
| Ficha (`DetalleEvento.tsx:62-67`) | Otro día de la serie monta otra ficha (`key` en `page.tsx:17`); `carga` descarta respuestas viejas (`:48-59`) | — | Se descarta (`carga.current++` en limpieza) | Solo cuenta la última petición |
| «Voy a ir» (`DetalleEvento.tsx:143-164`) | — | — | Éxito: actualiza lista guardada y montada (`cacheExplorar.ts:62-71`); si el aviso de error llega tras salir, el toast se pierde (`:154-159`) | `enCurso` en `ref` y botón deshabilitado |
| GPS (`useMiPosicion.ts:19-49`) | Cambiar de fechas no lo cancela; ordena la lista nueva al llegar | — | Se descarta (`intento.current++` en limpieza, `:16`) | Un segundo toque cancela (`:22-25`) |
| Permiso de push (`OfrecerNotificaciones.tsx:24-73`) | — | `procesando` desactiva botones; `requestPermission` sigue siendo la primera operación asíncrona (`:39-43`) | Sin efecto en la ficha; si se desmonta y el resultado es «cancelado», igual guarda el rechazo en `localStorage` (`:32`) | `enCursoRef` en el hook; no permite un segundo envío |
| Estilo del mapa (`MapaExplorar.tsx:105-155`) | Cambiar de fechas cambia marcadores sin recrear el mapa (`:157-181`) | — | `remove()` y aviso; un fallo tras seleccionar deja la lista filtrada (**I1**) | 15 s máximo (`ESPERA_MAXIMA_MS`, `:112`) |
| Publicar foto (`useCrearPosteo.ts:71-89`) | El lugar se puede cambiar; otra foto vuelve al del evento (`resetForm`) | Flujo existente | Flujo existente | Flujo existente |

## Verificación

- **Leído completo:** `Explorar.tsx`, `ListaEventos.tsx`, `DetalleEvento.tsx`, `MapaExplorar.tsx`, `OfrecerNotificaciones.tsx`, `AvisoSoloFundadores.tsx`, `useEventos.ts`, `useMiPosicion.ts`, `useAhora.ts`, `useCrearPosteo.ts`, `CrearPosteoModal.tsx`, `MenuPrincipal.tsx`, `NotificacionItem.tsx`, `Notificaciones.tsx`, `ConfiguracionNotificaciones.tsx`, `usePreferenciasNotificaciones.ts`, `cacheExplorar.ts`, `cacheFeed.ts`, `calendario.ts`, `distancia.ts`, `eventos.ts`, `explorarApi.ts`, `fechasTlaxcala.ts`, `contornoTlaxcala.ts`, `explorar.module.css`, páginas/layout de `explorar`, `types.ts`, `apiClient.ts` y `AuthContext.tsx`.
- **Tipos:** `pnpm exec tsc --noEmit` sin errores; árbol de trabajo limpio (sin cambios sin commit).
- **Funciones probadas:** con Node 26, casos límite de `fechasTlaxcala` (medianoche, «En curso»/«Hoy»/«Mañana», 12 h), `distancia`, `eventos` (`leerCuando`, `leerOrigen`, `lugarCompleto`, `ubicacionDeEvento`, `admiteFotos`, `puntosDeEventos`, `enlaceComoLlegar`) y `crearIcs` (plegado ≤75 bytes, escapes, CRLF), estas dos últimas sobre copia temporal sin alias `@/`: todo correcto.
- **Checklists aplicados:** A, B, C, D, E, F.
- **Sin comprobar:** backend V4 real, iPhone/Android (PWA y gesto de volver), `pnpm build` (en particular el worker de MapLibre y que `/inicio` no cargue maplibre), lector de pantalla y `verificar-pantalla` re-ejecutado.

## Pendientes

- [ ] `pnpm build` (worker de MapLibre y que `/inicio` siga sin descargar la librería)
- [ ] Prueba en iPhone con la PWA y en Android: mapa, permiso de ubicación, `.ics`, push y gesto de volver (**I3**)
- [ ] Desplegar antes el backend V4
- [ ] Aprobar y publicar el cambio de privacidad (C3)
- [ ] `AGENTS.md` (ruta `/explorar`, `NEXT_PUBLIC_MAPA_ESTILO_URL`, `maplibre-gl`) y `changelog-writer`

## Resolución (2026-12-29)

Los tres hallazgos están corregidos. Cada uno tiene un caso en `explorar.mjs` que falla con el código anterior y pasa con el nuevo.

- **I1:** sin mapa no hay selección (`Explorar.tsx`). Caso `mapa-falla-elegido`.
- **I2:** `borrarExplorar()` se llama junto a `borrarFeeds()` al cambiar `user.uid`. Caso `otra-sesion`.
- **I3:** la flecha usa `router.back()` solo si hay una lista guardada en la pestaña; un aviso o un enlace directo conservan el enlace. «Otros días» reemplaza la entrada del historial, para que la flecha y «Atrás» vuelvan a la lista y no al día anterior. Casos `volver`, `volver-otro-dia` y `volver-directo` (este último ya pasaba: protege de una regresión).

`pnpm build` y `tsc --noEmit` pasan. Falta probar el gesto de volver en un iPhone.
