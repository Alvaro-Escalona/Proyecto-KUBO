# KUBO Â· Desarrollo Web en Entorno Cliente

CÃ³digo de esta asignatura: https://github.com/Alvaro-Escalona/Proyecto-KUBO/tree/main/entorno-cliente

## CÃ³mo arrancar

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

Lista de funcionalidades de la aplicaciÃ³n:

| # | Funcionalidad | QuÃ© permite | Estado |
|---|---|---|---|
| 1 | Cuenta | Poder crear una cuenta y entrar con el login | **Hecho (Hito 2 y 3)**: crear cuenta y entrar con el login simulado |
| 2 | Preguntas iniciales | Explicar cómo funciona KUBO y preguntar los ingresos, los gastos fijos y el objetivo de ahorro para sacar el límite semanal | **Hecho (Hito 4)**: bienvenida con onboarding obligatorio |
| 3 | Listado de kubos | Ver todos los kubos con su presupuesto, lo gastado y lo que queda, tanto en la portada como en la pÃ¡gina de Kubos | **Hito 1** |
| 4 | Alta de un gasto | Apuntar un gasto y elegir a qué kubo va | **Hecho (Hito 4)**: registro.html y panel de la portada |
| 5 | Detalle del kubo | La ficha de un kubo con todos sus gastos | **Hito 1** |
| 6 | Alta de un kubo | Crear un kubo nuevo con su presupuesto semanal | **Hecho (Hito 4)**: crear-kubo.html |
| 7 | Apartar dinero con fecha | Reservar un dinero para algo concreto hasta una fecha, eligiendo de dónde sale | **Hecho (Hito 4)**: apartar-kubo.html escribe en la API (`kubosConFecha`) |
| 8 | Mi mes: editar los importes | Cambiar lo que gano al mes, el gasto fijo aproximado y el objetivo de ahorro | **Hecho (Hito 4)**: vista `#/mi-mes` con diálogos de edición (importes, colchón y día de cobro) |
| 9 | Desglose de ingresos y gastos fijos | Apuntar cada ingreso y cada gasto fijo por separado | Pendiente (Hito 5) |
| 10 | Editar un registro | Corregir el concepto, el importe o el kubo de un gasto que ya apunté | Pendiente (Hito 5) |
| 11 | Borrar un registro | Quitar un gasto que ya no toca | Pendiente (Hito 5) |
| 12 | Revisión | Comparar lo que pensaba gastar con lo que gasté de verdad | **Hecho (Hito 4)**: revision.html con datos reales |

### Mapa de pantallas

Las pantallas que tiene la app y lo que sale en cada una:

| Pantalla | Archivo | QuÃ© muestra | Datos que usa |
|---|---|---|---|
| **Inicio** | `index.html` | Lo que me queda esta semana y en quÃ© semana voy, la caja de Â«Tus kubosÂ» (con scroll y un Â«Ver todoÂ»), el ahorro del colchÃ³n, el ahorro del mes con su porcentaje y un botÃ³n para apuntar un gasto rÃ¡pido | Lo disponible de la semana y la semana actual; de cada kubo el nombre, el presupuesto, lo gastado y lo que queda; el colchÃ³n; el ahorro del mes con su objetivo y el porcentaje |
| **Kubos** | `kubos.html` | Lo que me queda en total este mes, los kubos con un botÃ³n de Â«Nuevo KuboÂ» y los kubos con fecha con su importe y su dÃ­a, con su botÃ³n de Â«Apartar KuboÂ» | Lo disponible y lo gastado del mes; de cada kubo el nombre, el presupuesto, lo gastado y lo que queda; de cada kubo con fecha el nombre, el importe y la fecha |
| **Detalle del kubo** | `kubo.html?id=â€¦` | La ficha de un kubo con todos sus gastos. Es la misma pÃ¡gina para todos los kubos, solo cambia lo de dentro segÃºn el kubo que pulses (le pasas el id por la URL), y si no tiene gastos sale un aviso de que estÃ¡ vacÃ­o | Del kubo: nombre, presupuesto, gastado y disponible. De sus gastos: concepto, importe y fecha |
| **Registro** | `registro.html` | Para apuntar un gasto rÃ¡pido: eliges a quÃ© kubo va, metes el importe con un teclado numÃ©rico y el concepto (si quieres) y le das a guardar | El kubo elegido y lo que le queda libre, el importe y el concepto |
| **RevisiÃ³n** | `revision.html` | Comparar lo que pensaba gastar con lo que gastÃ© de verdad: me dice si me pasÃ© o me sobrÃ³ y de dÃ³nde quitar o meter la diferencia, y me da un consejo para el mes siguiente | Lo previsto y lo real de cada kubo y de los gastos fijos, la diferencia y las opciones para ajustarla |
| **Mi mes** | `mi-mes.html` | Los datos del mes: lo que me entrÃ³, los gastos fijos, el objetivo de ahorro y el colchÃ³n; tambiÃ©n el ritmo semanal (lo que me toca gastar cada semana) y los kubos con fecha | Ingresos, gastos fijos, objetivo de ahorro, colchÃ³n, ritmo semanal y los kubos con fecha |

