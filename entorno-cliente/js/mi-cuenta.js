/* exported iniciarMiCuenta */
/* global validarNombre, validarUsuario, validarEmail, validarFechaNacimiento */

// Mi cuenta: los datos personales se editan en diálogos (el mismo patrón que
// Mi mes). Guardar con el campo vacío no cambia el dato: se queda el anterior.

let guardandoCuenta = false;

function mostrarErrorCuenta(id, mensaje) {
    const elemento = document.getElementById(id);
    if (elemento) {
        elemento.textContent = mensaje || '';
    }
}

function pintarDatosCuenta() {
    const cuenta = leerSesion();
    if (!cuenta) {
        return;
    }

    const fijar = (id, texto) => {
        const elemento = document.getElementById(id);
        if (elemento) {
            elemento.textContent = texto;
        }
    };

    fijar('dato-cuenta-nombre', cuenta.nombre || '—');
    fijar('dato-cuenta-usuario', cuenta.usuario || '—');
    fijar('dato-cuenta-email', cuenta.email || '—');
    fijar('dato-cuenta-nacimiento', cuenta.nacimiento ? formatearFecha(cuenta.nacimiento) : '—');

    const foto = document.getElementById('cuenta-foto-actual');
    if (foto) {
        foto.src = cuenta.foto || 'img/perfil.svg';
    }
    fijar(
        'dato-cuenta-foto-desc',
        cuenta.foto ? 'Esta es tu foto actual' : 'Añade una foto para verte en la cabecera'
    );

    const notificaciones = document.getElementById('cuenta-notificaciones');
    if (notificaciones) {
        notificaciones.checked = cuenta.notificaciones === true;
    }
}

// guardar cambios en la cuenta, refrescar la sesión y repintar cabecera y página
async function guardarDatosCuenta(cambios) {
    const cuenta = leerSesion();
    if (!cuenta || cuenta.id === undefined) {
        throw new Error('No hay una cuenta abierta.');
    }
    const actualizada = await parchear('usuarios', cuenta.id, cambios);
    guardarSesion({ ...cuenta, ...actualizada });
    pintarDatosCuenta();
    actualizarCabecera();
    return { ...cuenta, ...actualizada };
}

function abrirDialogoCuenta(boton) {
    if (!boton) {
        return;
    }
    const dialogo = document.getElementById(boton.dataset.dialog);
    if (!dialogo) {
        return;
    }
    const cuenta = leerSesion() || {};

    if (boton.dataset.dialog === 'dialogo-cuenta-nombre') {
        document.getElementById('cuenta-nombre').value = cuenta.nombre || '';
        mostrarErrorCuenta('error-cuenta-nombre', '');
    } else if (boton.dataset.dialog === 'dialogo-cuenta-usuario') {
        document.getElementById('cuenta-usuario').value = cuenta.usuario || '';
        mostrarErrorCuenta('error-cuenta-usuario', '');
    } else if (boton.dataset.dialog === 'dialogo-cuenta-email') {
        document.getElementById('cuenta-email').value = cuenta.email || '';
        mostrarErrorCuenta('error-cuenta-email', '');
    } else if (boton.dataset.dialog === 'dialogo-cuenta-nacimiento') {
        document.getElementById('cuenta-nacimiento').value = cuenta.nacimiento || '';
        mostrarErrorCuenta('error-cuenta-nacimiento', '');
    } else if (boton.dataset.dialog === 'dialogo-cuenta-foto') {
        const archivo = document.getElementById('cuenta-foto-archivo');
        archivo.value = '';
        const previa = document.getElementById('cuenta-foto-preview');
        previa.src = cuenta.foto || 'img/perfil.svg';
        mostrarErrorCuenta('error-cuenta-foto', '');
    }

    if (!dialogo.open) {
        dialogo.showModal();
    }
}

async function guardarCampoCuenta(campoId, errorId, propiedad, dialogoId, validar) {
    const campo = document.getElementById(campoId);
    const dialogo = document.getElementById(dialogoId);
    const texto = campo.value.trim();
    if (texto === '') {
        dialogo.close();
        return;
    }
    const motivo = validar(texto);
    if (motivo) {
        mostrarErrorCuenta(errorId, motivo);
        campo.focus();
        return;
    }
    if (propiedad === 'usuario') {
        const cuenta = leerSesion() || {};
        const usuarios = await obtenerTodos('usuarios');
        const cogido = usuarios.some(otra => String(otra.id) !== String(cuenta.id)
            && String(otra.usuario || '').trim().toLowerCase() === texto.toLowerCase());
        if (cogido) {
            mostrarErrorCuenta(errorId, 'Ese nombre de usuario ya está cogido.');
            campo.focus();
            return;
        }
    }
    if (guardandoCuenta) {
        return;
    }
    guardandoCuenta = true;
    try {
        await guardarDatosCuenta({ [propiedad]: texto });
        dialogo.close();
    } catch (error) {
        mostrarErrorCuenta(errorId, `No se pudo guardar: ${error.message}`);
    } finally {
        guardandoCuenta = false;
    }
}

