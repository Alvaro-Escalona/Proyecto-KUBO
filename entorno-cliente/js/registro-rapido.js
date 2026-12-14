/* exported iniciarRegistroRapido */
/* global valorImporte, pintarImporte */

function leerImporteRapido(texto) {
    const limpio = String(texto).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

function fechaHoyISO() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function iniciarRegistroRapido() {
    if (typeof haySesion === 'function' && !haySesion()) {
        return;
    }

    const botonGuardar = document.querySelector('.button--registro-rapido');
    if (!botonGuardar) {
        return;
    }

    // convertir el enlace en botón de guardado
    botonGuardar.removeAttribute('href');
    botonGuardar.setAttribute('role', 'button');
    botonGuardar.style.cursor = 'pointer';

    let kuboSeleccionado = 'comida';

    function actualizarKuboSeleccionado() {
        const tarjetas = document.querySelectorAll('.registro-rapido__kubo');
        tarjetas.forEach(tarjeta => {
            const nombre = tarjeta.querySelector('.registro-rapido__nombre')?.textContent?.trim().toLowerCase() || '';
            const esSeleccionado = tarjeta.classList.contains('registro-rapido__kubo--seleccionado');
            if (esSeleccionado) {
                kuboSeleccionado = nombre.includes('ocio') ? 'ocio'
                    : nombre.includes('transporte') ? 'transporte'
                    : 'comida';
            }
        });
        botonGuardar.textContent = `Guardar gasto en ${kuboSeleccionado.charAt(0).toUpperCase() + kuboSeleccionado.slice(1)}`;
    }

    actualizarKuboSeleccionado();

    // escritura con el teclado del ordenador también en el panel de la portada
    document.addEventListener('keydown', (evento) => {
        const panel = document.querySelector('#panel-teclado');
        if (!panel || panel.hidden) {
            return;
        }
        const activo = document.activeElement;
        if (activo && (activo.tagName === 'INPUT' || activo.tagName === 'TEXTAREA')) {
            return;
        }

        const tecla = evento.key;
        if (/^\d$/.test(tecla)) {
            if (typeof valorImporte === 'undefined') {
                return;
            }
            if (valorImporte === '0') {
                valorImporte = tecla;
            } else {
                const decimales = valorImporte.split(',')[1];
                if (decimales !== undefined && decimales.length >= 2) {
                    return;
                }
                valorImporte += tecla;
            }
            evento.preventDefault();
            if (typeof pintarImporte === 'function') {
                pintarImporte();
            }
        } else if (tecla === ',' || tecla === '.') {
            if (typeof valorImporte === 'undefined') {
                return;
            }
            if (valorImporte.indexOf(',') === -1) {
                valorImporte += ',';
            }
            evento.preventDefault();
            if (typeof pintarImporte === 'function') {
                pintarImporte();
            }
        } else if (tecla === 'Backspace') {
            if (typeof valorImporte === 'undefined') {
                return;
            }
            valorImporte = valorImporte.slice(0, -1) || '0';
            evento.preventDefault();
            if (typeof pintarImporte === 'function') {
                pintarImporte();
            }
        } else if (tecla === 'Enter') {
            evento.preventDefault();
            const boton = document.querySelector('.button--registro-rapido');
            if (boton) {
                boton.click();
            }
        }
    });

    document.querySelectorAll('.registro-rapido__kubo').forEach(tarjeta => {
        tarjeta.addEventListener('click', () => {
            document.querySelectorAll('.registro-rapido__kubo').forEach(t => t.classList.remove('registro-rapido__kubo--seleccionado'));
            tarjeta.classList.add('registro-rapido__kubo--seleccionado');
            actualizarKuboSeleccionado();
        });
    });

    botonGuardar.addEventListener('click', async (evento) => {
        evento.preventDefault();

        const importe = leerImporteRapido(typeof valorImporte !== 'undefined' ? valorImporte : '0');
        if (importe === null || importe <= 0) {
            window.alert('Escribe un importe válido antes de guardar.');
            return;
        }

        botonGuardar.disabled = true;
        try {
            const concepto = window.prompt('Concepto (opcional)', '') || 'Gasto rápido';
            await crear('gastos', {
                kuboId: kuboSeleccionado,
                concepto,
                importe,
                fecha: fechaHoyISO()
            });

            if (typeof valorImporte !== 'undefined') {
                valorImporte = '0';
            }
            if (typeof pintarImporte === 'function') {
                pintarImporte();
            }
            if (typeof pintarPortada === 'function') {
                pintarPortada();
            }
        } catch (error) {
            window.alert(`No se pudo guardar el gasto: ${error.message}`);
        } finally {
            botonGuardar.disabled = false;
        }
    });
}

document.addEventListener('DOMContentLoaded', iniciarRegistroRapido);