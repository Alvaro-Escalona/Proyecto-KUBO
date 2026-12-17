/* exported iniciarCrearKubo */

function presupuestosKubosCrear(disponibleMes, margen) {
    const comida = Math.round(disponibleMes * 0.60 * 100) / 100;
    const ocioPorcentaje = margen < 0.2 ? 0.15 : 0.25;
    const transportePorcentaje = margen < 0.2 ? 0.25 : 0.15;
    const ocio = Math.round(disponibleMes * ocioPorcentaje * 100) / 100;
    const transporte = Math.round(disponibleMes * transportePorcentaje * 100) / 100;
    return { comida, ocio, transporte };
}

function datosUsuarioCrear(sesion) {
    const ingresos = Number(sesion && sesion.ingresos) || 0;
    const gastosFijos = Number(sesion && sesion.gastosFijos) || 0;
    const objetivoAhorro = Number(sesion && sesion.objetivoAhorro) || 0;
    const libre = ingresos - gastosFijos - objetivoAhorro;
    const margen = ingresos > 0 ? libre / ingresos : 0;
    return { ingresos, gastosFijos, objetivoAhorro, libre, margen };
}

function disponibleMesUsuario(sesion) {
    const datos = datosUsuarioCrear(sesion);
    const libre = datos.libre;
    const margen = datos.margen;

    let porcentajeColchon = 0;
    if (libre > 0) {
        if (margen >= 0.4) porcentajeColchon = 0.10;
        else if (margen >= 0.2) porcentajeColchon = 0.06;
        else if (margen >= 0.1) porcentajeColchon = 0.04;
        else porcentajeColchon = 0.02;
    }
    const colchon = Math.round(libre * porcentajeColchon * 100) / 100;
    return Math.round((libre - colchon) * 100) / 100;
}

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

// la tarjeta de resumen solo enseña lo que el usuario ya ha elegido o escrito
let categoriaCrearManual = false;
let iconoCrearManual = false;

