/* exported iniciarApartarKubo */

function leerImporteApartar(texto) {
    const limpio = String(texto).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

// la tarjeta de resumen solo enseña lo que el usuario ya ha elegido o escrito
let origenApartarManual = false;
let iconoApartarManual = false;

// origen recomendado según el importe (colchón si cubre; si no, el primer kubo
// con sitio; si no, objetivo; si no, la semana). Solo se aplica si el usuario
// todavía no ha elegido origen por su cuenta.
function recomendarOrigenApartar() {
    if (origenApartarManual) {
        return;
    }
    const importeEl = document.getElementById('necesitas');
    const leido = importeEl ? leerImporteApartar(importeEl.value) : null;
    const importe = leido === null ? 0 : leido; // sin importe aún se recomienda el colchón
    const saldos = (typeof window.saldosOrigen === 'object' && window.saldosOrigen)
        || { colchon: 42, objetivo: 200, semana: 92 };
    const opcionesKubo = [...document.querySelectorAll('#origen-kubo-lista [data-nombre]')];
    const kuboSuficiente = opcionesKubo.find(op => (leerImporteApartar(op.dataset.libre) || 0) >= importe);

    let valor = null;
    let opcionKubo = null;
    if (saldos.colchon >= importe) {
        valor = 'colchon';
    } else if (kuboSuficiente) {
        valor = 'kubos';
        opcionKubo = kuboSuficiente;
    } else if (saldos.objetivo >= importe) {
        valor = 'objetivo';
    } else if (saldos.semana >= importe) {
        valor = 'semana';
    }
    if (!valor) {
        return;
    }

    const opcion = document.querySelector(`#origen-lista [data-valor="${valor}"]`);
    if (!opcion) {
        return;
    }
    document.querySelectorAll('#origen-lista .desplegable__opcion').forEach(item => {
        item.classList.remove('desplegable__opcion--seleccionada');
        item.setAttribute('aria-selected', 'false');
    });
    opcion.classList.add('desplegable__opcion--seleccionada');
    opcion.setAttribute('aria-selected', 'true');
    const textoOrigen = document.getElementById('origen-texto');
    if (textoOrigen) {
        textoOrigen.textContent = opcion.textContent.trim();
    }
    if (typeof window.origenElegido !== 'undefined') {
        window.origenElegido = valor;
    }
    if (valor === 'kubos' && opcionKubo) {
        document.querySelectorAll('#origen-kubo-lista .desplegable__opcion').forEach(item => {
            item.classList.remove('desplegable__opcion--seleccionada');
            item.setAttribute('aria-selected', 'false');
        });
        opcionKubo.classList.add('desplegable__opcion--seleccionada');
        opcionKubo.setAttribute('aria-selected', 'true');
        const kuboTexto = document.getElementById('origen-kubo-texto');
        if (kuboTexto) {
            kuboTexto.textContent = opcionKubo.textContent.trim();
        }
        if (typeof window.kuboElegido === 'object' && window.kuboElegido) {
            window.kuboElegido = { nombre: opcionKubo.dataset.nombre, libre: leerImporteApartar(opcionKubo.dataset.libre) || 0 };
        }
    }
    if (typeof window.actualizarOrigen === 'function') {
        window.actualizarOrigen();
    }
}

// tarjeta RESUMEN de escritorio: se actualiza en directo con lo que se rellena;
// sin datos del usuario, sus líneas quedan vacías (tamaño fijo, sin saltos)
function refrescarResumenApartar() {
    const vista = document.querySelector('#vista-apartar-kubo');
    if (!vista) {
        return;
    }
    const nombreEl = document.getElementById('para-que');
    const importeEl = document.getElementById('necesitas');
    const cuandoEl = document.getElementById('cuando-texto');
    const origenEl = document.getElementById('origen-texto');
    const kuboTextoEl = document.getElementById('origen-kubo-texto');

    const nombreRes = document.getElementById('resumen-apartar-nombre');
    if (nombreRes) {
        nombreRes.textContent = (nombreEl && nombreEl.value.trim()) || '';
    }
    const importeRes = document.getElementById('resumen-apartar-importe');
    if (importeRes) {
        const cantidad = importeEl ? leerImporteApartar(importeEl.value) : null;
        importeRes.textContent = cantidad ? formatearEuros(cantidad) : '';
    }
    const fechaRes = document.getElementById('resumen-apartar-fecha');
    if (fechaRes) {
        const cuandoResumenEl = document.getElementById('cuando-resumen');
        fechaRes.textContent = cuandoResumenEl && !cuandoResumenEl.hidden && cuandoEl
            ? cuandoEl.textContent.trim()
            : '';
    }
    const origenRes = document.getElementById('resumen-apartar-origen');
    if (origenRes) {
        if (!origenApartarManual) {
            origenRes.textContent = '';
        } else {
            let texto = origenEl ? origenEl.textContent.trim() : 'Restar de un Kubo';
            if (texto.startsWith('Restar de un Kubo') && kuboTextoEl) {
                texto += ` · ${kuboTextoEl.textContent.trim()}`;
            }
            origenRes.textContent = texto;
        }
    }
    // el icono elegido se ve en la tarjeta y cambia con la selección
    const iconoRes = document.getElementById('resumen-apartar-icono');
    if (iconoRes && typeof crearIconoKubo === 'function') {
        iconoRes.textContent = '';
        if (iconoApartarManual) {
            const marcado = vista.querySelector('input[name="icono"]:checked');
            iconoRes.appendChild(crearIconoKubo({ icono: marcado ? marcado.value : 'plus' }));
        }
    }
}

// «¿Para cuándo?» parte del día de hoy, no de la fecha de ejemplo de la maqueta
function fechaHoyTexto() {
    const hoy = new Date();
    const mes = hoy.toLocaleDateString('es-ES', { month: 'long' });
    return `${hoy.getDate()} de ${mes.charAt(0).toUpperCase() + mes.slice(1)}`;
}

// saldos reales del origen: sustituye los de ejemplo del script en línea
// (colchón 42 €, semana 92 €, kubos con 75/150/55 €) por los de la cuenta
async function cargarSaldosOrigenReales() {
    const cuenta = leerSesion();
    if (!cuenta || typeof window.saldosOrigen !== 'object' || typeof presupuestosKubos !== 'function') {
        return;
    }
    const resumen = calcularResumenUsuario(cuenta);
    window.saldosOrigen.colchon = saldoColchon(cuenta, new Date()).disponible;
    window.saldosOrigen.objetivo = Number(cuenta.objetivoAhorro) || 0;
    window.saldosOrigen.semana = resumen.disponibleSemana;

    const gastos = await obtenerTodos('gastos');
    const kubos = await obtenerTodos('kubos');
    const presupuestos = presupuestosKubos(resumen.disponiblePeriodo, resumen.margen);
    // libre mensual: presupuesto efectivo del kubo menos lo gastado en este período
    // (apartar descuenta del mes; la semana se recalcula al repartir lo que queda)
    const desdeISO = fechaLocalISO(resumen.periodo.inicioPlan);
    const hastaISO = fechaLocalISO(resumen.periodo.hasta);
    document.querySelectorAll('#origen-kubo-lista [data-nombre]').forEach(opcion => {
        const id = { Comida: 'comida', Ocio: 'ocio', Transporte: 'transporte' }[opcion.dataset.nombre];
        if (!id) {
            return;
        }
        const kuboApi = kubos.find(k => k.id === id);
        const efectivo = kuboApi && typeof presupuestoEfectivoKubo === 'function'
            ? presupuestoEfectivoKubo(kuboApi, presupuestos)
            : (presupuestos[id] || 0);
        const gastadoPeriodo = gastos
            .filter(gasto => gasto.kuboId === id
                && String(gasto.fecha) >= desdeISO && String(gasto.fecha) < hastaISO)
            .reduce((total, gasto) => total + (Number(gasto.importe) || 0), 0);
        const libre = Math.max(0, efectivo - gastadoPeriodo);
        // en formato es-ES (coma decimal): el script en línea lee dataset.libre quitando los puntos
        opcion.dataset.libre = libre.toLocaleString('es-ES', { maximumFractionDigits: 2 });
        opcion.textContent = `${opcion.dataset.nombre} · ${formatearEuros(libre)} libres`;
    });

    const primera = document.querySelector('#origen-kubo-lista [data-nombre]');
    if (primera && typeof window.kuboElegido === 'object' && window.kuboElegido) {
        window.kuboElegido = {
            nombre: primera.dataset.nombre,
            libre: leerImporteApartar(primera.dataset.libre) || 0
        };
        const textoKubo = document.getElementById('origen-kubo-texto');
        if (textoKubo) {
            textoKubo.textContent = primera.textContent.trim();
        }
    }
    if (typeof window.actualizarOrigen === 'function') {
        window.actualizarOrigen();
    }
    // con los saldos ya frescos, la recomendación y el resumen se recalculan
    recomendarOrigenApartar();
    refrescarResumenApartar();
}

function iniciarApartarKubo() {
    if (typeof haySesion === 'function' && !haySesion()) {
        window.location.replace('acceso.html');
        return;
    }

    const nombre = document.querySelector('#para-que');
    const importe = document.querySelector('#necesitas');

    const cuandoEl = document.getElementById('cuando-texto');
    if (cuandoEl) {
        cuandoEl.textContent = fechaHoyTexto();
        const botonFecha = cuandoEl.closest('button');
        if (botonFecha) {
            botonFecha.setAttribute('aria-label', `Cambiar la fecha: ${fechaHoyTexto()}`);
        }
    }

    // el guardado va en el botón grande del formulario (antes colgaba del
    // «Confirmar» del diálogo de fecha y el botón principal no guardaba nada)
    const formularioApartar = document.querySelector('#vista-apartar-kubo .formulario-apartar')
        || document.querySelector('.formulario-apartar');

    // Enter en un campo pasa al siguiente, no envía el formulario ni abre el calendario
    if (formularioApartar) {
        formularioApartar.addEventListener('keydown', evento => {
            if (evento.key !== 'Enter' || evento.target.tagName !== 'INPUT') {
                return;
            }
            evento.preventDefault();
            const destino = evento.target.id === 'para-que'
                ? document.getElementById('necesitas')
                : document.querySelector('#vista-apartar-kubo [data-dialog="dialogo-fecha"]');
            if (destino) {
                destino.focus();
            }
        });
    }

    if (formularioApartar) {
        formularioApartar.addEventListener('submit', async (evento) => {
            evento.preventDefault();

            const errorApartar = document.getElementById('error-apartar');
            const mostrarError = mensaje => {
                if (errorApartar) {
                    errorApartar.textContent = mensaje;
                }
            };
            mostrarError('');

            const concepto = nombre ? nombre.value.trim() : '';
            if (concepto === '') {
                mostrarError('Escribe para qué es el apartado.');
                if (nombre) {
                    nombre.focus();
                }
                return;
            }
            if (concepto.length > 30) { // esta linea es nueva
                mostrarError('El nombre no puede pasar de 30 caracteres.'); // esta linea es nueva
                if (nombre) { // esta linea es nueva
                    nombre.focus(); // esta linea es nueva
                } // esta linea es nueva
                return; // esta linea es nueva
            } // esta linea es nueva

            const cantidad = leerImporteApartar(importe ? importe.value : '');
            if (cantidad === null || cantidad <= 0) {
                mostrarError('Escribe un importe válido.');
                if (importe) {
                    importe.focus();
                }
                return;
            }

            const iconoEl = document.querySelector('#vista-apartar-kubo input[name="icono"]:checked')
                || document.querySelector('.formulario-apartar input[name="icono"]:checked');
            if (!iconoEl) {
                mostrarError('Elige un icono.');
                return;
            }

            const fechaElegida = typeof window.fechaElegida !== 'undefined' ? window.fechaElegida : null;
            if (!fechaElegida) {
                mostrarError('Elige primero la fecha en «¿Para cuándo?».');
                const dialogoFecha = document.getElementById('dialogo-fecha');
                if (dialogoFecha && !dialogoFecha.open) {
                    dialogoFecha.showModal();
                }
                return;
            }

            // nunca pasarse del origen elegido (saldos reales de la cuenta):
            // Comida hasta su libre mensual; Ocio/Transporte hasta el libre menos 10 €
            const cuenta = leerSesion();
            const resumenActual = calcularResumenUsuario(cuenta);
            const origenActual = typeof window.origenElegido !== 'undefined' ? window.origenElegido : 'kubos';
            let limite = Infinity;
            let nombreOrigen = '';
            if (origenActual === 'kubos') {
                const nombreKubo = (typeof window.kuboElegido === 'object' && window.kuboElegido)
                    ? window.kuboElegido.nombre
                    : 'Comida';
                const idKubo = { Comida: 'comida', Ocio: 'ocio', Transporte: 'transporte' }[nombreKubo] || 'comida';
                const kubos = await obtenerTodos('kubos');
                const gastos = await obtenerTodos('gastos');
                const presupuestos = presupuestosKubos(resumenActual.disponiblePeriodo, resumenActual.margen);
                const kuboApi = kubos.find(k => k.id === idKubo);
                const efectivo = kuboApi && typeof presupuestoEfectivoKubo === 'function'
                    ? presupuestoEfectivoKubo(kuboApi, presupuestos)
                    : 0;
                const desdeISO = fechaLocalISO(resumenActual.periodo.inicioPlan);
                const hastaISO = fechaLocalISO(resumenActual.periodo.hasta);
                const gastado = gastos
                    .filter(g => g.kuboId === idKubo && String(g.fecha) >= desdeISO && String(g.fecha) < hastaISO)
                    .reduce((total, g) => total + (Number(g.importe) || 0), 0);
                const libreMes = Math.max(0, efectivo - gastado);
                limite = idKubo === 'comida' ? libreMes : Math.max(0, libreMes - 10);
                nombreOrigen = nombreKubo;
            } else if (origenActual === 'colchon') {
                limite = saldoColchon(cuenta, new Date()).disponible;
                nombreOrigen = 'Tu colchón';
            } else if (origenActual === 'objetivo') {
                limite = Number(cuenta && cuenta.objetivoAhorro) || 0;
                nombreOrigen = 'Tu objetivo de ahorro';
            } else if (origenActual === 'semana') {
                limite = resumenActual.disponibleSemana;
                nombreOrigen = 'Esta semana';
            }
            if (cantidad > limite) {
                mostrarError(`${nombreOrigen} solo tiene ${formatearEuros(limite)} libres: faltarían ${formatearEuros(Math.round((cantidad - limite) * 100) / 100)} para apartar ${formatearEuros(cantidad)}.`);
                return;
            }

            const botonGuardar = document.getElementById('guardar-apartado')
                || formularioApartar.querySelector('button[type="submit"]');
            if (botonGuardar) {
                botonGuardar.disabled = true;
            }
            try {
                // el icono guardado es el que el usuario tiene marcado en el formulario
                const iconoElegido = document.querySelector('#vista-apartar-kubo input[name="icono"]:checked')
                    || document.querySelector('.formulario-apartar input[name="icono"]:checked');
                await crear('kubosConFecha', {
                    nombre: concepto,
                    importe: cantidad,
                    dia: fechaElegida.getDate(),
                    icono: iconoElegido ? iconoElegido.value : 'plus'
                });

                // si se aparta restando de un kubo, ese importe baja de su
                // presupuesto del mes (y la semana se recalcula sola al repartir)
                const origenActual = typeof window.origenElegido !== 'undefined' ? window.origenElegido : 'kubos';
                if (origenActual === 'kubos') {
                    const nombreKubo = (typeof window.kuboElegido === 'object' && window.kuboElegido)
                        ? window.kuboElegido.nombre
                        : 'Comida';
                    const idKubo = { Comida: 'comida', Ocio: 'ocio', Transporte: 'transporte' }[nombreKubo] || 'comida';
                    try {
                        const kuboActual = await obtenerPorId('kubos', idKubo);
                        const restadoPrevio = Number(kuboActual.apartadoRestado) || 0;
                        await parchear('kubos', idKubo, {
                            apartadoRestado: Math.round((restadoPrevio + cantidad) * 100) / 100
                        });
                    } catch (errorResta) {
                        console.error('No se pudo restar el apartado del kubo:', errorResta);
                    }
                }

                // formulario limpio para la próxima vez (en la SPA no hay recarga)
                formularioApartar.reset();
                origenApartarManual = false;
                iconoApartarManual = false;
                if (typeof window.fechaElegida !== 'undefined') {
                    window.fechaElegida = null;
                }
                const cuandoTexto = document.getElementById('cuando-texto');
                if (cuandoTexto) {
                    cuandoTexto.textContent = fechaHoyTexto();
                }
                const cuandoResumen = document.getElementById('cuando-resumen');
                if (cuandoResumen) {
                    cuandoResumen.hidden = true;
                }
                const origenTexto = document.getElementById('origen-texto');
                if (origenTexto) {
                    origenTexto.textContent = 'Restar de un Kubo';
                }
                const origenKuboTexto = document.getElementById('origen-kubo-texto');
                if (origenKuboTexto) {
                    origenKuboTexto.textContent = 'Comida · 75 € libres';
                }
                if (typeof window.origenElegido !== 'undefined') {
                    window.origenElegido = 'kubos';
                }
                if (typeof window.kuboElegido === 'object' && window.kuboElegido) {
                    window.kuboElegido.nombre = 'Comida';
                    window.kuboElegido.libre = 75;
                }
                if (typeof window.actualizarOrigen === 'function') {
                    window.actualizarOrigen();
                }
                const emojiInput = document.getElementById('emoji-dispositivo');
                if (emojiInput) {
                    emojiInput.value = '';
                }
                refrescarResumenApartar();

                // en la SPA se vuelve a la vista de kubos sin recargar
                if (document.querySelector('#vista-apartar-kubo')) {
                    window.location.hash = '#/kubos';
                } else {
                    window.location.assign('kubos.html');
                }
            } catch (error) {
                mostrarError(`No se pudo apartar el dinero: ${error.message}`);
            } finally {
                if (botonGuardar) {
                    botonGuardar.disabled = false;
                }
            }
        });
    }

    // en la SPA, la tarjeta de resumen sigue lo que se escribe y lo que se elige
    const vistaApartar = document.querySelector('#vista-apartar-kubo');
    if (vistaApartar) {
        vistaApartar.addEventListener('input', refrescarResumenApartar);
        // clicar el icono ya marcado también cuenta como elección (no hay «change» nuevo)
        vistaApartar.addEventListener('click', evento => {
            const etiqueta = evento.target.closest('label');
            if (etiqueta && etiqueta.querySelector('input[name="icono"]')) {
                iconoApartarManual = true;
            }
        });
        vistaApartar.addEventListener('change', evento => {
            if (evento.target.name === 'icono') {
                iconoApartarManual = true;
            }
            refrescarResumenApartar();
        });
        vistaApartar.addEventListener('click', () => window.setTimeout(refrescarResumenApartar, 0));
        const listaOrigen = document.getElementById('origen-lista');
        if (listaOrigen) {
            listaOrigen.addEventListener('click', evento => {
                if (evento.target.closest('[data-valor]')) {
                    origenApartarManual = true;
                }
            });
        }
        if (importe) {
            // en el importe solo se pueden escribir números (y coma o punto decimal)
            importe.addEventListener('input', () => {
                importe.value = importe.value.replace(/[^0-9.,]/g, '');
            });
            importe.addEventListener('input', recomendarOrigenApartar);
        }
        recomendarOrigenApartar();
        refrescarResumenApartar();
        cargarSaldosOrigenReales().catch(error => console.error('No se pudieron cargar los saldos del origen:', error));
    }
}

document.addEventListener('DOMContentLoaded', iniciarApartarKubo);