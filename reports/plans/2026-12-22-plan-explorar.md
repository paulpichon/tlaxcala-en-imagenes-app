---
title: "Explorar: agenda de eventos y mapa de Tlaxcala"
type: plan
status: working
created: "2026-12-22"
related: "login-autenticacion/engineering/working/implementation-plans/2026-12-22-plan-explorar.md"
---

# Plan app: Explorar

> **EN CURSO.** Paúl dio la señal de inicio el 2026-12-24. Empieza el backend; la app sigue cuando exista el contrato de Eventos en `docs/specs/`.

**Estado del backend (2026-12-29):** listos los modelos (V1), los endpoints del panel (V2), los de la app (V3), los avisos (V4 y V4b), el resumen semanal (V4c) y la medición (V4d), sin desplegar. Contrato: `login-autenticacion/docs/specs/SPECS-FRONTEND-APP-EVENTOS.md`. Las sugerencias esperan a V8b y la ficha pública, a V7c.

**Estado de la app (2026-12-29):** la capa Eventos está construida en `desarrollo`, sin desplegar: A1 a A6, A9, B y C. Se probó con la API simulada, no con el backend real ni en un iPhone. **No publicar antes que el backend V4.** El backend no debe desplegarse un jueves entre las 10:00 y las 20:55 si la app aún no tiene `/explorar`: el resumen saldría con un enlace que no abre.

- Informes: `reports/code-reviews/2026-12-29-code-review-explorar-eventos.md`, `reports/api-contract/2026-12-29_18-00-00_contrato-api.md` y `reports/dependency-auditor/2026-12-29-frontend.md`.
- Falta: la variable del mapa en local y en Vercel (B3), aprobar el borrador de privacidad (C3) y las pruebas de D sin marcar.

**V2c, eventos sin hora de fin (2026-12-30):** hecha en la app, sin desplegar. Con `finEstimado: true`, `fin` no se muestra: la ficha dice solo la hora de inicio, la lista dice «Ya empezó» y el `.ics` va sin `DTEND`. `fin` sigue decidiendo si el evento terminó y si admite fotos. Con un backend sin V2c el campo falta y todo se ve como antes.

**Decisiones del 2026-12-28:**

- `descripcion` y `costo` son opcionales: si vienen vacíos, no mostrar su renglón.
- Al pedir la lista, mandar `?origen=menu`, `resumen` o `aviso` según por dónde llegó la persona. Solo sirve para medir; se guarda el primero del día.

**Decisiones del 2026-12-24** (detalle en el plan del backend, §2):

- «Abrir a todos» = las cuentas que ya existen. Reabrir el registro va aparte, pero el lanzamiento al público debería salir al mismo tiempo.
- El resumen semanal se estrena solo con el aviso en la app y el push. El correo se agrega después.
- El Reto de la Semana se pospone.

Parte de la app. El plan del backend es la fuente de verdad de fases, calendario y decisiones. Diseño y contratos provisionales, en `login-autenticacion/engineering/working/feature-specs/`:

- `2026-12-22-feature-spec-explorar-eventos.md`: **primera capa**, tareas V6 a V9.
- `2026-12-22-feature-spec-explorar-movimiento.md`: segunda capa, tareas T5 a T8. Su §5.2 describe el mapa, que se hace con Eventos.

Al implementarse el backend, mandan los contratos de `docs/specs/`.

**Prototipo con datos falsos:** `src/app/prototipos/explorar` (ver su `README.md`). Es la base visual. No cuenta como tarea hecha y se borra al terminar la versión real.

**Resumen:** `/explorar` abre con los eventos de Tlaxcala en una lista y un mapa. Se estrena solo para Usuarios Fundadores. Movimiento se construye mientras los fundadores prueban Eventos, y pasa su propia semana de prueba.

## Orden con el backend

1. **App:** reconocer los tipos de aviso nuevos (A1a), desplegado antes que nada.
2. Backend de Eventos, desplegado.
3. App, visible solo para fundadores.
4. Una semana completa de prueba y correcciones.
5. Apertura: primero el backend quita `requiereInsignia`; después la app quita `SoloFundadores`.

