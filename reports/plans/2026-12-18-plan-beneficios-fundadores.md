---
title: "Beneficios de los Usuarios Fundadores en la app (Fase 8)"
type: plan
status: completed
created: "2026-12-18"
completed: "2026-12-21"
expires: "2027-03-18"
related: "login-autenticacion/engineering/working/implementation-plans/2026-12-18-plan-fase8-beneficios-fundadores.md"
branch: desarrollo
---

# Plan app: beneficios de los Usuarios Fundadores (Fase 8)

Parte de la app de la Fase 8 (tareas T3 y T4 del plan del backend). Contrato:
`login-autenticacion/docs/specs/SPECS-FRONTEND-APP-BENEFICIOS-FUNDADORES.md`.
Reemplaza el esbozo «F5 — Beneficios de los fundadores» de
`reports/plans/2026-11-30-plan-usuarios-fundadores-backend.md`.

## Contexto

- El modal «¿Qué es un Usuario Fundador?» (`src/app/components/fundadores/ModalQueEsFundador.tsx`)
  promete desde el 2026-12-01: insignia permanente, aparecer en el Instagram de TlaxApp, probar primero
  las funciones nuevas y un grupo directo con el equipo. La insignia ya está; esta fase cumple el resto
  en la app.
- Decisiones del backend (2026-12-18): grupo en una **Comunidad de WhatsApp** (D1); sin la insignia
  responde **`403 INSIGNIA_REQUIRED`** (D2); sin grupo configurado responde **`404`** y la app oculta el
  botón (D3); el enlace sale de un **endpoint propio** y nunca de `/me` (D4); **todavía no hay funciones
  en prueba** (D5).
- Lo que ya existe: `tieneInsigniaFundador()` en `src/lib/fundadores.ts`, `isOwnProfile` en
  `src/app/components/perfil/InformacionUsuarioPerfil.tsx` y el manejo de errores por `code` en
  `src/lib/apiClient.ts`.

## Orden con los otros repos

1. Backend T1 + T2 (middleware y endpoint del grupo), desplegado.
2. **Esta app**: se puede programar antes contra el backend de desarrollo; el bloque funciona aunque
   el endpoint responda `404` («Muy pronto»), así que **puede desplegarse antes que el grupo exista**,
   pero no antes que el backend (sin el endpoint, la ruta responde el `404` genérico de Express, que la
   app también trata como «Muy pronto»: inofensivo, pero no lo dejes así a propósito).
3. Operación: crear la Comunidad y cargar `FUNDADORES_GRUPO_URL` en App Platform (T5). Sin desplegar.
4. Aviso «Tus beneficios ya están en tu perfil» (T7), desde el panel.

## Tareas

Independientes entre sí salvo donde se indica.

### A. Cliente del endpoint

- [x] **A1.** `src/lib/apiClient.ts`: agregar `INSIGNIA_REQUIRED` a `ApiErrorCode`, con comentario: es un
  `403` que **no** es de sesión y nunca dispara `renovarSesion()`.
- [x] **A2.** Función `obtenerGrupoFundadores()` (junto a las demás llamadas de la app, p. ej. en
  `src/lib/actions.ts` o un módulo nuevo `src/lib/fundadoresApi.ts`): `GET /api/usuarios/fundadores/grupo`
  con `credentials: 'include'`. Devuelve `{ url, plataforma }` o `null` ante `404`, `403 INSIGNIA_REQUIRED`,
  `429` o `500` (en esos casos el botón se oculta). Los `401` siguen el manejo normal de sesión.
- [x] **A3.** El enlace vive solo en memoria (estado del componente). Nada de `localStorage`,
  `sessionStorage`, caché del service worker ni logs (§2 del contrato).

### B. Bloque «Beneficios de Usuario Fundador» (depende de A2)

> **Cambio de diseño (2026-12-18, pedido por producto):** la tarjeta ocupaba demasiado en el perfil. Se
> reemplazó por un botón «Beneficios» junto a «Editar perfil» (`BotonBeneficiosFundador.tsx`) que abre
> `ModalBeneficiosFundador.tsx`. El enlace se pide al abrir el modal, no al montar el perfil, y los textos
> no nombran WhatsApp. «Ver mis beneficios» (D1) abre ese mismo modal. B1–B5 describen el diseño original.