async function guardarFotoCuenta() {
    const archivo = document.getElementById('cuenta-foto-archivo');
    const dialogo = document.getElementById('dialogo-cuenta-foto');
    const fichero = archivo.files && archivo.files[0];
    if (!fichero) {
        dialogo.close();
        return;
    }
    if (fichero.size > 500000) {
        mostrarErrorCuenta('error-cuenta-foto', 'La foto supera los 500 KB. Elige una imagen más ligera.');
        return;
    }
    if (guardandoCuenta) {
        return;
    }
    guardandoCuenta = true;
    try {
        const foto = await new Promise((resolve, reject) => {
            const lector = new FileReader();
            lector.onload = () => resolve(lector.result);
            lector.onerror = () => reject(new Error('No se pudo leer la imagen.'));
            lector.readAsDataURL(fichero);
        });
        await guardarDatosCuenta({ foto: foto });
        dialogo.close();
    } catch (error) {
        mostrarErrorCuenta('error-cuenta-foto', `No se pudo guardar: ${error.message}`);
    } finally {
        guardandoCuenta = false;
    }
}

function iniciarMiCuenta() {
    const vista = document.querySelector('#vista-mi-cuenta');
    if (!vista) {
        return;
    }
    const pagina = document.querySelector('#main');
    if (pagina) {
        pagina.classList.add('pagina--mi-mes');
    }
    pintarDatosCuenta();

    if (window.miCuentaIniciada) {
        return;
    }
    window.miCuentaIniciada = true;

    vista.querySelectorAll('[data-dialog]').forEach(boton => {
        boton.addEventListener('click', () => abrirDialogoCuenta(boton));
    });

    document.querySelectorAll('[data-cerrar-dialogo-cuenta]').forEach(boton => {
        boton.addEventListener('click', () => {
            const dialogo = boton.closest('dialog');
            if (dialogo) {
                dialogo.close();
            }
        });
    });

    document.querySelectorAll('dialog.dialogo[id^="dialogo-cuenta-"]').forEach(dialogo => {
        dialogo.addEventListener('click', evento => {
            const rect = dialogo.getBoundingClientRect();
            const dentro = evento.clientX >= rect.left && evento.clientX <= rect.right
                && evento.clientY >= rect.top && evento.clientY <= rect.bottom;
            if (!dentro) {
                dialogo.close();
            }
        });
    });

    document.getElementById('guardar-cuenta-nombre').addEventListener('click', () =>
        guardarCampoCuenta('cuenta-nombre', 'error-cuenta-nombre', 'nombre', 'dialogo-cuenta-nombre',
            valor => validarNombre(valor, 2, 40)));
    document.getElementById('guardar-cuenta-usuario').addEventListener('click', () =>
        guardarCampoCuenta('cuenta-usuario', 'error-cuenta-usuario', 'usuario', 'dialogo-cuenta-usuario',
            valor => validarUsuario(valor, 3, 20)));
    document.getElementById('guardar-cuenta-email').addEventListener('click', () =>
        guardarCampoCuenta('cuenta-email', 'error-cuenta-email', 'email', 'dialogo-cuenta-email',
            valor => validarEmail(valor)));
    document.getElementById('guardar-cuenta-nacimiento').addEventListener('click', () =>
        guardarCampoCuenta('cuenta-nacimiento', 'error-cuenta-nacimiento', 'nacimiento', 'dialogo-cuenta-nacimiento',
            valor => validarFechaNacimiento(valor, 18)));
    document.getElementById('guardar-cuenta-foto').addEventListener('click', () => guardarFotoCuenta());

    document.getElementById('cuenta-foto-archivo').addEventListener('change', evento => {
        const fichero = evento.target.files && evento.target.files[0];
        if (!fichero) {
            return;
        }
        const lector = new FileReader();
        lector.onload = () => {
            document.getElementById('cuenta-foto-preview').src = lector.result;
        };
        lector.readAsDataURL(fichero);
    });

    document.getElementById('guardar-notificaciones-cuenta').addEventListener('click', async () => {
        if (guardandoCuenta) {
            return;
        }
        guardandoCuenta = true;
        try {
            await guardarDatosCuenta({
                notificaciones: document.getElementById('cuenta-notificaciones').checked
            });
        } catch (error) {
            console.error('No se pudieron guardar las notificaciones:', error);
        } finally {
            guardandoCuenta = false;
        }
    });

    document.getElementById('cerrar-sesion-cuenta').addEventListener('click', () => {
        cerrarSesion();
        actualizarCabecera();
    });
}
