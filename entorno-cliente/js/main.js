// cargar todos los datos que necesita la app desde la API
async function cargarDatos() {
    const kubos = await obtenerTodos('kubos');
    const registros = await obtenerTodos('gastos');
    const resumenes = await obtenerTodos('resumen');
    const kubosConFecha = await obtenerTodos('kubosConFecha');

    // resumen es un objeto único; en la API va dentro de una colección de 1
    return { kubos, registros, resumen: resumenes[0], kubosConFecha };
}

// pintar la portada
async function pintarPortada() {
    const caja = document.querySelector('#kubos-portada');
    limpiarHTML(caja);
    const cargando = document.createElement('p');
    cargando.className = 'aviso';
    cargando.textContent = 'Cargando…';
    caja.appendChild(cargando);

    try {
        const { kubos, registros, resumen } = await cargarDatos();
        limpiarHTML(caja);

        document.querySelector('#resumen-cantidad').textContent = formatearEuros(resumen.disponibleSemana);
        document.querySelector('#resumen-detalle').textContent = `del ${resumen.semana.desde} al ${resumen.semana.hasta}`;

        // la píldora verde: si llevas buen ritmo o no
        const ritmo = document.querySelector('#resumen-ritmo');
        if (resumen.buenRitmo) {
            ritmo.textContent = 'Buen ritmo semanal';
        } else {
            ritmo.textContent = 'Mal ritmo semanal';
            ritmo.classList.add('resumen__ritmo--malo');
        }

        const porcentaje = Math.round((resumen.ahorroMesActual / resumen.objetivoAhorro) * 100);

        document.querySelector('#ahorro-colchon').textContent = formatearEuros(resumen.colchon);
        document.querySelector('#ahorro-mes').textContent = formatearEuros(resumen.ahorroMesActual);
        document.querySelector('#ahorro-mes-meta').textContent = `de ${formatearEuros(resumen.objetivoAhorro)} · ${porcentaje}%`;

        if (kubos.length === 0) {
            const vacio = document.createElement('p');
            vacio.className = 'aviso';
            vacio.textContent = 'Todavía no hay kubos.';
            caja.appendChild(vacio);
            return;
        }

        kubos.forEach(kubo => {
            caja.appendChild(crearTarjetaKubo(kubo, registros, true, true, resumen));
        });
    } catch (error) {
        limpiarHTML(caja);
        const aviso = document.createElement('p');
        aviso.className = 'aviso';
        aviso.textContent = `No se pudo cargar la portada: ${error.message}`;
        caja.appendChild(aviso);
    }
}

// pintar la página de kubos
async function pintarKubos() {
    const lista = document.querySelector('#lista-kubos');
    limpiarHTML(lista);
    const cargando = document.createElement('p');
    cargando.className = 'aviso';
    cargando.textContent = 'Cargando…';
    lista.appendChild(cargando);

    try {
        const { kubos, registros, resumen, kubosConFecha } = await cargarDatos();

        // guardar los nombres y rellenar las casillas del filtro por kubo
        const cajaKubos = document.querySelector('#filtro-kubo');
        limpiarHTML(cajaKubos);
        kubos.forEach(kubo => {
            nombresKubos[kubo.id] = kubo.nombre;

            const etiqueta = document.createElement('label');
            etiqueta.className = 'eleccion';

            const casilla = document.createElement('input');
            casilla.className = 'eleccion__control';
            casilla.type = 'checkbox';
            casilla.value = kubo.id;

            const texto = document.createElement('span');
            texto.textContent = kubo.nombre;

            etiqueta.appendChild(casilla);
            etiqueta.appendChild(texto);
            cajaKubos.appendChild(etiqueta);
        });

        let presupuestoTotal = 0;
        kubos.forEach(kubo => {
            presupuestoTotal += kubo.presupuesto;
        });

        let gastadoTotal = 0;
        registros.forEach(registro => {
            gastadoTotal += registro.importe;
        });

        const disponibleTotal = presupuestoTotal - gastadoTotal;

        document.querySelector('#total-mes').textContent = formatearEuros(disponibleTotal);
        document.querySelector('#gastado-mes').textContent =
            `de ${formatearEuros(presupuestoTotal)} · ${formatearEuros(gastadoTotal)} gastados este mes`;

        limpiarHTML(lista);
        if (kubos.length === 0) {
            const vacio = document.createElement('p');
            vacio.className = 'aviso';
            vacio.textContent = 'Todavía no hay kubos.';
            lista.appendChild(vacio);
        } else {
            kubos.forEach(kubo => {
                lista.appendChild(crearTarjetaKubo(kubo, registros, true, false, resumen));
            });
        }

        const listaFecha = document.querySelector('#lista-fecha');
        limpiarHTML(listaFecha);
        kubosConFecha.forEach(kuboFecha => {
            listaFecha.appendChild(crearTarjetaFecha(kuboFecha));
        });
    } catch (error) {
        limpiarHTML(lista);
        const aviso = document.createElement('p');
        aviso.className = 'aviso';
        aviso.textContent = `No se pudieron cargar los kubos: ${error.message}`;
        lista.appendChild(aviso);
    }
}

