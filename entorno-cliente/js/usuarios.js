/* exported iniciarUsuarios */

// colección donde viven las cuentas (ahora en la API)
const COLECCION_USUARIOS = 'usuarios';
const EDAD_MINIMA_USUARIO = 18;

// cuenta que se está editando (null cuando el formulario crea una nueva)
let usuarioEnEdicion = null;

// campos del formulario que se validan
const CAMPOS_USUARIO = ['nombre', 'usuario', 'email', 'nacimiento', 'password', 'repetir', 'condiciones'];

// devuelve el campo del formulario por su id
function campoUsuario(id) {
    return document.querySelector(`#${id}`);
}

// devuelve la caja de error asociada a un campo
function cajaErrorUsuario(id) {
    return document.querySelector(`#error-${id}`);
}

// pintar el error de un campo
function marcarErrorUsuario(campo, mensaje) {
    campo.setAttribute('aria-invalid', 'true');
    cajaErrorUsuario(campo.id).textContent = mensaje;
}

// quitar el error de un campo
function quitarErrorUsuario(campo) {
    campo.removeAttribute('aria-invalid');
    cajaErrorUsuario(campo.id).textContent = '';
}

// ¿hay otra cuenta con ese usuario o ese correo? (consulta la API)
async function usuarioRepetido(propiedad, valor, mensaje) {
    const buscado = String(valor).trim().toLowerCase();
    const lista = await obtenerTodos(COLECCION_USUARIOS);

    const repetido = lista.some(usuario => {
        if (usuarioEnEdicion !== null && String(usuario.id) === String(usuarioEnEdicion)) {
            return false;
        }
        return String(usuario[propiedad]).trim().toLowerCase() === buscado;
    });
    return repetido ? mensaje : null;
}

// mensaje de error de un campo, o null si está bien
async function motivoErrorUsuario(campo) {
    const valor = campo.type === 'checkbox' ? campo.checked : campo.value;
    const editando = usuarioEnEdicion !== null;

    if (campo.id === 'nombre') {
        return validarNombre(valor, campo.minLength, campo.maxLength);
    }

    if (campo.id === 'usuario') {
        // al crear no se pide: se elige en la bienvenida (js/bienvenida.js)
        if (!editando) {
            return null;
        }
        const error = validarUsuario(valor, campo.minLength, campo.maxLength);
        if (error) {
            return error;
        }
        return await usuarioRepetido('usuario', valor, 'Ese nombre de usuario ya está cogido.');
    }

    if (campo.id === 'email') {
        const error = validarEmail(valor);
        if (error) {
            return error;
        }
        return await usuarioRepetido('email', valor, 'Ya hay una cuenta con ese correo.');
    }

    if (campo.id === 'nacimiento') {
        return validarFechaNacimiento(valor, EDAD_MINIMA_USUARIO);
    }

    if (campo.id === 'password' || campo.id === 'repetir') {
        const password = campoUsuario('password').value;
        const repetir = campoUsuario('repetir').value;

        // al editar, la contraseña es opcional: se deja vacía para no cambiarla
        if (editando && password === '' && repetir === '') {
            return null;
        }
        if (campo.id === 'password') {
            return validarPassword(password, campo.minLength);
        }
        return validarRepetirPassword(repetir, password);
    }

    if (campo.id === 'condiciones') {
        return validarCondiciones(valor);
    }

    return null;
}

// valida todos los campos y devuelve el primero con error
async function validarFormularioUsuario() {
    let primero = null;

    for (const id of CAMPOS_USUARIO) {
        const campo = campoUsuario(id);
        const mensaje = await motivoErrorUsuario(campo);

        if (mensaje) {
            marcarErrorUsuario(campo, mensaje);
            if (primero === null) {
                primero = campo;
            }
        } else {
            quitarErrorUsuario(campo);
        }
    }

    return primero;
}

// valores del formulario ya limpios y convertidos
function datosFormularioUsuario() {
    const datos = {
        nombre: campoUsuario('nombre').value.trim(),
        email: campoUsuario('email').value.trim().toLowerCase(),
        nacimiento: campoUsuario('nacimiento').value,
        notificaciones: campoUsuario('notificaciones').checked
    };

    // el nombre de usuario no se pide al crear; al editar sí se puede corregir
    if (usuarioEnEdicion !== null) {
        datos.usuario = campoUsuario('usuario').value.trim();
    }

    return datos;
}

// mensaje de estado debajo del formulario
function anunciarUsuario(mensaje) {
    const aviso = document.querySelector('#estado-usuarios');
    aviso.textContent = mensaje;
    aviso.hidden = false;
}

