/* exported iniciarBienvenida */

// La explicación va descubriendo sus tres frases cada 1,5 s; a los 6 s aparece
// el botón «Siguiente». La pantalla de carga dura 3 s antes de entrar en la app.
const ESPERA_EXPLICACION = 6000;
const INTERVALO_FRASE = 1500;
const ESPERA_CARGA = 3000;

// momento en que se pide cada importe y a dónde se va después
const PASOS_IMPORTE = [
    {
        formulario: 'form-ingreso',
        campo: 'ingreso',
        propiedad: 'ingresos',
        estado: 'estado-ingreso',
        paso: 3,
        volver: '#/explicacion',
        siguiente: '#/gastos'
    },
    {
        formulario: 'form-gastos',
        campo: 'fijos',
        propiedad: 'gastosFijos',
        estado: 'estado-gastos',
        paso: 4,
        volver: '#/ingreso',
        siguiente: '#/ahorro'
    },
    {
        formulario: 'form-ahorro',
        campo: 'ahorro',
        propiedad: 'objetivoAhorro',
        estado: 'estado-ahorro',
        paso: 5,
        volver: '#/gastos',
        siguiente: '#/carga'
    }
];

let enrutadorBienvenida = null;
let temporizadoresExplicacion = [];
let temporizadorCarga = null;
let guardando = false;

// devuelve un elemento del documento por su id
function elemento(id) {
    return document.querySelector(`#${id}`);
}

// la cuenta con la sesión abierta (null si no hay)
function cuentaAbierta() {
    return leerSesion();
}

// primer paso de la bienvenida que falta, como ruta del caparazón (#/nombre…)
function pasoPendienteHash() {
    const pendiente = pasoOnboardingPendiente(cuentaAbierta());
    return pendiente ? pendiente.replace('bienvenida.html', '') : null;
}

// puntos de progreso y flecha de volver de la vista actual
function pintarProgreso(paso, volver) {
    const pasos = elemento('bienvenida-pasos');
    if (pasos) {
        pasos.hidden = !paso;
        pasos.querySelectorAll('.pasos__punto').forEach((punto, indice) => {
            const esActual = indice === paso - 1;
            punto.classList.toggle('pasos__punto--actual', esActual);
            if (esActual) {
                punto.setAttribute('aria-current', 'step');
            } else {
                punto.removeAttribute('aria-current');
            }
        });
    }

    const cabecera = elemento('bienvenida-volver');
    const enlace = elemento('bienvenida-volver-enlace');
    if (!cabecera || !enlace) {
        return;
    }

    cabecera.hidden = !volver;
    if (volver) {
        enlace.setAttribute('href', volver);
    }
}

// pintar el error de un campo
function marcarError(campoId, mensaje) {
    const campo = elemento(campoId);
    campo.setAttribute('aria-invalid', 'true');
    elemento(`error-${campoId}`).textContent = mensaje;
}

// quitar el error de un campo
function quitarError(campoId) {
    const campo = elemento(campoId);
    campo.removeAttribute('aria-invalid');
    elemento(`error-${campoId}`).textContent = '';
}

// mensaje de estado de una vista (guardando, error de la API…)
function anunciarEstado(id, mensaje) {
    const aviso = elemento(id);
    aviso.textContent = mensaje;
    aviso.hidden = false;
}

function ocultarEstado(id) {
    const aviso = elemento(id);
    aviso.textContent = '';
    aviso.hidden = true;
}

