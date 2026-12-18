# SPECS — App · categoría `no_es_tlaxcala` y nota de moderación en notificaciones

> **Para:** `Frontend/tlaxcala-en-imagenes-app` · **Fecha:** 2026-12-17 · **Backend:** `desarrollo`, commits `36e0d45` (A: categoría), `574050f` (B: nota de resolución), `c3df949` y `4a152aa` (correcciones del QA y del code review; no cambian nada para la app)
> Complementa `reports/plans/2026-12-12-plan-motivo-no-tlaxcala-y-nota-resolucion.md` de la app. Las tareas de ese plan siguen valiendo, **con los cambios marcados ⚠️ abajo**.
> Contratos de referencia en el backend: `SPECS-REPORTES.md` (categorías) y `SPECS-FRONTEND-NOTIFICACIONES.md` (§ «posteo_eliminado_moderacion»).

## 1. Qué cambió en el backend

### A. Categoría nueva al reportar — `POST /api/reportes/:posteoId`

| slug | label | prioridad |
|---|---|---|
| `contenido_inapropiado` | Contenido inapropiado (desnudez/sexual) | 1 |
| `contenido_ofensivo` | Contenido ofensivo o discurso de odio | 2 |
| `acoso_bullying` | Acoso o bullying | 3 |
| `suplantacion_identidad` | Suplantación de identidad | 4 |
| `informacion_falsa` | Información falsa | 5 |
| `spam` | Spam o publicidad no autorizada | 6 |
| **`no_es_tlaxcala`** | **No es una imagen de Tlaxcala** | **7** |
| `otro` | Otro | **8** (antes 7) |

- `no_es_tlaxcala` **no** exige `descripcion` → `201`. Solo `otro` la exige (sin cambios).
- Mandar `no_es_tlaxcala` a un backend viejo da `422`: desplegar la app **después** del backend.

### B. Mensaje de la notificación `posteo_eliminado_moderacion`

El tipo, el payload y el push **no cambian**. Solo el texto de `mensaje`, que ahora puede traer **saltos de línea** (`\n\n`) con una nota escrita por el equipo de moderación (hasta 500 caracteres, con sus propios saltos de línea):

| Caso | `mensaje` |
|---|---|
| Sin nota (igual que hoy) | `Tu publicacion fue eliminada por infringir nuestras normas de contenido: Spam o publicidad no autorizada` |
| Con nota | `Tu publicacion fue eliminada por infringir nuestras normas de contenido: Spam o publicidad no autorizada.\n\nDetalle del equipo de moderación: <nota>` |
| ⚠️ Categoría «Otro» (siempre con nota) | `Tu publicacion fue eliminada por infringir nuestras normas de contenido.\n\nMotivo, según el equipo de moderación: <nota>` |

- ⚠️ Nuevo respecto del plan del 2026-12-12: la tercera forma. Con «Otro», la etiqueta ya **no** aparece; la nota del moderador es el motivo.
- La nota es texto plano escrito por una persona: renderizar como texto de React, **nunca** con `dangerouslySetInnerHTML`.
- La app no debe parsear el `mensaje` para separar motivo y nota: mostrarlo completo con `white-space: pre-line`.

### C. Enlaces del correo de eliminación

El correo (lo arma el backend) enlaza a estas rutas de la app sobre `FRONTEND_URL`. Son **contrato**: no renombrar ni mover estas rutas ni estos `id`.

| Enlace | Ruta |
|---|---|
| Reglas de contenido | `/legal/terminos-y-condiciones#contenido-del-usuario` |
| Cómo apelar | `/legal/terminos-y-condiciones#apelaciones` |
| Términos y condiciones | `/legal/terminos-y-condiciones` |
| Política de privacidad | `/legal/politica-de-privacidad` |
| Preguntas frecuentes | `/legal/preguntas-frecuentes` |
| Contacto | `/contacto` |

Mientras los `id` no existan, el enlace abre la página arriba (no se rompe nada).

## 2. Tareas de la app

- [ ] **A1** `src/lib/validaciones.ts`: insertar antes de `otro` `{ slug: 'no_es_tlaxcala', label: 'No es una imagen de Tlaxcala', prioridad: 7 }` y `otro` → `prioridad: 8`. El label debe coincidir exactamente con el del backend.
- [ ] **A2** Probar el modal de reporte en 360 px y escritorio: 8 opciones legibles; la descripción solo aparece con «Otro»; reportar con la opción nueva sin descripción → `201`.
- [ ] **B1** `src/app/components/notifications/NotificacionItem.tsx`: `whiteSpace: 'pre-line'` en el `<p>` del mensaje cuando `esSistema`. Texto plano.
- [ ] **B2 ⚠️** Probar en móvil los dos textos largos (con «Detalle del equipo de moderación» y con «Motivo, según el equipo de moderación»), con una nota de 500 caracteres y varias líneas: ajuste de línea, sin desbordes, badge «No leído» en su lugar.
- [ ] **C1** `id` estables en `src/app/legal/terminos-y-condiciones/page.tsx`: como mínimo `contenido-del-usuario` y `apelaciones` (ya los usa el correo); el plan lista además `enfoque-de-contenido`, `conducta-del-usuario`, `monitoreo-y-moderacion` y `medidas-de-cumplimiento`.
- [ ] **C2** `scroll-margin-top` si la barra superior tapa el título al abrir `#apelaciones`.
- [ ] **C3 ⚠️** Confirmar que existen `/legal/politica-de-privacidad`, `/legal/preguntas-frecuentes` y `/contacto` (el correo los enlaza siempre).
- [ ] **D1** Refrescar `docs/api/reportes.md`, `docs/api/admin-moderacion.md` y `SPECS/SPECS-BACKEND-REPORTES.md` (categorías 1–8) desde el backend.
- [ ] **D2** `CHANGELOG.md`.

## 3. Verificación

- [ ] `pnpm build` sin errores de tipos.
- [ ] Contra el backend de desarrollo:
  - reportar con «No es una imagen de Tlaxcala» sin descripción → éxito;
  - desde el panel, resolver un `spam` con nota de varias líneas → en la app, motivo y nota en párrafos separados;
  - resolver un `otro` con nota → la notificación dice «Motivo, según el equipo de moderación» y no «Otro»;
  - abrir desde el correo `#contenido-del-usuario` y `#apelaciones`: cae en la sección correcta.

## 4. Despliegue

Después del backend (y su migración). No depende del panel.