// pintar el detalle de un kubo
async function pintarDetalle() {
    const parametros = new URLSearchParams(window.location.search);
    const id = parametros.get('id');

    const contenedor = document.querySelector('#detalle-kubo');
    limpiarHTML(contenedor);
    const cargando = document.createElement('p');
    cargando.className = 'aviso';
    cargando.textContent = 'Cargando…';
    contenedor.appendChild(cargando);

    try {
        const { registros, resumen } = await cargarDatos();
        const kubo = await obtenerPorId('kubos', id);

        limpiarHTML(contenedor);

        const dato = document.querySelector('#cabecera-dato');
        dato.textContent = kubo.nombre;

        contenedor.appendChild(crearTarjetaKubo(kubo, registros, false, false, resumen));

        // guardamos los gastos del kubo agrupados por semana
        const porSemana = {};
        registros.forEach(registro => {
            if (registro.kuboId === kubo.id) {
                const semana = numeroSemana(registro.fecha);
                if (!porSemana[semana]) {
                    porSemana[semana] = [];
                }
                porSemana[semana].push(registro);
            }
        });

        // de la semana más nueva a la más vieja
        const semanas = Object.keys(porSemana).sort((a, b) => b - a);

        if (semanas.length === 0) {
            const vacio = document.createElement('p');
            vacio.className = 'aviso';
            vacio.textContent = 'Este kubo todavía no tiene gastos.';
            contenedor.appendChild(vacio);
        }

        semanas.forEach(semana => {
            // cabecera de la semana con su total
            const grupo = document.createElement('div');
            grupo.className = 'grupo__cabecera';

            const titulo = document.createElement('p');
            titulo.className = 'grupo__titulo';
            titulo.textContent = `Semana ${semana} · ${rangoSemana(semana)}`;

            let total = 0;
            porSemana[semana].forEach(registro => {
                total += registro.importe;
            });

            const importe = document.createElement('p');
            importe.className = 'grupo__total';
            importe.textContent = formatearEuros(total);

            grupo.appendChild(titulo);
            grupo.appendChild(importe);
            contenedor.appendChild(grupo);

            // gastos de esa semana
            const lista = document.createElement('ul');
            lista.className = 'registros';
            porSemana[semana].forEach(registro => {
                lista.appendChild(crearRegistro(registro));
            });
            contenedor.appendChild(lista);
        });
    } catch (error) {
        limpiarHTML(contenedor);
        const aviso = document.createElement('p');
        aviso.className = 'aviso';
        aviso.textContent = `No se pudo cargar el kubo: ${error.message}`;
        contenedor.appendChild(aviso);
    }
}

// el rango de días de una semana: "del 9 al 15 nov"
function rangoSemana(semana) {
    const num = Number(semana);
    const primero = 2 + (num - 1) * 7;
    return `del ${primero} al ${primero + 6} nov`;
}

// para traducir el kuboId de cada gasto a su nombre
let nombresKubos = {};

// los kubos marcados en el filtro (puede haber varios a la vez)
function kubosMarcados() {
    const casillas = document.querySelectorAll('#filtro-kubo input:checked');
    return Array.from(casillas, casilla => casilla.value);
}

// ¿hay algún filtro activo? (texto, kubos o importe)
function hayFiltroActivo() {
    return document.querySelector('#buscar').value.trim() !== '' ||
        kubosMarcados().length > 0 ||
        document.querySelector('#importe-min').value !== '' ||
        document.querySelector('#importe-max').value !== '';
}

