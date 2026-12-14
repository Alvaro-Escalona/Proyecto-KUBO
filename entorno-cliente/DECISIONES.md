# Decisiones — KUBO (Entorno Cliente)

## 2026-12-14 · Hito 4 · Fecha de nacimiento
Se rechazan fechas imposibles (rollover de `Date`) y años anteriores a 1900 en `validarFechaNacimiento` (`js/validacion.js`), además de futuro y menor de 18 años. El `min="1900-01-01"` del HTML es solo apoyo; quien valida es el JS (`novalidate`).

## 2026-12-14 · Hito 4 · Topbar y sidebar
El nombre de usuario se muestra en la topbar (fecha de hoy + usuario) y se quita de la sidebar, que queda como en kubo-movil. La tarjeta de portada muestra la semana actual (lunes-domingo), no la de ejemplo.

## 2026-12-14 · Hito 4 · Datos reales
El resumen se calcula en `js/main.js` a partir de la sesión del usuario (ingresos, gastos fijos, objetivo de ahorro). Los kubos iniciales son comida, ocio y transporte, con reparto adaptativo (comida 60 %; ocio/transporte según margen). El ahorro del mes se acumula por semanas (objetivo ÷ semanas del mes × semana actual). Los gastos y kubos con fecha arrancan vacíos.

## 2026-12-14 · Hito 4 · Explicación
La explicación muestra las tres frases «Sin banco / Sin apuntarlo todo / Sin complicaciones» una debajo de otra con aparición progresiva (1,5 s entre ellas) y el botón «Siguiente» a los 6 s; la tarjeta mantiene altura fija y el botón se centra con ancho ajustado al texto.