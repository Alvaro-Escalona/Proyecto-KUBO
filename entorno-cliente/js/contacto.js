/* exported iniciarContacto */

// colección donde viven los mensajes (ahora en la API)
const COLECCION_MENSAJES = 'mensajes';

// recuerdo del último envío (localStorage, se mantiene intacto)
const CLAVE_RECORDATORIO = 'kubo:ultimo-envio';

// campos del formulario que se validan
const CAMPOS_CONTACTO = ['nombre', 'email', 'telefono', 'motivo', 'mensaje'];

// devuelve el campo del formulario por su id
function campoContacto(id) {
    return document.querySelector(`#${id}`);
}

// devuelve la caja de error asociada a un campo
function cajaErrorContacto(id) {
    return document.querySelector(`#error-${id}`);
}

// pintar el error de un campo
function marcarErrorContacto(campo, mensaje) {
    campo.setAttribute('aria-invalid', 'true');
    cajaErrorContacto(campo.id).textContent = mensaje;
}

// quitar el error de un campo
function quitarErrorContacto(campo) {
    campo.removeAttribute('aria-invalid');
    cajaErrorContacto(campo.id).textContent = '';
}

// mensaje de error de un campo, o null si está bien
function motivoErrorContacto(campo) {
    const valor = campo.value;

    if (campo.id === 'nombre') {
        return validarNombre(valor, campo.minLength, campo.maxLength);
    }

    if (campo.id === 'email') {
        return validarEmail(valor);
    }

    if (campo.id === 'telefono') {
        // si pide que le llamemos, el teléfono pasa a ser obligatorio
        return validarTelefono(valor, campoContacto('llamada').checked);
    }

    if (campo.id === 'motivo') {
        return validarMotivo(valor);
    }

    if (campo.id === 'mensaje') {
        return validarMensaje(valor, campo.minLength, campo.maxLength);
    }

    return null;
}

// valida todos los campos y devuelve el primero con error
function validarFormularioContacto() {
    let primero = null;

    CAMPOS_CONTACTO.forEach(id => {
        const campo = campoContacto(id);
        const mensaje = motivoErrorContacto(campo);

        if (mensaje) {
            marcarErrorContacto(campo, mensaje);
            if (primero === null) {
                primero = campo;
            }
        } else {
            quitarErrorContacto(campo);
        }
    });

    return primero;
}

// valores del formulario ya limpios y convertidos
function datosFormularioContacto() {
    const motivo = campoContacto('motivo');

    return {
        nombre: campoContacto('nombre').value.trim(),
        email: campoContacto('email').value.trim().toLowerCase(),
        telefono: campoContacto('telefono').value.trim(),
        llamada: campoContacto('llamada').checked,
        motivo: motivo.options[motivo.selectedIndex].text,
        mensaje: campoContacto('mensaje').value.trim(),
        fecha: new Date().toISOString()
    };
}

// mensaje de estado debajo del formulario
function anunciarContacto(mensaje) {
    const aviso = document.querySelector('#estado-mensajes');
    aviso.textContent = mensaje;
    aviso.hidden = false;
}

// contador de caracteres del mensaje (lee el máximo del maxlength del HTML)
function actualizarContadorMensaje() {
    const campo = campoContacto('mensaje');
    const contador = document.querySelector('#contador-mensaje');

    contador.textContent = `${campo.value.length} / ${campo.maxLength}`;
}

// leer el recuerdo del último envío (localStorage)
function leerRecordatorio() {
    try {
        const texto = localStorage.getItem(CLAVE_RECORDATORIO);
        if (!texto) {
        return null;
    }

    const ultimo = JSON.parse(texto);
    const fechaMs = new Date(ultimo.fecha).getTime();
    const hanPasado30Dias = Date.now() - fechaMs > 30 * 24 * 60 * 60 * 1000;

    if (Number.isNaN(fechaMs) || hanPasado30Dias){
        localStorage.removeItem(CLAVE_RECORDATORIO);
        return null;
    }

    return ultimo;
} catch (error) {
    console.error('No se pudo leer el recordatorio.', error);
    return null;
}
}

// guardar el nombre y el correo del último envío
function guardarRecordatorio(nombre, email, telefono) {
    try {
        localStorage.setItem(CLAVE_RECORDATORIO, JSON.stringify({ nombre: nombre, email: email, telefono: telefono, fecha: new Date().toISOString() }));
    } catch (error) {
        console.error('No se pudo guardar el recordatorio.', error);
    }
}

