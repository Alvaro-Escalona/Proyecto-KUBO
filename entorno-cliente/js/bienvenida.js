/* exported iniciarBienvenida */

// La explicación va descubriendo sus tres frases cada 1,5 s; a los 6 s aparece
// el botón «Siguiente». La pantalla de carga dura 3 s antes de entrar en la app.
const ESPERA_EXPLICACION = 6000;
const INTERVALO_FRASE = 1500;
const ESPERA_CARGA = 3000;
const ESPERA_INICIO = 1800; // la pantalla de bienvenida pasa sola a las opciones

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
        siguiente: '#/cobro'
    }
];

let enrutadorBienvenida = null;
let temporizadoresExplicacion = [];
let temporizadorCarga = null;
let temporizadorInicio = null;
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

// --- 0. Splash inicial y opciones de acceso ---

function pararInicio() {
    if (temporizadorInicio !== null) {
        window.clearTimeout(temporizadorInicio);
        temporizadorInicio = null;
    }
}

function entrarInicio() {
    pintarProgreso(null, null);
    pararInicio();
    temporizadorInicio = window.setTimeout(() => {
        temporizadorInicio = null;
        enrutadorBienvenida.navegar('#/opciones', true);
    }, ESPERA_INICIO);
}

function entrarOpciones() {
    pararInicio();
    pintarProgreso(null, null);
    ocultarEstado('estado-opciones');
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

// --- 6. Día de cobro ---

function entrarCobro() {
    pintarProgreso(5, '#/ahorro');
    ocultarEstado('estado-cobro');
    quitarError('dia-cobro');

    // al volver atrás, el campo enseña lo que ya se respondió
    const cuenta = cuentaAbierta();
    const campo = elemento('dia-cobro');
    if (cuenta && tieneImporte(cuenta.diaCobro) && campo.value.trim() === '') {
        campo.value = String(cuenta.diaCobro);
    }
}

function prepararFormularioCobro() {
    const campo = elemento('dia-cobro');

    campo.addEventListener('input', () => {
        if (campo.getAttribute('aria-invalid') === 'true' && !validarDiaCobro(campo.value)) {
            quitarError('dia-cobro');
        }
    });

    elemento('form-cobro').addEventListener('submit', async evento => {
        evento.preventDefault();
        if (guardando) {
            return;
        }

        const motivo = validarDiaCobro(campo.value);
        if (motivo) {
            marcarError('dia-cobro', motivo);
            campo.focus();
            return;
        }

        guardando = true;
        ocultarEstado('estado-cobro');

        try {
            // altaEn marca el día en que empieza a planificar la app: con el día de cobro
            // sirve para calcular el período de transición (esta linea es nueva)
            await guardarEnCuenta({
                diaCobro: Number(campo.value.trim()),
                altaEn: fechaLocalISO(new Date())
            });
            enrutadorBienvenida.navegar('#/ahorros');
        } catch (error) {
            anunciarEstado('estado-cobro', `No se pudo guardar el día de cobro: ${error.message}`);
        } finally {
            guardando = false;
        }
    });
}

// --- 7. ¿Tienes ahorros? ---

function entrarAhorros() {
    pintarProgreso(5, '#/cobro');
    ocultarEstado('estado-ahorros');
}

// el ahorro no se suma al disponible: solo sirve como red cuando un mes se descontrola
async function responderAhorros(tiene) {
    if (guardando) {
        return;
    }
    guardando = true;
    ocultarEstado('estado-ahorros');

    try {
        await guardarEnCuenta(tiene
            ? { tieneAhorro: true }
            : { tieneAhorro: false, ahorroUmbral: 0 });
        enrutadorBienvenida.navegar(tiene ? '#/ahorro-minimo' : '#/carga');
    } catch (error) {
        anunciarEstado('estado-ahorros', `No se pudo guardar la respuesta: ${error.message}`);
    } finally {
        guardando = false;
    }
}

// --- 8. ¿Llega al ahorro mínimo? ---

// umbral de este usuario: el dinero que cubre los días del ciclo de los que no hay datos
function umbralDeLaCuenta(cuenta) {
    const ciclo = periodoCobro(new Date(), cuenta && cuenta.diaCobro);
    return umbralAhorro(disponibleDelCiclo(cuenta), ciclo.diasTranscurridos, ciclo.dias);
}

function entrarAhorroMinimo() {
    pintarProgreso(5, '#/ahorros');
    ocultarEstado('estado-ahorro-minimo');

    const umbral = umbralDeLaCuenta(cuentaAbierta());
    elemento('umbral-ahorro').textContent = formatearEuros(umbral);
}

async function responderUmbral(suficiente) {
    if (guardando) {
        return;
    }
    guardando = true;
    ocultarEstado('estado-ahorro-minimo');

    try {
        await guardarEnCuenta({
            ahorroSuficiente: suficiente,
            ahorroUmbral: umbralDeLaCuenta(cuentaAbierta())
        });
        enrutadorBienvenida.navegar('#/carga');
    } catch (error) {
        anunciarEstado('estado-ahorro-minimo', `No se pudo guardar la respuesta: ${error.message}`);
    } finally {
        guardando = false;
    }
}

// --- 9. Carga ---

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

// orden de los pasos del alta: se puede volver atrás, pero no saltar hacia delante
const ORDEN_PASOS = [
    '#/inicio',
    '#/opciones',
    '#/nombre',
    '#/explicacion',
    '#/ingreso',
    '#/gastos',
    '#/ahorro',
    '#/cobro',
    '#/ahorros',
    '#/ahorro-minimo'
];

// deja entrar en una vista solo si no falta ningún paso anterior
function guardarHasta(rutaPropia) {
    const pendiente = pasoPendienteHash();
    if (!pendiente) {
        return null;
    }
    return ORDEN_PASOS.indexOf(pendiente) < ORDEN_PASOS.indexOf(rutaPropia) ? pendiente : null;
}

// --- Caparazón de la bienvenida ---

class RouterBienvenida extends Router {
    constructor() {
        const pendiente = pasoOnboardingPendiente(cuentaAbierta());

        super({
            contenedor: '#main',
            rutaPorDefecto: pendiente ? pendiente.replace('bienvenida.html', '') : '#/carga',
            rutaAcceso: 'acceso.html',
            // sin sesión: solo el splash y las opciones; con la cuenta completa, a la app;
            // con la bienvenida a medias, a su paso pendiente si pide el splash o las opciones
            guardia: () => {
                const hash = window.location.hash;
                if (!haySesion()) {
                    return hash === '#/inicio' || hash === '#/opciones' || hash === ''
                        ? null
                        : 'acceso.html';
                }
                const pendiente = pasoOnboardingPendiente(cuentaAbierta());
                if (!pendiente && hash !== '#/carga') {
                    return 'index.html';
                }
                if (pendiente && (hash === '#/inicio' || hash === '#/opciones')) {
                    return pendiente;
                }
                return null;
            },
            rutas: [
                {
                    ruta: '#/inicio',
                    vista: 'vista-inicio',
                    titulo: 'Bienvenido · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    alEntrar: entrarInicio,
                    alSalir: pararInicio
                },
                {
                    ruta: '#/opciones',
                    vista: 'vista-opciones',
                    titulo: 'Registrar · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    alEntrar: entrarOpciones
                },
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
                    antesDeEntrar: () => guardarHasta('#/explicacion'),
                    alEntrar: entrarExplicacion,
                    alSalir: pararExplicacion
                },
                {
                    ruta: '#/ingreso',
                    vista: 'vista-ingreso',
                    titulo: '¿Cuánto cobras al mes? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: () => guardarHasta('#/ingreso'),
                    alEntrar: () => entrarPasoImporte(PASOS_IMPORTE[0])
                },
                {
                    ruta: '#/gastos',
                    vista: 'vista-gastos',
                    titulo: '¿Total de gastos fijos? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: () => guardarHasta('#/gastos'),
                    alEntrar: () => entrarPasoImporte(PASOS_IMPORTE[1])
                },
                {
                    ruta: '#/ahorro',
                    vista: 'vista-ahorro',
                    titulo: '¿Cuánto quieres ahorrar? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: () => guardarHasta('#/ahorro'),
                    alEntrar: () => entrarPasoImporte(PASOS_IMPORTE[2])
                },
                {
                    ruta: '#/cobro',
                    vista: 'vista-cobro',
                    titulo: '¿Qué día cobras? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: () => guardarHasta('#/cobro'),
                    alEntrar: entrarCobro
                },
                {
                    ruta: '#/ahorros',
                    vista: 'vista-ahorros',
                    titulo: '¿Tienes ahorros? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: () => guardarHasta('#/ahorros'),
                    alEntrar: entrarAhorros
                },
                {
                    ruta: '#/ahorro-minimo',
                    vista: 'vista-ahorro-minimo',
                    titulo: '¿Llegas al ahorro mínimo? · KUBO',
                    clasesMain: 'o-container auth-pagina',
                    antesDeEntrar: () => guardarHasta('#/ahorro-minimo'),
                    alEntrar: entrarAhorroMinimo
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

    // la bienvenida es la puerta de entrada: sin sesión se enseña el splash,
    // no se salta al acceso como hace el Router de la app
    tieneSesion() {
        return true;
    }

    // en la bienvenida no hay vista de la app a la que volver después del acceso
    irAlAcceso() {
        window.location.replace(this.rutaAcceso);
    }
}

// arranque del caparazón
function iniciarBienvenida() {
    elemento('vista-inicio').addEventListener('click', () => {
        if (window.location.hash === '#/inicio') {
            enrutadorBienvenida.navegar('#/opciones', true);
        }
    });

    elemento('opcion-iniciar-sesion').addEventListener('click', () => {
        window.location.href = 'acceso.html';
    });
    elemento('opcion-registrarse').addEventListener('click', () => {
        window.location.href = 'registrarse.html';
    });
    ['opcion-google', 'opcion-apple'].forEach(id => {
        elemento(id).addEventListener('click', () => {
            anunciarEstado('estado-opciones', 'Próximamente: todavía no se puede entrar con Google o Apple.');
        });
    });

    prepararFormularioNombre();
    prepararBotonExplicacion();
    PASOS_IMPORTE.forEach(prepararFormularioImporte);
    prepararFormularioCobro();

    elemento('ahorros-si').addEventListener('click', () => responderAhorros(true));
    elemento('ahorros-no').addEventListener('click', () => responderAhorros(false));
    elemento('umbral-si').addEventListener('click', () => responderUmbral(true));
    elemento('umbral-no').addEventListener('click', () => responderUmbral(false));

    enrutadorBienvenida = new RouterBienvenida();
    enrutadorBienvenida.iniciar();
}

document.addEventListener('DOMContentLoaded', iniciarBienvenida);
