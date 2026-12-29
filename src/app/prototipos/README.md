# Prototipos (provisional)

Pantallas con **datos falsos** para revisar el diseño. No llaman al backend y no tocan el resto de la app.

- **Explorar:** `pnpm dev` y abrir `http://localhost:3000/prototipos/explorar` (o el puerto que use Next). No necesita sesión ni backend. Abre en Eventos, la primera capa que se va a construir; Movimiento va después.
- **Ficha de un evento:** su barra amarilla cambia entre «aún no empieza», «en curso» y «ya terminó», y «Ver sin cuenta» muestra lo que ve quien recibe el enlace.
- **Otras pantallas:** `/prototipos/explorar/resumen` (aviso de los jueves; con `?vista=correo`, el correo que viene después del estreno) y `/prototipos/explorar/sugerir`.
- La barra amarilla permite probar cada estado: normal, cargando, vacío, error, sin mapa, sin permiso de ubicación, el menú de quien no es fundador y, «A futuro», el resumen por correo y los eventos de negocios y usuarios.
- En producción responden `404` (`layout.tsx`).
- Plan: `reports/plans/2026-12-22-plan-explorar.md`.

## Qué es provisional

| Aquí | En la versión real |
|---|---|
| `_datos/movimiento.ts` | `GET /api/explorar/movimiento` |
| `_datos/eventos.ts` (fechas relativas a hoy) | `/api/eventos`, según su especificación |
| «Voy a ir» y el resumen semanal en memoria: se pierden al recargar | Guardados en el backend |
| «Enviar sugerencia», «Crear cuenta» e «Iniciar sesión» no hacen nada | Backend y pantallas de siempre |
| «Publicar mi foto» muestra una nota | `CrearPosteoModal` con el lugar ya elegido |
| «Compartir» visible siempre | Solo al abrir a todos |
| Correo de ejemplo como pantalla | Plantilla de correo en el backend |
| MapLibre 5 desde un CDN, para no tocar `package.json` | Dependencia `maplibre-gl`, versión por decidir. La 6 solo se distribuye como módulo ES |
| `MenuPrototipo` | Cambio en `MenuPrincipal`, solo para fundadores |
| Ubicación fija en el centro de Tlaxcala | Ubicación real, calculada en el teléfono |
| Publicaciones sin foto ni acciones | `PosteoCard` con `useInfinitePosts` |

## Propuesta por confirmar con la medición (2026-12-24)

- Movimiento por municipio: un círculo numerado por cada uno.
- Una localidad con 3 personas o más (Val'Quirico) sale aparte: rótulo con su nombre en el mapa y renglón dentro de su municipio en la lista, sin puesto, para que no parezca que se suma.
- «Desde el inicio»: ordena por fotos y no usa «En movimiento».

## Decidido con el prototipo (Paúl, 2026-12-22)

- Mapa arriba y lista abajo.
- Eventos primero. Un evento por día: los días de una feria se enlazan en «Otros días».
- Movimiento sin vista de 24 horas ni actualización automática.
- Nombres cortos: «Apizaco», no «Ciudad de Apizaco».
- El mapa dibuja el contorno de Tlaxcala (`_datos/contorno.ts`, a partir de `paulpichon/tlaxcala-geojson-2025`) y aclara lo que queda fuera.
- Los lugares vecinos (Tlaxcala y Chiautempan, Tetlatlahuca y Zacatelco) se enciman en el teléfono con el estado completo a la vista. Se dejan así: se separan al acercar y todos están en la lista.
- Los círculos miden de 22 a 34 px, menos que los 44 px del estándar, porque a 44 px se roban el toque entre sí. La lista sí cumple.

## Negocios (en espera hasta después del carnaval)

- **Directorio:** `/prototipos/negocios`. **Ficha:** `/prototipos/negocios/flores-del-portal`. **Registro:** `/prototipos/negocios/registrar`.
- La barra amarilla simula la hora, para probar «Abierto ahora», y los estados cargando, vacío, error y «Ya tiene 2 negocios».
- En la ficha, «Cómo llegar» abre nuestro mapa; en el paso 3 del registro se marca el punto. La barra amarilla prueba «Mapa caído» y «Ubicación negada».
- Casos útiles: `plomeria-ramos` (sin local ni fotos), `ferreteria-el-tornillo` (con local pero sin punto), `consultorio-dental-sonrie` (cédula) y `la-nube-pulqueria?vista=publica` (aviso de mayoría de edad).
- En el registro, busca «cachorros» (se revisa antes) o «tarot» (no se admite).
- **Mis negocios:** `/prototipos/negocios/mis-negocios`. La barra amarilla cambia el estado: publicado, en revisión, rechazado, oculto, sin negocios, cargando y error. «Editar» usa los mismos pasos del registro, por separado.
- **Publicar una foto:** `/prototipos/negocios/publicar`, o el botón «Publicar mi foto de aquí» de una ficha. Lo publicado aparece en la ficha del negocio hasta recargar la página.
- Usa `Marco`, `Encabezado` y estilos de `explorar/`: si se borra esa carpeta, hay que moverlos.
- Especificación: `engineering/working/feature-specs/2026-12-28-feature-spec-negocios.md`, en el backend.

| Aquí | En la versión real |
|---|---|
| `_datos/negocios.ts`, inventados | `GET /api/negocios` |
| `_datos/giros.ts` | `GET /api/negocios/giros`; el semáforo lo decide el servidor |
| WhatsApp y llamar muestran una nota | Abren la aplicación y cuentan el toque |
| Las fotos elegidas se ven, pero no se suben | Subida a Cloudinary, de una en una |
| Municipios de los ejemplos y localidad escrita a mano | Selector de municipio y localidad de la app |
| «Mi ubicación» es siempre el centro de Tlaxcala | GPS, usado solo en el teléfono |
| Municipio propuesto: la cabecera de ejemplo más cercana | `controllers/ubicacion.js`, con los polígonos reales |
| `MapaPunto`, aparte de `MapaExplorar` | Un solo componente con `maplibre-gl` |
| `PublicarFoto`, copia de `CrearPosteoModal` | Una sección más en el modal de siempre |
| Etiquetas, pausas y ediciones en memoria (`_datos/memoria.ts`) | Guardadas en el backend |
| Eliminar solo pide confirmar | También pide la contraseña |
| Contadores de «Últimos 30 días» inventados | Toques reales, sin contar los del dueño |
| Registrar no guarda nada | `POST /api/negocios` |

Para quitarlo todo basta con borrar la carpeta `src/app/prototipos`.
