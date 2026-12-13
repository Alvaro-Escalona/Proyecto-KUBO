# Órbita 3: maquetación de KUBO

La aplicación está en la carpeta `kubo-movil/`. Hay un HTML por pantalla y el CSS sale de Sass (`scss/main.scss` compila a `css/main.css`).

## Enlaces

| Qué | Enlace |
|---|---|
| Aplicación publicada | https://alvaro-escalona.github.io/Proyecto-KUBO/ |
| Página de componentes | https://alvaro-escalona.github.io/Proyecto-KUBO/componentes.html |
| Archivo de Figma (versión "Entrega Órbita 2") | https://www.figma.com/design/t62XaGPAkY53erL4yUVV4G/Interfaz-web-del-proyecto |

## Decisiones

**Sass.** Uso los parciales por capa de ITCSS (settings, tools, generic, elements, objects, components, utilities) y un parcial por componente. De Sass solo necesito los mapas de tokens y dos mixins (`from(md)` para el breakpoint y `visually-hidden`). El resto son tokens CSS con `var(--…)`, así que fuera de `settings/` no hay colores ni tamaños escritos a mano.

**Del sistema al código.** Los tokens semánticos apuntan a los primitivos igual que en Figma. Por ejemplo, el color principal es `--color-primary: light-dark(var(--color-navy-800), var(--color-navy-800))`. Si cambio el valor de `--color-navy-800`, cambia toda la app. La tipografía va en rem y las fuentes están en `fonts/` (Abhaya Libre 400/700 y Young Serif 400, solo los pesos que uso).

**Componentes.** Tengo botón, tarjeta, campos de formulario, cabecera, navegación inferior, mensaje de ritmo, diálogos, teclado, sidebar y textos. Cada uno tiene sus estados: hover, foco visible, desactivado y error. En `componentes.html` se ven todos, en claro y en oscuro.

**Diseño adaptable.** El breakpoint principal es 48 rem (768 px). Ahí aparece la web con sidebar y el contenedor se ensancha. En móvil todo va en una columna. Uso una container query en `.o-container` y otra en la tarjeta de kubo, porque la misma tarjeta aparece en sitios con distinto ancho. Maqueto con Flexbox y Grid usando `gap`, sin alturas fijas.

**Modo oscuro.** Lo hago con `light-dark()` y `color-scheme: light dark`. Comprobé las pantallas en claro y en oscuro. El contraste de las parejas principales es este:

| Pareja | Claro | Oscuro |
|---|---|---|
| Texto / fondo | 16,67:1 | 18,88:1 |
| Texto secundario / tarjeta | 6,69:1 | 13,24:1 |
| Texto sobre primario (tarjeta de saldo) | 16,35:1 | 16,35:1 |
| Texto sobre dorado (botón principal) | 10,11:1 | 10,11:1 |
| Aviso de ritmo en error | 5,82:1 en informe y 4,99:1 en la tarjeta de saldo | 4,99:1 |

El aviso de ritmo en error daba 4,49:1 y lo corregí cambiando el alias de `on-error` de `error/450` a `error/400`. También corregí el fallo de modo oscuro de la Órbita 2, que en código ya no pasa. El borde de los campos en claro es la pareja más baja (1,45:1) y queda para corregirlo en la Órbita 4.

## Tabla de niveles de texto y etiquetas HTML

La etiqueta la decide el significado y el nivel solo el aspecto. Por ejemplo, «TE QUEDAN ESTA SEMANA» es un `<h2>` aunque use el nivel `heading-1`, y las cifras son `<p>` aunque se vean grandes.

| Nivel | Etiqueta | Uso |
|---|---|---|
| `text--marca` (128 px) | `<p>` | La marca KUBO |
| `text--titulo` (40 px) | `<h1>` | Título de pantalla |
| `text--display` (96 px) y `text--ritmo-cifra` (64 px) | `<p>` | Las cifras grandes |
| `text--heading-1` (28 px) | `<h1>` o `<h2>` | Según la estructura |
| `text--heading-2` (20 px) | `<h2>` o `<h3>` | Según la estructura |
| `text--body` (16 px) | `<p>` | Texto normal |
| `text--principal` / `text--caption` (14 px) | `<h2>` o `<p>` | Secciones, etiquetas y ayudas |

