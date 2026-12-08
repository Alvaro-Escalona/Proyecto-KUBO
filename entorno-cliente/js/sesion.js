/* exported leerSesion, haySesion, guardarSesion, cerrarSesion */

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