// «900» o «900,50» -> número; null si no es un importe válido
function leerImporte(texto) {
    const limpio = texto.trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

// mensaje de error del importe, o null si está bien
function motivoErrorImporte(texto) {
    if (texto.trim() === '') {
        return 'Escribe un importe, por ejemplo 900 o 900,50.';
    }
    if (leerImporte(texto) === null) {
        return 'Escribe solo números y, si quieres, dos decimales: 900 o 900,50.';
    }
    return null;
}

// ¿hay otra cuenta con ese nombre de usuario? (la propia no cuenta)
async function usuarioCogido(usuario, idCuenta) {
    const lista = await obtenerTodos('usuarios');
    const buscado = usuario.trim().toLowerCase();

    return lista.some(cuenta =>
        String(cuenta.id) !== String(idCuenta) &&
        String(cuenta.usuario || '').trim().toLowerCase() === buscado
    );
}

// guardar los datos en la cuenta de la API y refrescar la sesión
async function guardarEnCuenta(datos) {
    const cuenta = cuentaAbierta();
    if (!cuenta || cuenta.id === undefined) {
        throw new Error('No hay una cuenta abierta.');
    }

    const actualizada = await parchear('usuarios', cuenta.id, datos);
    guardarSesion({ ...cuenta, ...actualizada });
    return { ...cuenta, ...actualizada };
}

// --- 1. Nombre de usuario ---

function entrarNombre() {
    pintarProgreso(1, null);
    ocultarEstado('estado-nombre');
    quitarError('usuario');

    const cuenta = cuentaAbierta();
    const campo = elemento('usuario');
    if (cuenta && cuenta.usuario && campo.value.trim() === '') {
        campo.value = cuenta.usuario;
    }
}

async function enviarNombre(evento) {
    evento.preventDefault();
    if (guardando) {
        return;
    }

    const cuenta = cuentaAbierta();
    if (!cuenta) {
        window.location.replace('acceso.html');
        return;
    }

    const campo = elemento('usuario');
    const texto = campo.value.trim();
    const motivo = validarUsuario(texto, campo.minLength, campo.maxLength);

    if (motivo) {
        marcarError('usuario', motivo);
        campo.focus();
        return;
    }

    guardando = true;
    ocultarEstado('estado-nombre');

    try {
        if (await usuarioCogido(texto, cuenta.id)) {
            marcarError('usuario', 'Ese nombre de usuario ya está cogido.');
            campo.focus();
            return;
        }

        await guardarEnCuenta({ usuario: texto });
        enrutadorBienvenida.navegar('#/explicacion');
    } catch (error) {
        anunciarEstado('estado-nombre', `No se pudo guardar el nombre de usuario: ${error.message}`);
    } finally {
        guardando = false;
    }
}

function prepararFormularioNombre() {
    const campo = elemento('usuario');
    const cuenta = cuentaAbierta();

    // al salir del campo se avisa si el formato no vale o si ya está cogido
    campo.addEventListener('blur', async () => {
        const motivo = validarUsuario(campo.value, campo.minLength, campo.maxLength);
        if (motivo) {
            marcarError('usuario', motivo);
            return;
        }

        try {
            if (await usuarioCogido(campo.value, cuenta ? cuenta.id : null)) {
                marcarError('usuario', 'Ese nombre de usuario ya está cogido.');
            } else {
                quitarError('usuario');
            }
        } catch {
            // si la API no responde, el error se cuenta al enviar
        }
    });

    campo.addEventListener('input', () => {
        if (campo.getAttribute('aria-invalid') === 'true' &&
            !validarUsuario(campo.value, campo.minLength, campo.maxLength)) {
            quitarError('usuario');
        }
    });

    elemento('form-nombre').addEventListener('submit', enviarNombre);
}

// --- 2. Explicación ---

function entrarExplicacion() {
    pintarProgreso(2, '#/nombre');
    pararExplicacion();

    // cada vez que se entra, las frases vuelven a empezar ocultas
    const frases = document.querySelectorAll('[data-frase-explicacion]');
    const boton = elemento('boton-explicacion');

    frases.forEach(frase => frase.classList.remove('explicacion-sin-banco__frase--visible'));
    boton.hidden = true;

    // una frase nueva cada 1,5 s; el botón, al cumplirse los 6 s
    frases.forEach((frase, indice) => {
        temporizadoresExplicacion.push(window.setTimeout(() => {
            frase.classList.add('explicacion-sin-banco__frase--visible');
        }, INTERVALO_FRASE * (indice + 1)));
    });

    temporizadoresExplicacion.push(window.setTimeout(() => {
        boton.hidden = false;
    }, ESPERA_EXPLICACION));
}

function pararExplicacion() {
    temporizadoresExplicacion.forEach(temporizador => window.clearTimeout(temporizador));
    temporizadoresExplicacion = [];
}

// «Siguiente» solo aparece cuando las tres frases ya se han visto
function prepararBotonExplicacion() {
    elemento('boton-explicacion').addEventListener('click', () => {
        enrutadorBienvenida.navegar('#/ingreso');
    });
}

// --- 3, 4 y 5. Ingresos, gastos fijos y ahorro ---

function entrarPasoImporte(paso) {
    pintarProgreso(paso.paso, paso.volver);
    ocultarEstado(paso.estado);
    quitarError(paso.campo);

    // al volver atrás, el campo enseña lo que ya se respondió
    const cuenta = cuentaAbierta();
    const campo = elemento(paso.campo);
    if (cuenta && tieneImporte(cuenta[paso.propiedad]) && campo.value.trim() === '') {
        campo.value = String(cuenta[paso.propiedad]).replace('.', ',');
    }
}

function prepararFormularioImporte(paso) {
    const formulario = elemento(paso.formulario);
    const campo = elemento(paso.campo);

    campo.addEventListener('input', () => {
        if (campo.getAttribute('aria-invalid') === 'true' && !motivoErrorImporte(campo.value)) {
            quitarError(paso.campo);
        }
    });

    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (guardando) {
            return;
        }

        const motivo = motivoErrorImporte(campo.value);
        if (motivo) {
            marcarError(paso.campo, motivo);
            campo.focus();
            return;
        }

        guardando = true;
        ocultarEstado(paso.estado);

        try {
            await guardarEnCuenta({ [paso.propiedad]: leerImporte(campo.value) });
            enrutadorBienvenida.navegar(paso.siguiente);
        } catch (error) {
            anunciarEstado(paso.estado, `No se pudo guardar el importe: ${error.message}`);
        } finally {
            guardando = false;
        }
    });
}

