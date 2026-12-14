# AGENTS.md — KUBO (Desarrollo Web en Entorno Cliente)

## Qué es este proyecto

KUBO es una app de ahorro de 2.º DAW. Esta carpeta es la asignatura de **Entorno Cliente** (DWEC); la asignatura de Interfaces vive en `../kubo-movil` y es **solo referencia visual: no se toca**. El repo es único (raíz con git) y aquí se trabaja en la rama local `hito4`.

Ahora mismo el Hito 4 convierte la app en **SPA**: una sola página que cambia de vista sin recargar. Las tareas oficiales están en `../Gestor de dinero/KUBO/hito4.md`.

## Cómo arrancar

1. `npm install` (una vez).
2. `npm run api` → json-server sirve `db.json` en `http://localhost:3000`.
3. Abrir las páginas con un servidor web (Live Server o `python -m http.server 4174` desde esta carpeta). `file://` no vale: `fetch` necesita servidor.
4. `npm run lint` (ESLint) antes de dar cualquier paso por bueno: debe salir limpio.

## Estructura

| Dónde | Qué hay |
|---|---|
| `*.html` | Vistas. `index.html` es la entrada de la SPA (`<body class="spa">`); `bienvenida.html` es el alta inicial; `acceso.html` y `registrarse.html` son las únicas páginas fuera de la SPA. |
| `js/` | Módulos globales cargados con `<script src>` en orden (sin `import`/`export`). |
| `scss/` + `css/main.css` | Diseño (mismo sistema de Interfaces: tokens, ITCSS, BEM). Compilar con `npx sass scss/main.scss css/main.css --style=compressed --no-source-map` (o el sass de `../kubo-movil/node_modules/.bin`). |
| `css/estilos.css` | CSS antiguo de los hitos 1-3. **No enlazarlo**: ninguna página lo usa ya. |
| `css/spa.css` | Estilos propios de la SPA. |
| `db.json` | API falsa: `kubos`, `gastos`, `kubosConFecha`, `resumen`, `usuarios`, `mensajes`. |

### JS (responsabilidad de cada fichero)

- `sesion.js` — sesión en `sessionStorage` (`kubo:sesion`), cabecera y topbar; `pasoOnboardingPendiente` decide si falta el alta inicial. Sin contraseña (prohibida en hitos 3 y 4).
- `almacen.js` — CRUD genérico contra la API (`fetch` + `async/await`).
- `validacion.js` — funciones puras de validación; devuelven mensaje o `null`.
- `usuarios.js`, `acceso.js`, `contacto.js` — lógica de cada formulario.
- `main.js` — pintado de portada, kubos y detalle; cálculo del resumen y del reparto.
- `ui.js` — tarjetas y utilidades de pintado.
- `router.js` + `rutas-app.js` — enrutador de la SPA (clase, rutas con almohadilla, estado en memoria, redirección a acceso si no hay sesión).
- `bienvenida.js` — pasos del alta (nombre → ingreso → gastos → ahorro).
- `sidebar.js`, `ayuda.js` — menú lateral y modal de ayuda.

## Lógica de negocio (de memoria, no inventar)

- **Resumen** (`main.js`): `libre = ingresos − gastos fijos − objetivo de ahorro`. `margen = libre ÷ ingresos`. Colchón recomendado: **10 %** del libre si margen ≥ 40 %, **6 %** si ≥ 20 %, **4 %** si ≥ 10 %, **2 %** si menos; sin libre, 0. `disponibleMes = libre − colchón`.
- **Semana**: `disponibleSemana = disponibleMes ÷ días del mes × días de la semana actual que caen en ese mes` (semana de lunes a domingo; rango real, p. ej. «del lunes 14 al domingo 20»).
- **Reparto de kubos** (`presupuestosKubos`): **comida 60 %** del disponible; el resto según margen: si margen < 20 % → **transporte 25 % y ocio 15 %**; si ≥ 20 % → **ocio 25 % y transporte 15 %**. Al añadir un kubo nuevo, el importe que pida el usuario se resta **en proporción** a los existentes (no en partes iguales) y la suma nunca puede superar el disponible.
- **Ritmo semanal (tarjeta principal)**: con el gasto real de la semana (de lunes a hoy, fechas locales) `pintarPortada` calcula `buenRitmo = gastadoSemana <= disponibleSemana × díasTranscurridos ÷ 7` y la píldora `#resumen-ritmo` se pinta «Buen ritmo semanal» (`mensaje-ritmo--success`) o «Mal ritmo semanal» (`mensaje-ritmo--error`). La cifra grande `#resumen-cantidad` es lo que queda: `disponibleSemana − gastadoSemana`. Las tres cifras de `.saldo-stats` también son reales: `#ritmo-sem` = disponible semanal, `#ritmo-diario` ≈ disponibleSemana ÷ 7 y `#llevas-dia` ≈ gastadoSemana ÷ díasTranscurridos (tu media diaria de la semana, no solo lo de hoy).
- **Kubos con fecha**: viven en la colección `kubosConFecha` de la API (hoy vacía: nadie ha apartado nada). La sección `.kubos-fecha-principal` de `index.html` arranca con `hidden` y solo se muestra si la API devuelve algún registro (`main.js`); la lista `#lista-fecha` se repinta desde la API y las tarjetas de ejemplo del HTML se sustituyen. En `kubos.html` igual con `#lista-fecha`. El botón «+ Nuevo Kubo con fecha» está dentro de esa sección, así que con cero apartados no se ve. `apartar-kubo.html` es todavía la maqueta: **no tiene JS propio** (solo sesion/sidebar/ayuda) y no escribe en `kubosConFecha` — esa parte queda pendiente.
- **Errores de formulario**: el `blur` pinta el error; el `input` solo lo quita si ya estaba marcado y ahora es válido. El formulario lleva `novalidate`: quien valida es el JS.
- **Recordatorio de contacto**: `localStorage` clave `kubo:ultimo-envio` con `fecha`; caduca a los 30 días y si no tiene fecha se borra al leer.

## Reglas de trabajo

- Trabajar **solo en esta carpeta**. No tocar `../kubo-movil` ni ficheros de la raíz del repo.
- **Un paso por vez**: hacer lo que se pide, verificarlo (navegador + `npm run lint`) y esperar. Sin commit ni push sin confirmación explícita.
- Estilo: español, comentarios claros, conservar los `id` y el orden de `<script>` existentes al reestructurar.
- Langfuse: las sesiones abiertas desde esta carpeta trazan con las etiquetas `kubo-dwec` e `hito-4`. El fichero `.env` es local (gitignorado): **nunca leerlo ni subirlo**.

## Estado actual del Hito 4

- SPA en marcha: `router.js`, `rutas-app.js`, `css/spa.css`, `bienvenida.html` con su onboarding.
- Datos reales desde la sesión (900 / 350 / 100 → libre 450 €, colchón 45 €, disponible 405 €, semana 91,45 € en diciembre).
- `db.json` con solo tres kubos (comida, ocio, transporte) y `gastos`/`kubosConFecha` vacíos.
- Pendiente del hito: resto de vistas completas, sección «Hito 4» en el README con el mapa de rutas, `DECISIONES.md`, etiqueta `h4` en el commit de entrega y ESLint limpio.