// rellenar el formulario con lo que recordamos del último envío
function recordarUltimoEnvio() {
    const ultimo = leerRecordatorio();
    if (!ultimo) {
        return;
    }

    const rellenados = [];
    if (campoContacto('nombre').value === '' && ultimo.nombre) {
        campoContacto('nombre').value = ultimo.nombre;
        rellenados.push('el nombre');
    }
    if (campoContacto('email').value === '' && ultimo.email) {
        campoContacto('email').value = ultimo.email;
        rellenados.push('el correo');
    }
    if (campoContacto('telefono').value === '' && ultimo.telefono) {
        campoContacto('telefono').value = ultimo.telefono;
        rellenados.push('el teléfono');
    }

    if (rellenados.length === 0) {
        return;
    }


    document.querySelector('#recordatorio-nombre').textContent = ultimo.nombre || 'de nuevo';
    document.querySelector('#recordatorio-campos').textContent = rellenados.length > 1 ? `${rellenados.slice(0, -1).join(', ')} y ${rellenados[rellenados.length -1]}` :rellenados[0];
    document.querySelector('#recordatorio').hidden = false;
}

// olvidar los datos guardados del último envío
function olvidarRecordatorio() {
    try {
        localStorage.removeItem(CLAVE_RECORDATORIO);
    } catch (error) {
        console.error('No se pudo borrar el recordatorio.', error);
    }

    document.querySelector('#recordatorio').hidden = true;
    campoContacto('nombre').value = '';
    campoContacto('email').value = '';
    campoContacto('telefono').value = '';
    quitarErrorContacto(campoContacto('nombre'));
    quitarErrorContacto(campoContacto('email'));
    quitarErrorContacto(campoContacto('telefono'));
    anunciarContacto('Hemos borrado tus datos guardados.');
    campoContacto('nombre').focus();
}

// una fecha ISO en formato corto: 25 nov 2026, 18:30
function formatearFechaMensaje(fechaISO) {
    const fecha = new Date(fechaISO);
    if (Number.isNaN(fecha.getTime())) {
        return '';
    }
    return fecha.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
}

// una tarjeta de la lista de mensajes (misma tarjeta de registro que en kubo-movil)
function crearTarjetaMensaje(mensaje) {
    const fila = document.createElement('li');

    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--registro';

    const textos = document.createElement('div');
    textos.className = 'card__registro-textos';

    const titulo = document.createElement('h3');
    titulo.className = 'text text--heading-2';
    titulo.textContent = mensaje.motivo;
    textos.appendChild(titulo);

    const contacto = document.createElement('p');
    contacto.className = 'card__meta';
    contacto.textContent = `${mensaje.nombre} · ${mensaje.email}`;
    textos.appendChild(contacto);

    if (mensaje.telefono) {
        const telefono = document.createElement('p');
        telefono.className = 'card__meta';
        telefono.textContent = mensaje.llamada
            ? `Teléfono: ${mensaje.telefono} (prefiere que le llamemos)`
            : `Teléfono: ${mensaje.telefono}`;
        textos.appendChild(telefono);
    }

    const texto = document.createElement('p');
    texto.className = 'dwec-texto-mensaje';
    texto.textContent = mensaje.mensaje;
    textos.appendChild(texto);

    const fecha = document.createElement('p');
    fecha.className = 'card__meta';
    fecha.textContent = formatearFechaMensaje(mensaje.fecha);
    textos.appendChild(fecha);

    tarjeta.appendChild(textos);

    const acciones = document.createElement('div');
    acciones.className = 'dwec-acciones';

    const eliminar = document.createElement('button');
    eliminar.className = 'button button--filtro dwec-boton-peligro';
    eliminar.type = 'button';
    eliminar.textContent = 'Borrar';
    eliminar.dataset.accion = 'borrar';
    eliminar.dataset.id = mensaje.id;

    acciones.appendChild(eliminar);
    tarjeta.appendChild(acciones);

    fila.appendChild(tarjeta);
    return fila;
}

