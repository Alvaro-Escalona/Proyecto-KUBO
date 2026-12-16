/* exported iniciarApartarKubo */

function leerImporteApartar(texto) {
    const limpio = String(texto).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

// tarjeta RESUMEN de escritorio: se actualiza en directo con lo que se rellena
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
        nombreRes.textContent = (nombreEl && nombreEl.value.trim()) || 'Sin nombre';
    }
    const importeRes = document.getElementById('resumen-apartar-importe');
    if (importeRes) {
        const cantidad = importeEl ? leerImporteApartar(importeEl.value) : null;
        importeRes.textContent = formatearEuros(cantidad || 0);
    }
    const fechaRes = document.getElementById('resumen-apartar-fecha');
    if (fechaRes) {
        fechaRes.textContent = cuandoEl ? cuandoEl.textContent.trim() : '—';
    }
    const origenRes = document.getElementById('resumen-apartar-origen');
    if (origenRes) {
        let texto = origenEl ? origenEl.textContent.trim() : 'Restar de un Kubo';
        if (texto.startsWith('Restar de un Kubo') && kuboTextoEl) {
            texto += ` · ${kuboTextoEl.textContent.trim()}`;
        }
        origenRes.textContent = texto;
    }
    // el icono elegido se ve en la tarjeta y cambia con la selección
    const iconoRes = document.getElementById('resumen-apartar-icono');
    if (iconoRes && typeof crearIconoKubo === 'function') {
        const marcado = vista.querySelector('input[name="icono"]:checked');
        iconoRes.textContent = '';
        iconoRes.appendChild(crearIconoKubo({ icono: marcado ? marcado.value : 'plus' }));
    }
}

// «¿Para cuándo?» parte del día de hoy, no de la fecha de ejemplo de la maqueta
function fechaHoyTexto() {
    const hoy = new Date();
    const mes = hoy.toLocaleDateString('es-ES', { month: 'long' });
    return `${hoy.getDate()} de ${mes.charAt(0).toUpperCase() + mes.slice(1)}`;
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

            const cantidad = leerImporteApartar(importe ? importe.value : '');
            if (cantidad === null || cantidad <= 0) {
                mostrarError('Escribe un importe válido.');
                if (importe) {
                    importe.focus();
                }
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

            const botonGuardar = formularioApartar.querySelector('button[type="submit"]');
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

                // formulario limpio para la próxima vez (en la SPA no hay recarga)
                formularioApartar.reset();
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
        vistaApartar.addEventListener('change', refrescarResumenApartar);
        vistaApartar.addEventListener('click', () => window.setTimeout(refrescarResumenApartar, 0));
        refrescarResumenApartar();
    }
}

document.addEventListener('DOMContentLoaded', iniciarApartarKubo);