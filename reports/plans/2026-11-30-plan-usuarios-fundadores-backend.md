---
title: "Espejo del backend: Usuarios Fundadores"
type: plan
status: working
created: "2026-11-30"
expires: "2027-02-28"
related: "login-autenticacion/engineering/working/implementation-plans/2026-11-30-plan-usuarios-fundadores.md"
---

# Plan: Usuarios Fundadores (seguimiento del backend)

Espejo del plan del backend: `login-autenticacion/engineering/working/implementation-plans/2026-11-30-plan-usuarios-fundadores.md` (fuente de verdad). Contrato para el frontend: `login-autenticacion/docs/specs/SPECS-FRONTEND-USUARIOS-FUNDADORES.md`. Este documento refleja el impacto y las tareas del frontend. Se actualiza al terminar cada fase del backend.

Última actualización: **2026-12-01**.

## Regla

- **Usuario Fundador** = cuenta activa con **≥ 3 posteos** (no eliminados ni ocultos por moderación; públicos o de perfil) creados hasta el **13 de diciembre de 2026, 23:59:59, hora de Tlaxcala** (`2026-12-14T05:59:59.999Z`).
- Se otorga una sola vez (script del backend el 14 de diciembre) y es permanente: borrar posteos después no la quita. Después del cierre no hay más fundadores.
- El frontend **no calcula** la regla: muestra lo que manda el backend.

## Estado de las fases del backend

Orden de ejecución ajustado el 2026-12-01: el correo de campaña (Fase 3) va antes que el progreso en `/me` (Fases 1–2). Las fases conservan su número.

| Orden | Fase | Qué hace el backend | Fecha meta | Estado | Impacto en el frontend |
|---|---|---|---|---|---|
| 1 | 0 | Constantes y helper (`META = 3`, cierre en UTC) | 1–2 dic | ✅ Hecha (`86320b5`, `aac163c`) | Ninguno. |
| 2 | 3 | Script de envío del correo de campaña a cuentas con 0–2 posteos | Envío 3–4 dic | ✅ Script hecho (`01bbb59`, `7c758cd`, `fef6cca`); ⏳ envío pendiente. Recordatorio opcional (10–11 dic) sin implementar | El botón del correo abre `{FRONTEND_URL}/inicio` (F0, verificado). |
| 3 | 1 | `Usuario.insignias: [{ tipo, otorgadaAt }]` | 4–6 dic | ✅ Hecha (`33841d0`) | Ninguno todavía. |
| 3 | 2 | `GET /api/auth/me` agrega `usuario.fundador` y `usuario.insignias` | 4–6 dic | ✅ Hecha (`33841d0`) | **F1**: barra de progreso. |
| 4 | 4 | Script de otorgamiento | 14 dic | ⏳ Pendiente | Ninguno. |
| 4 | 5 | `insignias` en `GET /api/usuarios/:url` y en el autor de los posteos | 14 dic | ⏳ Pendiente (contrato provisional) | **F2**: insignia visible. |
| 5 | 6 | Spec para el frontend, `docs/api/`, README, CHANGELOG, AGENTS | 14–15 dic | 🟡 Spec adelantada (`0b35359`); falta el resto | Contrato final. |

> **Despliegue:** al 2026-12-01 los commits de la campaña están solo en `desarrollo` local del backend (sin push a `origin/desarrollo` ni merge a `main`). F1 no se puede probar contra producción hasta que se despliegue.

### Orden de trabajo en el frontend

1. ✅ **Antes del 3 dic:** F0, confirmar que `/inicio` permite publicar en un clic (destino del botón del correo).
2. **4–6 dic:** F1 (barra de progreso). Se puede implementar ya con el contrato de abajo; se prueba en cuanto el backend despliegue las Fases 1–2.
3. **Antes del 14 dic:** decidir si la insignia va también en comentarios, likes y seguidores (el backend necesita saberlo antes de la Fase 5).
4. **14 dic:** F2 (insignia visible), tras la Fase 5 del backend.

## Contrato

### `GET /api/auth/me` (Fases 1–2, implementado)

Cambio aditivo en `data.usuario`:

```json
{
  "insignias": [],
  "fundador": {
    "meta": 3,
    "posteos": 2,
    "faltan": 1,
    "cierre": "2026-12-14T05:59:59.999Z",
    "abierto": true,
    "esFundador": false
  }
}
```

- `insignias`: `[]` o `[{ "tipo": "fundador", "otorgadaAt": "<ISO-8601>" }]`. `tipo` es un enum extensible: ignorar los desconocidos.
- `fundador` es **`null`** si el backend no pudo contar los posteos (fallo puntual de BD). `/me` responde `200` igual: ocultar el bloque sin mostrar error.
- `meta`: usarlo en lugar de escribir `3` en el código.
- `posteos`: entero ≥ 0, puede pasar de `meta`. Se sigue contando después del cierre, pero solo los posteos creados hasta el cierre.
- `faltan`: `meta − posteos`, nunca negativo.
- `abierto`: fuente de verdad (reloj del servidor); el del dispositivo puede estar mal.
- `esFundador`: `true` **solo si la cuenta ya tiene la insignia**. No equivale a `posteos >= meta`:
  - Antes del 14 nadie la tiene: `esFundador: false` aunque `posteos >= 3`.
  - Después del otorgamiento puede ser `true` con `posteos < 3` (borró posteos). Sigue siendo fundador.
