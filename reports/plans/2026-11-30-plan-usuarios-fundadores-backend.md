---
title: "Espejo del backend: Usuarios Fundadores"
type: plan
status: working
created: "2026-11-30"
expires: "2027-02-28"
related: "login-autenticacion/engineering/working/implementation-plans/2026-11-30-plan-usuarios-fundadores.md"
---

# Plan: Usuarios Fundadores (seguimiento del backend)

Espejo del plan del backend: `login-autenticacion/engineering/working/implementation-plans/2026-11-30-plan-usuarios-fundadores.md` (fuente de verdad). Este documento refleja el impacto y las tareas del frontend. Se actualiza al terminar cada fase del backend.

## Regla

- **Usuario Fundador** = cuenta activa con **≥ 3 posteos** (no eliminados ni ocultos por moderación; públicos o de perfil) creados hasta el **13 de diciembre de 2026, 23:59, hora de Tlaxcala**.
- Se otorga una sola vez (script del backend el 14 de diciembre) y es permanente. Después del cierre no hay más fundadores.
- El frontend **no calcula** la regla: muestra lo que manda el backend.

## Estado de las fases del backend

| Fase | Qué hace el backend | Estado | Impacto en el frontend |
|---|---|---|---|
| 0 | Constantes y helper (`META = 3`, cierre en UTC) | Pendiente | Ninguno. |
| 1 | `Usuario.insignias: [{ tipo, otorgadaAt }]` | Pendiente | Ninguno todavía. |
| 2 | `GET /api/auth/me` agrega `usuario.fundador` | Pendiente (meta: 2–6 dic) | **F1**: barra de progreso. |
| 3 | Correo de campaña a cuentas con 0–2 posteos | Plantilla hecha; script pendiente | El botón del correo abre `/{FRONTEND_URL}/inicio`; debe llevar a crear un posteo sin pasos extra. |
| 4 | Script de otorgamiento (14 dic) | Pendiente | Ninguno. |
| 5 | `insignias` en `GET /api/usuarios/:url` y en el autor de los posteos | Pendiente (meta: 14 dic) | **F2**: insignia visible. |
| 6 | `SPECS-FRONTEND-USUARIOS-FUNDADORES.md`, `docs/api/` | Pendiente | Contrato final. |

## Contrato previsto

`GET /api/auth/me` → `data.usuario.fundador`:

```json
{
  "meta": 3,
  "posteos": 1,
  "faltan": 2,
  "cierre": "2026-12-14T05:59:59.999Z",
  "abierto": true,
  "esFundador": false
}
```

`GET /api/usuarios/:url` y autor de posteos (`_idUsuario`) → `insignias`:

```json
{ "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T..." }] }
```

`insignias` puede faltar o venir vacío: tratarlo como `[]`.

## Tareas del frontend

### F1 — Progreso hacia Fundador (antes del cierre; meta 6 dic)

1. Tipos: agregar `fundador?: ProgresoFundador` a `UsuarioLogueado` (`src/types/types.ts`).
2. Componente de progreso en el **perfil propio** (`PerfilUsuarioContainer` / `InformacionUsuarioPerfil`) y, si cabe, en `/inicio`:
   - `abierto && !esFundador`: «Llevas {posteos} de {meta} fotos para ser **Usuario Fundador**. Cierra el 13 de diciembre». Barra de progreso + botón «Publicar una foto».
   - `posteos >= meta` y `abierto`: «¡Ya cumples! Recibirás tu insignia el 14 de diciembre».
   - `!abierto`: no mostrar el componente (la insignia, si la tiene, la muestra F2).
3. Mostrar la fecha de cierre a partir de `cierre` formateada en `America/Mexico_City`, nunca hardcodeada.
4. Al crear o borrar un posteo propio, refrescar `/me` (o ajustar `posteos` localmente) para que la barra se mueva al instante.
5. Si `fundador` no viene (backend aún sin la Fase 2), no renderizar nada.

### F2 — Insignia visible (14 dic)

1. Tipos: `insignias?: { tipo: 'fundador'; otorgadaAt: string }[]` en `UsuarioPerfil` y en el autor del posteo.
2. Componente `InsigniaFundador` (ícono + tooltip «Usuario Fundador de TlaxApp») junto al nombre en:
   - Perfil (`InformacionUsuarioPerfil`).
   - `PosteoCard` / `PublicacionUsuario` e `ImageModal`.
3. Accesible: `aria-label` y texto alternativo; no depender solo del color.
4. Tipos desconocidos en `insignias` se ignoran (el enum crecerá).

## Decisiones abiertas

| Decisión | Responsable |
|---|---|
| Diseño del ícono de la insignia | Producto / diseño |
| ¿Insignia también en comentarios, likes y listas de seguidores? (requiere ampliar proyecciones del backend) | Frontend, después del 14 dic |
| ¿Progreso también en `/inicio` o solo en el perfil? | Frontend |