// montar los parámetros de búsqueda/filtro/orden para la API
function parametrosActuales() {
    const parametros = {};

    const buscar = document.querySelector('#buscar').value.trim();
    if (buscar !== '') {
        parametros.q = buscar;
    }

    const kubosFiltrados = kubosMarcados();
    if (kubosFiltrados.length > 0) {
        // un array repite el parámetro en la URL: kuboId=a&kuboId=b (OR en el servidor)
        parametros.kuboId = kubosFiltrados;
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

// crear la fila de un gasto: a la izquierda el concepto y su kubo,
// a la derecha el importe y, debajo, la fecha (así la tarjeta es más baja)
function crearFilaGasto(gasto) {
    const fila = document.createElement('li');
    fila.className = 'tarjeta-dato';

    const cabecera = document.createElement('div');
    cabecera.className = 'tarjeta-dato__cabecera';

    const principal = document.createElement('div');
    principal.className = 'tarjeta-dato__principal';

    const concepto = document.createElement('p');
    concepto.className = 'tarjeta-dato__titulo';
    concepto.textContent = gasto.concepto;

    const kubo = document.createElement('p');
    kubo.className = 'tarjeta-dato__texto';
    kubo.textContent = `Kubo: ${nombresKubos[gasto.kuboId] || gasto.kuboId}`;

    principal.appendChild(concepto);
    principal.appendChild(kubo);

    const lado = document.createElement('div');
    lado.className = 'tarjeta-dato__lado';

    const importe = document.createElement('p');
    importe.className = 'tarjeta-dato__cantidad';
    importe.textContent = `-${formatearEuros(gasto.importe)}`;

    const fecha = document.createElement('p');
    fecha.className = 'tarjeta-dato__fecha';
    fecha.textContent = formatearFecha(gasto.fecha);

    lado.appendChild(importe);
    lado.appendChild(fecha);

    cabecera.appendChild(principal);
    cabecera.appendChild(lado);
    fila.appendChild(cabecera);

    return fila;
}

// contador para que una respuesta lenta no pinte encima de una más reciente
let ultimaBusqueda = 0;

// pintar los gastos que encajan con los filtros
async function pintarGastos() {
    const busqueda = ++ultimaBusqueda;
    const lista = document.querySelector('#lista-gastos');
    const vacio = document.querySelector('#sin-gastos');
    const estado = document.querySelector('#estado-gastos');

    lista.textContent = '';
    vacio.hidden = true;
    estado.textContent = 'Cargando…';
    estado.hidden = false;

    try {
        const gastos = await obtenerTodos('gastos', parametrosActuales());

        // si mientras esperábamos se escribió otra cosa, no pintamos lo viejo
        if (busqueda !== ultimaBusqueda) {
            return;
        }

        gastos.forEach(gasto => {
            lista.appendChild(crearFilaGasto(gasto));
        });

        vacio.hidden = gastos.length > 0;
        document.querySelector('#contador-gastos').textContent =
            gastos.length === 1 ? '1 gasto' : `${gastos.length} gastos`;
        estado.hidden = true;
    } catch (error) {
        if (busqueda !== ultimaBusqueda) {
            return;
        }
        estado.textContent = `No se pudieron cargar los gastos: ${error.message}`;
    }
}

// alternar entre la vista de kubos y la de gastos filtrados
function alternarVista() {
    const filtrando = hayFiltroActivo();
    document.querySelector('#vista-kubos').hidden = filtrando;
    document.querySelector('#vista-gastos').hidden = !filtrando;

    if (filtrando) {
        pintarGastos();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // botón que abre y cierra el desplegable de filtros
    const botonFiltro = document.querySelector('#abrir-filtro');
    if (botonFiltro) {
        botonFiltro.addEventListener('click', () => {
            const panel = document.querySelector('#panel-filtro');
            const ahoraAbre = panel.hidden;
            panel.hidden = !ahoraAbre;
            botonFiltro.setAttribute('aria-expanded', String(ahoraAbre));
        });
    }

    // filtros de la página de kubos: al cambiar, se alterna la vista
    ['#buscar', '#filtro-kubo', '#importe-min', '#importe-max', '#orden'].forEach(selector => {
        const control = document.querySelector(selector);
        if (control) {
            control.addEventListener('input', alternarVista);
            control.addEventListener('change', alternarVista);
        }
    });

    if (document.querySelector('#kubos-portada')) {
        pintarPortada();
    } else if (document.querySelector('#lista-kubos')) {
        pintarKubos();
    } else if (document.querySelector('#detalle-kubo')) {
        pintarDetalle();
    }
});
