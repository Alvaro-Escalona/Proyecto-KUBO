# KUBO · Desarrollo Web en Entorno Cliente

Código de esta asignatura: https://github.com/Alvaro-Escalona/Proyecto-KUBO/tree/main/entorno-cliente

## Cómo arrancar

1. Instala las dependencias:
   ```
   npm install
   ```

2. Arranca la API falsa (json-server) en una terminal:
   ```
   npm run api
   ```
   Esto sirve los datos de `db.json` en `http://localhost:3000`.

3. En otra terminal, abre el proyecto con un servidor web (Live Server, `npx serve`, etc.) y entra en `index.html`.

## Hito 1

### Backlog

Lista de funcionalidades de la aplicación:

| # | Funcionalidad | Qué permite | Estado |
|---|---|---|---|
| 1 | Cuenta | Poder crear una cuenta y entrar con el login | **Hecho (Hito 2 y 3)**: crear cuenta y entrar con el login simulado |
| 2 | Preguntas iniciales | Explicar cómo funciona KUBO y preguntar los ingresos, los gastos fijos y el objetivo de ahorro para sacar el límite semanal | Pendiente |
| 3 | Listado de kubos | Ver todos los kubos con su presupuesto, lo gastado y lo que queda, tanto en la portada como en la página de Kubos | **Hito 1** |
| 4 | Alta de un gasto | Apuntar un gasto y elegir a qué kubo va | Pendiente |
| 5 | Detalle del kubo | La ficha de un kubo con todos sus gastos | **Hito 1** |
| 6 | Alta de un kubo | Crear un kubo nuevo con su presupuesto semanal | Pendiente |
| 7 | Apartar dinero con fecha | Reservar un dinero para algo concreto  hasta una fecha, eligiendo de dónde sale | Pendiente |
| 8 | Mi mes: editar los importes | Cambiar lo que gano al mes, el gasto fijo aproximado y el objetivo de ahorro | Pendiente |
| 9 | Desglose de ingresos y gastos fijos | Apuntar cada ingreso y cada gasto fijo por separado (nómina, extras, alquiler, luz…) y que el total sea la suma de todo | Pendiente |
| 10 | Editar un registro | Corregir el concepto, el importe o el kubo de un gasto que ya apunté | Pendiente |
| 11 | Borrar un registro | Quitar un gasto que ya no toca | Pendiente |
| 12 | Revisión | Comparar lo que pensaba gastar con lo que gasté de verdad, tanto en los kubos (me pasé o me sobró) como en los gastos fijos, y decidir qué hago con la diferencia | Pendiente |

### Mapa de pantallas

Las pantallas que tiene la app y lo que sale en cada una:

| Pantalla | Archivo | Qué muestra | Datos que usa |
|---|---|---|---|
| **Inicio** | `index.html` | Lo que me queda esta semana y en qué semana voy, la caja de «Tus kubos» (con scroll y un «Ver todo»), el ahorro del colchón, el ahorro del mes con su porcentaje y un botón para apuntar un gasto rápido | Lo disponible de la semana y la semana actual; de cada kubo el nombre, el presupuesto, lo gastado y lo que queda; el colchón; el ahorro del mes con su objetivo y el porcentaje |
| **Kubos** | `kubos.html` | Lo que me queda en total este mes, los kubos con un botón de «Nuevo Kubo» y los kubos con fecha con su importe y su día, con su botón de «Apartar Kubo» | Lo disponible y lo gastado del mes; de cada kubo el nombre, el presupuesto, lo gastado y lo que queda; de cada kubo con fecha el nombre, el importe y la fecha |
| **Detalle del kubo** | `kubo.html?id=…` | La ficha de un kubo con todos sus gastos. Es la misma página para todos los kubos, solo cambia lo de dentro según el kubo que pulses (le pasas el id por la URL), y si no tiene gastos sale un aviso de que está vacío | Del kubo: nombre, presupuesto, gastado y disponible. De sus gastos: concepto, importe y fecha |
| **Registro** | `registro.html` | Para apuntar un gasto rápido: eliges a qué kubo va, metes el importe con un teclado numérico y el concepto (si quieres) y le das a guardar | El kubo elegido y lo que le queda libre, el importe y el concepto |
| **Revisión** | `revision.html` | Comparar lo que pensaba gastar con lo que gasté de verdad: me dice si me pasé o me sobró y de dónde quitar o meter la diferencia, y me da un consejo para el mes siguiente | Lo previsto y lo real de cada kubo y de los gastos fijos, la diferencia y las opciones para ajustarla |
| **Mi mes** | `mi-mes.html` | Los datos del mes: lo que me entró, los gastos fijos, el objetivo de ahorro y el colchón; también el ritmo semanal (lo que me toca gastar cada semana) y los kubos con fecha | Ingresos, gastos fijos, objetivo de ahorro, colchón, ritmo semanal y los kubos con fecha |

