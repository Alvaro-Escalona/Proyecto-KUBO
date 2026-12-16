# Decisiones — KUBO (Entorno Cliente)

## 2026-12-14 · Hito 4 · Fecha de nacimiento
Se rechazan fechas imposibles (rollover de `Date`) y años anteriores a 1900 en `validarFechaNacimiento` (`js/validacion.js`), además de futuro y menor de 18 años. El `min="1900-01-01"` del HTML es solo apoyo; quien valida es el JS (`novalidate`).

## 2026-12-14 · Hito 4 · Topbar y sidebar
El nombre de usuario se muestra en la topbar (fecha de hoy + usuario) y se quita de la sidebar, que queda como en kubo-movil. La tarjeta de portada muestra la semana actual (lunes-domingo), no la de ejemplo.

## 2026-12-14 · Hito 4 · Datos reales
El resumen se calcula en `js/main.js` a partir de la sesión del usuario (ingresos, gastos fijos, objetivo de ahorro). Los kubos iniciales son comida, ocio y transporte, con reparto adaptativo (comida 60 %; ocio/transporte según margen). El ahorro del mes se acumula por semanas (objetivo ÷ semanas del mes × semana actual). Los gastos y kubos con fecha arrancan vacíos.

## 2026-12-14 · Hito 4 · Explicación
La explicación muestra las tres frases «Sin banco / Sin apuntarlo todo / Sin complicaciones» una debajo de otra con aparición progresiva (1,5 s entre ellas) y el botón «Siguiente» a los 6 s; la tarjeta mantiene altura fija y el botón se centra con ancho ajustado al texto.
## 2026-12-14 · Hito 4 · Enrutador SPA (clase Router)
Le pedí al agente que convirtiera la navegación en una SPA con un enrutador propio. Yo decidí mantener la clase `Router` en `js/router.js` y la configuración de rutas en `js/rutas-app.js`, y que la bienvenida tuviera su propia subclase `RouterBienvenida extends Router`. Características de OO que reconocí: encapsulación (estado interno `rutaActual`, `definicionActual`, `escuchando`), herencia (la bienvenida reutiliza el enrutador base), polimorfismo (cada ruta define sus propios `alEntrar`/`alSalir`/`antesDeEntrar`) y métodos (la clase agrupa comportamiento y datos). El agente escribió el código; yo revisé que no se rompieran los ids ni los scripts existentes.

## 2026-12-15 · Revisión mensual y gastos fijos desglosados
Álvaro eligió pedir la revisión al empezar cada mes en una pantalla propia (no un modal), porque permite muchos campos y se puede retomar si se cierra. Los gastos fijos se guardan como colección `gastosFijos` con una fila por gasto y mes en `historialFijos`, para calcular medias por meses y estaciones aunque cueste más peticiones. Descartó el modal y el aviso en Mi mes.
Ayuda de la IA: comprobó que el modal existente vive en `mi-mes.html` fuera de `<main>` y que hoy `gastosFijos` es un único número.

## 2026-12-15 · Revisión vacía el primer mes
Sin gastos de un mes anterior, la página de Revisión no enseña ninguna tarjeta: solo el mensaje «Disponible en el mes siguiente» con el subtítulo «Todavía no hay gastos de un mes anterior para comparar.». Se quitaron todos los valores de ejemplo del HTML y los pinta el JS. La causa de que se siguieran viendo tarjetas ocultas era de CSS: `.pagina--revision .card--aprende` fuerza `display: grid` y ganaba a `.card[hidden]`; se resolvió con `[hidden] { display: none !important; }`.

## 2026-12-15 · Ciclo de cobro y ahorro de seguridad
Decidí que el dinero de KUBO no se reparta por el mes natural, sino por el ciclo de cobro, y que la app pregunte el día de cobro en el alta. El ciclo va del día de cobro al día anterior del cobro siguiente: si cobro el 7, el ciclo es del 7 de diciembre al 6 de enero y tiene 31 días. Descarté el mes natural puro porque el día 1 la revisión pediría un sueldo que todavía no ha llegado.

El primer ciclo es de transición: el alta puede caer a mitad del ciclo y los días anteriores no se pueden reconstruir, así que solo se planifica desde el día del alta. Si me doy de alta el 15 de diciembre y cobro el 7, la app planifica del 15 de diciembre al 6 de enero (23 días), no los 31 del ciclo. El dinero de esos 23 días se prorratea: 1500 € de sueldo − 600 € de gastos fijos − 200 € de ahorro = 700 € de libre; el colchón es el 10 % (70 €) porque el margen es alto; quedan 630 € en el ciclo completo y, para 23 de sus 31 días, 630 × 23 ÷ 31 = 467,42 €. Desde el segundo ciclo no hay prorrateo: 630 €.

Del ahorro no pido la cifra exacta. Pregunto solo si tengo ahorros y, si digo que sí, si llego a un umbral X. Ese X es el dinero de los días del ciclo que la app no puede reconstruir: con el ejemplo anterior, los 8 días del 7 al 14 de diciembre, o sea 630 × 8 ÷ 31 = 162,58 €, redondeado de 5 en 5 hacia arriba para no quedarse corto: 165 €. El ahorro no suma al disponible porque inflaría las semanas; solo sirve como red cuando un mes se descontrola.
Ayuda de la IA: comprobó que el umbral con 1500 € de sueldo, 600 € fijos y 200 € de ahorro sale 165 €, y que el disponible del período de transición sale 467,42 €.

## 2026-12-15 · El período de cobro manda en la portada
La portada, Kubos y el detalle de un Kubo calculan el dinero con el ciclo de cobro, no con el mes natural: el disponible de la semana sale de repartir el dinero planificado entre sus días, y solo cuentan los días de la semana que caen dentro del período (un gasto del 14 de diciembre no resta si el alta fue el 15). Decidí que la interfaz no muestre las fechas del período de cobro; la tarjeta de saldo conserva únicamente el rango semanal, porque la cifra grande sigue siendo semanal. Las etiquetas de mes de la barra lateral usan el mes que tiene más días del período (diciembre en el ejemplo), no el mes del calendario.
Ayuda de la IA: comprobó que la semana del 15 al 20 de diciembre sale 121,94 € (467,42 ÷ 23 × 6 días) y que los Kubos reparten esos 467,42 € en comida 280,45 €, ocio 116,86 € y transporte 70,11 €.

## 2026-12-15 · Modelo B: mes natural, revisión al cobrar y colchón que se acumula
Corrijo mi decisión anterior del ciclo de cobro completo. El dinero va por mes natural: solo el primer mes es de transición (del alta al fin de ese mes, prorrateado por días), y desde el día 1 siguiente el mes es natural entero. En cambio, la revisión —rellenar de nuevo sus preguntas— se hace el día que el usuario cobra, no el día 1. El colchón no se renueva: cada día 1 se suma la aportación mensual al fondo (tope 300 € por defecto) y solo baja si en una revisión el usuario elige pagarlo con ese fondo; si no elige Colchón, no cambia nada aunque haya gastado de más. En Mi mes, guardar un diálogo con el campo vacío deja el valor anterior: ningún dato editable puede quedar vacío.
Ayuda de la IA: comprobó que con cobro el 7 y alta el 15 de diciembre el disponible de diciembre es 345,48 € (630 × 17/31), que el fondo pasa de 70 € en diciembre a 140 € el 1 de enero, y que tras usar 20 € en enero quedan 120 € y el 1 de febrero hay 190 €.