## Uso de IA y pendientes

**Uso de IA:** He usado OpenCode (una IA) como ayuda durante las órbitas 2 y 3, y Google Stitch en la órbita 2. Lo explico por partes:

- **Órbita 2, Stitch:** probé Google Stitch para ver si me proponía cambios en los wireframes, pero prácticamente no cambiaba nada y me dejaba la misma estructura. No he usado ninguna pantalla de Stitch como wireframe ni como mockup, y los wireframes se quedan tal cual.
- **Órbita 2, guía de estilo en Figma:** OpenCode me ayudó a dejar la guía ordenada (variables, paleta y componentes por niveles) y a reorganizar los componentes en Figma, dejándomelos ordenados por niveles, pero los colores los elegí yo personalmente y los contrastes los comprobé yo. También me ayudó a hacer el mockup del diseño web inspirándose en los colores y el diseño del mockup móvil, porque no llegaba a tiempo a la entrega.
- **Órbita 3:** me ha guiado en todo el proceso paso a paso: en qué orden ir haciendo las cosas, dónde va cada archivo y cómo ir construyendo los componentes en código. También me ha ayudado a hacer el diseño responsive y a reestructurar los breakpoints.

La IA me ha servido de guía y de ayuda para ordenar el trabajo. Las decisiones del diseño, los colores y la revisión de los contrastes han sido mías, y el código lo he ido revisando y adaptando paso a paso. El detalle de cada uso está en el `CHANGELOG.md`.

**Pendientes:**

1. Meter el JavaScript de `entorno-cliente`. Ya está la parte de lectura con json-server (`npm run api` en `kubo-movil/`): la Principal, Kubos, el detalle `kubo.html?id=…` y Revisión pintan los datos de `db.json`, y Mi mes ya tiene sus diálogos funcionando en la página. Queda guardar de verdad: registrar el gasto, crear/apartar kubos, guardar Mi mes en la API, aplicar el ajuste de Revisión, el acceso y el contacto. El CSS ya tiene el estado de error con `aria-invalid` preparado para la validación.
2. Publicar `kubo-movil/` en GitHub Pages. Hecho: la app está en https://alvaro-escalona.github.io/Proyecto-KUBO/ y el modo sin servidor de `js/almacen.js` (en `github.io` lee `db.json` con copia en `localStorage`) la hace funcionar sin json-server.
3. Sincronizar en Figma el cambio de alias de `color/on-error` y la tabla de contraste.
4. Aplicar `@layer` de verdad en el Sass, ahora el orden va por el orden de los `@use`.
5. El fichero `_desktop.scss` es muy grande (3.145 líneas) y va el último. Funciona, pero habría que partirlo si la app crece.
6. En Figma no hay wireframes rediseñados: probé Stitch y no cambiaba la estructura, así que dejé los wireframes tal cual, como está anotado en el `ORBITA2.md`.
7. No he podido adaptar del todo todas las páginas con los breakpoints: cuando ponía un breakpoint se me rompía el diseño en otro punto de la interfaz, así que quedan páginas por adaptar del todo y hay que seguir revisándolas con calma.
8. A última hora, revisando todo, me di cuenta de que en Registro se me había roto el diseño en móvil (diría que por los breakpoints del ordenador), intenté arreglarlo con OpenCode y no pude del todo, y después me di cuenta de que en la versión web también se me había roto el diseño y no me dio tiempo a arreglarlo porque son las 5:46 de la mañana.
9. Hay funcionalidades que no están hechas porque todavía no las hemos hecho en `entorno-cliente`: al guardar el registro de un gasto, al crear o apartar un kubo, al guardar los datos de Mi mes, al aplicar el ajuste de Revisión, y el acceso y el contacto. En `kubo-movil` esas pantallas ya están maquetadas y leen los datos, pero como el guardado aún no existe en `entorno-cliente`, aquí tampoco están terminadas.