// una tarjeta de la lista de usuarios (misma tarjeta de registro que en kubo-movil)
function crearTarjetaUsuario(usuario) {
    const fila = document.createElement('li');

    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--registro';

    const textos = document.createElement('div');
    textos.className = 'card__registro-textos';

    const titulo = document.createElement('h3');
    titulo.className = 'text text--heading-2';
    titulo.textContent = usuario.nombre;
    textos.appendChild(titulo);

    const texto = document.createElement('p');
    texto.className = 'card__meta';
    texto.textContent = usuario.usuario
        ? `@${usuario.usuario} · ${usuario.email}`
        : `${usuario.email} · Sin nombre de usuario`;
    textos.appendChild(texto);

    const edad = document.createElement('p');
    edad.className = 'card__meta';
    edad.textContent = usuario.nacimiento ? `${calcularEdad(usuario.nacimiento)} años` : '';
    textos.appendChild(edad);
    tarjeta.appendChild(textos);

    const acciones = document.createElement('div');
    acciones.className = 'dwec-acciones';

    const editar = document.createElement('button');
    editar.className = 'button button--filtro';
    editar.type = 'button';
    editar.textContent = 'Editar';
    editar.dataset.accion = 'editar';
    editar.dataset.id = usuario.id;

    const eliminar = document.createElement('button');
    eliminar.className = 'button button--filtro dwec-boton-peligro';
    eliminar.type = 'button';
    eliminar.textContent = 'Borrar';
    eliminar.dataset.accion = 'borrar';
    eliminar.dataset.id = usuario.id;

    acciones.appendChild(editar);
    acciones.appendChild(eliminar);
    tarjeta.appendChild(acciones);

    fila.appendChild(tarjeta);
    return fila;
}

// pintar la lista completa de usuarios (con estados: cargando / vacío / error)
async function pintarUsuarios() {
    const lista = document.querySelector('#lista-usuarios');
    const vacio = document.querySelector('#sin-usuarios');

    lista.textContent = '';
    vacio.hidden = true;
    anunciarUsuario('Cargando cuentas…');

    try {
        const usuarios = await obtenerTodos(COLECCION_USUARIOS);

        usuarios.forEach(usuario => {
            lista.appendChild(crearTarjetaUsuario(usuario));
        });

        vacio.hidden = usuarios.length > 0;
        document.querySelector('#contador-usuarios').textContent =
            usuarios.length === 1 ? '1 cuenta' : `${usuarios.length} cuentas`;
        document.querySelector('#estado-usuarios').hidden = true;
    } catch (error) {
        anunciarUsuario(`No se pudieron cargar las cuentas: ${error.message}`);
    }
}

// dejar el formulario listo para una cuenta nueva
function terminarEdicionUsuario() {
    usuarioEnEdicion = null;
    document.querySelector('#form-usuario').reset();
    document.querySelector('#boton-guardar').textContent = 'Crear cuenta';
    document.querySelector('#boton-cancelar').hidden = true;
    document.querySelector('#modo-formulario').textContent = 'Nueva cuenta';
    document.querySelector('#estado-usuarios').hidden = true;

    // al crear sí se pide contraseña y no se pide nombre de usuario
    document.querySelector('#campo-password').hidden = false;
    document.querySelector('#campo-repetir').hidden = false;
    document.querySelector('#campo-usuario').hidden = true;

    CAMPOS_USUARIO.forEach(id => quitarErrorUsuario(campoUsuario(id)));
}

// cargar una cuenta en el formulario para editarla
async function editarUsuario(id) {
    try {
        const usuario = await obtenerPorId(COLECCION_USUARIOS, id);
        if (!usuario) {
            return;
        }

        usuarioEnEdicion = usuario.id;

        campoUsuario('nombre').value = usuario.nombre;
        campoUsuario('usuario').value = usuario.usuario || '';
        campoUsuario('email').value = usuario.email;
        campoUsuario('nacimiento').value = usuario.nacimiento;
        campoUsuario('password').value = '';
        campoUsuario('repetir').value = '';
        campoUsuario('condiciones').checked = true;
        campoUsuario('notificaciones').checked = Boolean(usuario.notificaciones);

        document.querySelector('#boton-guardar').textContent = 'Guardar cambios';
        document.querySelector('#boton-cancelar').hidden = false;
        document.querySelector('#modo-formulario').textContent = `Editando @${usuario.usuario}`;
        document.querySelector('#estado-usuarios').hidden = true;

        // al editar no se pide contraseña, pero sí se puede corregir el nombre de usuario
        document.querySelector('#campo-password').hidden = true;
        document.querySelector('#campo-repetir').hidden = true;
        document.querySelector('#campo-usuario').hidden = false;

        CAMPOS_USUARIO.forEach(idCampo => quitarErrorUsuario(campoUsuario(idCampo)));

        document.querySelector('#form-usuario').scrollIntoView({ behavior: 'smooth', block: 'start' });
        campoUsuario('nombre').focus({ preventScroll: true });
    } catch (error) {
        anunciarUsuario(`No se pudo cargar la cuenta: ${error.message}`);
    }
}

