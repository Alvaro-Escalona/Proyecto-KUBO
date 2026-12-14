/* exported iniciarApartarKubo */

function leerImporteApartar(texto) {
    const limpio = String(texto).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

function iniciarApartarKubo() {
    if (typeof haySesion === 'function' && !haySesion()) {
        window.location.replace('acceso.html');
        return;
    }

    const botonConfirmar = document.querySelector('#confirmar-fecha');
    const nombre = document.querySelector('#para-que');
    const importe = document.querySelector('#necesitas');

    if (botonConfirmar) {
        botonConfirmar.disabled = false;
        botonConfirmar.addEventListener('click', async (evento) => {
            evento.preventDefault();

            const concepto = nombre ? nombre.value.trim() : '';
            if (concepto === '') {
                window.alert('Escribe para qué es el apartado.');
                return;
            }

            const cantidad = leerImporteApartar(importe ? importe.value : '');
            if (cantidad === null || cantidad <= 0) {
                window.alert('Escribe un importe válido.');
                return;
            }

            botonConfirmar.disabled = true;
            try {
                await crear('kubosConFecha', {
                    nombre: concepto,
                    importe: cantidad,
                    dia: new Date().getDate(),
                    icono: 'plus'
                });
                window.location.assign('kubos.html');
            } catch (error) {
                window.alert(`No se pudo apartar el dinero: ${error.message}`);
                botonConfirmar.disabled = false;
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', iniciarApartarKubo);