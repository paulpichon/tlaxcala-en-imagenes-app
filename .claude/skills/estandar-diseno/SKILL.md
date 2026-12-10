---
name: estandar-diseno
description: Estándar visual de TlaxApp (colores, fuentes, tamaños de letra, botones, iconos, espaciado y compatibilidad con iPhone/iPad). Usar SIEMPRE antes de crear o modificar interfaz en el frontend — componentes o páginas .tsx, archivos .css, estilos en línea, modales, botones, formularios, iconos o textos visibles —, aunque la tarea no mencione el diseño, y al revisar problemas visuales en móviles, Safari o la PWA.
---

# Estándar de diseño de TlaxApp

Objetivo: que lo nuevo parezca hecho por la misma persona que hizo el resto de la app, y que se vea igual en iPhone, Android y escritorio.

## Antes de escribir código

1. Abre la pantalla o el componente existente más parecido y copia su estructura.
2. Reutiliza antes de crear:
   - Avisos flotantes: `ToastGlobal`. Carga: `Spinner`. Encabezado: `HeaderSuperior`.
   - Seguir: `FollowButton`. Favorito: `FavoritoButton`. Emojis: `EmojiPicker`.
   - Texto de usuarios: `TextoConEnlaces`. Insignia: `InsigniaFundadorUsuario`.
3. Usa clases de Bootstrap 5.3 para layout y espaciado. Lo que falte va en el CSS Module del componente, bajo `src/app/ui/`.
4. No agregues librerías de UI, iconos, fuentes ni CSS.
5. No importes el CSS de Bootstrap: ya está en `layout.tsx`. Un segundo import se carga después de `globals.css` y anula sus estilos (dejó `btn-tlx` sin fondo y quitó Open Sans).

Parte del código antiguo no cumple este estándar (colores hex sueltos, tamaños fuera de la escala). **Si el código vecino contradice esta guía, manda la guía.** No migres código ajeno a la tarea: está listado en `reports/plans/2026-12-09-plan-migracion-estandar-diseno.md`.

## Colores

Las variables viven en `:root` de `src/app/ui/globals.css`, que es la fuente de los valores. No escribas hex, `rgb()` ni nombres (`red`, `white`) en código nuevo; en estilos en línea también funciona `"var(--tlx-beige)"`.

| Uso | Variable |
|---|---|
| Fondo de botón principal, bordes de marca, iconos decorativos | `--tlx-beige` |
| Hover o pulsado del beige | `--tlx-beige-hover` |
| Fondo de tarjeta destacada o de opción seleccionada | `--tlx-beige-suave` |
| Texto e iconos **sobre** beige | `--tlx-cafe` |
| Enlaces y texto de marca sobre blanco | `--tlx-cafe-enlace` |
| Fondo de pantalla / fondo gris | `--tlx-fondo` / `--tlx-fondo-gris` |
| Texto normal / secundario | `--tlx-texto` / `--tlx-texto-secundario` |
| Bordes y separadores neutros | `--tlx-borde` |
| Eliminar, reportar, error | `--tlx-peligro` |
| Confirmación | `--tlx-exito` |
| Advertencia (siempre los tres juntos) | `--tlx-aviso-fondo`, `--tlx-aviso-borde`, `--tlx-aviso-texto` |

- **Sin azul** en la interfaz: nada de `btn-primary`, `btn-outline-primary`, `text-primary`, `bg-primary` ni `border-primary`. Los enlaces y el foco de los campos ya salen en café y beige desde `globals.css`: no les pongas clase de color. Para marcar una opción seleccionada usa `border border-tlx`; para un recuadro informativo, `alert alert-tlx` (no `alert-info`).
- **Nunca texto blanco sobre beige** ni texto beige sobre blanco: casi no se leen (contraste 1.6:1). El beige sobre blanco solo vale para bordes e iconos que acompañan a un texto.
- Solo hay tema claro. No agregues `prefers-color-scheme` ni `data-bs-theme`.
- ¿Ninguna variable sirve? No inventes un color: propón la variable nueva y espera la aprobación de la persona.

## Letra

- Todo hereda Open Sans desde `body`; no repitas `font-family`.
- League Gothic (`--tlx-fuente-titulo`) es solo para títulos de marca, como el nombre en el perfil.
- Tamaños: usa las variables y elige el más cercano; no crees intermedios.

| Variable | Tamaño | Uso |
|---|---|---|
| `--tlx-letra-xs` | 0.75rem | Insignias y contadores |
| `--tlx-letra-sm` | 0.875rem | Texto secundario, ayudas, fechas |
| `--tlx-letra-base` | 1rem | Texto normal, campos, opciones de menú |
| `--tlx-letra-md` | 1.1rem | Título de tarjeta o de encabezado |
| `--tlx-letra-lg` | 1.3rem | Título de sección |
| `--tlx-letra-xl` | 1.5rem | Título de página |

