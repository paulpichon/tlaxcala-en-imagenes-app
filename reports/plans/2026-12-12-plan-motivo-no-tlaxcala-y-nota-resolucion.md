---
title: "Categoría «No es una imagen de Tlaxcala» y nota de moderación en notificaciones"
type: plan
status: completed
created: "2026-12-12"
completed: "2026-12-17"
expires: "2027-03-12"
related: "login-autenticacion/engineering/working/implementation-plans/2026-12-12-plan-backend-motivo-no-tlaxcala-y-nota-resolucion.md"
branch: desarrollo
---

# Plan app: categoría `no_es_tlaxcala` y nota de moderación

> **Completado el 2026-12-17.** Implementado en `1f46f6e` (A, B, C), `592f2c6` (B7 del contrato API) y `6561ee1` (documentación); desplegado a producción después del backend y probado de punta a punta. Cambios respecto de este plan: la tercera forma del mensaje (con «Otro», la nota es el motivo) y `scroll-margin-top` en las anclas. Ver `SPECS/SPECS-FRONTEND-APP-NO-TLAXCALA-NOTA-RESOLUCION.md` y la entrada del 2026-12-17 en `CHANGELOG.md`.

Parte de la app de un cambio en tres repos. El backend es la fuente de verdad del
contrato (plan del backend en `related`); el panel tiene su propio plan en
`frontend_panel_de_administracion/reports/plans/2026-12-12-plan-motivo-no-tlaxcala-y-nota-resolucion.md`.

- **A.** Nueva categoría de reporte `no_es_tlaxcala` («No es una imagen de Tlaxcala»), prioridad 7;
  `otro` pasa a prioridad 8 y sigue siendo la última opción.
- **B.** Cuando un moderador elimina una publicación puede escribir una nota. El backend la agrega
  al `mensaje` de la notificación `posteo_eliminado_moderacion` como
  `"…: <categoría>.\n\nDetalle del equipo de moderación: <nota>"`. **No hay campo nuevo** en la
  notificación ni cambia el push (sigue genérico).

## Orden global de implementación (los tres repos)

| Paso | Repo | Qué |
|---|---|---|
| 1 | Backend | A y B: código, tests, docs |
| 2 | Backend | Despliegue a producción + migración de prioridades |
| 3 | Panel | Catálogo + textarea de la nota |
| **4** | **App** | **Este plan** |
| 5 | Todos | Prueba de punta a punta en producción |

Se puede programar en cuanto el paso 1 esté en el backend de desarrollo. **Desplegar solo
después del paso 2**: si la app manda `no_es_tlaxcala` a un backend sin la categoría, recibe `422`.

## Verificación hecha (2026-12-12)

- `CATEGORIAS_REPORTE` (`src/lib/validaciones.ts:242`) alimenta el `z.enum` de `reporteSchema` y el
  tipo `CategoriaReporteSlug`: agregar la entrada basta para validar el slug nuevo.
- `ModalReportePublicacion.tsx` renderiza las opciones desde el catálogo (línea 175) y solo muestra
  y exige la descripción con `categoria === "otro"` (líneas 93 y 100): la categoría nueva no la exige.
  El modal ya tiene `maxHeight: 90vh` + `overflowY: auto`, así que 8 opciones caben con scroll si hace falta.
- `NotificacionItem.tsx:110-111` muestra `notif.mensaje` completo en un `<p>` (sin truncar, como
  texto plano de React, sin `dangerouslySetInnerHTML`), **pero colapsa los saltos de línea**: la nota
  se vería pegada al motivo. Hace falta `white-space: pre-line` (tarea B1).

## Tareas

### A. Categoría nueva

- [ ] **A1.** `src/lib/validaciones.ts`: insertar antes de `otro`
  `{ slug: 'no_es_tlaxcala', label: 'No es una imagen de Tlaxcala', prioridad: 7 },` y cambiar
  `otro` a `prioridad: 8`. El label debe coincidir con el del backend.
- [ ] **A2.** Probar el modal en móvil (360 px) y escritorio: 8 opciones legibles, foco inicial en la
  primera, la descripción sigue apareciendo solo con «Otro», y reportar con la opción nueva sin
  descripción responde `201` con el mensaje de éxito habitual.

### B. Nota en la notificación de moderación

- [ ] **B1.** `src/app/components/notifications/NotificacionItem.tsx`: en el `<p>` del mensaje,
  `style={{ whiteSpace: 'pre-line' }}` cuando `esSistema` (solo los tipos de sistema traen texto
  armado por el backend; no afecta a likes ni comentarios). Mantener el render como texto plano.
- [ ] **B2.** Revisar que el texto largo (motivo + nota de hasta 500 caracteres) se vea bien en la
  lista de notificaciones en móvil: ajuste de línea, sin desbordes, badge «No leído» en su lugar.

### C. Anclas en Términos y condiciones

El correo de eliminación por moderación (plan del backend, tarea B5) enlaza a secciones concretas
de los Términos. Hoy los títulos de `src/app/legal/terminos-y-condiciones/page.tsx` no tienen `id`,
así que el enlace solo abre la página arriba.

- [ ] **C1.** Agregar `id` estables (kebab-case, sin acentos; son contrato con el correo del backend,
  no renombrarlos después):

  | Título | Línea aprox. | `id` |
  |---|---|---|
  | 2.1 Enfoque de contenido | 258 | `enfoque-de-contenido` |
  | 4. Conducta del Usuario | 297 | `conducta-del-usuario` |
  | 5. Contenido del Usuario | 360 | `contenido-del-usuario` |
  | 5.4 Monitoreo y Moderación | 398 | `monitoreo-y-moderacion` |
  | 8. Medidas de Cumplimiento | 445 | `medidas-de-cumplimiento` |
  | 8.2 Apelaciones | 459 | `apelaciones` |

- [ ] **C2.** Comprobar que al abrir `/legal/terminos-y-condiciones#apelaciones` el título no queda
  tapado por la barra superior; si queda, agregar `scroll-margin-top` a esos títulos.
- [ ] **C3.** Avisar al backend que los `id` ya están en producción (el correo puede usarlos desde
  antes: mientras no existan, el enlace simplemente abre la página arriba).

### Documentación

- [ ] **D1.** Refrescar las copias del contrato del backend: `docs/api/reportes.md`,
  `docs/api/admin-moderacion.md` y `SPECS/SPECS-BACKEND-REPORTES.md` (lista de categorías, 1-8).
  `SPECS/` requiere aprobación humana: proponer el cambio, no aplicarlo sin el visto bueno.
- [ ] **D2.** `CHANGELOG.md`: entrada con A, B1 y C (anclas de Términos).

## Verificación

- [ ] `pnpm build` sin errores de tipos.
- [ ] Contra el backend de desarrollo: reportar con `no_es_tlaxcala`; desde el panel resolver con una
  nota de varias líneas; en la app, la notificación muestra motivo y nota en párrafos separados.
- [ ] Tras desplegar en producción (después del backend): repetir con la propia cuenta.
- [ ] Opcional: correr el agente `contrato-api` para confirmar que la app quedó alineada con `docs/api/`.

## Esfuerzo estimado

~1 h (A: 15 min; B: 15 min; C: 15 min; pruebas y docs: el resto).
