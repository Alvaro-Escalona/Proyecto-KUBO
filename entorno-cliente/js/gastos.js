/* exported iniciarGastos */

// para traducir el kuboId de cada gasto a su nombre
let nombresKubos = {};

// contador para que solo pinte la última petición (render asíncrono)
let peticionActual = 0;

// montar los parámetros de búsqueda/filtro/orden a partir de los controles
function parametrosActuales() {
    const parametros = {};

    const buscar = document.querySelector('#buscar').value.trim();
    if (buscar !== '') {
        parametros.q = buscar;
    }

    const kubo = document.querySelector('#filtro-kubo').value;
    if (kubo !== '') {
        parametros.kuboId = kubo;
    }

    const minimo = document.querySelector('#importe-min').value;
    if (minimo !== '') {
        parametros.importe_gte = minimo;
    }

    const maximo = document.querySelector('#importe-max').value;
    if (maximo !== '') {
        parametros.importe_lte = maximo;
    }

    const [campo, orden] = document.querySelector('#orden').value.split(':');
    parametros._sort = campo;
    parametros._order = orden;

    return parametros;
}

// crear la fila de un gasto: concepto, importe, fecha y a qué kubo pertenece
function crearFilaGasto(gasto) {
    const fila = document.createElement('li');
    fila.className = 'tarjeta-dato';

    const cabecera = document.createElement('div');
    cabecera.className = 'tarjeta-dato__cabecera';

    const concepto = document.createElement('p');
    concepto.className = 'tarjeta-dato__titulo';
    concepto.textContent = gasto.concepto;

    const importe = document.createElement('p');
    importe.className = 'tarjeta-dato__fecha';
    importe.textContent = `-${formatearEuros(gasto.importe)}`;

    cabecera.appendChild(concepto);
    cabecera.appendChild(importe);

    const kubo = document.createElement('p');
    kubo.className = 'tarjeta-dato__texto';
    kubo.textContent = `Kubo: ${nombresKubos[gasto.kuboId] || gasto.kuboId}`;

    const fecha = document.createElement('p');
    fecha.className = 'tarjeta-dato__texto';
    fecha.textContent = `Fecha: ${formatearFecha(gasto.fecha)}`;

    fila.appendChild(cabecera);
    fila.appendChild(kubo);
    fila.appendChild(fecha);

    return fila;
}

// anunciar un mensaje de estado
function anunciarGastos(mensaje) {
    const aviso = document.querySelector('#estado-gastos');
    aviso.textContent = mensaje;
    aviso.hidden = false;
}

// pintar la lista de gastos según los filtros (con estados)
async function pintarGastos() {
    const miPeticion = ++peticionActual;

    const lista = document.querySelector('#lista-gastos');
    const vacio = document.querySelector('#sin-gastos');

    lista.textContent = '';
    vacio.hidden = true;
    anunciarGastos('Cargando…');

    try {
        const gastos = await obtenerTodos('gastos', parametrosActuales());

        // si mientras esperábamos llegó otra petición más nueva, no pintamos esta
        if (miPeticion !== peticionActual) {
            return;
        }

        gastos.forEach(gasto => {
            lista.appendChild(crearFilaGasto(gasto));
        });

        vacio.hidden = gastos.length > 0;
        document.querySelector('#contador-gastos').textContent =
            gastos.length === 1 ? '1 gasto' : `${gastos.length} gastos`;
        document.querySelector('#estado-gastos').hidden = true;
    } catch (error) {
        if (miPeticion !== peticionActual) {
            return;
        }
        anunciarGastos(`No se pudieron cargar los gastos: ${error.message}`);
    }
}

// cargar los kubos para el desplegable (y para saber sus nombres)
async function cargarKubos() {
    const kubos = await obtenerTodos('kubos');
    const select = document.querySelector('#filtro-kubo');

    kubos.forEach(kubo => {
        nombresKubos[kubo.id] = kubo.nombre;

        const opcion = document.createElement('option');
        opcion.value = kubo.id;
        opcion.textContent = kubo.nombre;
        select.appendChild(opcion);
    });
}

// arranque de la página
function iniciarGastos() {
    // búsqueda en tiempo real y filtros: al cambiar, se vuelve a pedir al servidor
    document.querySelector('#buscar').addEventListener('input', pintarGastos);
    document.querySelector('#filtro-kubo').addEventListener('change', pintarGastos);
    document.querySelector('#importe-min').addEventListener('input', pintarGastos);
    document.querySelector('#importe-max').addEventListener('input', pintarGastos);
    document.querySelector('#orden').addEventListener('change', pintarGastos);

    cargarKubos()
        .then(pintarGastos)
        .catch(error => anunciarGastos(`No se pudieron cargar los kubos: ${error.message}`));
}

document.addEventListener('DOMContentLoaded', iniciarGastos);