El menú está abajo del todo, es una barra fija con iconos y tiene Inicio, Kubos, Registro, Revisión y Mi mes. Sale en todas las páginas y la sección en la que estás se marca con `aria-current="page"`. En Kubos, en el detalle, en Revisión y en Mi mes el botón de Registro va dentro de un cuadrado amarillo que sobresale un poco por encima de la barra (en Inicio y en el propio Registro no sale). El avatar de la cabecera (arriba a la izquierda) lleva a la página de Registrarse, tu cuenta.

## Hito 2

Formularios con validación y persistencia en `localStorage` (sin `import`/`export` ni librerías, con variables globales y `<script src>` en orden).

### Qué hay nuevo

| Pantalla | Archivo | Qué hace |
|---|---|---|
| **Registrarse** | `registrarse.html` | Alta, edición y borrado de cuentas con su listado «Usuarios registrados». Se accede desde el avatar de la cabecera |
| **Contacto** | `contacto.html` | Formulario de contacto con «Mensajes enviados» y recordatorio del último nombre y correo. Se accede desde Registrarse |

| Fichero | Responsabilidad |
|---|---|
| `js/almacen.js` | CRUD genérico sobre `localStorage` (prefijo `kubo:`): `obtenerTodos`, `obtenerPorId`, `crear`, `actualizar`, `borrar` |
| `js/validacion.js` | Funciones puras que devuelven un mensaje de error o `null` |
| `js/usuarios.js` | Lógica del registro de cuentas (colección `kubo:usuarios`) |
| `js/contacto.js` | Lógica del contacto (colección `kubo:mensajes` y recordatorio `kubo:ultimo-envio`) |

### Mapa de validación

| Campo | Regla | Mensaje de error |
|---|---|---|
| Nombre | Obligatorio · 2–40 caracteres · solo letras | «Escribe tu nombre.» · «El nombre debe tener al menos 2 caracteres.» · «El nombre no puede pasar de 40 caracteres.» · «El nombre solo puede tener letras.» |
| Nombre de usuario | Obligatorio · 3–20 · letras/números/`.` `_` `-` · único | «Elige un nombre de usuario.» · «El usuario debe tener al menos 3 caracteres.» · «El usuario no puede pasar de 20 caracteres.» · «El usuario solo puede tener letras, números, punto, guion o guion bajo.» · «Ese nombre de usuario ya está cogido.» |
| Correo electrónico | Obligatorio · formato válido · único | «Escribe tu correo.» · «Escribe un correo válido, por ejemplo nombre@correo.com.» · «Ya hay una cuenta con ese correo.» |
| Fecha de nacimiento | Obligatoria · no futura · mínimo 18 años | «Escribe tu fecha de nacimiento.» · «La fecha no es válida.» · «La fecha de nacimiento no puede ser futura.» · «Tienes que tener al menos 18 años para usar KUBO.» |
| Contraseña | Mínimo 8 · una mayúscula · un número | «Escribe una contraseña.» · «La contraseña debe tener al menos 8 caracteres.» · «La contraseña debe tener al menos una mayúscula.» · «La contraseña debe tener al menos un número.» |
| Repetir contraseña | Igual que la contraseña | «Repite la contraseña.» · «Las contraseñas no coinciden.» |
| Condiciones | Casilla marcada | «Tienes que aceptar las condiciones para continuar.» |
| Teléfono | Opcional · 9 dígitos o `+34` · obligatorio si pide «que me llaméis» | «Escribe tu teléfono para que podamos llamarte.» · «Escribe un teléfono válido de 9 dígitos (o con +34 delante).» |
| Motivo | Obligatorio | «Elige un motivo.» |
| Mensaje | 10–500 caracteres | «Escribe tu mensaje.» · «El mensaje debe tener al menos 10 caracteres.» · «El mensaje no puede pasar de 500 caracteres.» |