## A. Eventos: lista y ficha (V6 y V7), sin mapa

- [x] **A1a.** `evento_recordatorio`, `evento_cambio` y `resumen_semanal` en `types.ts`, `NotificacionItem` y `Notificaciones`. Se puede adelantar.
- [x] **A1b.** En la configuración, las preferencias de push de `evento_recordatorio` (hecha) y `resumen_semanal` (hecha, V4c). `evento_cambio` no se silencia. La del correo del resumen se agrega cuando exista.
- [x] **A2.** Tipos de la respuesta y `src/lib/explorarApi.ts`.
- [x] **A3.** `/explorar` con «Hoy», «Este fin» (inicial) y «30 días», agrupada por día. Manda `origen`. Pide los datos al abrir, sin refresco automático. Sin selector de capas mientras solo exista Eventos.
- [x] **A4.** `/explorar/evento/[id]`: «Voy a ir», recordatorio prometido solo si `recordatorioAt` existe, «Cómo llegar» y «Otros días» de la serie.
- [x] **A5.** Al apuntarse sin push activo, ofrecer activarlo con `usePushNotifications`. «Agregar a mi calendario» con un `.ics`.
- [x] **A6.** «Publicar mi foto», desde que empieza hasta 7 días después de terminar: abre `CrearPosteoModal` con municipio y localidad ya elegidos, que se pueden cambiar.
- [ ] **A7.** (Después del estreno, con el correo.) Tarjeta del resumen semanal: pedirlo y dejarlo.
- [ ] **A8.** «Sugerir un evento», solo fundadores. Es lo primero si hay que recortar.
- [x] **A9.** Estados: cargando, vacío, error, `429`, `INSIGNIA_REQUIRED`, cancelado y terminado.
- [x] **A10.** (V2c) Eventos sin hora de fin: `finEstimado` en la lista, la ficha y el calendario.

## B. Mapa (V7b)

- [x] **B1.** `maplibre-gl` con versión exacta. Correr `dependency-auditor`.
- [x] **B2.** `MapaExplorar` con `next/dynamic` y `ssr: false`, cargado solo en `/explorar`. Comprobar que `/inicio` no descarga la librería.
- [ ] **B3.** `NEXT_PUBLIC_MAPA_ESTILO_URL` en `.env.example`, en local y en Vercel. Está en `.env.example`; sin la variable se usa OpenFreeMap.
- [x] **B4.** Una fuente GeoJSON por capa. Primero `eventos`; el componente recibe puntos y no sabe qué capa muestra, para agregar `movimiento` y `negocios` después.
- [x] **B5.** Ocultar los puntos de interés del mapa base (`source-layer: poi`), limitar la vista a Tlaxcala y activar `cooperativeGestures`.
- [x] **B5b.** Contorno de Tlaxcala y textos del mapa en español, como en el prototipo.
- [x] **B6.** Mapa y lista comparten la selección. Cambiar de fechas no mueve el mapa.
- [x] **B7.** Crédito a OpenStreetMap visible por encima del menú inferior.
- [x] **B8.** Si el mapa falla o no hay WebGL, la lista sigue funcionando.

## C. Cerca de mí, menú y privacidad (V7)

- [x] **C1.** «Cerca de mí» pide permiso al tocarlo y calcula la distancia en el teléfono. **No enviar ni guardar las coordenadas**: no usar `useObtenerUbicacion`, que las manda al backend.
- [x] **C2.** Menú, **solo para fundadores durante la prueba**: «Explorar» en el lugar de «Configuraciones», y esta en «Cuenta» junto a Favoritos. Los demás conservan el menú actual, para que nadie pierda el acceso a su configuración.
- [ ] **C3.** Borrador del cambio en la política de privacidad: el servidor del mapa recibe la IP y el registro de uso de Explorar. El resumen por correo se agrega cuando exista. Requiere aprobación humana. Borrador: `reports/plans/2026-12-29-plan-privacidad-explorar.md`.

