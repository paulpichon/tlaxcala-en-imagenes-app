---
title: "Feed «Siguiendo» y descubrimiento de cuentas"
type: plan
status: working
created: "2026-12-10"
expires: "2027-03-10"
related: "login-autenticacion/engineering/working/implementation-plans/2026-12-10-plan-feed-siguiendo.md"
branch: desarrollo
---

# Plan: feed «Siguiendo» y descubrimiento de cuentas

Espejo del plan del backend (fuente de verdad: análisis, datos y decisiones): `login-autenticacion/engineering/working/implementation-plans/2026-12-10-plan-feed-siguiendo.md`.

**Resumen:** no hay forma de ver juntos los posteos de las cuentas que uno sigue. Como solo el 24 % de las cuentas activas sigue a alguien, primero se facilita seguir (Fase 1) y después se agrega el feed filtrado (Fase 2).

## Fase 1 — Descubrir a quién seguir (implementada el 2026-12-10, `ca3f604`; sin desplegar)

- [x] **«Seguir» en cada tarjeta** (`PosteoCard`, feed y detalle). Aparece si no se seguía al autor al cargar o si se dejó de seguir en esta sesión; al tocarlo pasa a «Siguiendo». No sale en posteos propios ni sin sesión. El menú de opciones conserva su botón.
- [x] **Variante `compacto` de `FollowButton`** (píldora con área táctil de 44 px).
- [x] **«A quién seguir»** (`SugerenciasSeguir`) en `/inicio`, después del tercer posteo, en todos los tamaños. Usa `GET /api/followers/sugerencias`. Si falla o llega vacío, no se muestra.
- [x] **`FollowContext`:** un fallo al seguir muestra un aviso (antes solo se registraba en consola), `onToggle` solo se llama si el cambio se guardó y el mapa se limpia al cambiar de cuenta sin recargar.
- [x] Probado en Chrome a 360, 390, 768 y 1280 px con un backend local.
- [ ] Probar en un iPhone.
- [ ] Desplegar **después** del backend.

## Fase 2 — Pestaña «Siguiendo» (pendiente)

Requiere `GET /api/posteos?siguiendo=true` en el backend.

- [ ] Pestañas «Todos / Siguiendo» en `/inicio`, con `?vista=siguiendo` en la URL. «Todos» es la vista por defecto y sigue incluyendo a las cuentas seguidas.
- [ ] `useInfinitePosts` solo toma la URL inicial: remontar el feed con una `key` distinta por vista.
- [ ] Estado vacío: explicar que aún no sigue a nadie y mostrar `SugerenciasSeguir`. Si sigue a alguien pero no hay posteos, decirlo con otro texto.
- [ ] Decidir qué pasa al dejar de seguir a alguien desde esta vista (propuesta: conservar sus posteos hasta recargar).
- [ ] No mostrar el bloque «A quién seguir» a mitad de esta vista.