// --- 6. Carga ---

function entrarCarga() {
    pintarProgreso(null, null);

    // una cuenta nueva o con la bienvenida a medias se saluda como nueva
    const esNueva = sessionStorage.getItem(CLAVE_CUENTA_NUEVA) === '1';
    const usuario = cuentaAbierta().usuario;
    elemento('cargando-titulo').textContent = esNueva
        ? `Bienvenido, ${usuario}`
        : `Bienvenido de nuevo, ${usuario}`;

    pararCarga();
    temporizadorCarga = window.setTimeout(() => {
        temporizadorCarga = null;

        // si aún falta algún paso, se termina la bienvenida antes de entrar
        const pendiente = pasoPendienteHash();
        if (pendiente) {
            enrutadorBienvenida.navegar(pendiente, true);
            return;
        }

        sessionStorage.removeItem(CLAVE_CUENTA_NUEVA);

        // se respeta la vista que se pidió antes de iniciar sesión
        const rutaPendiente = sessionStorage.getItem(CLAVE_RUTA_PENDIENTE) || '#/principal';
        sessionStorage.removeItem(CLAVE_RUTA_PENDIENTE);
        window.location.replace(`index.html${rutaPendiente}`);
    }, ESPERA_CARGA);
}

function pararCarga() {
    if (temporizadorCarga !== null) {
        window.clearTimeout(temporizadorCarga);
        temporizadorCarga = null;
    }
}

// --- Guardas entre pasos ---

// para entrar en la explicación o en los ingresos ya tiene que haber nombre de usuario
function guardarConUsuario() {
    const pendiente = pasoPendienteHash();
    return pendiente === '#/nombre' ? pendiente : null;
}

// los gastos fijos necesitan el nombre de usuario y los ingresos
function guardarGastos() {
    const pendiente = pasoPendienteHash();
    return pendiente === '#/nombre' || pendiente === '#/ingreso' ? pendiente : null;
}

// el ahorro necesita todo lo anterior; volver atrás sí está permitido
function guardarAhorro() {
    const pendiente = pasoPendienteHash();
    return pendiente && pendiente !== '#/ahorro' ? pendiente : null;
}

// --- Caparazón de la bienvenida ---

class RouterBienvenida extends Router {
    constructor() {
        const pendiente = pasoOnboardingPendiente(cuentaAbierta());

        super({
            contenedor: '#main',
            rutaPorDefecto: pendiente ? pendiente.replace('bienvenida.html', '') : '#/carga',
            rutaAcceso: 'acceso.html',
            // sin sesión, al acceso; con la cuenta completa, a la app
            guardia: () => {
                if (!haySesion()) {
                    return 'acceso.html';
                }
                if (!pasoOnboardingPendiente(cuentaAbierta()) && window.location.hash !== '#/carga') {
                    return 'index.html';
                }
                return null;
            },
            rutas: [
                {
                    ruta: '#/nombre',
                    vista: 'vista-nombre',
                    titulo: 'Nombre de usuario · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    alEntrar: entrarNombre
                },
                {
                    ruta: '#/explicacion',
                    vista: 'vista-explicacion',
                    titulo: 'Explicación · KUBO',
                    clasesMain: 'o-container auth-pagina explicacion--fija',
                    antesDeEntrar: guardarConUsuario,
                    alEntrar: entrarExplicacion,
                    alSalir: pararExplicacion
                },
                {
                    ruta: '#/ingreso',
                    vista: 'vista-ingreso',
                    titulo: '¿Cuánto cobras al mes? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: guardarConUsuario,
                    alEntrar: () => entrarPasoImporte(PASOS_IMPORTE[0])
                },
                {
                    ruta: '#/gastos',
                    vista: 'vista-gastos',
                    titulo: '¿Total de gastos fijos? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: guardarGastos,
                    alEntrar: () => entrarPasoImporte(PASOS_IMPORTE[1])
                },
                {
                    ruta: '#/ahorro',
                    vista: 'vista-ahorro',
                    titulo: '¿Cuánto quieres ahorrar? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: guardarAhorro,
                    alEntrar: () => entrarPasoImporte(PASOS_IMPORTE[2])
                },
                {
                    ruta: '#/carga',
                    vista: 'vista-carga',
                    titulo: 'Cargando sesión · KUBO',
                    clasesMain: 'o-container auth-pagina cargando--sin-foto',
                    alEntrar: entrarCarga,
                    alSalir: pararCarga
                }
            ]
        });
    }

    // en la bienvenida no hay vista de la app a la que volver después del acceso
    irAlAcceso() {
        window.location.replace(this.rutaAcceso);
    }
}

// arranque del caparazón
function iniciarBienvenida() {
    prepararFormularioNombre();
    prepararBotonExplicacion();
    PASOS_IMPORTE.forEach(prepararFormularioImporte);

    enrutadorBienvenida = new RouterBienvenida();
    enrutadorBienvenida.iniciar();
}

document.addEventListener('DOMContentLoaded', iniciarBienvenida);