El menÃº estÃ¡ abajo del todo, es una barra fija con iconos y tiene Inicio, Kubos, Registro, RevisiÃ³n y Mi mes. Sale en todas las pÃ¡ginas y la secciÃ³n en la que estÃ¡s se marca con `aria-current="page"`. En Kubos, en el detalle, en RevisiÃ³n y en Mi mes el botÃ³n de Registro va dentro de un cuadrado amarillo que sobresale un poco por encima de la barra (en Inicio y en el propio Registro no sale). El avatar de la cabecera (arriba a la izquierda) lleva a la pÃ¡gina de Registrarse, tu cuenta.

## Hito 2

Formularios con validaciÃ³n y persistencia en `localStorage` (sin `import`/`export` ni librerÃ­as, con variables globales y `<script src>` en orden).

### QuÃ© hay nuevo

| Pantalla | Archivo | QuÃ© hace |
|---|---|---|
| **Registrarse** | `registrarse.html` | Alta, ediciÃ³n y borrado de cuentas con su listado Â«Usuarios registradosÂ». Se accede desde el avatar de la cabecera |
| **Contacto** | `contacto.html` | Formulario de contacto con Â«Mensajes enviadosÂ» y recordatorio del Ãºltimo nombre y correo. Se accede desde Registrarse |

| Fichero | Responsabilidad |
|---|---|
| `js/almacen.js` | CRUD genÃ©rico sobre `localStorage` (prefijo `kubo:`): `obtenerTodos`, `obtenerPorId`, `crear`, `actualizar`, `borrar` |
| `js/validacion.js` | Funciones puras que devuelven un mensaje de error o `null` |
| `js/usuarios.js` | LÃ³gica del registro de cuentas (colecciÃ³n `kubo:usuarios`) |
| `js/contacto.js` | LÃ³gica del contacto (colecciÃ³n `kubo:mensajes` y recordatorio `kubo:ultimo-envio`) |

### Mapa de validaciÃ³n

| Campo | Regla | Mensaje de error |
|---|---|---|
| Nombre | Obligatorio Â· 2â€“40 caracteres Â· solo letras | Â«Escribe tu nombre.Â» Â· Â«El nombre debe tener al menos 2 caracteres.Â» Â· Â«El nombre no puede pasar de 40 caracteres.Â» Â· Â«El nombre solo puede tener letras.Â» |
| Nombre de usuario | Obligatorio Â· 3â€“20 Â· letras/nÃºmeros/`.` `_` `-` Â· Ãºnico | Â«Elige un nombre de usuario.Â» Â· Â«El usuario debe tener al menos 3 caracteres.Â» Â· Â«El usuario no puede pasar de 20 caracteres.Â» Â· Â«El usuario solo puede tener letras, nÃºmeros, punto, guion o guion bajo.Â» Â· Â«Ese nombre de usuario ya estÃ¡ cogido.Â» |
| Correo electrÃ³nico | Obligatorio Â· formato vÃ¡lido Â· Ãºnico | Â«Escribe tu correo.Â» Â· Â«Escribe un correo vÃ¡lido, por ejemplo nombre@correo.com.Â» Â· Â«Ya hay una cuenta con ese correo.Â» |
| Fecha de nacimiento | Obligatoria Â· no futura Â· mÃ­nimo 18 aÃ±os | Â«Escribe tu fecha de nacimiento.Â» Â· Â«La fecha no es vÃ¡lida.Â» Â· Â«La fecha de nacimiento no puede ser futura.Â» Â· Â«Tienes que tener al menos 18 aÃ±os para usar KUBO.Â» |
| ContraseÃ±a | MÃ­nimo 8 Â· una mayÃºscula Â· un nÃºmero | Â«Escribe una contraseÃ±a.Â» Â· Â«La contraseÃ±a debe tener al menos 8 caracteres.Â» Â· Â«La contraseÃ±a debe tener al menos una mayÃºscula.Â» Â· Â«La contraseÃ±a debe tener al menos un nÃºmero.Â» |
| Repetir contraseÃ±a | Igual que la contraseÃ±a | Â«Repite la contraseÃ±a.Â» Â· Â«Las contraseÃ±as no coinciden.Â» |
| Condiciones | Casilla marcada | Â«Tienes que aceptar las condiciones para continuar.Â» |
| TelÃ©fono | Opcional Â· 9 dÃ­gitos o `+34` Â· obligatorio si pide Â«que me llamÃ©isÂ» | Â«Escribe tu telÃ©fono para que podamos llamarte.Â» Â· Â«Escribe un telÃ©fono vÃ¡lido de 9 dÃ­gitos (o con +34 delante).Â» |
| Motivo | Obligatorio | Â«Elige un motivo.Â» |
| Mensaje | 10â€“500 caracteres | Â«Escribe tu mensaje.Â» Â· Â«El mensaje debe tener al menos 10 caracteres.Â» Â· Â«El mensaje no puede pasar de 500 caracteres.Â» |

