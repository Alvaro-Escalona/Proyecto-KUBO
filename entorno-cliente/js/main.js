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

        // guardar los nombres y rellenar el desplegable del filtro por kubo
        const select = document.querySelector('#filtro-kubo');
        select.length = 1;
        kubos.forEach(kubo => {
            nombresKubos[kubo.id] = kubo.nombre;
            const opcion = document.createElement('option');
            opcion.value = kubo.id;
            opcion.textContent = kubo.nombre;
            select.appendChild(opcion);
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

// cargar la guía de ayuda desde un fichero de texto plano
async function cargarAyuda() {
    const destino = document.querySelector('#ayuda-texto');
    if (!destino) {
        return;
    }

    try {
        const respuesta = await fetch('ayuda.txt');
        if (!respuesta.ok) {
            throw new Error(`No se pudo cargar la ayuda (${respuesta.status}).`);
        }
        destino.textContent = await respuesta.text();
    } catch (error) {
        destino.textContent = `No se pudo cargar la ayuda: ${error.message}`;
    }
}

// abrir el modal de ayuda
function abrirAyuda() {
    document.querySelector('#modal-ayuda').hidden = false;
    document.querySelector('.modal__cerrar').focus();
}

// cerrar el modal de ayuda
function cerrarAyuda() {
    document.querySelector('#modal-ayuda').hidden = true;
    document.querySelector('#abrir-ayuda').focus();
}

// para traducir el kuboId de cada gasto a su nombre
let nombresKubos = {};

// ¿hay algún filtro activo? (texto, kubo o importe)
function hayFiltroActivo() {
    return document.querySelector('#buscar').value.trim() !== '' ||
        document.querySelector('#filtro-kubo').value !== '' ||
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

// pintar los gastos que encajan con los filtros
async function pintarGastos() {
    const lista = document.querySelector('#lista-gastos');
    const vacio = document.querySelector('#sin-gastos');
    const estado = document.querySelector('#estado-gastos');

    lista.textContent = '';
    vacio.hidden = true;
    estado.textContent = 'Cargando…';
    estado.hidden = false;

    try {
        const gastos = await obtenerTodos('gastos', parametrosActuales());

        gastos.forEach(gasto => {
            lista.appendChild(crearFilaGasto(gasto));
        });

        vacio.hidden = gastos.length > 0;
        document.querySelector('#contador-gastos').textContent =
            gastos.length === 1 ? '1 gasto' : `${gastos.length} gastos`;
        estado.hidden = true;
    } catch (error) {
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
    cargarAyuda();

    // modal de ayuda: se abre con el botón y se cierra con la X o el fondo
    const botonAyuda = document.querySelector('#abrir-ayuda');
    if (botonAyuda) {
        botonAyuda.addEventListener('click', abrirAyuda);
        document.querySelectorAll('[data-cerrar-ayuda]').forEach(boton => {
            boton.addEventListener('click', cerrarAyuda);
        });
    }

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
