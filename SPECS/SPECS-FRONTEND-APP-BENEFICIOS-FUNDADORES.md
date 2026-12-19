# SPECS — App · beneficios de los Usuarios Fundadores (Fase 8)

> **Para:** `tlaxcala-en-imagenes-app` · **Fecha:** 2026-12-18 · **Estado:** implementado en el backend el 2026-12-18 (T1 `715c5b5`: `requiereInsignia` y `INSIGNIA_REQUIRED`; T2 `91a120b`: el endpoint del grupo; correcciones del code review en `cbf266e`). `FUNDADORES_GRUPO_URL` ya está definida en App Platform (2026-12-18); falta desplegar `desarrollo` a producción.
> **Plan del backend:** `engineering/working/implementation-plans/2026-12-18-plan-fase8-beneficios-fundadores.md` (decisiones D1–D5).
> **Plan de la app:** `reports/plans/2026-12-18-plan-beneficios-fundadores.md`.
> Contrato previo de la campaña (insignias, `/me`): `SPECS-FRONTEND-USUARIOS-FUNDADORES.md`.

Si algo de este contrato cambia al implementar el backend, se actualiza aquí con la fecha y el commit.

**Cambios al implementar (2026-12-18):** `plataforma` admite `"telegram"` además de `"whatsapp"` (el backend acepta `chat.whatsapp.com` y `t.me`; hoy se usa WhatsApp, D1); todas las respuestas (también los errores) salen con `Cache-Control: no-store`; se documenta el `403 ACCOUNT_RESTRICTED` de un fundador con la cuenta restringida.

**Cambio de diseño en la app (2026-12-18, app `0f7d266`):** el bloque fijo del perfil pasó a ser un botón «Beneficios» que abre un modal (§4). El enlace se pide al abrir el modal y los textos no nombran la plataforma del grupo. El endpoint y sus errores no cambian.

## 1. Qué cambia

El modal «¿Qué es un Usuario Fundador?» promete cuatro beneficios. Esta fase cumple dos con código:

| Beneficio | Qué hace la app | Backend |
|---|---|---|
| Grupo directo con el equipo | Botón «Beneficios» en el perfil propio, que abre un modal con «Unirme al grupo» (§4) | `GET /api/usuarios/fundadores/grupo` (§2) |
| Probar primero las funciones nuevas | Mostrar una función en prueba solo a fundadores y tratar el `403 INSIGNIA_REQUIRED` (§3) | Middleware `requiereInsignia` (aún sin ninguna función montada) |
| Aparecer en el Instagram de TlaxApp | Solo texto en el modal (§4) | Nada |
| Insignia permanente | Ya está hecho (Fases 4–5) | — |

## 2. `GET /api/usuarios/fundadores/grupo`

Devuelve el enlace de invitación a la Comunidad de WhatsApp de los fundadores.

- **Sesión obligatoria**: cookies con `credentials: 'include'`, como cualquier ruta autenticada.
- **Sin body ni query.**
- Limiters: `floodLecturaIpLimiter` (por IP) y `cuentaUsuarioLimiter` (10 cada 15 min por usuario). Pídelo al abrir el modal y reutiliza la respuesta si se vuelve a abrir en la misma visita; nunca en un bucle ni con polling.

### 200

```json
{
  "success": true,
  "msg": "Enlace del grupo de fundadores",
  "data": { "url": "https://chat.whatsapp.com/XXXXXXXXXXXXXXX", "plataforma": "whatsapp" }
}
```

- `url` siempre es `https`, sin credenciales ni puerto, con el código de invitación en la ruta, y su host es exactamente `chat.whatsapp.com` (WhatsApp) o `t.me` (Telegram). El backend lo valida antes de responder.
- `plataforma`: `"whatsapp"` o `"telegram"`; hoy siempre `"whatsapp"` (D1). Es informativa: la app muestra siempre «Unirme al grupo», sin nombrar la plataforma (§4).
- Todas las respuestas, incluidos los errores, llevan `Cache-Control: no-store`: el enlace no debe quedar en cachés del navegador ni del service worker, y un `404` «Muy pronto» no debe seguir mostrándose después de configurar el grupo (code review del 2026-12-18, C1).

### Errores

