// cargar todos los datos que necesita la app desde la API
async function cargarDatos() {
    const kubos = await obtenerTodos('kubos');
    const registros = await obtenerTodos('gastos');
    const resumenes = await obtenerTodos('resumen');
    const kubosConFecha = await obtenerTodos('kubosConFecha');

    // resumen es un objeto único; en la API va dentro de una colección de 1
    return { kubos, registros, resumen: resumenes[0], kubosConFecha };
}

// envolver una tarjeta en su <li> (las listas de kubo-movil son <ul>)
function envolverLi(nodo) {
    const li = document.createElement('li');
    li.appendChild(nodo);
    return li;
}

// un aviso dentro de una lista: <li> con su párrafo
function avisoLi(texto) {
    const aviso = document.createElement('p');
    aviso.className = 'aviso';
    aviso.textContent = texto;
    return envolverLi(aviso);
}

// pintar la portada
async function pintarPortada() {
    const caja = document.querySelector('#kubos-portada');
    limpiarHTML(caja);
    caja.appendChild(avisoLi('Cargando…'));

    try {
        const { kubos, registros, resumen } = await cargarDatos();
        limpiarHTML(caja);

        document.querySelector('#resumen-cantidad').textContent = formatearEuros(resumen.disponibleSemana);
        document.querySelector('#resumen-detalle').textContent = `del ${resumen.semana.desde} al ${resumen.semana.hasta}`;

        // la píldora de ritmo (success si vas bien, error si no)
        const ritmo = document.querySelector('#resumen-ritmo');
        const ritmoTexto = ritmo.querySelector('.mensaje-ritmo__texto');
        if (resumen.buenRitmo) {
            ritmoTexto.textContent = 'Buen ritmo semanal';
            ritmo.classList.remove('mensaje-ritmo--error');
            ritmo.classList.add('mensaje-ritmo--success');
        } else {
            ritmoTexto.textContent = 'Mal ritmo semanal';
            ritmo.classList.remove('mensaje-ritmo--success');
            ritmo.classList.add('mensaje-ritmo--error');
        }

        const porcentaje = Math.round((resumen.ahorroMesActual / resumen.objetivoAhorro) * 100);

        document.querySelector('#ahorro-colchon').textContent = formatearEuros(resumen.colchon);
        document.querySelector('#ahorro-mes').textContent = formatearEuros(resumen.ahorroMesActual);
        document.querySelector('#ahorro-mes-meta').textContent = `de ${formatearEuros(resumen.objetivoAhorro)} · ${porcentaje}%`;

        if (kubos.length === 0) {
            caja.appendChild(avisoLi('Todavía no hay kubos.'));
            return;
        }

        kubos.forEach(kubo => {
            caja.appendChild(envolverLi(crearTarjetaKubo(kubo, registros, true, true, resumen)));
        });
    } catch (error) {
        limpiarHTML(caja);
        caja.appendChild(avisoLi(`No se pudo cargar la portada: ${error.message}`));
    }
}