// pintar la lista de mensajes (con estados: cargando / vacío / error)
async function pintarMensajes() {
    const lista = document.querySelector('#lista-mensajes');
    const vacio = document.querySelector('#sin-mensajes');

    lista.textContent = '';
    vacio.hidden = true;
    anunciarContacto('Cargando mensajes…');

    try {
        const mensajes = await obtenerTodos(COLECCION_MENSAJES);
        mensajes.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

        mensajes.forEach(mensaje => {
            lista.appendChild(crearTarjetaMensaje(mensaje));
        });

        vacio.hidden = mensajes.length > 0;
        document.querySelector('#contador-mensajes').textContent =
            mensajes.length === 1 ? '1 mensaje' : `${mensajes.length} mensajes`;
        document.querySelector('#estado-mensajes').hidden = true;
    } catch (error) {
        anunciarContacto(`No se pudieron cargar los mensajes: ${error.message}`);
    }
}

// borrar un mensaje, preguntando antes
async function borrarMensaje(id) {
    try {
        const mensaje = await obtenerPorId(COLECCION_MENSAJES, id);
        if (!mensaje) {
            return;
        }

        if (!confirm(`¿Borrar el mensaje "${mensaje.motivo}"?`)) {
            return;
        }

        anunciarContacto('Borrando el mensaje…');
        await borrar(COLECCION_MENSAJES, id);
        await pintarMensajes();
        anunciarContacto('Mensaje borrado.');
    } catch (error) {
        anunciarContacto(`No se pudo borrar el mensaje: ${error.message}`);
    }
}

// un solo listener para los botones de la lista
async function accionListaMensajes(evento) {
    const boton = evento.target.closest('[data-accion]');
    if (!boton) {
        return;
    }

    if (boton.dataset.accion === 'borrar') {
        await borrarMensaje(boton.dataset.id);
    }
}

// guardar el mensaje del formulario
async function enviarFormularioContacto(evento) {
    evento.preventDefault();

    const primeroConError = validarFormularioContacto();
    if (primeroConError) {
        primeroConError.focus();
        return;
    }

    const datos = datosFormularioContacto();

    anunciarContacto('Enviando el mensaje…');

    try {
        await crear(COLECCION_MENSAJES, datos);
        guardarRecordatorio(datos.nombre, datos.email, datos.telefono);

        // vaciamos el formulario entero (la próxima vez lo rellena el localStorage)
        campoContacto('nombre').value = '';
        campoContacto('email').value = '';
        campoContacto('telefono').value = '';
        campoContacto('llamada').checked = false;
        campoContacto('motivo').value = '';
        campoContacto('mensaje').value = '';
        CAMPOS_CONTACTO.forEach(id => quitarErrorContacto(campoContacto(id)));
        actualizarContadorMensaje();

        await pintarMensajes();
        anunciarContacto(`Mensaje enviado. Te responderemos a ${datos.email}`);
    } catch (error) {
        // si falla, se conservan los datos escritos en el formulario
        anunciarContacto(`No se pudo enviar el mensaje: ${error.message}`);
    }
}

// comprobar un campo al salir de él y corregir el error al escribir
function vigilarCampoContacto(campo) {
    campo.addEventListener('blur', () => {
        const mensaje = motivoErrorContacto(campo);
        if (mensaje) {
            marcarErrorContacto(campo, mensaje);
        } else {
            quitarErrorContacto(campo);
        }
    });

    campo.addEventListener('input', () => {
        if (campo.getAttribute('aria-invalid') === 'true' && !motivoErrorContacto(campo)) {
            quitarErrorContacto(campo);
        }
    });
}

// arranque de la página
function iniciarContacto() {
    CAMPOS_CONTACTO.forEach(id => vigilarCampoContacto(campoContacto(id)));

    campoContacto('mensaje').addEventListener('input', actualizarContadorMensaje);

    // al marcar o desmarcar la llamada, el teléfono cambia de obligatorio a opcional
    campoContacto('llamada').addEventListener('change', () => {
        const telefono = campoContacto('telefono');
        const mensaje = motivoErrorContacto(telefono);

        if (mensaje) {
            marcarErrorContacto(telefono, mensaje);
        } else {
            quitarErrorContacto(telefono);
        }
    });

    // al elegir un motivo, se nota en el momento, sin salir del campo
    campoContacto('motivo').addEventListener('change', () => {
        console.log('Motivo elegido:', campoContacto('motivo').value);
    });

    document.querySelector('#form-contacto').addEventListener('submit', enviarFormularioContacto);
    document.querySelector('#lista-mensajes').addEventListener('click', accionListaMensajes);
    document.querySelector('#olvidar-recordatorio').addEventListener('click', olvidarRecordatorio);

    recordarUltimoEnvio();
    actualizarContadorMensaje();
    pintarMensajes();
}

document.addEventListener('DOMContentLoaded', iniciarContacto);
