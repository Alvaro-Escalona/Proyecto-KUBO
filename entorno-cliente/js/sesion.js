/* exported leerSesion, haySesion, guardarSesion, cerrarSesion, actualizarCabecera */

// clave donde guardamos la sesión (dura mientras está abierta la pestaña)
const CLAVE_SESION = 'kubo:sesion';

// la sesión guardada como objeto, o null si no hay nadie logueado
function leerSesion() {
    const guardado = sessionStorage.getItem(CLAVE_SESION);
    if (!guardado) {
        return null;
    }
    try {
        return JSON.parse(guardado);
    } catch {
        return null;
    }
}

// ¿hay alguien con sesión iniciada?
function haySesion() {
    return leerSesion() !== null;
}

// guardar la sesión de una cuenta
function guardarSesion(usuario) {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
}

// borrar la sesión
function cerrarSesion() {
    sessionStorage.removeItem(CLAVE_SESION);
}

// pintar la cabecera según si hay sesión (sin recargar la página):
// sin sesión no se ve nada; con sesión, el nombre y «Salir»
function actualizarCabecera() {
    const caja = document.querySelector('#cabecera-sesion');
    if (!caja) {
        return;
    }

    caja.textContent = '';
    const sesion = leerSesion();

    if (sesion === null) {
        return;
    }

    const nombre = document.createElement('span');
    nombre.className = 'cabecera__usuario';
    nombre.textContent = sesion.nombre;

    const salir = document.createElement('button');
    salir.className = 'cabecera__salir';
    salir.type = 'button';
    salir.textContent = 'Salir';
    salir.addEventListener('click', () => {
        cerrarSesion();
        actualizarCabecera();

        // si la página tiene su caja de avisos, se cuenta lo que pasó
        const aviso = document.querySelector('#estado-acceso');
        if (aviso) {
            aviso.textContent = 'Has cerrado la sesión.';
            aviso.hidden = false;
        }
    });

    caja.appendChild(nombre);
    caja.appendChild(salir);
}

document.addEventListener('DOMContentLoaded', actualizarCabecera);