## D. Verificación

- [x] Skill `estandar-diseno` para construir y `verificar-pantalla` a 360, 390, 768 y 1280 px.
- [ ] PWA instalada en un iPhone y en un Android: gestos del mapa, permiso de ubicación, push, compartir y scroll.
- [ ] Con teclado y lector de pantalla se puede elegir fecha y abrir un evento sin usar el mapa.
- [x] «Atrás» desde un evento regresa a la misma lista.
- [x] Una cuenta que no es fundadora no ve Explorar y su menú no cambió.
- [x] `contrato-api` contra el contrato ya actualizado.

## E. Apertura a todos (V7c y V9), con aprobación de Paúl

- [ ] Backend ya desplegado sin `requiereInsignia`, salvo en sugerencias.
- [ ] Quitar `SoloFundadores` y su etiqueta, y `soloFundadores` en `ConfiguracionNotificaciones`; aplicar el menú nuevo a todos.
- [ ] Ficha de evento sin cuenta, generada en el servidor, con vista previa (Open Graph) y datos `Event`. Revisar qué protege hoy las rutas y `robots.ts`. Las demás pantallas de Explorar siguen pidiendo sesión.
- [ ] «Compartir», que no se muestra durante la prueba.
- [x] Tras iniciar sesión, volver a Explorar (`?volver=`, solo rutas de `/explorar`). Se adelantó por el botón del correo de V4b. Está en `src/lib/rutas.ts`.
- [ ] Tras crear cuenta o restablecer la contraseña, volver al evento.
- [ ] Probar un enlace real en WhatsApp, en un teléfono sin sesión.
- [ ] Publicar la política de privacidad.

## F. Capa Movimiento (T5 a T8), durante la prueba de Eventos

> **Confirmado con la medición (Paúl, 2026-12-25):** burbujas por municipio y periodos «30 días» (inicial) y «Desde el inicio». Se posponen la burbuja por localidad, «7 días» y «Fin de semana». Cambia F3 a F5 y F7: ajustarlas con el contrato antes de empezar F. Detalle en §2 de la especificación de Movimiento.

- [ ] **F1.** Tipos de la respuesta en `src/types/types.ts` y `src/lib/explorarApi.ts` con `obtenerMovimiento(periodo)`.
- [ ] **F2.** Pedir los datos al entrar y al cambiar de periodo, **sin refresco automático**. Guardar cada periodo 60 s en memoria.
- [ ] **F3.** Selector de capas «Eventos | Movimiento». Periodos «Fin de semana» y «7 días» (inicial) y lista «Donde más se está publicando». Con 3 personas o más, etiqueta «En movimiento» (usar `enMovimiento`, no recalcular).
- [ ] **F4.** `/explorar/lugar/[municipio]/[localidadClave]` con un componente nuevo sobre `useInfinitePosts` y `PosteoCard`. URL inicial con `municipio`, `localidadClave` e `incluirPropios=true`; después, `pagination.next` tal cual. `claveCache` propia por lugar.
- [ ] **F5.** El feed del lugar debe funcionar al abrir el enlace directo, sin venir de la lista: si no hay nombre en memoria, tomarlo del catálogo (`src/lib/catalogos.ts`).
- [ ] **F6.** Estados: cargando, vacío, error, `429` y `INSIGNIA_REQUIRED`. Los textos están en §5.4 de la especificación.
- [ ] **F7.** Burbujas de Movimiento en el mapa de B.
- [ ] **F8.** Una semana con fundadores y después abrir a todos.

No reutilizar `PublicacionUsuario`: tiene sugerencias y textos propios de `/inicio`.

## Regla nueva para las siguientes funciones

Desde el 2026-12-22, **toda función grande se estrena primero con Usuarios Fundadores**. Explorar es la primera. Está en `AGENTS.md` desde el 2026-12-25.
