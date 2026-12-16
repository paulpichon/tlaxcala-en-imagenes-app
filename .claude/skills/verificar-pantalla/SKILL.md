---
name: verificar-pantalla
description: Comprueba en Chrome, con la API simulada, que una pantalla de TlaxApp se ve y funciona bien a 360, 390, 768 y 1280 px. Usar después de crear o modificar una pantalla, vista, modal, lista, formulario o estilo compartido, antes de darlo por terminado o hacer commit, y cuando se pida probar, revisar o capturar cómo se ve algo en móvil o escritorio. Complementa a `estandar-diseno`, que dice cómo construir la interfaz.
---

# Verificar una pantalla

`pnpm build` solo detecta errores de tipos y de compilación. Esta skill encuentra lo demás: contenido que se sale, botones que se enciman, nombres largos que deforman una fila o un error que parece una lista vacía.

El script levanta el build en un puerto libre, abre Chrome y responde todas las peticiones de `/api` que hace el navegador con datos inventados. No toca el servidor de desarrollo que ya esté abierto.

## Pasos

1. **Elige los casos** con la tabla de abajo.
2. **Escribe o amplía el escenario** en `.claude/skills/verificar-pantalla/escenarios/<pantalla>.mjs`. Parte de `perfil.mjs` y usa los datos de `datos.mjs`.
3. **Compila y ejecuta**, desde la raíz del repositorio:

   ```bash
   pnpm build
   node .claude/skills/verificar-pantalla/scripts/verificar.mjs .claude/skills/verificar-pantalla/escenarios/perfil.mjs
   ```

   - No cortes la salida de `pnpm build` con `head`: detiene el build a la mitad.
   - Para repetir solo una parte: `--caso=propio`, `--anchos=360,1280`. Para elegir la carpeta de capturas: `--salida=<carpeta>` (por defecto, una temporal; no las guardes en el repositorio).
4. **Mira cada `resumen-<caso>.png`** con la herramienta de lectura de imágenes, y las capturas sueltas si algo no se distingue. Que el script diga «Sin problemas» no basta: no sabe si algo se ve feo, desalineado o en un orden raro.
5. **Corrige, recompila y repite** hasta que no queden problemas. El script se niega a correr si el build es más viejo que `src/`.
6. **Informa** de lo probado y de lo que falta probar en un iPhone.

## Qué casos probar

| Si la pantalla tiene… | Prueba |
|---|---|
| Una lista o cuadrícula | Vacía, pocos elementos, más de una página y **exactamente dos páginas** |
| Nombres o textos de usuarios | Nombre y `@url` muy largos |
| Datos opcionales | Con y sin ellos (municipio, insignia, foto) |
| Contenido según quién mira | Cuenta propia, ajena y sin sesión (`sesion: null`) |
| Carga de datos | Respuesta `500`: debe verse un error, nunca el estado vacío |
| Un modal | Abrirlo, cerrarlo con X, con el fondo y con `Escape`, y con una lista larga |
| Un envío (guardar, subir) | Éxito, fallo y qué queda bloqueado mientras tanto (`retraso`) |
| `fixed-bottom` en móvil | Bajar hasta el final con `p.bajar()`: el menú no tapa lo último |
| Un cambio en un componente o clase compartida | También otra pantalla que lo use (búscalas con `grep`) |

## Escenario

```js
import { usuario, usuarios } from "./datos.mjs";

export default {
  ruta: "/favoritos",
  sesion: usuario(0),            // null = sin sesión
  api: {                         // «METODO /ruta/:param»
    "GET /api/favoritos": { datos: { … }, paginacion: { total: 1, next: null } },
    "PUT /api/algo/:id": ({ params, body, query, url }) => ({ datos: {}, retraso: 1500 }),
  },
  casos: {
    normal: {},
    error: {                     // sobrescribe lo que cambie: ruta, sesion, anchos, api, pasos
      api: { "GET /api/favoritos": { estado: 500, error: { code: "INTERNAL_ERROR", status: 500 } } },
      async pasos(p) {
        p.comprobar(await p.hayTexto("Reintentar"), "el error no ofrece reintentar");
      },
    },
  },
};
```

Antes de inventar una respuesta, mira su forma en `docs/api/` y en `src/types/types.ts`. Si la pantalla se rompe, sospecha primero de los datos simulados: suele faltar un campo.

Herramientas de `pasos(p)`:

- `p.clic("texto")`: botón o enlace por su texto o `aria-label`.
- `p.tecla("Escape")`, `p.cursor("selector")` (hover en escritorio) y `p.bajar()`.
- `p.revisar("nombre")`: mide y captura el estado actual. Úsalo con cada modal abierto.
- `p.hayTexto("…")`, `p.evaluar(() => …)` y `p.comprobar(condición, "mensaje")`.
- `p.movil` y `p.ancho`, para pasos que solo aplican a un tamaño.

## Cómo leer el resultado

- **Problemas (✗):** scroll horizontal, imágenes sin cargar, pantalla de error, «undefined» a la vista, errores de JavaScript o un `comprobar` que falló. Se corrigen siempre.
- **Avisos (·):** zonas táctiles de menos de 44 px, botones sin nombre accesible y peticiones sin simular. Corrige los de tu cambio. Si son de código ajeno a la tarea, menciónalos sin tocarlos.

## Límites

- **No sustituye la prueba en iPhone.** Chrome no reproduce los estilos de Safari. Pide a la persona que pruebe en un iPhone real si el cambio toca botones, campos, modales, alturas, selección de archivos o notificaciones, y di claramente que eso no está verificado.
- Las peticiones que hace **el servidor de Next** (p. ej. `generateMetadata` en `/posteo/[id]`) no se simulan: salen al backend configurado en `.env`.
- Los datos son inventados: no confirma que el backend responda así. Para el contrato está `docs/api/`.