Pesos: 400 para texto, 600 para botones y títulos, 700 para énfasis puntual.

## Botones

| Acción | Estilo |
|---|---|
| Principal (una por pantalla o modal) | `btn btn-tlx` (definida en `globals.css`; no copies sus estilos) |
| Cancelar / secundaria | `btn btn-outline-secondary` |
| Destructiva | `btn btn-danger`, con confirmación previa |
| Opción de menú de una publicación | `perfil.btn_opciones_publicaciones`; si es destructiva, más `text-danger` |
| Solo icono | Fondo transparente, sin borde y con `aria-label` |

Las opciones de una misma lista o menú comparten color, tamaño y separador, sean `<button>` o `<Link>`. Solo cambia de color la destructiva y el estado de «Seguir / Dejar de seguir».

## Iconos

- Solo Feather: `react-icons/fi`. No uses otras familias, Bootstrap Icons ni emojis o caracteres (`✕`, `▼`) como iconos de interfaz: usa `FiX`, `FiChevronDown`.
- Tamaños: 14 junto a texto pequeño, 18 por defecto, 20 en acciones, 40 en estados vacíos o bloqueados.
- El icono hereda el color del texto, salvo que sea decorativo (`--tlx-beige`). Si es la única pista de una acción (enviar, emoji), va en `--tlx-cafe-enlace`. El menú principal es la excepción: beige por marca.

## Forma y espacio

- Radios: `--tlx-radio` en campos y cajas, `--tlx-radio-tarjeta` en tarjetas, `--tlx-radio-pildora` en insignias y filtros.
- Espacios con las utilidades de Bootstrap (`p-3`, `mb-2`, `gap-2`), no con píxeles sueltos.
- Sombras: `shadow-sm` en tarjetas y `shadow-lg` en elementos flotantes.
- Diseña primero para 360–430 px y amplía con los cortes de Bootstrap (`min-width: 576/768/992/1200/1400px`).

## iPhone y iPad

Safari aplica estilos propios donde el CSS no dice nada: algo correcto en Chrome puede verse distinto en iPhone.

- **Color de los `<button>`:** iOS pinta su texto de azul si nadie define el color. Lo evita la regla `button { color: inherit }` de `globals.css`: no la quites. Así falló el menú de opciones de una publicación: «Cerrar» y «Añadir a favoritos» salían azules, y «Ir a la publicación», que es un enlace, no.
- **Campos:** letra de 16 px o más en `input`, `select` y `textarea` (evita `form-control-sm`); con menos, Safari puede hacer zoom al enfocar. Para `select` usa `form-select`, que quita el aspecto nativo.
- **Área táctil:** 44×44 px como mínimo en acciones, con padding aunque el icono sea pequeño.
- **Hover:** en táctil se queda pegado tras tocar. Pon los efectos llamativos dentro de `@media (hover: hover)` y nunca escondas información o acciones detrás del hover.
- **Altura:** `100vh` incluye la barra de Safari y corta contenido. Usa `min-vh-100` en pantallas con `HeaderSuperior` (regla de `AGENTS.md`) y `dvh` en modales con altura máxima, con `vh` como respaldo en la línea anterior.
- **Barra inferior:** el menú es `fixed-bottom` en móvil. Deja espacio al final para que no tape el último elemento ni el botón de enviar.
- **Zonas seguras:** el viewport no usa `viewportFit: "cover"`, así que `env(safe-area-inset-*)` vale 0. No actives `cover` en una sola pantalla: afecta a toda la app.
- **Prefijos:** `backdrop-filter` también necesita `-webkit-backdrop-filter`.
- **Desplazamiento:** evita un scroll dentro de otro. En modales largos se desplaza el cuerpo (`modal-dialog-scrollable`) y los botones quedan visibles.

## Revisión final

Ejecuta esto sobre tus cambios; cada línea **nueva** que aparezca se corrige o se justifica (los archivos sin seguimiento de git se revisan aparte):

```bash
git diff -U0 -- src | grep -E '^\+' | grep -nEi '#[0-9a-f]{3,8}\b|rgba?\(|btn-(outline-)?primary|(text|bg)-primary|form-control-sm|100vh|font-family|react-icons/(fa|md|bs|io|ai)'
```

Las excepciones normales son las propias variables de `globals.css` y el fondo oscuro de los modales (`rgba(0, 0, 0, 0.5)`).

Después comprueba:

- [ ] Se ve bien a 360, 390 y 768 px, sin desplazamiento horizontal.
- [ ] Todos los elementos de una misma lista se ven iguales.
- [ ] Existen los estados de carga, error, vacío y deshabilitado que apliquen.
- [ ] Los textos están en español y con acentos.

El emulador móvil de Chrome **no** reproduce los estilos de Safari. Si el cambio toca botones, campos, modales o alturas, pide a la persona que lo pruebe en un iPhone y di claramente que eso no está verificado.