### CÃ³mo se cumple el enunciado

- Los formularios llevan `novalidate` y la validaciÃ³n se dispara en `blur` e `input`.
- Cada campo con error usa `aria-invalid="true"` y un mensaje enlazado con `aria-describedby` (`aria-live="polite"`).
- Al enviar, el foco salta al primer campo con error.
- El borrado pide confirmaciÃ³n con `confirm()`.
- Los botones de editar y borrar se resuelven por **delegaciÃ³n de eventos** (un solo `addEventListener` por lista), sin `onclick` en el HTML.
- ConversiÃ³n de tipos: el `id` se guarda como nÃºmero, las casillas como booleano y la fecha de nacimiento en ISO (`AAAA-MM-DD`).
- El HTML lleva `required`, `minlength` y `maxlength`; el JS lee `campo.minLength`/`campo.maxLength` en vez de repetir los nÃºmeros a mano.
- Todo persiste tras recargar la pÃ¡gina (F5).
- La contraseÃ±a no se guarda: solo se comprueba que sea segura.
- El recordatorio de nombre y correo del Ãºltimo envÃ­o se guarda en `localStorage` (`kubo:ultimo-envio`): al volver a abrir el formulario se rellenan solos, como cuando una web te recuerda tu correo.

### QuÃ© se ha hecho

- La capa de datos (`almacen.js`) con el CRUD sobre `localStorage`.
- Las funciones de validaciÃ³n (`validacion.js`).
- El formulario de registro con alta, ediciÃ³n y borrado de cuentas, y la vista Â«UsuariosÂ».
- El formulario de contacto con validaciÃ³n cruzada del telÃ©fono, contador de caracteres, la vista Â«Mensajes enviadosÂ» y el recordatorio en `localStorage`.

### QuÃ© falta

- El **login**: la cuenta se crea, pero todavÃ­a no hay forma de Â«entrarÂ» con ella (no se guarda contraseÃ±a, asÃ­ que no hay con quÃ© comparar). Queda para un hito posterior.
- El resto del backlog: alta de gasto, alta/ediciÃ³n/borrado de kubos, Â«Mi mesÂ», desglose de ingresos/gastos fijos y la RevisiÃ³n.

### QuÃ© ha costado mÃ¡s

- La **validaciÃ³n entre campos** (que marcar Â«prefiero que me llamÃ©isÂ» convierta el telÃ©fono en obligatorio).
- Reutilizar el **mismo formulario para crear y editar**: manejar el estado Â«estoy editandoÂ» sin que se dispare la comprobaciÃ³n de Â«usuario/correo ya existeÂ» contra uno mismo.
- Leer las reglas (`minlength`/`maxlength`) desde el HTML en vez de repetirlas en el JavaScript.

## Hito 3

El Hito 3 mueve los datos de `localStorage` a una **API REST falsa** y aÃ±ade la programaciÃ³n asÃ­ncrona y el acceso simulado.

### CÃ³mo arrancar (Hito 3)

