/* exported montarAyuda, cargarAyuda, abrirAyuda, cerrarAyuda */

// crear el modal de ayuda una sola vez (sirve para todas las páginas)
function montarAyuda() {
    if (document.querySelector('#modal-ayuda')) {
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'modal-ayuda';
    modal.hidden = true;
    modal.innerHTML = [
        '  <div class="modal__fondo" data-cerrar-ayuda></div>',
        '  <div class="modal__caja" role="dialog" aria-modal="true" aria-labelledby="ayuda-titulo">',
        '    <div class="modal__cabecera">',
        '      <h2 class="modal__titulo" id="ayuda-titulo">Ayuda</h2>',
        '      <button class="modal__cerrar" type="button" data-cerrar-ayuda aria-label="Cerrar la ayuda">&times;</button>',
        '    </div>',
        '    <pre id="ayuda-texto" class="ayuda__texto">Cargando la ayuda…</pre>',
        '  </div>'
    ].join('\n');

    document.body.appendChild(modal);

    modal.querySelectorAll('[data-cerrar-ayuda]').forEach(elemento => {
        elemento.addEventListener('click', cerrarAyuda);
    });
}

// cargar la guía de ayuda desde un fichero de texto plano
async function cargarAyuda() {
    const destino = document.querySelector('#ayuda-texto');
    if (!destino) {
        return;
    }

    try {
        const respuesta = await fetch('ayuda.txt');
        if (!respuesta.ok) {
            throw new Error(`No se pudo cargar la ayuda (${respuesta.status}).`);
        }
        destino.textContent = await respuesta.text();
    } catch (error) {
        destino.textContent = `No se pudo cargar la ayuda: ${error.message}`;
    }
}

// abrir el modal de ayuda
function abrirAyuda() {
    const modal = document.querySelector('#modal-ayuda');
    if (!modal) {
        return;
    }
    modal.hidden = false;
    modal.querySelector('.modal__cerrar').focus();
}

// cerrar el modal de ayuda
function cerrarAyuda() {
    const modal = document.querySelector('#modal-ayuda');
    if (!modal) {
        return;
    }
    modal.hidden = true;
}

document.addEventListener('DOMContentLoaded', () => {
    montarAyuda();
    cargarAyuda();
});
