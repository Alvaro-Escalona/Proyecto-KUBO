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

// mensaje de error de un campo, o null si está bien
function motivoErrorAcceso(campo) {
    if (campo.id === 'usuario') {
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
        // el servidor filtra por las dos cosas a la vez (usuario Y correo)
        const encontrados = await obtenerTodos('usuarios', { usuario, email });

        if (encontrados.length === 0) {
            anunciarAcceso('No hay ninguna cuenta con ese usuario y ese correo.');
            return;
        }

        guardarSesion(encontrados[0]);
        actualizarCabecera();
        anunciarAcceso(`Hola, ${encontrados[0].nombre}. Sesión iniciada.`);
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
