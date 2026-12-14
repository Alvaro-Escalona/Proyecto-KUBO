/* exported CLAVE_RUTA_PENDIENTE, CLAVE_CUENTA_NUEVA, leerSesion, haySesion, guardarSesion, cerrarSesion, actualizarCabecera, tieneImporte, pasoOnboardingPendiente */

// clave donde guardamos la sesión (dura mientras está abierta la pestaña)
const CLAVE_SESION = 'kubo:sesion';

// ruta de la SPA a la que volver después de iniciar sesión
const CLAVE_RUTA_PENDIENTE = 'kubo:ruta-pendiente';

// marca para saludar como cuenta nueva mientras la bienvenida siga pendiente
const CLAVE_CUENTA_NUEVA = 'kubo:cuenta-nueva';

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

// ¿el valor es un importe ya respondido? (el 0 también vale)
function tieneImporte(valor) {
    return valor !== undefined && valor !== null && valor !== '' && Number.isFinite(Number(valor));
}

// primer paso de la bienvenida que falta para poder entrar en la app.
// Devuelve la página con su ruta, o null si ya está todo.
function pasoOnboardingPendiente(cuenta) {
    if (!cuenta) {
        return null;
    }
    if (!cuenta.usuario) {
        return 'bienvenida.html#/nombre';
    }
    if (!tieneImporte(cuenta.ingresos)) {
        return 'bienvenida.html#/ingreso';
    }
    if (!tieneImporte(cuenta.gastosFijos)) {
        return 'bienvenida.html#/gastos';
    }
    if (!tieneImporte(cuenta.objetivoAhorro)) {
        return 'bienvenida.html#/ahorro';
    }
    return null;
}

// borrar la sesión. En la SPA, al quedarse sin sesión se vuelve al acceso
function cerrarSesion() {
    sessionStorage.removeItem(CLAVE_SESION);

    if (document.body.classList.contains('spa')) {
        window.location.replace('acceso.html');
    }
}

// pintar la cabecera según si hay sesión (sin recargar la página):
// sin sesión no se ve nada; con sesión, el nombre elegido y «Salir»
function actualizarCabecera() {
    const sesion = leerSesion();

    // el nombre que se ve es el de usuario, elegido en la bienvenida
    const nombreVisible = sesion === null ? '' : (sesion.usuario || sesion.nombre);

    const caja = document.querySelector('#cabecera-sesion');
    if (!caja) {
        return;
    }

    caja.textContent = '';

    if (sesion === null) {
        return;
    }

    const nombre = document.createElement('span');
    nombre.className = 'cabecera__usuario';
    nombre.textContent = nombreVisible;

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

    // la topbar de escritorio enseña la fecha de hoy y el nombre de usuario
    const fechaWeb = document.querySelector('.header__fecha-web');
    if (fechaWeb) {
        const fecha = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(', ', ' ');
        const fechaCapitalizada = fecha.charAt(0).toUpperCase() + fecha.slice(1);
        fechaWeb.textContent = sesion === null
            ? fechaCapitalizada
            : `${fechaCapitalizada} · ${nombreVisible}`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    actualizarCabecera();

    // el enlace «Cerrar sesión» del sidebar fijo de kubo-movil cierra de verdad (esta linea es nueva)
    const cerrarLateral = document.querySelector('#cerrar-sesion-lateral'); // esta linea es nueva
    if (cerrarLateral) { // esta linea es nueva
        cerrarLateral.addEventListener('click', evento => { // esta linea es nueva
            evento.preventDefault(); // esta linea es nueva
            cerrarSesion(); // esta linea es nueva
            actualizarCabecera(); // esta linea es nueva
            if (typeof cerrarSidebar === 'function') { // esta linea es nueva
                cerrarSidebar(); // esta linea es nueva
            } // esta linea es nueva
        }); // esta linea es nueva
    } // esta linea es nueva
});
