/* exported iniciarCrearKubo */

function slugKubo(texto) {
    return String(texto).trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `kubo-${Date.now()}`;
}

function leerImporteCrear(texto) {
    const limpio = String(texto).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

function iniciarCrearKubo() {
    if (typeof haySesion === 'function' && !haySesion()) {
        window.location.replace('acceso.html');
        return;
    }

    const formulario = document.querySelector('.formulario-crear');
    const nombre = document.querySelector('#nombre-kubo');
    const tope = document.querySelector('#tope');
    const periodoBoton = document.querySelector('#periodo-boton');
    const periodoTexto = document.querySelector('#periodo-texto');
    const botonGuardar = formulario.querySelector('button[type="submit"]');

    let periodo = 'mes';

    // desplegable de periodo
    if (periodoBoton) {
        periodoBoton.addEventListener('click', () => {
            const lista = document.querySelector('#periodo-lista');
            if (lista) {
                lista.hidden = !lista.hidden;
                periodoBoton.setAttribute('aria-expanded', String(!lista.hidden));
            }
        });
    }
    document.querySelectorAll('[data-periodo]').forEach(opcion => {
        opcion.addEventListener('click', () => {
            periodo = opcion.dataset.periodo;
            if (periodoTexto) {
                periodoTexto.textContent = periodo === 'mes' ? 'AL MES' : 'A LA SEMANA';
            }
            const lista = document.querySelector('#periodo-lista');
            if (lista) {
                lista.hidden = true;
            }
            if (periodoBoton) {
                periodoBoton.setAttribute('aria-expanded', 'false');
            }
        });
    });

    formulario.addEventListener('submit', async (evento) => {
        evento.preventDefault();

        const nombreKubo = nombre.value.trim();
        if (nombreKubo === '') {
            window.alert('Escribe un nombre para el Kubo.');
            return;
        }

        const importe = leerImporteCrear(tope.value);
        if (importe === null || importe <= 0) {
            window.alert('Escribe un tope válido.');
            return;
        }

        const presupuesto = periodo === 'semana' ? Math.round(importe * 4 * 100) / 100 : importe;
        const icono = document.querySelector('input[name="icono"]:checked');

        botonGuardar.disabled = true;
        try {
            await crear('kubos', {
                id: slugKubo(nombreKubo),
                nombre: nombreKubo,
                icono: icono ? icono.value : 'plus',
                presupuesto
            });
            window.location.assign('kubos.html');
        } catch (error) {
            window.alert(`No se pudo crear el Kubo: ${error.message}`);
        } finally {
            botonGuardar.disabled = false;
        }
    });
}

document.addEventListener('DOMContentLoaded', iniciarCrearKubo);