1. **API falsa** (json-server) en una terminal:
   ```bash
   npm run api
   ```
   Sirve `db.json` en `http://localhost:3000`.

2. **PÃ¡gina web** en otra terminal, con cualquier servidor web (Live Server, `npx serve`, `python -m http.server 4174`):
   ```bash
   python -m http.server 4174
   ```
   Abre `http://localhost:4174` y entra en `index.html`.

> `file://` no funciona: `fetch` necesita un servidor web.

### DÃ³nde vive cada cosa

| Fichero | Responsabilidad |
|---|---|
| `db.json` | Datos de la API: `kubos`, `gastos`, `kubosConFecha`, `resumen` y `usuarios` |
| `js/almacen.js` | CRUD genÃ©rico sobre la API: `obtenerTodos`, `obtenerPorId`, `crear`, `actualizar`, `borrar` |
| `js/sesion.js` | Acceso simulado con `sessionStorage`: `leerSesion`, `haySesion`, `guardarSesion`, `cerrarSesion`, `actualizarCabecera` |
| `js/ayuda.js` | Lee `ayuda.txt` con `fetch` + `response.text()` y lo pinta en un modal |
| `js/sidebar.js` | MenÃº lateral con la sesiÃ³n (abrir, cerrar y foco) |
| `ayuda.txt` | Texto de ayuda en crudo |

### ProgramaciÃ³n asÃ­ncrona

- **`async`/`await` en `js/almacen.js`**: cada funciÃ³n espera la respuesta con `await` y devuelve los datos ya convertidos.
- **Estados en el pintado**: mientras carga se ve Â«Cargandoâ€¦Â», si no hay datos Â«TodavÃ­a no hay gastosÂ», y si falla la peticiÃ³n se muestra el error en lugar de romper la pÃ¡gina.
- **`js/main.js`** pinta el resumen y los listados tras `await`, con `try`/`catch`.
- **`ayuda.txt`** se lee con `fetch` y `response.text()`, y el contenido se pinta en un modal accesible (se cierra con `Escape` o el fondo).

### Filtrado y ordenaciÃ³n en servidor

Los filtros viajan en la URL y los aplica **json-server** (no se filtra en el navegador):

| QuÃ© | CÃ³mo |
|---|---|
| BÃºsqueda por concepto | `q=<texto>` |
| Filtrar por kubo | `kuboId=<id>` Â· se puede **repetir** para elegir varios: `kuboId=comida&kuboId=ocio` (json-server los une con Â«oÂ») |
| Importe entre | `importe_gte=<mÃ­n>` y `importe_lte=<mÃ¡x>` |
| Orden | `_sort=<campo>` y `_order=asc` o `desc` |

El filtro por kubo es un **grupo de casillas**: se pueden marcar varios a la vez (ninguna marcada = todos los kubos).

Los parÃ¡metros se montan en `parametrosActuales()` (con la ayuda de `hayFiltroActivo()` y `kubosMarcados()`), y `js/almacen.js` los pasa a la URL con `montarConsulta()`: si el valor es un array, repite la clave en lugar de unirlo con comas.

### Acceso simulado

- **`sessionStorage`**: la sesiÃ³n se guarda en el navegador como `{ id, nombre, usuario, email }`.
- **Sin contraseÃ±a**: el enunciado la prohÃ­be en los hitos 3 y 4.
- **Cabecera con sesiÃ³n**: al entrar se muestra el nombre y un botÃ³n Â«SalirÂ»; al salir desaparece, **sin recargar la pÃ¡gina**.
- **Sidebar**: desde el icono de perfil se abre el menÃº lateral (Â«UsuarioÂ» y Â«AyudaÂ»), con animaciÃ³n de deslizamiento y foco dentro del panel.
- **AcciÃ³n restringida**: en `registrarse.html` solo se puede editar o borrar cuentas con sesiÃ³n iniciada; sin sesiÃ³n aparece un aviso y se ocultan los botones.

### Cargar los datos de forma asÃ­ncrona

**Ventajas**: los datos viven en un solo sitio (la API), asÃ­ que cualquier pÃ¡gina los lee sin duplicarlos; se pueden filtrar y ordenar en el servidor; y la pantalla puede enseÃ±ar algo mientras llega la respuesta.