- El login (`POST /api/auth/login`) **no** trae `fundador` ni `insignias`: se obtienen con `/me`, como ya se hace.
- Un posteo oculto por moderación deja de contar; el autor lo sigue viendo en su perfil, así que la barra puede marcar uno menos. No hace falta explicarlo en la UI.

### Perfil ajeno y autor de posteos (Fase 5, provisional)

`GET /api/usuarios/:url` y el autor de cada posteo (feed, detalle, perfil) agregan `insignias` junto a `nombre_completo`, `imagen_perfil` y `url`:

```json
{ "insignias": [{ "tipo": "fundador", "otorgadaAt": "2026-12-14T..." }] }
```

- `insignias` puede faltar o venir vacío: tratarlo como `[]`.
- Por defecto **no** se agrega en comentarios, likes ni seguidores. Si el frontend la quiere ahí, pedirlo antes del 14.
- Hasta la Fase 5, perfil ajeno, feed, detalle y `PUT /api/usuarios/update` no traen `insignias`.

No hay códigos de error nuevos.

## Tareas del frontend

### F0 — Destino del correo (antes del 3 dic) ✅

1. El botón del correo de campaña («Publicar mi primera foto» / «Publicar mi siguiente foto») abre `{FRONTEND_URL}/inicio`.
   - Verificado el 2026-12-01 revisando el código:
     - `/inicio` va dentro de `ProtectedRoute`; sin sesión manda a `/cuentas/login`.
     - Tras el login, `FormularioLogin.tsx` siempre navega a `/inicio`.
     - El botón de crear posteo (`CrearPosteoModal`) está en `MenuPrincipal`, visible en `/inicio`: publicar es un toque.
   - Pendiente: confirmarlo en un dispositivo real.

### F1 — Progreso hacia Fundador (antes del cierre; meta 6 dic)

1. Tipos (`src/types/types.ts`):
   - `ProgresoFundador` y `Insignia`.
   - En `UsuarioLogueado`: `fundador?: ProgresoFundador | null` e `insignias?: Insignia[]`.
2. Componente de progreso en el **perfil propio** (`PerfilUsuarioContainer` / `InformacionUsuarioPerfil`) y, si cabe, en `/inicio`, con estos estados (spec del backend):

   | Condición | Qué mostrar |
   |---|---|
   | `fundador` ausente o `null` | Nada. |
   | `abierto && faltan > 0` | Barra `posteos / meta`, «Te faltan N fotos para ser **Usuario Fundador**», fecha de cierre y botón «Publicar una foto». |
   | `abierto && faltan === 0 && !esFundador` | «¡Meta cumplida! Recibirás tu insignia el 14 de diciembre». |
   | `!abierto && faltan === 0 && !esFundador` | «Estamos entregando las insignias» (entre el cierre y el script del 14). |
   | `!abierto && faltan > 0 && !esFundador` | Nada (la campaña terminó). |
   | `esFundador` | Insignia de Usuario Fundador, sin barra (se reutiliza `InsigniaFundador` de F2). |

3. Fecha de cierre a partir de `cierre`, formateada con `timeZone: 'America/Mexico_City'` («13 de diciembre, 23:59»), nunca hardcodeada. En UTC ya es día 14 y confundiría. Una cuenta regresiva, si se añade, se calcula con `cierre`, pero manda `abierto`.
4. Refresco:
   - Al crear un posteo propio: volver a pedir `/me`, o incrementar `posteos` localmente y recalcular `faltan`.
   - Al borrar uno: volver a pedir `/me`.

### F2 — Insignia visible (14 dic)

1. Tipos: `insignias?: Insignia[]` en `UsuarioPerfil` y en el autor del posteo.
2. Componente `InsigniaFundador` (ícono + tooltip «Usuario Fundador de TlaxApp») junto al nombre en:
   - Perfil (`InformacionUsuarioPerfil`), incluido el propio (desde `/me`).
   - `PosteoCard` / `PublicacionUsuario` e `ImageModal`.
3. Accesible: `aria-label` y texto alternativo; no depender solo del color.
4. Tipos desconocidos en `insignias` se ignoran (el enum crecerá).

## Decisiones abiertas

| Decisión | Responsable | Plazo |
|---|---|---|
| Diseño del ícono de la insignia | Producto / diseño | Antes del 14 dic |
| ¿Insignia también en comentarios, likes y listas de seguidores? (requiere ampliar proyecciones del backend) | Frontend | **Avisar al backend antes del 14 dic** |
| ¿Progreso también en `/inicio` o solo en el perfil? | Frontend | Con F1 |
