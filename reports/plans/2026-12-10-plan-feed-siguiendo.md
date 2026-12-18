---
title: "Feed «Siguiendo» y descubrimiento de cuentas"
type: plan
status: completed
completed: "2026-12-17"
created: "2026-12-10"
expires: "2027-03-10"
related: "login-autenticacion/engineering/working/implementation-plans/2026-12-10-plan-feed-siguiendo.md"
branch: desarrollo
---

# Plan: feed «Siguiendo» y descubrimiento de cuentas

Espejo del plan del backend (fuente de verdad: análisis, datos y decisiones): `login-autenticacion/engineering/working/implementation-plans/2026-12-10-plan-feed-siguiendo.md`.

**Resumen:** no hay forma de ver juntos los posteos de las cuentas que uno sigue. Como solo el 24 % de las cuentas activas sigue a alguien, primero se facilita seguir (Fase 1) y después se agrega el feed filtrado (Fase 2).

## Fase 1 — Descubrir a quién seguir (implementada el 2026-12-10, `ca3f604`; desplegada)

- [x] **«Seguir» en cada tarjeta** (`PosteoCard`, feed y detalle). Aparece si no se seguía al autor al cargar o si se dejó de seguir en esta sesión; al tocarlo pasa a «Siguiendo». No sale en posteos propios ni sin sesión. El menú de opciones conserva su botón.
- [x] **Variante `compacto` de `FollowButton`** (píldora con área táctil de 44 px).
- [x] **«A quién seguir»** (`SugerenciasSeguir`) en `/inicio`, después del tercer posteo, en todos los tamaños. Usa `GET /api/followers/sugerencias`. Si falla o llega vacío, no se muestra.
- [x] **`FollowContext`:** un fallo al seguir muestra un aviso (antes solo se registraba en consola), `onToggle` solo se llama si el cambio se guardó y el mapa se limpia al cambiar de cuenta sin recargar.
- [x] Probado en Chrome a 360, 390, 768 y 1280 px con un backend local.
- [x] Probado en un iPhone con la PWA instalada el 2026-12-17, en la misma pantalla `/inicio` que la Fase 2.
- [x] Desplegar **después** del backend (incluida en `main`).

## Fase 2 — Pestaña «Siguiendo» (implementada y desplegada el 2026-12-17)

Usa `GET /api/posteos?siguiendo=true` (backend `a683e78`, en producción desde el 2026-12-17; contrato en la sección 5 del plan del backend).

- [x] Pestañas «Todos / Siguiendo» en `/inicio` (`FeedInicio`), con `?vista=siguiendo` en la URL. «Todos» es la vista por defecto y sigue incluyendo a las cuentas seguidas. El cambio usa `history.replaceState` (sin pedir la página al servidor y sin llenar el historial). La barra va fija bajo el `HeaderSuperior` y sigue el patrón de pestañas de WAI-ARIA, con navegación por flechas.
- [x] `useInfinitePosts` solo toma la URL inicial: el feed se remonta con `key` por vista. La URL inicial lleva `?siguiendo=true` y después se sigue `pagination.next` tal cual.
- [x] Estado vacío (`EstadoVacioSiguiendo`): el backend responde igual en los dos casos. Se distinguen con el `FollowContext` y, si no basta, con `totalSeguidos` de `GET /api/usuarios/:url` del perfil propio (solo al aparecer el estado vacío). Si esa consulta falla, se muestra un texto neutro. Siempre se muestra `SugerenciasSeguir` y, tras seguir a alguien desde ahí, «Ver sus publicaciones» recarga el feed.
- [x] Dejar de seguir desde esta vista: los posteos se quedan hasta recargar o cambiar de pestaña, para que el feed no se mueva bajo el dedo.
- [x] El bloque «A quién seguir» no va a mitad de esta vista.
- [x] Probado en Chrome a 360, 390, 768 y 1280 px con la API simulada (`.claude/skills/verificar-pantalla/escenarios/inicio-siguiendo.mjs`).
- [x] Añadido después: cada pestaña y la vuelta desde una publicación conservan los posteos y el scroll (`src/lib/cacheFeed.ts`; 100 posteos y 10 min como máximo).
- [x] Probado en un iPhone con la PWA instalada el 2026-12-17: barra fija, pestañas y volver al mismo punto. El gesto de deslizar desde el borde vuelve del detalle al feed, así que no hace falta un botón «Volver».
- [x] Desplegada a producción el 2026-12-17 hasta `0808713`, después del backend.