**Inconvenientes**: hay que esperar, asÃ­ que hacen falta estados de Â«Cargandoâ€¦Â», vacÃ­o y error; si la API cae, la pÃ¡gina se queda sin datos; y hay que tratar los errores con `try`/`catch`.

**QuÃ© ha cambiado en KUBO**: `almacen.js` pasÃ³ de leer y escribir `localStorage` a hacer peticiones con `fetch`; `js/datos.js` (los datos escritos en el cÃ³digo) desapareciÃ³; y el pintado de `main.js` es ahora `async` y estÃ¡ envuelto en `try`/`catch`.

### Por quÃ© `async`/`await` y no `XMLHttpRequest` ni `.then()`

- **`XMLHttpRequest`** es la API antigua: hay que montar callbacks, mirar `readyState` y `status` a mano y el cÃ³digo se enreda.
- **`fetch().then()`** ya es moderno, pero con varias llamadas encadenadas el cÃ³digo crece hacia la derecha y el manejo de errores se separa de la lÃ³gica.
- **`async`/`await`** escribe el flujo como si fuera sÃ­ncrono y permite usar un `try`/`catch` normal. Fragmento real de `js/almacen.js`:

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

### QuÃ© protege el acceso simulado y quÃ© no

**Protege**: guarda en `sessionStorage` quiÃ©n ha entrado (se borra al cerrar la pestaÃ±a), la cabecera y el menÃº muestran el nombre, y las acciones que piden sesiÃ³n â€”editar o borrar cuentasâ€” se rechazan con un aviso si no hay nadie logueado.

**No protege**: no hay contraseÃ±a que comprobar (el enunciado la prohÃ­be), cualquiera puede llamar a la API directamente desde la consola, y el servidor no distingue a nadie: no comprueba quiÃ©n hace cada peticiÃ³n.

**En una app real** harÃ­a falta: contraseÃ±a **cifrada** (hash con bcrypt o Argon2), **tokens firmados** (JWT o sesiÃ³n en el servidor) comprobados en cada peticiÃ³n, **HTTPS**, y que el permiso se valide en el backend y no solo escondiendo botones en el HTML.

### AnÃ¡lisis de una peticiÃ³n real

**Leer los gastos filtrados** (lo que hace el buscador de Kubos):

| Parte | Contenido |
|---|---|
| URL | `GET http://localhost:3000/gastos?q=merc&_sort=fecha&_order=desc` |
| Cuerpo | **Ninguno**: un `GET` no lleva cuerpo |
| Respuesta | `200 OK` con `Content-Type: application/json` y un **array** de gastos, por ejemplo `[{ "id": 3, "concepto": "Mercadona", "importe": 24.5 }]`, que se convierte con `respuesta.json()` |

- Lo que va en la **URL** es lo que se busca, filtra y ordena (`q`, `_sort`, `_order`, `_gte`, `_lte`).
- El **cuerpo** solo lo llevan las peticiones que crean o cambian datos (`POST`/`PUT` con JSON en el cuerpo), como crear una cuenta.

**ComparaciÃ³n con la ayuda**: `fetch('ayuda.txt')` tambiÃ©n es un `GET`, pero a un fichero estÃ¡tico y **sin parÃ¡metros**; su respuesta es **texto plano**, por eso se lee con `respuesta.text()` en vez de `respuesta.json()`.

### CÃ³mo cumple el enunciado

- `json-server@0.17.4` con `db.json` y el comando `npm run api`.
- `js/almacen.js` con `fetch` y `async`/`await`.
- Estados de carga, vacÃ­o y error en todos los listados.
- `ayuda.txt` con `fetch` y `response.text()`.
- Filtros en servidor con `URLSearchParams`, `q`, `_sort`, `_order`, `_gte` y `_lte`.
- Acceso simulado con `sessionStorage` (sin contraseÃ±a) y una acciÃ³n restringida sin sesiÃ³n.
- ESLint sin errores (`npx eslint .`).
## Hito 4

ConversiÃƒÂ³n de la app en SPA: una sola pÃƒÂ¡gina (`index.html`) que cambia de vista sin recargar, con `js/router.js` (clase `Router`) y `js/rutas-app.js` (rutas de la app). La bienvenida (`bienvenida.html`) es la segunda SPA con `RouterBienvenida extends Router`.

### Mapa de rutas (SPA)