| HTTP | `code` | Cuándo | Qué hace la app |
|---|---|---|---|
| `401` | `UNAUTHORIZED` · `SESSION_REVOKED` | Sesión ausente, vencida o cerrada | Manejo normal de sesión (`apiClient`) |
| `403` | `ACCOUNT_RESTRICTED` | Cuenta con estatus 2 o 3 | Manejo normal |
| `403` | `INSIGNIA_REQUIRED` (con `insignia: "fundador"`) | La cuenta no tiene la insignia `fundador` | No debería pasar, porque la app ya oculta el botón «Beneficios» con `tieneInsigniaFundador`. Si pasa (la insignia se retiró por moderación), mostrar «Muy pronto» en lugar de «Unirme al grupo», sin mensaje de error ni cierre de sesión |
| `404` | `NOT_FOUND` | El grupo aún no está configurado (`FUNDADORES_GRUPO_URL` sin definir o inválida) | Ocultar el botón «Unirme al grupo» y mostrar «Muy pronto»; el resto del modal se ve igual (D3) |
| `429` | `CUENTA_BLOCKED` · `FLOOD_BLOCKED` | Limiters | Igual que el `404` («Muy pronto»); no reintentar en esa visita |
| `500` | `INTERNAL_ERROR` | Fallo del backend | Igual que el `404` («Muy pronto»); no reintentar en bucle |

### Reglas de privacidad del enlace

- **No guardarlo** en `localStorage`, `sessionStorage`, IndexedDB, la caché del service worker ni en el código. Solo en memoria mientras el perfil está abierto.
- **No escribirlo** en logs, analítica ni errores reportados.
- Abrirlo con `target="_blank"` y `rel="noopener noreferrer"`.
- Pedirlo al abrir el modal (no al tocar «Unirme al grupo»): en iOS, `window.open` después de un `await` lo bloquea Safari. Con el enlace ya cargado, el botón es un `<a href>` normal.

## 3. `403 INSIGNIA_REQUIRED` (funciones en prueba para fundadores)

Cuando una función nueva se libere primero para fundadores (D5: hoy ninguna), sus endpoints responderán así a quien no tenga la insignia:

```json
{
  "type": "about:blank",
  "title": "Forbidden",
  "status": 403,
  "code": "INSIGNIA_REQUIRED",
  "detail": "Esta función está disponible por ahora solo para Usuarios Fundadores.",
  "instance": "/api/...",
  "trace_id": "…",
  "insignia": "fundador"
}
```

- Decidir siempre por `code`, nunca por `detail`.
- No es un error de sesión: **nunca** debe disparar `renovarSesion()` ni cerrar la sesión.
- La app debe ocultar la función a quien no es fundador con `tieneInsigniaFundador(user.insignias)`. El `403` es la red de seguridad para cuando la vista y el backend no coinciden: mostrar «Esta función está disponible por ahora solo para Usuarios Fundadores», no un error genérico.
- Cuando la función se libere para todos, el backend quita el middleware y el `403` deja de aparecer; la app quita la condición.

## 4. Botón «Beneficios» y su modal

- **Dónde:** botón «Beneficios» junto a «Editar perfil», en el perfil propio (`isOwnProfile`) y solo con la insignia (`tieneInsigniaFundador`). Nunca en el perfil de otra persona. Abre el modal «Beneficios de Usuario Fundador».
- **También** lo abre «Ver mis beneficios», en el modal «¿Qué es un Usuario Fundador?», para quien tiene la insignia.
- **Los textos no nombran la plataforma del grupo**, porque puede cambiar.
- **Contenido:**
  - «Gracias por ser de los primeros en compartir Tlaxcala.»
  - Grupo: «Únete a la Comunidad de Usuarios Fundadores para hablar directo con el equipo.» + botón «Unirme al grupo» (§2). Nota: «Tu número solo lo ve el equipo de TlaxApp.»
  - Funciones nuevas: «Vas a probar antes que nadie las funciones nuevas. Te avisaremos en tus notificaciones.»
  - Instagram: «¿Te gustaría aparecer en el Instagram de TlaxApp? Solo con tu permiso y solo con tu nombre de usuario de TlaxApp. Escríbenos en el grupo o por mensaje directo.»
- El permiso para Instagram se pide y se registra fuera de la app (Notion). No hay endpoint.

## 5. Correos de campaña (sin cambios para la app)

El panel podrá enviar correos de campaña (T10). Para la app no cambia nada, salvo que esos correos enlazan a rutas que ya existen:

- `/configuracion/notificaciones`: enlace de baja de los correos de «sistema».
- El perfil propio (`/{url}`): el aviso de beneficios (T7) puede enlazar ahí.
- Los avisos in-app de campaña siguen siendo de tipo `sistema`, como hasta ahora.