### Cómo se cumple el enunciado

- Los formularios llevan `novalidate` y la validación se dispara en `blur` e `input`.
- Cada campo con error usa `aria-invalid="true"` y un mensaje enlazado con `aria-describedby` (`aria-live="polite"`).
- Al enviar, el foco salta al primer campo con error.
- El borrado pide confirmación con `confirm()`.
- Los botones de editar y borrar se resuelven por **delegación de eventos** (un solo `addEventListener` por lista), sin `onclick` en el HTML.
- Conversión de tipos: el `id` se guarda como número, las casillas como booleano y la fecha de nacimiento en ISO (`AAAA-MM-DD`).
- El HTML lleva `required`, `minlength` y `maxlength`; el JS lee `campo.minLength`/`campo.maxLength` en vez de repetir los números a mano.
- Todo persiste tras recargar la página (F5).
- La contraseña no se guarda: solo se comprueba que sea segura.
- El recordatorio de nombre y correo del último envío se guarda en `localStorage` (`kubo:ultimo-envio`): al volver a abrir el formulario se rellenan solos, como cuando una web te recuerda tu correo.

### Qué se ha hecho

- La capa de datos (`almacen.js`) con el CRUD sobre `localStorage`.
- Las funciones de validación (`validacion.js`).
- El formulario de registro con alta, edición y borrado de cuentas, y la vista «Usuarios».
- El formulario de contacto con validación cruzada del teléfono, contador de caracteres, la vista «Mensajes enviados» y el recordatorio en `localStorage`.

### Qué falta

- El **login**: la cuenta se crea, pero todavía no hay forma de «entrar» con ella (no se guarda contraseña, así que no hay con qué comparar). Queda para un hito posterior.
- El resto del backlog: alta de gasto, alta/edición/borrado de kubos, «Mi mes», desglose de ingresos/gastos fijos y la Revisión.

### Qué ha costado más

- La **validación entre campos** (que marcar «prefiero que me llaméis» convierta el teléfono en obligatorio).
- Reutilizar el **mismo formulario para crear y editar**: manejar el estado «estoy editando» sin que se dispare la comprobación de «usuario/correo ya existe» contra uno mismo.
- Leer las reglas (`minlength`/`maxlength`) desde el HTML en vez de repetirlas en el JavaScript.

## Hito 3

El Hito 3 mueve los datos de `localStorage` a una **API REST falsa** y añade la programación asíncrona y el acceso simulado.

### Cómo arrancar (Hito 3)

1. **API falsa** (json-server) en una terminal:
   ```bash
   npm run api
   ```
   Sirve `db.json` en `http://localhost:3000`.

2. **Página web** en otra terminal, con cualquier servidor web (Live Server, `npx serve`, `python -m http.server 4174`):
   ```bash
   python -m http.server 4174
   ```
   Abre `http://localhost:4174` y entra en `index.html`.

> `file://` no funciona: `fetch` necesita un servidor web.

### Dónde vive cada cosa

| Fichero | Responsabilidad |
|---|---|
| `db.json` | Datos de la API: `kubos`, `gastos`, `kubosConFecha`, `resumen` y `usuarios` |
| `js/almacen.js` | CRUD genérico sobre la API: `obtenerTodos`, `obtenerPorId`, `crear`, `actualizar`, `borrar` |
| `js/sesion.js` | Acceso simulado con `sessionStorage`: `leerSesion`, `haySesion`, `guardarSesion`, `cerrarSesion`, `actualizarCabecera` |
| `js/ayuda.js` | Lee `ayuda.txt` con `fetch` + `response.text()` y lo pinta en un modal |
| `js/sidebar.js` | Menú lateral con la sesión (abrir, cerrar y foco) |
| `ayuda.txt` | Texto de ayuda en crudo |

### Programación asíncrona

- **`async`/`await` en `js/almacen.js`**: cada función espera la respuesta con `await` y devuelve los datos ya convertidos.
- **Estados en el pintado**: mientras carga se ve «Cargando…», si no hay datos «Todavía no hay gastos», y si falla la petición se muestra el error en lugar de romper la página.
- **`js/main.js`** pinta el resumen y los listados tras `await`, con `try`/`catch`.
- **`ayuda.txt`** se lee con `fetch` y `response.text()`, y el contenido se pinta en un modal accesible (se cierra con `Escape` o el fondo).

### Filtrado y ordenación en servidor

