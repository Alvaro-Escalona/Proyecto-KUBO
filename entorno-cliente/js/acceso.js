/* exported iniciarAcceso */

// campos del formulario de acceso (sin contraseña)
const CAMPOS_ACCESO = ['usuario', 'email'];

// devuelve el campo del formulario por su id
function campoAcceso(id) {
    return document.querySelector(`#${id}`);
}

// devuelve la caja de error asociada a un campo
function cajaErrorAcceso(id) {
    return document.querySelector(`#error-${id}`);
}

// pintar el error de un campo
function marcarErrorAcceso(campo, mensaje) {
    campo.setAttribute('aria-invalid', 'true');
    cajaErrorAcceso(campo.id).textContent = mensaje;
}

// quitar el error de un campo
function quitarErrorAcceso(campo) {
    campo.removeAttribute('aria-invalid');
    cajaErrorAcceso(campo.id).textContent = '';
}

// mensaje de error de un campo, o null si está bien.
// El nombre de usuario es opcional: una cuenta recién creada todavía no lo tiene
// y su dueño entra con el correo para elegirlo en la bienvenida.
function motivoErrorAcceso(campo) {
    if (campo.id === 'usuario') {
        if (campo.value.trim() === '') {
            return null;
        }
        return validarUsuario(campo.value, campo.minLength, campo.maxLength);
    }
    if (campo.id === 'email') {
        return validarEmail(campo.value);
    }
    return null;
}

// valida todos los campos y devuelve el primero con error
function validarFormularioAcceso() {
    let primero = null;

    CAMPOS_ACCESO.forEach(id => {
        const campo = campoAcceso(id);
        const mensaje = motivoErrorAcceso(campo);

        if (mensaje) {
            marcarErrorAcceso(campo, mensaje);
            if (primero === null) {
                primero = campo;
            }
        } else {
            quitarErrorAcceso(campo);
        }
    });

    return primero;
}

// mensaje de estado debajo del formulario
function anunciarAcceso(mensaje) {
    const aviso = document.querySelector('#estado-acceso');
    aviso.textContent = mensaje;
    aviso.hidden = false;
}

// comprobar el acceso contra el servidor y abrir sesión
async function enviarAcceso(evento) {
    evento.preventDefault();

    const primeroConError = validarFormularioAcceso();
    if (primeroConError) {
        primeroConError.focus();
        return;
    }

    const usuario = campoAcceso('usuario').value.trim();
    const email = campoAcceso('email').value.trim().toLowerCase();

    anunciarAcceso('Comprobando…');

    try {
        // el servidor filtra por las dos cosas a la vez cuando hay usuario;
        // si no lo hay, se busca solo por correo (cuenta sin terminar)
        const filtros = usuario === '' ? { email } : { usuario, email };
        const encontrados = await obtenerTodos('usuarios', filtros);

        if (encontrados.length === 0) {
            anunciarAcceso(usuario === ''
                ? 'No hay ninguna cuenta con ese correo. Si ya elegiste nombre de usuario, escríbelo también.'
                : 'No hay ninguna cuenta con ese usuario y ese correo.');
            return;
        }

        const cuenta = encontrados[0];

        // si la cuenta ya tiene nombre de usuario, hay que escribirla para entrar
        if (usuario === '' && cuenta.usuario) {
            anunciarAcceso(`Esa cuenta ya tiene nombre de usuario: escribe @${cuenta.usuario}.`);
            return;
        }

        guardarSesion(cuenta);
        actualizarCabecera();

        // si le falta algún paso de la bienvenida, se va directo a ese paso
        // y se le sigue saludando como cuenta nueva al terminarla
        const pendiente = pasoOnboardingPendiente(cuenta);
        if (pendiente) {
            sessionStorage.setItem(CLAVE_CUENTA_NUEVA, '1');
            window.location.replace(pendiente);
            return;
        }

        // con la cuenta completa y la bienvenida terminada, es un usuario que vuelve
        sessionStorage.removeItem(CLAVE_CUENTA_NUEVA);
        window.location.replace('bienvenida.html#/carga');
    } catch (error) {
        anunciarAcceso(`No se pudo comprobar el acceso: ${error.message}`);
    }
}

// comprobar un campo al salir de él y corregir el error al escribir
function vigilarCampoAcceso(campo) {
    campo.addEventListener('blur', () => {
        const mensaje = motivoErrorAcceso(campo);
        if (mensaje) {
            marcarErrorAcceso(campo, mensaje);
        } else {
            quitarErrorAcceso(campo);
        }
    });

    campo.addEventListener('input', () => {
        if (campo.getAttribute('aria-invalid') === 'true' && !motivoErrorAcceso(campo)) {
            quitarErrorAcceso(campo);
        }
    });
}

// arranque de la página
function iniciarAcceso() {
    CAMPOS_ACCESO.forEach(id => vigilarCampoAcceso(campoAcceso(id)));
    document.querySelector('#form-acceso').addEventListener('submit', enviarAcceso);
}

document.addEventListener('DOMContentLoaded', iniciarAcceso);