// tarjeta RESUMEN: icono y nombre en directo según lo que se rellena
function actualizarResumenCrear() {
    const nombreRes = document.getElementById('resumen-crear-nombre');
    const iconoRes = document.getElementById('resumen-crear-icono');
    if (!nombreRes || !iconoRes || typeof crearIconoKubo !== 'function') {
        return;
    }
    const nombreEl = document.getElementById('nombre-kubo');
    const categoria = document.querySelector('#vista-crear-kubo input[name="categoria"]:checked')
        || document.querySelector('.formulario-crear input[name="categoria"]:checked');
    const texto = nombreEl && nombreEl.value.trim()
        ? nombreEl.value.trim()
        : (categoriaCrearManual && categoria
            ? categoria.value.charAt(0).toUpperCase() + categoria.value.slice(1)
            : '');
    nombreRes.textContent = texto;

    const iconoEl = document.querySelector('#vista-crear-kubo input[name="icono"]:checked')
        || document.querySelector('.formulario-crear input[name="icono"]:checked');
    iconoRes.textContent = '';
    if (iconoCrearManual && iconoEl) {
        iconoRes.appendChild(crearIconoKubo({ icono: iconoEl.value }));
    }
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
    const botonGuardar = document.getElementById('guardar-kubo')
        || formulario.querySelector('button[type="submit"]');

    // Enter en un campo pasa al siguiente, no envía el formulario
    formulario.addEventListener('keydown', evento => {
        if (evento.key !== 'Enter' || evento.target.tagName !== 'INPUT') {
            return;
        }
        evento.preventDefault();
        const destino = evento.target.id === 'nombre-kubo'
            ? document.getElementById('tope')
            : document.getElementById('periodo-boton');
        if (destino) {
            destino.focus();
        }
    });

    // la tarjeta de resumen sigue el nombre, la categoría y el icono elegidos
    actualizarResumenCrear();
    // en el tope solo se pueden escribir números (y coma o punto decimal)
    tope.addEventListener('input', () => {
        tope.value = tope.value.replace(/[^0-9.,]/g, '');
    });
    nombre.addEventListener('input', actualizarResumenCrear);
    // clicar el icono ya marcado también cuenta como elección (no hay «change» nuevo)
    formulario.addEventListener('click', evento => {
        const etiqueta = evento.target.closest('label');
        if (etiqueta && etiqueta.querySelector('input[name="icono"]')) {
            iconoCrearManual = true;
            actualizarResumenCrear();
        }
    });
    formulario.addEventListener('change', evento => {
        if (evento.target.name === 'categoria') {
            categoriaCrearManual = true;
        }
        if (evento.target.name === 'icono') {
            iconoCrearManual = true;
        }
        actualizarResumenCrear();
    });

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

        const errorCrear = document.getElementById('error-crear-kubo'); // esta linea es nueva
        if (errorCrear) { // esta linea es nueva
            errorCrear.textContent = ''; // esta linea es nueva
        } // esta linea es nueva

        const categoria = document.querySelector('input[name="categoria"]:checked');
        const nombreKubo = nombre.value.trim() !== ''
            ? nombre.value.trim()
            : (categoria ? categoria.value.charAt(0).toUpperCase() + categoria.value.slice(1) : 'Kubo');

        if (nombreKubo.length > 20) { // esta linea es nueva: la tarjeta de portada no admite nombres largos
            if (errorCrear) { // esta linea es nueva
                errorCrear.textContent = 'El nombre del kubo no puede pasar de 20 caracteres.'; // esta linea es nueva
            } // esta linea es nueva
            return; // esta linea es nueva
        } // esta linea es nueva

        const importe = leerImporteCrear(tope.value);
        if (importe === null || importe <= 0) {
            if (errorCrear) { // esta linea es nueva
                errorCrear.textContent = 'Escribe un tope válido.'; // esta linea es nueva
            } // esta linea es nueva
            console.error('Escribe un tope válido.');
            return;
        }

        const presupuesto = periodo === 'semana' ? Math.round(importe * 4 * 100) / 100 : importe;
        const icono = formulario.querySelector('input[name="icono"]:checked');

        if (!icono) { // esta linea es nueva: el icono es obligatorio, nada de «+» por defecto
            if (errorCrear) { // esta linea es nueva
                errorCrear.textContent = 'Elige un icono para el kubo.'; // esta linea es nueva
            } // esta linea es nueva
            return; // esta linea es nueva
        } // esta linea es nueva

    function actualizarBotonCrear() {
        const categoria = document.querySelector('input[name="categoria"]:checked');
        const nombreKubo = nombre.value.trim();
        const texto = nombreKubo !== '' ? nombreKubo : (categoria ? categoria.value : 'Mascotas');
        const capitalizado = texto.charAt(0).toUpperCase() + texto.slice(1);
        botonGuardar.textContent = `Crear Kubo · ${capitalizado}`;
    }

    document.querySelectorAll('input[name="categoria"]').forEach(radio => {
        radio.addEventListener('change', actualizarBotonCrear);
    });
    nombre.addEventListener('input', actualizarBotonCrear);
    actualizarBotonCrear();

        botonGuardar.disabled = true;
        try {
            const sesion = leerSesion();
            const disponibleMes = disponibleMesUsuario(sesion);

            const existentes = await obtenerTodos('kubos');
            const datos = datosUsuarioCrear(sesion);
            const presupuestosBase = presupuestosKubosCrear(disponibleMes, datos.margen);

            // asegurar que los kubos base tienen su presupuesto real
            await Promise.all(existentes.map(kubo => {
                if (['comida', 'ocio', 'transporte'].includes(kubo.id) && (!kubo.presupuesto || Number(kubo.presupuesto) === 0)) {
                    const nuevo = presupuestosBase[kubo.id];
                    return actualizar('kubos', kubo.id, { ...kubo, presupuesto: nuevo });
                }
                return Promise.resolve();
            }));

            const existentesActualizados = await obtenerTodos('kubos');
            const totalActual = existentesActualizados.reduce((total, kubo) => total + (Number(kubo.presupuesto) || 0), 0);

            if (disponibleMes > 0 && presupuesto > disponibleMes) {
                if (errorCrear) { // esta linea es nueva
                    errorCrear.textContent = 'El tope no puede superar el disponible del mes.'; // esta linea es nueva
                } // esta linea es nueva
                console.error('El tope no puede superar el disponible del mes.');
                return;
            }

            // restar el nuevo tope en proporción a los existentes
            // en secuencial: json-server se cae si se escriben los kubos en paralelo (esta linea es nueva)
            if (disponibleMes > 0 && totalActual > 0) { // esta linea es nueva
                const factor = (disponibleMes - presupuesto) / totalActual; // esta linea es nueva
                for (const kubo of existentesActualizados) { // esta linea es nueva
                    const nuevo = Math.round((Number(kubo.presupuesto) || 0) * factor * 100) / 100; // esta linea es nueva
                    await actualizar('kubos', kubo.id, { ...kubo, presupuesto: nuevo }); // esta linea es nueva
                } // esta linea es nueva
            } // esta linea es nueva

            await crear('kubos', {
                id: slugKubo(nombreKubo),
                nombre: nombreKubo,
                icono: icono ? icono.value : 'plus',
                presupuesto
            });
            // en la SPA se vuelve a la vista de kubos sin recargar (esta linea es nueva)
            if (document.querySelector('#vista-crear-kubo')) { // esta linea es nueva
                window.location.hash = '#/kubos'; // esta linea es nueva
            } else { // esta linea es nueva
                window.location.assign('kubos.html');
            } // esta linea es nueva
        } catch (error) {
            console.error(`No se pudo crear el Kubo: ${error.message}`);
        } finally {
            botonGuardar.disabled = false;
        }
    });
}

document.addEventListener('DOMContentLoaded', iniciarCrearKubo);