Los filtros viajan en la URL y los aplica **json-server** (no se filtra en el navegador):

| Qué | Cómo |
|---|---|
| Búsqueda por concepto | `q=<texto>` |
| Filtrar por kubo | `kuboId=<id>` · se puede **repetir** para elegir varios: `kuboId=comida&kuboId=ocio` (json-server los une con «o») |
| Importe entre | `importe_gte=<mín>` y `importe_lte=<máx>` |
| Orden | `_sort=<campo>` y `_order=asc` o `desc` |

El filtro por kubo es un **grupo de casillas**: se pueden marcar varios a la vez (ninguna marcada = todos los kubos).

Los parámetros se montan en `parametrosActuales()` (con la ayuda de `hayFiltroActivo()` y `kubosMarcados()`), y `js/almacen.js` los pasa a la URL con `montarConsulta()`: si el valor es un array, repite la clave en lugar de unirlo con comas.

### Acceso simulado

- **`sessionStorage`**: la sesión se guarda en el navegador como `{ id, nombre, usuario, email }`.
- **Sin contraseña**: el enunciado la prohíbe en los hitos 3 y 4.
- **Cabecera con sesión**: al entrar se muestra el nombre y un botón «Salir»; al salir desaparece, **sin recargar la página**.
- **Sidebar**: desde el icono de perfil se abre el menú lateral («Usuario» y «Ayuda»), con animación de deslizamiento y foco dentro del panel.
- **Acción restringida**: en `registrarse.html` solo se puede editar o borrar cuentas con sesión iniciada; sin sesión aparece un aviso y se ocultan los botones.

### Cargar los datos de forma asíncrona

**Ventajas**: los datos viven en un solo sitio (la API), así que cualquier página los lee sin duplicarlos; se pueden filtrar y ordenar en el servidor; y la pantalla puede enseñar algo mientras llega la respuesta.

**Inconvenientes**: hay que esperar, así que hacen falta estados de «Cargando…», vacío y error; si la API cae, la página se queda sin datos; y hay que tratar los errores con `try`/`catch`.

**Qué ha cambiado en KUBO**: `almacen.js` pasó de leer y escribir `localStorage` a hacer peticiones con `fetch`; `js/datos.js` (los datos escritos en el código) desapareció; y el pintado de `main.js` es ahora `async` y está envuelto en `try`/`catch`.

### Por qué `async`/`await` y no `XMLHttpRequest` ni `.then()`

- **`XMLHttpRequest`** es la API antigua: hay que montar callbacks, mirar `readyState` y `status` a mano y el código se enreda.
- **`fetch().then()`** ya es moderno, pero con varias llamadas encadenadas el código crece hacia la derecha y el manejo de errores se separa de la lógica.
- **`async`/`await`** escribe el flujo como si fuera síncrono y permite usar un `try`/`catch` normal. Fragmento real de `js/almacen.js`:

```js
async function obtenerTodos(coleccion, parametros) {
    const url = new URL(`${URL_API}/${coleccion}`);
    if (parametros) {
        url.search = montarConsulta(parametros);
    }

    const respuesta = await fetch(url);
    if (!respuesta.ok) {
        throw new Error(`No se pudo leer "${coleccion}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}
```

### Qué protege el acceso simulado y qué no

**Protege**: guarda en `sessionStorage` quién ha entrado (se borra al cerrar la pestaña), la cabecera y el menú muestran el nombre, y las acciones que piden sesión —editar o borrar cuentas— se rechazan con un aviso si no hay nadie logueado.

**No protege**: no hay contraseña que comprobar (el enunciado la prohíbe), cualquiera puede llamar a la API directamente desde la consola, y el servidor no distingue a nadie: no comprueba quién hace cada petición.

**En una app real** haría falta: contraseña **cifrada** (hash con bcrypt o Argon2), **tokens firmados** (JWT o sesión en el servidor) comprobados en cada petición, **HTTPS**, y que el permiso se valide en el backend y no solo escondiendo botones en el HTML.

### Análisis de una petición real

**Leer los gastos filtrados** (lo que hace el buscador de Kubos):

| Parte | Contenido |
|---|---|
| URL | `GET http://localhost:3000/gastos?q=merc&_sort=fecha&_order=desc` |
| Cuerpo | **Ninguno**: un `GET` no lleva cuerpo |
| Respuesta | `200 OK` con `Content-Type: application/json` y un **array** de gastos, por ejemplo `[{ "id": 3, "concepto": "Mercadona", "importe": 24.5 }]`, que se convierte con `respuesta.json()` |