| Ruta | Vista | Cabecera (mÃƒÂ³vil) | Notas |
|---|---|---|---|
| `#/principal` | `vista-principal` | `Semana X/Y` + fecha corta | Portada con disponible semanal, kubos, ahorro |
| `#/kubos` | `vista-kubos` | `KUBOS` | Listado y filtros |
| `#/kubo/:id` | `vista-kubo` | nombre del kubo | Detalle con gastos por semana |
| `#/registro` | `vista-registro` | `REGISTRO RÁPIDO` | Alta de un gasto eligiendo el kubo |
| `#/revision` | `vista-revision` | `REVISIÓN` | Revisión mensual con datos reales (primer mes vacío) |
| `#/mi-mes` | `vista-mimes` | `MI MES` | Datos del mes editables: importes, colchón, día de cobro y kubos con fecha |
| `#/crear-kubo` | `vista-crear-kubo` | `CREAR KUBO` | Alta de un kubo nuevo con su tope |
| `#/apartar-kubo` | `vista-apartar-kubo` | `APARTAR KUBO` | Apartar dinero con fecha |
| `#/nombre` | `vista-nombre` (bienvenida) | Ã¢â‚¬â€ | Elige nombre de usuario |
| `#/explicacion` | `vista-explicacion` (bienvenida) | Ã¢â‚¬â€ | Tres frases progresivas + Ã‚Â«SiguienteÃ‚Â» a los 6 s |
| `#/ingreso` | `vista-ingreso` (bienvenida) | Ã¢â‚¬â€ | Importe mensual |
| `#/gastos` | `vista-gastos` (bienvenida) | Ã¢â‚¬â€ | Gastos fijos |
| `#/ahorro` | `vista-ahorro` (bienvenida) | Ã¢â‚¬â€ | Objetivo de ahorro |
| `#/carga` | `vista-carga` (bienvenida) | — | 3 s y entrada a la app |
| `#/inicio` | `vista-inicio` (bienvenida) | — | Splash «Bienvenido a KUBO»; pasa solo a las opciones |
| `#/opciones` | `vista-opciones` (bienvenida) | — | Iniciar sesión o Registrarse (Google/Apple, próximamente) |
| `#/cobro` | `vista-cobro` (bienvenida) | — | Día de cobro del sueldo |
| `#/ahorros` | `vista-ahorros` (bienvenida) | — | ¿Tienes ahorros aparte del sueldo? (sí/no) |
| `#/ahorro-minimo` | `vista-ahorro-minimo` (bienvenida) | — | ¿Llegas al ahorro mínimo que calcula la app? |

### Fuera de la SPA
- `acceso.html` Ã¢â‚¬â€ inicio de sesiÃƒÂ³n (usuario opcional si la cuenta no tiene nombre).
- `registrarse.html` Ã¢â‚¬â€ alta de cuenta (sin topbar/sidebar), con validaciÃƒÂ³n estricta de fecha.

### Enrutador
- `js/router.js`: clase `Router` con `guardia`, `antesDeEntrar`, `alEntrar`, `alSalir`, `definicionActual`.
- Sin sesiÃƒÂ³n Ã¢â€ â€™ `acceso.html` (se guarda `kubo:ruta-pendiente`).
- SesiÃƒÂ³n incompleta Ã¢â€ â€™ se vuelve a `bienvenida.html` por el paso pendiente.
- Recarga conserva la vista actual (el hash forma parte de la URL).

### Onboarding obligatorio
- Cuenta nueva se crea sin `usuario`; se elige en `#/nombre`.
- Los tres importes se guardan con `PATCH` y se reanuda el paso pendiente al volver a entrar.
- Una cuenta incompleta no puede abrir `index.html#/principal`.

### ValidaciÃƒÂ³n de fecha
- `validarFechaNacimiento` rechaza fechas imposibles (rollover de `Date`) y aÃƒÂ±os anteriores a 1900, ademÃƒÂ¡s de futuro y menor de 18 aÃƒÂ±os.

### Estilos
- Hover/focus en `.auth-pagina .field` y casillas en dorado (`--color-secondary`); Ã‚Â«Crear cuentaÃ‚Â» es el CTA dorado.
- La explicaciÃƒÂ³n muestra las tres frases una debajo de otra con apariciÃƒÂ³n progresiva y un botÃƒÂ³n Ã‚Â«SiguienteÃ‚Â» corto a los 6 s.

### ESLint
- `npx eslint .` sale limpio.
