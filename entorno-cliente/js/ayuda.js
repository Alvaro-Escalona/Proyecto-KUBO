/* exported montarAyuda, cargarAyuda, abrirAyuda, cerrarAyuda */

// quién tenía el foco antes de abrir la ayuda, para devolvérselo al cerrar
let focoPrevioAyuda = null;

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
    focoPrevioAyuda = document.activeElement;
    modal.hidden = false;
    modal.querySelector('.modal__cerrar').focus();
}

// ¿se ve de verdad el elemento? (con `display:none` o `visibility:hidden` no vale,
// y tampoco vale si está dentro del menú lateral ya cerrado)
function seVeElemento(elemento) {
    if (!elemento || !document.contains(elemento)) {
        return false;
    }
    if (elemento.offsetParent === null || getComputedStyle(elemento).visibility !== 'visible') {
        return false;
    }
    const menu = elemento.closest('#sidebar');
    return !menu || !menu.hidden;
}

// cerrar el modal de ayuda
function cerrarAyuda() {
    const modal = document.querySelector('#modal-ayuda');
    if (!modal || modal.hidden) {
        return;
    }
    modal.hidden = true;

    // devolver el foco a donde estaba; si ese elemento quedó oculto
    // (por ejemplo el botón de la sidebar, que se cierra con la ayuda),
    // se enfoca el avatar de la cabecera
    if (seVeElemento(focoPrevioAyuda)) {
        focoPrevioAyuda.focus();
        return;
    }
    const avatar = document.querySelector('#abrir-sidebar, .perfil'); // esta linea es nueva
    if (avatar) {
        avatar.focus();
    }
}

// Escape cierra la ayuda si está abierta
document.addEventListener('keydown', evento => {
    if (evento.key !== 'Escape') {
        return;
    }
    const modal = document.querySelector('#modal-ayuda');
    if (modal && !modal.hidden) {
        cerrarAyuda();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    montarAyuda();
    cargarAyuda();
});
