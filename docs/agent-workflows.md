# Flujo de trabajo con agentes: cuándo usar cada uno

Qué agente de `.opencode/agents/` conviene correr según lo que acabas de hacer, y en qué orden. Las reglas y permisos de cada agente viven en su propio archivo y en `AGENTS.md`; este documento cubre solo el **cuándo**. El equivalente del backend es `docs/agent-workflows.md` del repo `login-autenticacion`.

Última actualización: 2026-12-29.

## Guía rápida

| Acabas de… | Corre | Notas |
|---|---|---|
| Actualizar `docs/api/` en el backend | `espejo-api` → commit → `contrato-api` | Ver [El backend cambió el contrato](#el-backend-cambió-el-contrato) |
| Agregar o cambiar llamadas a la API en esta app | `contrato-api` | Aunque el backend no haya cambiado |
| Crear o cambiar una pantalla, modal o estilo | Skill `verificar-pantalla` | Obligatoria antes del commit. No es un agente |
| Terminar una función o un arreglo importante | `contrato-api` si usa la API; después del commit, `code-reviewer` y `changelog-writer` | Ver [Terminaste una implementación](#terminaste-una-implementación) |
| Tocar la sesión, las notificaciones push o la publicación | `code-reviewer` y también `/code-review` | Son las zonas más delicadas: conviene una segunda revisión |
| Cambiar la arquitectura (contexts, sesión, rutas, `apiClient`) | `documentador` → `technical-analysis` | En ese orden: el segundo usa el informe del primero |
| Actualizar dependencias | `dependency-auditor` → `pnpm build` | El agente solo reporta |
| Preparar un cambio grande o riesgoso | `technical-analysis` | Pídele el análisis de impacto antes de programar |
| Corregir un texto, un color o un error pequeño | Ninguno | Si se ve en pantalla, sí aplica `verificar-pantalla` |
| Editar solo `AGENTS.md`, planes o reportes | Ninguno | |

## Qué hace cada agente

Ninguno modifica el código de la app ni hace commit.

| Agente | Para qué sirve | Dónde escribe | Cómo pedirlo |
|---|---|---|---|
| `espejo-api` | Copia `docs/api/` del backend a este repo y resume qué endpoints cambian | `docs/api/` | `@espejo-api sincroniza docs/api` |
| `contrato-api` | Compara cada llamada de la app con el contrato del backend | `reports/api-contract/` | `@contrato-api revisa el contrato completo` |
| `code-reviewer` | Revisa una implementación contra las reglas de `AGENTS.md` y busca errores | `reports/code-reviews/` | `@code-reviewer revisa HEAD` |
| `documentador` | Genera un informe completo de cómo está construida la app | `reports/documentador/` | `@documentador genera el informe` |
| `technical-analysis` | Audita la arquitectura, la seguridad y el rendimiento, o el impacto de un cambio | `reports/technical-analysis/` | `@technical-analysis analiza el impacto de <cambio>` |
| `dependency-auditor` | Busca paquetes desactualizados, vulnerables u obsoletos | `reports/dependency-auditor/` | `@dependency-auditor audita las dependencias` |
| `changelog-writer` | Redacta entradas a partir de los commits | `CHANGELOG.md` | `@changelog-writer agrega los commits desde <hash>` |

## Terminaste una implementación

```
programar (skill estandar-diseno antes de tocar la interfaz)
        ↓
skill verificar-pantalla     ← si cambió algo que se ve
        ↓
contrato-api                 ← si agregaste o cambiaste llamadas a la API
        ↓
corregir los hallazgos 🔴 y 🟠
        ↓
pnpm build
        ↓
commit en desarrollo         ← código y reporte
        ↓
code-reviewer                ← revisa el commit
        ↓
corregir 🔴 y 🟠, y commit    ← correcciones e informe
        ↓
changelog-writer             ← al cerrar la función, no en cada commit
```

- **Qué revisa `code-reviewer`:** por defecto, el último commit. Si la función tiene varios, pásale el rango: `@code-reviewer revisa <hash inicial>..HEAD`. El hash inicial no se incluye. También acepta «los cambios sin commit».
- **`/code-review` de Claude Code** no lo sustituye: es una segunda opinión para las zonas delicadas.
- **`changelog-writer` va después del commit** porque trabaja con el historial de git: lo que no tiene commit puede quedar fuera. Revisa que la entrada siga el formato por fechas que ya usa `CHANGELOG.md`.
- **iPhone:** `verificar-pantalla` no sustituye la prueba en un iPhone real.

## El backend cambió el contrato

```
EN EL BACKEND
cambio → commit → sincronizador (despacha al agente api, que actualiza docs/api)
        ↓
commit de docs/api
        ↓
EN ESTE REPO
espejo-api                   ← copia y resume los cambios
        ↓
revisar y hacer commit de docs/api
        ↓
contrato-api                 ← qué llamadas de la app no coinciden
        ↓
corregir la app, o anotar lo que toca al backend
```

- **`espejo-api` se detiene** si `docs/api/` tiene cambios sin commit en cualquiera de los dos repos, o si un archivo se editó en este repo.
- **`docs/api/` no se edita aquí.** Un error se corrige en el backend y se vuelve a copiar.
- **`espejo-api` no copia `SPECS/`.** Las especificaciones se copian aparte, con aprobación humana.
- **Cambios incompatibles** (un endpoint eliminado, un campo renombrado o un `code` distinto): corre `contrato-api` *antes* de desplegar el backend, para saber qué pantallas se romperían.
- **Si solo cambió el panel** (`/api/v1/admin/*`), basta con `espejo-api`. El `contrato-api` que corresponde es el del repo del panel.
- **Si el cambio no toca el contrato** (cron, base de datos, helpers internos), no hace falta correr nada aquí.

## Revisiones periódicas

Los plazos son una sugerencia; lo importante es correrlos también cuando ocurre el motivo.

| Agente | Cada cuánto | También cuando… |
|---|---|---|
| `dependency-auditor` | Una vez al mes | Se anuncia una vulnerabilidad en Next.js, React u otro paquete que usamos |
| `documentador` | Cada dos o tres meses | Cambia la arquitectura |
| `technical-analysis` | Después de `documentador` | Vas a empezar una función grande |
| `contrato-api` | Antes de cada despliegue que incluya cambios de API | Ha pasado tiempo sin correrlo y el backend siguió avanzando |

## Errores comunes

- **Correr `contrato-api` antes de que el backend actualice su `docs/api/`:** compara la app con un contrato viejo y da hallazgos falsos.
- **Correr `technical-analysis` con un informe de `documentador` viejo:** marca como problema lo que ya cambió.
- **Correr un agente a mitad de una implementación:** el código todavía va a cambiar y habrá que repetirlo.
- **Aplicar un hallazgo sin comprobarlo:** los reportes pueden equivocarse, sobre todo en la solución que proponen. Confirma en el código antes de corregir.

## Cuál elegir si dudas

- **`code-reviewer`:** ¿lo que acabo de hacer está bien?
- **`contrato-api`:** ¿las llamadas de la app coinciden con lo que el backend acepta y responde?
- **`technical-analysis`:** ¿la app completa está bien construida?