// borrar una cuenta, preguntando antes
async function borrarUsuario(id) {
    try {
        const usuario = await obtenerPorId(COLECCION_USUARIOS, id);
        if (!usuario) {
            return;
        }

        if (!confirm(`¿Borrar la cuenta de ${usuario.nombre}?`)) {
            return;
        }

        anunciarUsuario('Borrando la cuenta…');
        await borrar(COLECCION_USUARIOS, id);

        if (usuarioEnEdicion !== null && String(usuarioEnEdicion) === String(id)) {
            terminarEdicionUsuario();
        }

        await pintarUsuarios();
        anunciarUsuario('Cuenta borrada.');
    } catch (error) {
        anunciarUsuario(`No se pudo borrar la cuenta: ${error.message}`);
    }
}

// un solo listener para todos los botones de la lista
async function accionListaUsuarios(evento) {
    const boton = evento.target.closest('[data-accion]');
    if (!boton) {
        return;
    }

    // editar y borrar cuentas solo con sesión iniciada
    if (!haySesion()) {
        anunciarUsuario('Inicia sesión para editar o borrar cuentas.');
        return;
    }

    if (boton.dataset.accion === 'editar') {
        await editarUsuario(boton.dataset.id);
    } else if (boton.dataset.accion === 'borrar') {
        await borrarUsuario(boton.dataset.id);
    }
}

// guardar el formulario (crear o actualizar)
async function enviarFormularioUsuario(evento) {
    evento.preventDefault();

    const primeroConError = await validarFormularioUsuario();
    if (primeroConError) {
        primeroConError.focus();
        return;
    }

    const datos = datosFormularioUsuario();

    anunciarUsuario(usuarioEnEdicion === null ? 'Creando la cuenta…' : 'Guardando los cambios…');

    try {
        if (usuarioEnEdicion === null) {
            const nuevo = await crear(COLECCION_USUARIOS, datos);
            terminarEdicionUsuario();

            // sin sesión, la cuenta queda abierta pero la app no se abre hasta
            // terminar la bienvenida (nombre de usuario y datos del mes);
            // la marca sirve para saludar como cuenta nueva hasta terminarla
            if (!haySesion()) {
                guardarSesion(nuevo);
                sessionStorage.setItem(CLAVE_CUENTA_NUEVA, '1');
                window.location.assign('bienvenida.html#/nombre');
                return;
            }

            await pintarUsuarios();
            anunciarUsuario(`Cuenta creada: ${nuevo.nombre}.`);
        } else {
            await actualizar(COLECCION_USUARIOS, usuarioEnEdicion, datos);
            terminarEdicionUsuario();
            await pintarUsuarios();
            anunciarUsuario('Cambios guardados.');
        }
    } catch (error) {
        // si falla, se conservan los datos escritos en el formulario
        anunciarUsuario(`No se pudo guardar: ${error.message}`);
    }
}

// comprobar un campo al salir de él y corregir el error al escribir
function vigilarCampoUsuario(campo) {
    campo.addEventListener('blur', async () => {
        const mensaje = await motivoErrorUsuario(campo);
        if (mensaje) {
            marcarErrorUsuario(campo, mensaje);
        } else {
            quitarErrorUsuario(campo);
        }
    });

    campo.addEventListener('input', async () => {
        if (campo.getAttribute('aria-invalid') === 'true' && !(await motivoErrorUsuario(campo))) {
            quitarErrorUsuario(campo);
        }

        // si cambia la contraseña, "repetir" tiene que volver a coincidir
        if (campo.id === 'password') {
            const repetir = campoUsuario('repetir');
            if (repetir.value !== '') {
                const mensaje = await motivoErrorUsuario(repetir);
                if (mensaje) {
                    marcarErrorUsuario(repetir, mensaje);
                } else {
                    quitarErrorUsuario(repetir);
                }
            }
        }
    });
}

// arranque de la página
function iniciarUsuarios() {
    CAMPOS_USUARIO.forEach(id => vigilarCampoUsuario(campoUsuario(id)));

    document.querySelector('#form-usuario').addEventListener('submit', enviarFormularioUsuario);
    document.querySelector('#boton-cancelar').addEventListener('click', terminarEdicionUsuario);
    document.querySelector('#lista-usuarios').addEventListener('click', accionListaUsuarios);

    pintarUsuarios();
}

document.addEventListener('DOMContentLoaded', iniciarUsuarios);
