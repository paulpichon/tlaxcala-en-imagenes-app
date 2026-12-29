# Delta de documentación de endpoints — 2026-12-03

**Motivo:** actualización por el commit `6261ad8` (Fase 5 de Usuarios Fundadores).

## Resumen

- **Endpoints nuevos:** 0.
- **Endpoints eliminados:** 0.
- **Endpoints con respuesta aditiva documentada:** 6.
- **Total de endpoints:** permanece en 90.

## Cambios documentados

### `GET /api/usuarios/:url`

- Se documentó `data.usuario.insignias`, siempre como arreglo; cuentas sin insignia responden `[]`.
- Cada elemento expone únicamente `{ tipo, otorgadaAt }`.
- Evidencia: `controllers/usuarios.js:41-43,74-78`; `helpers/usuarios-fundadores.js:15-21`.

### Autor de posteos (`_idUsuario`)

Se agregó `insignias` a los ejemplos y notas de:

- `GET /api/posteos` — `controllers/posteos.js:90-92`.
- `GET /api/posteos/post/:id` — `controllers/posteos.js:194-200`.
- `POST /api/posteos` — `controllers/posteos.js:431-437`.
- `PUT /api/posteos/:id` — `controllers/posteos.js:528-545`.
- `DELETE /api/posteos/:id/ubicacion` — `controllers/posteos.js:583-597`.

La proyección compartida es `PROYECCION_AUTOR_POSTEO`, definida en `controllers/posteos.js:20-25`, y usa `PROYECCION_INSIGNIAS` (`helpers/usuarios-fundadores.js:15-21`), por lo que solo devuelve `insignias.tipo` e `insignias.otorgadaAt`.

## Fuera de alcance verificado

`GET /api/posteos/usuario/:idUsuario` no popula `_idUsuario`; la insignia de esa pantalla se obtiene del perfil. No se documentaron cambios en comentarios, likes, seguidores, favoritos ni `PUT /api/usuarios/update`, conforme a `docs/specs/SPECS-FRONTEND-USUARIOS-FUNDADORES.md:143-167`.

## Limitaciones

- Los ejemplos siguen siendo construidos a partir del código/spec y no fueron ejecutados en esta corrida.
- No hay cambios de errores, autenticación, parámetros ni códigos HTTP.