// pintar la página de kubos
async function pintarKubos() {
    const lista = document.querySelector('#lista-kubos');
    limpiarHTML(lista);
    lista.appendChild(avisoLi('Cargando…'));

    try {
        const { kubos, registros, resumen, kubosConFecha } = await cargarDatos();

        // guardar los nombres y rellenar las casillas del filtro por kubo
        const cajaKubos = document.querySelector('#filtro-kubo');
        limpiarHTML(cajaKubos);
        kubos.forEach(kubo => {
            nombresKubos[kubo.id] = kubo.nombre;

            const etiqueta = document.createElement('label');
            etiqueta.className = 'chip-categoria';

            const casilla = document.createElement('input');
            casilla.className = 'u-visually-hidden';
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
            lista.appendChild(avisoLi('Todavía no hay kubos.'));
        } else {
            kubos.forEach(kubo => {
                lista.appendChild(envolverLi(crearTarjetaKubo(kubo, registros, true, false, resumen)));
            });
        }

        const listaFecha = document.querySelector('#lista-fecha');
        limpiarHTML(listaFecha);
        kubosConFecha.forEach(kuboFecha => {
            listaFecha.appendChild(envolverLi(crearTarjetaFecha(kuboFecha)));
        });
    } catch (error) {
        limpiarHTML(lista);
        lista.appendChild(avisoLi(`No se pudieron cargar los kubos: ${error.message}`));
    }
}

// pintar el detalle de un kubo (el id llega de la SPA; en kubo.html, del ?id=)
async function pintarDetalle(id) {
    const kuboId = id || new URLSearchParams(window.location.search).get('id');

    const contenedor = document.querySelector('#detalle-kubo');
    limpiarHTML(contenedor);
    const cargando = document.createElement('p');
    cargando.className = 'aviso';
    cargando.textContent = 'Cargando…';
    contenedor.appendChild(cargando);

    try {
        const { registros, resumen } = await cargarDatos();
        const kubo = await obtenerPorId('kubos', kuboId);

        limpiarHTML(contenedor);

        const dato = document.querySelector('#cabecera-dato');
        dato.textContent = kubo.nombre;

        const tituloDetalle = document.querySelector('#detalle-titulo'); // esta linea es nueva
        if (tituloDetalle) { // esta linea es nueva
            tituloDetalle.textContent = kubo.nombre; // esta linea es nueva
        } // esta linea es nueva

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
            // sección de la semana con su cabecera y su total (como en kubo-movil)
            const grupo = document.createElement('section');
            grupo.className = 'section semana';

            const cabecera = document.createElement('div');
            cabecera.className = 'section__header';

            const titulo = document.createElement('h2');
            titulo.className = 'text text--semana';
            titulo.textContent = `Semana ${semana} · ${rangoSemana(semana)}`;

            let total = 0;
            porSemana[semana].forEach(registro => {
                total += registro.importe;
            });

            const importe = document.createElement('p');
            importe.className = 'semana-total';
            importe.textContent = formatearEuros(total);

            cabecera.appendChild(titulo);
            cabecera.appendChild(importe);
            grupo.appendChild(cabecera);

            // gastos de esa semana
            const lista = document.createElement('ul');
            lista.className = 'o-stack registros-lista';
            lista.setAttribute('role', 'list');
            porSemana[semana].forEach(registro => {
                lista.appendChild(crearRegistro(registro));
            });
            grupo.appendChild(lista);
            contenedor.appendChild(grupo);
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

// crear la fila de un gasto filtrado: misma tarjeta de registro que en kubo-movil
function crearFilaGasto(gasto) {
    const fila = document.createElement('li');

    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--registro';

    const textos = document.createElement('div');
    textos.className = 'card__registro-textos';

    const concepto = document.createElement('h3');
    concepto.className = 'text text--heading-2';
    concepto.textContent = gasto.concepto;
    textos.appendChild(concepto);

    const meta = document.createElement('p');
    meta.className = 'card__meta';
    meta.textContent = `${nombresKubos[gasto.kuboId] || gasto.kuboId} · ${formatearFecha(gasto.fecha)}`;
    textos.appendChild(meta);

    const importe = document.createElement('p');
    importe.className = 'card__registro-importe';
    importe.textContent = `-${formatearEuros(gasto.importe)}`;

    tarjeta.appendChild(textos);
    tarjeta.appendChild(importe);
    fila.appendChild(tarjeta);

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
    document.querySelector('#tus-kubos').hidden = filtrando;
    document.querySelector('#kubos-con-fecha').hidden = filtrando;
    document.querySelector('#vista-gastos').hidden = !filtrando;

    if (filtrando) {
        pintarGastos();
    }
}

// enganchar los controles del buscador de Kubos (una sola vez)
let filtrosIniciados = false;

function iniciarFiltrosKubos() {
    if (filtrosIniciados) {
        return;
    }
    filtrosIniciados = true;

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
}

document.addEventListener('DOMContentLoaded', () => {
    // en la SPA, la vista la elige js/router.js
    if (document.body.classList.contains('spa')) {
        return;
    }

    iniciarFiltrosKubos();

    if (document.querySelector('#kubos-portada')) {
        pintarPortada();
    } else if (document.querySelector('#lista-kubos')) {
        pintarKubos();
    } else if (document.querySelector('#detalle-kubo')) {
        pintarDetalle();
    }
});