- [x] **B1.** Componente `src/app/components/fundadores/BeneficiosFundador.tsx`, con el estilo de las
  tarjetas de fundadores existentes (`ProgresoFundador`).
- [x] **B2.** Montarlo en `InformacionUsuarioPerfil.tsx` solo con
  `isOwnProfile && tieneInsigniaFundador(usuario.insignias)`.
- [x] **B3.** Al montarse pide el enlace una sola vez (no al tocar el botón: Safari en iOS bloquea
  `window.open` tras un `await`). Con enlace: `<a href target="_blank" rel="noopener noreferrer">`
  «Unirme al grupo» con icono de WhatsApp. Sin enlace: «Muy pronto» en lugar del botón.
- [x] **B4.** Textos del contrato (§4): grupo («Tu número solo lo ve el equipo de TlaxApp»), funciones
  nuevas e Instagram (con permiso, solo con el nombre de usuario de TlaxApp). La redacción final la
  aprueba producto.
- [x] **B5.** Mientras carga, un esqueleto del mismo alto para que el perfil no salte.
- [x] **B6.** Construir la interfaz siguiendo la skill `estandar-diseno` y comprobarla con
  `verificar-pantalla` (360, 390, 768 y 1280 px) antes del commit.

### C. Funciones en prueba para fundadores (independiente; sin uso hasta que exista una función)

- [x] **C1.** Componente `SoloFundadores` (o hook `useSoloFundadores`) en
  `src/app/components/fundadores/`: renderiza su contenido solo con `tieneInsigniaFundador(user.insignias)`;
  opcionalmente, una etiqueta «Nuevo · Solo fundadores».
- [x] **C2.** Helper para tratar el `403 INSIGNIA_REQUIRED` en las llamadas de una función en prueba:
  mensaje «Esta función está disponible por ahora solo para Usuarios Fundadores», sin cerrar sesión ni
  mostrar el error genérico.
- [x] **C3.** Documentar en el propio componente cómo se usa y cómo se retira al liberar la función
  para todos (quitar el envoltorio; el backend quita el middleware).

### D. Modal y documentación

- [x] **D1.** `ModalQueEsFundador.tsx`: si a un fundador le sirve, enlazar «Ver mis beneficios» al
  perfil propio. Sin cambiar la lista de beneficios (es promesa pública; cambiarla exige aprobación).
- [x] **D2.** `reports/plans/2026-11-30-plan-usuarios-fundadores-backend.md`: en F5, apuntar a este plan.
- [x] **D3.** Copia del contrato en `SPECS/` (aprobada el 2026-12-18; idéntica a la del backend).
- [x] **D4.** `CHANGELOG.md`: entrada con A, B y C.

## Verificación

Pruebas con el backend real confirmadas por el humano el 2026-12-21, junto con T5 (grupo creado).

- [x] `pnpm build` sin errores de tipos ni de lint.
- [x] Con la API simulada (`.claude/skills/verificar-pantalla/escenarios/beneficios-fundador.mjs`, 2026-12-18):
  modal con grupo, «Muy pronto» (`404`), `403 INSIGNIA_REQUIRED`, carga, cierre con X, fondo y `Escape`,
  una sola petición por visita, cuenta sin insignia, perfil ajeno y «Ver mis beneficios». El enlace no
  queda en `localStorage` ni `sessionStorage`.
- [x] Contra el backend de desarrollo, con una cuenta **fundadora**:
  - sin `FUNDADORES_GRUPO_URL` → el bloque aparece con «Muy pronto»;
  - con la variable → el botón abre WhatsApp en otra pestaña;
  - en DevTools: el enlace no está en `localStorage`, `sessionStorage` ni en la caché del service worker.
- [x] Con una cuenta **no fundadora**: el bloque no aparece y no se hace la petición.
- [x] Perfil de otra persona (fundadora o no): el bloque no aparece.
- [x] En producción, tras T5: entrar con la propia cuenta y unirse al grupo.

## Esfuerzo estimado

~3 h (A: 30 min; B: 1.5 h; C: 45 min; docs y pruebas: el resto).
