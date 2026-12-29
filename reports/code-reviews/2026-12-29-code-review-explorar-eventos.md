---
title: "Code review — Explorar, capa Eventos"
type: code-review
status: working
created: "2026-12-29"
related:
  - "reports/plans/2026-12-22-plan-explorar.md"
---

# Code review — Explorar, capa Eventos

**Revisado:** `1551323..f4d0571` · **Rama:** `desarrollo`
**Propósito:** agenda de eventos con mapa para Usuarios Fundadores, contra el backend V1–V4.

> **Revisión propia:** la hizo la misma sesión que escribió el código, siguiendo `.opencode/agents/code-reviewer.md`. El agente de OpenCode no se ejecutó, así que falta una revisión independiente.

## Veredicto

Sin hallazgos 🔴 ni 🟠. Se puede desplegar después del backend V4 y de probarlo en un iPhone.

| ID | Severidad | Hallazgo | Ubicación |
|---|---|---|---|
| C1 | 🟡 | En la lista ordenada por cercanía, volver de un evento no conserva el orden | `src/app/hooks/useMiPosicion.ts` |
| C2 | 🔵 | `next` 16.2.12 tiene avisos críticos (preexistente) | `package.json` |

## Hallazgos

### C1 — 🟡 Volver de un evento pierde «Cerca de mí»

- **Cómo falla:** la persona ordena por cercanía, abre un evento y vuelve. La lista aparece por fecha, y el scroll guardado cae en otro evento.
- **Causa:** la posición vive solo en el estado de la pantalla, para no guardarla.
- **Recomendación:** dejarlo así durante la prueba. Conservarla en memoria sería posible, pero cambia la regla «no persistir coordenadas» y eso lo decide una persona.

### C2 — 🔵 `next` desactualizado (preexistente)

Actualizar a 16.4.5 o posterior en un cambio propio. Detalle en `reports/dependency-auditor/2026-12-29-frontend.md`.

**Corregido durante la implementación:** «Voy a ir» que responde cuando la persona ya volvió a la lista (`escucharCambios`); «Atrás», que no restauraba la lista; y un mapa que ya falló, que reaparecía al volver y movía la lista.

## Esperas

| Espera | Elige otra cosa | Envía | Cierra o sale | Repite |
|---|---|---|---|---|
| Lista (`useEventos`) | Cambiar de fechas descarta la respuesta anterior | — | Se descarta | «Reintentar» solo aparece tras el error |
| Ficha (`cargar`) | Otro día de la serie monta otra ficha (`key`) | — | Se descarta (`carga`) | Solo cuenta la última |
| «Voy a ir» (`alternar`) | — | Bloqueo en `ref` | Se guarda y la lista se actualiza | Una sola petición |
| GPS (`alternar` de `useMiPosicion`) | Cambiar de fechas no lo cancela; ordena la lista nueva | — | Se descarta (`intento`) | Un segundo toque lo cancela |
| Permiso de push | — | `procesando` desactiva los botones | Sin efecto en la ficha | Desactivado |
| Estilo del mapa | Los marcadores se cambian sin recrearlo | — | `remove()` y sin aviso | 15 s como máximo |
| Publicar foto | El lugar se puede cambiar; otra foto vuelve al del evento | Flujo existente | Flujo existente | Flujo existente |

## Verificación

- **Tipos:** `pnpm exec tsc --noEmit` sin errores en `src/`. **Build:** `pnpm build` en verde.
- **`verificar-pantalla`:** `explorar`, `configuracion`, `notificaciones`, `publicar` e `inicio-cache` sin problemas.
- **`/inicio` no descarga MapLibre:** comprobado en Chrome con «Explorar» en el menú.
- **Checklists aplicados:** A, B, C, D, E, F.
- **Sin comprobar:** backend real, iPhone, Android y lector de pantalla.

## Pendientes

- [ ] Prueba en iPhone con la PWA: mapa, permiso de ubicación, `.ics`, push y gesto de volver
- [ ] Desplegar antes el backend V4
- [ ] `code-reviewer` con OpenCode, para una segunda opinión
- [ ] `AGENTS.md` y `changelog-writer`