- Lo que va en la **URL** es lo que se busca, filtra y ordena (`q`, `_sort`, `_order`, `_gte`, `_lte`).
- El **cuerpo** solo lo llevan las peticiones que crean o cambian datos (`POST`/`PUT` con JSON en el cuerpo), como crear una cuenta.

**Comparación con la ayuda**: `fetch('ayuda.txt')` también es un `GET`, pero a un fichero estático y **sin parámetros**; su respuesta es **texto plano**, por eso se lee con `respuesta.text()` en vez de `respuesta.json()`.

### Cómo cumple el enunciado

- `json-server@0.17.4` con `db.json` y el comando `npm run api`.
- `js/almacen.js` con `fetch` y `async`/`await`.
- Estados de carga, vacío y error en todos los listados.
- `ayuda.txt` con `fetch` y `response.text()`.
- Filtros en servidor con `URLSearchParams`, `q`, `_sort`, `_order`, `_gte` y `_lte`.
- Acceso simulado con `sessionStorage` (sin contraseña) y una acción restringida sin sesión.
- ESLint sin errores (`npx eslint .`).
## Hito 4

ConversiÃ³n de la app en SPA: una sola pÃ¡gina (`index.html`) que cambia de vista sin recargar, con `js/router.js` (clase `Router`) y `js/rutas-app.js` (rutas de la app). La bienvenida (`bienvenida.html`) es la segunda SPA con `RouterBienvenida extends Router`.

### Mapa de rutas (SPA)

| Ruta | Vista | Cabecera (mÃ³vil) | Notas |
|---|---|---|---|
| `#/principal` | `vista-principal` | `Semana X/Y` + fecha corta | Portada con disponible semanal, kubos, ahorro |
| `#/kubos` | `vista-kubos` | `KUBOS` | Listado y filtros |
| `#/kubo/:id` | `vista-kubo` | nombre del kubo | Detalle con gastos por semana |
| `#/nombre` | `vista-nombre` (bienvenida) | â€” | Elige nombre de usuario |
| `#/explicacion` | `vista-explicacion` (bienvenida) | â€” | Tres frases progresivas + Â«SiguienteÂ» a los 6 s |
| `#/ingreso` | `vista-ingreso` (bienvenida) | â€” | Importe mensual |
| `#/gastos` | `vista-gastos` (bienvenida) | â€” | Gastos fijos |
| `#/ahorro` | `vista-ahorro` (bienvenida) | â€” | Objetivo de ahorro |
| `#/carga` | `vista-carga` (bienvenida) | â€” | 3 s y entrada a la app |

### Fuera de la SPA
- `acceso.html` â€” inicio de sesiÃ³n (usuario opcional si la cuenta no tiene nombre).
- `registrarse.html` â€” alta de cuenta (sin topbar/sidebar), con validaciÃ³n estricta de fecha.

### Enrutador
- `js/router.js`: clase `Router` con `guardia`, `antesDeEntrar`, `alEntrar`, `alSalir`, `definicionActual`.
- Sin sesiÃ³n â†’ `acceso.html` (se guarda `kubo:ruta-pendiente`).
- SesiÃ³n incompleta â†’ se vuelve a `bienvenida.html` por el paso pendiente.
- Recarga conserva la vista actual (el hash forma parte de la URL).

### Onboarding obligatorio
- Cuenta nueva se crea sin `usuario`; se elige en `#/nombre`.
- Los tres importes se guardan con `PATCH` y se reanuda el paso pendiente al volver a entrar.
- Una cuenta incompleta no puede abrir `index.html#/principal`.

### ValidaciÃ³n de fecha
- `validarFechaNacimiento` rechaza fechas imposibles (rollover de `Date`) y aÃ±os anteriores a 1900, ademÃ¡s de futuro y menor de 18 aÃ±os.

### Estilos
- Hover/focus en `.auth-pagina .field` y casillas en dorado (`--color-secondary`); Â«Crear cuentaÂ» es el CTA dorado.
- La explicaciÃ³n muestra las tres frases una debajo de otra con apariciÃ³n progresiva y un botÃ³n Â«SiguienteÂ» corto a los 6 s.

### ESLint
- `npx eslint .` sale limpio.
