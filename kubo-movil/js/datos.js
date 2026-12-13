/* exported pintarPortada, pintarKubos, pintarDetalle */
// Datos de la API falsa (json-server, db.json) pintados sobre el diseño de kubo-movil.
// Solo lectura de momento: portada, kubos y detalle. Las altas llegan después.
// Requiere js/almacen.js cargado antes (obtenerTodos / obtenerPorId).

// icono SVG propio por id de kubo; si no hay, se usa el emoji de la API
const ICONOS_KUBO = {
    comida: 'categoria-comida.svg',
    ocio: 'categoria-cine.svg',
    transporte: 'categoria-transporte.svg',
    ropa: 'categoria-ropa.svg',
    mascotas: 'categoria-perro.svg',
    suscripciones: 'categoria-suscripciones.svg',
    'regalo-maria': 'categoria-regalo.svg',
    veterinario: 'categoria-veterinario.svg'
};

function formatearEuros(numero) {
    return `${Number(numero).toLocaleString('es-ES', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    })} €`;
}

function formatearFechaCorta(fechaISO) {
    const fecha = new Date(`${fechaISO}T00:00:00`);
    if (Number.isNaN(fecha.getTime())) {
        return fechaISO;
    }
    const mes = fecha.toLocaleString('es-ES', { month: 'short' }).replace('.', '');
    return `${fecha.getDate()} ${mes}`;
}

function numeroSemana(fechaISO) {
    const dia = new Date(`${fechaISO}T00:00:00`).getDate();
    return Math.ceil((dia - 1) / 7);
}

function gastadoDelKubo(kuboId, registros) {
    return registros
        .filter(registro => registro.kuboId === kuboId)
        .reduce((total, registro) => total + Number(registro.importe), 0);
}

function gastadoDeLaSemana(kuboId, registros, semana) {
    return registros
        .filter(registro => registro.kuboId === kuboId && numeroSemana(registro.fecha) === semana)
        .reduce((total, registro) => total + Number(registro.importe), 0);
}

function crearIcono(kubo) {
    const archivo = ICONOS_KUBO[kubo.id];
    if (archivo) {
        const img = document.createElement('img');
        img.className = 'card__icon';
        img.src = `img/${archivo}`;
        img.alt = '';
        img.width = 32;
        img.height = 32;
        return img;
    }
    const emoji = document.createElement('span');
    emoji.className = 'card__icon';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = kubo.icono || '▣';
    emoji.style.fontSize = '1.75rem';
    emoji.style.lineHeight = '2rem';
    emoji.style.textAlign = 'center';
    return emoji;
}

async function cargarDatos() {
    const [kubos, registros, resumenes, kubosConFecha] = await Promise.all([
        obtenerTodos('kubos'),
        obtenerTodos('gastos'),
        obtenerTodos('resumen'),
        obtenerTodos('kubosConFecha')
    ]);
    return { kubos, registros, resumen: resumenes[0], kubosConFecha };
}

// tarjeta de kubo con el diseño de kubo-movil (enlace al detalle kubo.html?id=…)
function crearTarjetaKubo(kubo, registros, semanal, resumen) {
    const gastado = semanal
        ? gastadoDeLaSemana(kubo.id, registros, resumen.semana.actual)
        : gastadoDelKubo(kubo.id, registros);
    const tope = semanal ? kubo.presupuesto / resumen.semana.total : kubo.presupuesto;
    const porcentaje = tope > 0 ? Math.min(100, Math.round((gastado / tope) * 100)) : 0;

    const li = document.createElement('li');
    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--kubo';

    const enlace = document.createElement('a');
    enlace.className = 'card__enlace';
    enlace.href = `kubo.html?id=${kubo.id}`;
    enlace.setAttribute('aria-label', `Ver el detalle de ${kubo.nombre}`);

    const fila = document.createElement('div');
    fila.className = 'card__row';

    const info = document.createElement('div');
    info.className = 'card__info';

    const cabecera = document.createElement('div');
    cabecera.className = 'card__heading';
    cabecera.appendChild(crearIcono(kubo));
    const titulo = document.createElement('h3');
    titulo.className = 'card__title';
    titulo.textContent = kubo.nombre;
    cabecera.appendChild(titulo);

    const meta = document.createElement('p');
    meta.className = 'card__meta';
    meta.textContent = porcentaje >= 100
        ? 'Límite superado'
        : `${porcentaje}% usado ${semanal ? 'esta semana' : 'este mes'}`;

    // Orden en la tarjeta: nombre e icono, debajo el importe y debajo el % usado
    const importe = document.createElement('p');
    importe.className = 'card__amount';
    importe.textContent = formatearEuros(gastado);
    const resto = document.createElement('span');
    resto.className = 'card__amount-rest';
    resto.textContent = ` de ${formatearEuros(tope)}`;
    importe.appendChild(resto);

    info.appendChild(cabecera);
    info.appendChild(importe);
    info.appendChild(meta);

    fila.appendChild(info);

    const barra = document.createElement('div');
    barra.className = 'card__bar';
    barra.setAttribute('role', 'progressbar');
    barra.setAttribute('aria-label', `Progreso del kubo ${kubo.nombre}`);
    barra.setAttribute('aria-valuenow', String(porcentaje));
    barra.setAttribute('aria-valuemin', '0');
    barra.setAttribute('aria-valuemax', '100');
    const relleno = document.createElement('span');
    relleno.className = porcentaje < 50 ? 'card__fill card__fill--bajo' : 'card__fill';
    relleno.style.setProperty('--avance', `${porcentaje}%`);
    barra.appendChild(relleno);

    enlace.appendChild(fila);
    enlace.appendChild(barra);
    tarjeta.appendChild(enlace);
    li.appendChild(tarjeta);
    return li;
}

// kubo con fecha en Principal: concepto centrado a la izquierda, importe arriba a la derecha y día abajo
function crearTarjetaFecha(kuboFecha) {
    const li = document.createElement('li');
    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--kubo card--fecha';

    const fila = document.createElement('div');
    fila.className = 'card__row card__row--fecha-nueva';

    const cabecera = document.createElement('div');
    cabecera.className = 'card__heading';
    cabecera.appendChild(crearIcono(kuboFecha));
    const titulo = document.createElement('h3');
    titulo.className = 'card__title';
    titulo.textContent = kuboFecha.nombre;
    cabecera.appendChild(titulo);

    const lado = document.createElement('div');
    lado.className = 'card__fecha-lado';
    const importe = document.createElement('p');
    importe.className = 'card__fecha-importe';
    importe.textContent = formatearEuros(kuboFecha.importe);
    const dia = document.createElement('p');
    dia.className = 'card__fecha';
    dia.textContent = `dia ${kuboFecha.dia}`;
    lado.appendChild(importe);
    lado.appendChild(dia);

    fila.appendChild(cabecera);
    fila.appendChild(lado);
    tarjeta.appendChild(fila);
    li.appendChild(tarjeta);
    return li;
}

// kubo con fecha en la página Kubos (estructura móvil: concepto e importe juntos)
function crearTarjetaFechaMovil(kuboFecha) {
    const li = document.createElement('li');
    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--kubo card--fecha';

    const fila = document.createElement('div');
    fila.className = 'card__row';

    const cabecera = document.createElement('div');
    cabecera.className = 'card__heading';
    cabecera.appendChild(crearIcono(kuboFecha));
    const titulo = document.createElement('h3');
    titulo.className = 'card__title';
    titulo.textContent = `${kuboFecha.nombre} · ${formatearEuros(kuboFecha.importe)}`;
    cabecera.appendChild(titulo);

    const dia = document.createElement('p');
    dia.className = 'card__fecha';
    dia.textContent = `dia ${kuboFecha.dia}`;

    fila.appendChild(cabecera);
    fila.appendChild(dia);
    tarjeta.appendChild(fila);
    li.appendChild(tarjeta);
    return li;
}

function vaciarLista(lista, texto) {
    lista.textContent = '';
    if (texto) {
        const aviso = document.createElement('li');
        const parrafo = document.createElement('p');
        parrafo.className = 'card__meta';
        parrafo.textContent = texto;
        aviso.appendChild(parrafo);
        lista.appendChild(aviso);
    }
}

// ---- Portada (index.html) ----
async function pintarPortada() {
    const listaKubos = document.querySelector('.o-grid--principal-web');
    const listaFecha = document.querySelector('.kubos-fecha-principal .o-grid--fecha-web');
    try {
        const { kubos, registros, resumen, kubosConFecha } = await cargarDatos();

        document.querySelector('#resumen-cantidad').textContent = formatearEuros(resumen.disponibleSemana);
        const detalle = `Del ${resumen.semana.desde} al ${resumen.semana.hasta}`;
        document.querySelectorAll('#resumen-detalle, .saldo-fecha-web').forEach(el => {
            el.textContent = detalle;
        });

        const ritmo = document.querySelector('.card--saldo .mensaje-ritmo');
        ritmo.classList.remove('mensaje-ritmo--success', 'mensaje-ritmo--warning', 'mensaje-ritmo--error');
        ritmo.classList.add(resumen.buenRitmo ? 'mensaje-ritmo--success' : 'mensaje-ritmo--warning');
        const textoMovil = ritmo.querySelector('.ritmo-texto-movil');
        if (textoMovil) {
            textoMovil.textContent = resumen.buenRitmo ? 'Vas bien esta semana' : 'Revisa tu ritmo semanal';
        }
        const spanWeb = ritmo.querySelector('.mensaje-ritmo__texto .u-desktop-only');
        if (spanWeb) {
            spanWeb.textContent = resumen.buenRitmo ? 'Vas bien · por encima del ritmo' : 'Vas mal · por debajo del ritmo';
        }

        const ritmoSemanal = (resumen.ingresos - resumen.gastosFijos - resumen.objetivoAhorro) / resumen.semana.total;
        const gastadoSemana = registros
            .filter(registro => numeroSemana(registro.fecha) === resumen.semana.actual)
            .reduce((total, registro) => total + Number(registro.importe), 0);
        document.querySelector('#ritmo-sem').textContent = formatearEuros(ritmoSemanal);
        document.querySelector('#ritmo-diario').textContent = `≈ ${formatearEuros(ritmoSemanal / 7)}`;
        document.querySelector('#llevas-dia').textContent = `≈ ${formatearEuros(gastadoSemana / 7)}`;

        // kubos de la semana (la fila hace scroll en horizontal si hay más de 4)
        const nuevoKubo = listaKubos.querySelector(':scope > li:has(.card--nuevo-kubo)');
        listaKubos.textContent = '';
        if (kubos.length === 0) {
            vaciarLista(listaKubos, 'Todavía no hay kubos.');
        } else {
            kubos.forEach(kubo => listaKubos.appendChild(crearTarjetaKubo(kubo, registros, true, resumen)));
        }
        if (nuevoKubo) {
            listaKubos.appendChild(nuevoKubo);
        }

        // kubos con fecha
        const nuevoFecha = listaFecha.querySelector(':scope > li > .card--nuevo-fecha');
        const liNuevoFecha = nuevoFecha ? nuevoFecha.closest('li') : null;
        listaFecha.textContent = '';
        kubosConFecha.forEach(kuboFecha => listaFecha.appendChild(crearTarjetaFecha(kuboFecha)));
        if (liNuevoFecha) {
            listaFecha.appendChild(liNuevoFecha);
        }

        // colchón y ahorro del mes
        document.querySelector('#ahorro-colchon').textContent = formatearEuros(resumen.colchon);
        document.querySelector('#colchon-pie').textContent = resumen.colchon === 0
            ? 'Intacto este mes'
            : `de ${formatearEuros(resumen.colchonObjetivo)} de objetivo`;
        const porcentajeAhorro = resumen.objetivoAhorro > 0
            ? Math.round((resumen.ahorroMesActual / resumen.objetivoAhorro) * 100)
            : 0;
        document.querySelector('#ahorro-mes').textContent = formatearEuros(resumen.ahorroMesActual);
        document.querySelector('#ahorro-mes-meta').textContent =
            `de ${formatearEuros(resumen.objetivoAhorro)}  ·  ${porcentajeAhorro}%`;

        // registro rápido: todos los kubos en fila con scroll; al pulsar uno se elige
        const cajaRegistro = document.querySelector('.registro-rapido__kubos');
        if (cajaRegistro) {
            cajaRegistro.textContent = '';
            kubos.forEach((kubo, indice) => {
                const libres = kubo.presupuesto - gastadoDelKubo(kubo.id, registros);
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = indice === 0
                    ? 'registro-rapido__kubo registro-rapido__kubo--seleccionado'
                    : 'registro-rapido__kubo';
                chip.dataset.nombre = kubo.nombre;
                chip.setAttribute('aria-pressed', String(indice === 0));
                const nombre = document.createElement('span');
                nombre.className = 'registro-rapido__nombre';
                const icono = crearIcono(kubo);
                if (icono.tagName === 'IMG') {
                    icono.className = 'registro-rapido__icono';
                } else {
                    icono.className = 'registro-rapido__icono';
                    icono.style.fontSize = '1.15rem';
                    icono.style.lineHeight = '1.25rem';
                }
                nombre.appendChild(icono);
                const textoNombre = document.createElement('span');
                textoNombre.className = 'registro-rapido__nombre-texto';
                textoNombre.textContent = kubo.nombre;
                nombre.appendChild(textoNombre);
                const libresP = document.createElement('span');
                libresP.className = 'registro-rapido__libres';
                libresP.textContent = `${formatearEuros(libres)} libres`;
                chip.appendChild(nombre);
                chip.appendChild(libresP);
                cajaRegistro.appendChild(chip);
            });
            const botonGuardar = document.querySelector('.button--registro-rapido');
            if (botonGuardar && kubos[0]) {
                botonGuardar.textContent = `Guardar gasto en ${kubos[0].nombre}`;
            }
            cajaRegistro.addEventListener('click', evento => {
                const chip = evento.target.closest('.registro-rapido__kubo');
                if (!chip) {
                    return;
                }
                cajaRegistro.querySelectorAll('.registro-rapido__kubo--seleccionado').forEach(el => {
                    el.classList.remove('registro-rapido__kubo--seleccionado');
                    el.setAttribute('aria-pressed', 'false');
                });
                chip.classList.add('registro-rapido__kubo--seleccionado');
                chip.setAttribute('aria-pressed', 'true');
                if (botonGuardar) {
                    botonGuardar.textContent = `Guardar gasto en ${chip.dataset.nombre}`;
                }
            });
        }

        // últimos movimientos (los 3 gastos más recientes)
        const nombres = {};
        kubos.forEach(kubo => { nombres[kubo.id] = kubo.nombre; });
        const listaUltimos = document.querySelector('.ultimos__lista');
        if (listaUltimos) {
            listaUltimos.textContent = '';
            [...registros]
                .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
                .slice(0, 3)
                .forEach(gasto => {
                    const fila = document.createElement('li');
                    fila.className = 'ultimos__fila';
                    [gasto.concepto, nombres[gasto.kuboId] || gasto.kuboId, formatearFechaCorta(gasto.fecha)]
                        .forEach(texto => {
                            const span = document.createElement('span');
                            span.textContent = texto;
                            fila.appendChild(span);
                        });
                    const importe = document.createElement('span');
                    importe.className = 'ultimos__importe';
                    importe.textContent = formatearEuros(gasto.importe);
                    fila.appendChild(importe);
                    listaUltimos.appendChild(fila);
                });
        }
    } catch (error) {
        const ritmo = document.querySelector('.card--saldo .mensaje-ritmo');
        if (ritmo) {
            const spanWeb = ritmo.querySelector('.mensaje-ritmo__texto .u-desktop-only');
            if (spanWeb) {
                spanWeb.textContent = `Sin datos: ${error.message}`;
            }
        }
        vaciarLista(listaKubos, `No se pudieron cargar los kubos: ${error.message}`);
    }
}

// ---- Filtro de gastos de la página de Kubos (de entorno-cliente, adaptado) ----
let ultimaBusquedaFiltro = 0;
let nombresParaFiltro = {};

function kubosMarcadosFiltro() {
    return [...document.querySelectorAll('#filtro-kubo input:checked')].map(casilla => casilla.value);
}

function hayFiltroActivo() {
    return document.querySelector('#buscar').value.trim() !== '' ||
        kubosMarcadosFiltro().length > 0 ||
        document.querySelector('#importe-min').value !== '' ||
        document.querySelector('#importe-max').value !== '';
}

function parametrosActualesFiltro() {
    const parametros = {};
    const buscar = document.querySelector('#buscar').value.trim();
    if (buscar !== '') {
        parametros.q = buscar;
    }
    const kubosFiltrados = kubosMarcadosFiltro();
    if (kubosFiltrados.length > 0) {
        parametros.kuboId = kubosFiltrados; // json-server los une con «o» al repetir la clave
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

async function pintarGastosFiltro() {
    const busqueda = ++ultimaBusquedaFiltro;
    const lista = document.querySelector('#lista-gastos');
    const vacio = document.querySelector('#sin-gastos');
    const estado = document.querySelector('#estado-gastos');
    lista.textContent = '';
    vacio.hidden = true;
    estado.textContent = 'Cargando…';
    estado.hidden = false;
    try {
        const gastos = await obtenerTodos('gastos', parametrosActualesFiltro());
        if (busqueda !== ultimaBusquedaFiltro) {
            return; // llegó una respuesta vieja: no pintar encima de la nueva
        }
        gastos.forEach(gasto => {
            const li = document.createElement('li');
            const tarjeta = document.createElement('article');
            tarjeta.className = 'card card--registro';
            const textos = document.createElement('div');
            textos.className = 'card__registro-textos';
            const concepto = document.createElement('h3');
            concepto.className = 'text text--heading-2';
            concepto.textContent = gasto.concepto;
            const meta = document.createElement('p');
            meta.className = 'card__meta';
            meta.textContent = `${nombresParaFiltro[gasto.kuboId] || gasto.kuboId} · ${formatearFechaCorta(gasto.fecha)}`;
            textos.appendChild(concepto);
            textos.appendChild(meta);
            const importe = document.createElement('p');
            importe.className = 'card__registro-importe';
            importe.textContent = `-${formatearEuros(gasto.importe)}`;
            tarjeta.appendChild(textos);
            tarjeta.appendChild(importe);
            li.appendChild(tarjeta);
            lista.appendChild(li);
        });
        vacio.hidden = gastos.length > 0;
        document.querySelector('#contador-gastos').textContent =
            gastos.length === 1 ? '1 gasto' : `${gastos.length} gastos`;
        estado.hidden = true;
    } catch (error) {
        if (busqueda === ultimaBusquedaFiltro) {
            estado.textContent = `No se pudieron cargar los gastos: ${error.message}`;
        }
    }
}

function alternarVistaFiltro() {
    const activo = hayFiltroActivo();
    document.querySelector('#tus-kubos').dataset.filtrando = String(activo);
    document.querySelector('#vista-gastos').hidden = !activo;
    // Mientras se filtra, los gastos ocupan el hueco de la rejilla de kubos
    document.querySelector('.o-grid--kubos-web').hidden = activo;
    if (activo) {
        pintarGastosFiltro();
    }
}

function enlazarFiltrosKubos() {
    if (document.body.dataset.filtroEnlazado) {
        return;
    }
    document.body.dataset.filtroEnlazado = '1';
    const boton = document.querySelector('#abrir-filtro');
    const panel = document.querySelector('#panel-filtro');
    boton.addEventListener('click', () => {
        const estabaOculto = panel.hidden;
        panel.hidden = !estabaOculto;
        boton.setAttribute('aria-expanded', String(estabaOculto));
    });
    document.addEventListener('click', evento => {
        if (!evento.target.closest('#panel-filtro, #abrir-filtro')) {
            panel.hidden = true;
            boton.setAttribute('aria-expanded', 'false');
        }
    });
    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape' && !panel.hidden) {
            panel.hidden = true;
            boton.setAttribute('aria-expanded', 'false');
            boton.focus();
        }
    });
    ['#buscar', '#filtro-kubo', '#importe-min', '#importe-max', '#orden'].forEach(selector => {
        const control = document.querySelector(selector);
        control.addEventListener('input', alternarVistaFiltro);
        control.addEventListener('change', alternarVistaFiltro);
    });
}

// ---- Página de kubos (kubos.html) ----
async function pintarKubos() {
    enlazarFiltrosKubos();
    const lista = document.querySelector('.o-grid--kubos-web');
    const listaFecha = document.querySelector('.kubos-fecha .o-grid--fecha-web');
    try {
        const { kubos, registros, resumen, kubosConFecha } = await cargarDatos();

        const presupuestoTotal = kubos.reduce((total, kubo) => total + Number(kubo.presupuesto), 0);
        const gastadoTotal = registros.reduce((total, registro) => total + Number(registro.importe), 0);

        document.querySelector('#total-mes').textContent = formatearEuros(presupuestoTotal - gastadoTotal);
        document.querySelector('#gastado-mes').textContent =
            `de ${formatearEuros(presupuestoTotal)} · ${formatearEuros(gastadoTotal)} gastados este mes`;
        document.querySelector('#total-presupuesto').textContent = formatearEuros(presupuestoTotal);
        document.querySelector('#total-gastado').textContent = formatearEuros(gastadoTotal);

        lista.textContent = '';
        if (kubos.length === 0) {
            vaciarLista(lista, 'Todavía no hay kubos.');
        } else {
            kubos.forEach(kubo => lista.appendChild(crearTarjetaKubo(kubo, registros, false, resumen)));
        }

        listaFecha.textContent = '';
        kubosConFecha.forEach(kuboFecha => listaFecha.appendChild(crearTarjetaFechaMovil(kuboFecha)));

        // casillas del filtro por kubo (varios a la vez; ninguna marcada = todos)
        nombresParaFiltro = {};
        const cajaKubos = document.querySelector('#filtro-kubo');
        cajaKubos.textContent = '';
        kubos.forEach(kubo => {
            nombresParaFiltro[kubo.id] = kubo.nombre;
            const etiqueta = document.createElement('label');
            etiqueta.className = 'chip-categoria';
            const casilla = document.createElement('input');
            casilla.className = 'u-visually-hidden';
            casilla.type = 'checkbox';
            casilla.value = kubo.id;
            etiqueta.appendChild(casilla);
            etiqueta.appendChild(document.createTextNode(kubo.nombre));
            cajaKubos.appendChild(etiqueta);
        });

        // Si vienes del «Ver todo» de la Principal (kubos.html#…), recoloca en la sección:
        // el salto por ancla ocurre antes de pintar y la sección se ha desplazado
        const destino = document.getElementById(window.location.hash.slice(1));
        if (destino) {
            destino.scrollIntoView();
        }
    } catch (error) {
        vaciarLista(lista, `No se pudieron cargar los kubos: ${error.message}`);
    }
}

// ---- Detalle de un kubo (kubo.html?id=…) ----
function rangoSemana(semana) {
    const inicio = (semana - 1) * 7 + 1;
    const fin = Math.min(semana * 7, 30);
    return `${inicio}-${fin} MES`;
}

async function pintarDetalle() {
    const contenedor = document.querySelector('#detalle-kubo');
    const parametros = new URLSearchParams(window.location.search);
    const id = parametros.get('id');
    if (!id) {
        contenedor.textContent = 'Falta el kubo en la dirección (kubo.html?id=…).';
        return;
    }
    try {
        const [kubo, { registros, resumen }] = await Promise.all([
            obtenerPorId('kubos', id),
            cargarDatos()
        ]);

        document.title = `${kubo.nombre} · KUBO`;
        document.querySelector('#detalle-titulo').textContent = kubo.nombre;
        document.querySelector('#detalle-subtitulo').textContent = 'Controla los gastos de esta categoría.';
        const iconoTitulo = document.querySelector('#detalle-titulo-icono');
        const archivoTitulo = ICONOS_KUBO[kubo.id];
        if (archivoTitulo) {
            iconoTitulo.src = `img/${archivoTitulo}`;
        } else {
            const emojiTitulo = crearIcono(kubo);
            emojiTitulo.className = 'detalle-titulo__icono';
            emojiTitulo.style.fontSize = '2rem';
            emojiTitulo.style.lineHeight = '2.25rem';
            emojiTitulo.style.textAlign = 'center';
            iconoTitulo.replaceWith(emojiTitulo);
        }
        const botonRegistrar = document.querySelector('#detalle-registrar');
        botonRegistrar.textContent = `+ Registrar en ${kubo.nombre}`;
        botonRegistrar.href = `registrar-gasto.html?kubo=${kubo.id}`;

        const icono = document.querySelector('#detalle-icono');
        const archivo = ICONOS_KUBO[kubo.id];
        if (archivo) {
            icono.src = `img/${archivo}`;
        } else {
            icono.replaceWith(crearIcono(kubo));
        }

        const gastado = gastadoDelKubo(kubo.id, registros);
        const porcentaje = kubo.presupuesto > 0 ? Math.min(100, Math.round((gastado / kubo.presupuesto) * 100)) : 0;
        document.querySelector('.pagina--comida .card--kubo').setAttribute('aria-label', `Gastado en ${kubo.nombre}`);
        document.querySelector('#detalle-meta').textContent = (porcentaje >= 100
            ? 'Límite superado este mes'
            : `${porcentaje}% del presupuesto del mes`) + ` · Semana ${resumen.semana.actual} de ${resumen.semana.total}`;
        const cantidad = document.querySelector('#detalle-cantidad');
        // Parte entera en el color del importe; desde la coma (o el € si no hay decimales), en dorado
        const textoCantidad = formatearEuros(gastado);
        const indiceComa = textoCantidad.indexOf(',');
        const parteEntera = indiceComa >= 0 ? textoCantidad.slice(0, indiceComa) : textoCantidad.replace(' €', '');
        const parteResto = indiceComa >= 0 ? textoCantidad.slice(indiceComa) : ' €';
        cantidad.textContent = parteEntera;
        const restoDorados = document.createElement('span');
        restoDorados.className = 'card__amount-resto';
        restoDorados.textContent = parteResto;
        cantidad.appendChild(restoDorados);
        const resto = document.createElement('span');
        resto.className = 'card__amount-rest';
        resto.textContent = ` de ${formatearEuros(kubo.presupuesto)}`;
        cantidad.appendChild(resto);

        const barra = document.querySelector('#detalle-barra');
        barra.setAttribute('aria-label', `Progreso del kubo ${kubo.nombre}`);
        barra.setAttribute('aria-valuenow', String(porcentaje));
        const relleno = document.querySelector('#detalle-relleno');
        relleno.className = porcentaje < 50 ? 'card__fill card__fill--bajo' : 'card__fill';
        relleno.style.setProperty('--avance', `${porcentaje}%`);

        // Ritmos del kubo, como en la Principal: el semanal de su presupuesto, el
        // diario que le toca y tu ritmo diario real (gastado esta semana / 7)
        const ritmoSemanalKubo = kubo.presupuesto / resumen.semana.total;
        document.querySelector('#dato-ritmo').textContent = formatearEuros(ritmoSemanalKubo);
        document.querySelector('#dato-ritmo-diario').textContent = `≈ ${formatearEuros(ritmoSemanalKubo / 7)}`;
        document.querySelector('#dato-tu-ritmo').textContent =
            `≈ ${formatearEuros(gastadoDeLaSemana(kubo.id, registros, resumen.semana.actual) / 7)}`;

        // gastos del kubo agrupados por semana, de la más nueva a la más vieja
        contenedor.textContent = '';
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
        const semanas = Object.keys(porSemana).sort((a, b) => b - a);
        if (semanas.length === 0) {
            const vacio = document.createElement('p');
            vacio.className = 'text text--principal';
            vacio.textContent = 'Este kubo todavía no tiene gastos.';
            contenedor.appendChild(vacio);
            return;
        }
        semanas.forEach((semana, indice) => {
            const gastosSemana = porSemana[semana].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
            const total = gastosSemana.reduce((suma, gasto) => suma + Number(gasto.importe), 0);

            const seccion = document.createElement('section');
            seccion.className = indice === 0 ? 'section semana' : 'section semana semana--siguiente';
            const tituloId = `semana-${semana}-title`;
            seccion.setAttribute('aria-labelledby', tituloId);

            const cabecera = document.createElement('div');
            cabecera.className = 'section__header';
            const titulo = document.createElement('h2');
            titulo.id = tituloId;
            titulo.className = 'text text--semana';
            titulo.textContent = `SEMANA ${semana} · ${rangoSemana(Number(semana))}`;
            const totalP = document.createElement('p');
            totalP.className = 'semana-total';
            totalP.textContent = formatearEuros(total);
            cabecera.appendChild(titulo);
            cabecera.appendChild(totalP);

            const lista = document.createElement('ul');
            lista.className = 'o-stack registros-lista';
            lista.setAttribute('role', 'list');
            gastosSemana.forEach(gasto => {
                const li = document.createElement('li');
                const tarjeta = document.createElement('article');
                tarjeta.className = 'card card--registro';
                const textos = document.createElement('div');
                textos.className = 'card__registro-textos';
                const concepto = document.createElement('h3');
                concepto.className = 'text text--heading-2';
                concepto.textContent = gasto.concepto;
                const fecha = document.createElement('p');
                fecha.className = 'card__meta';
                fecha.textContent = formatearFechaCorta(gasto.fecha);
                textos.appendChild(concepto);
                textos.appendChild(fecha);
                const importe = document.createElement('p');
                importe.className = 'card__registro-importe';
                importe.textContent = `-${formatearEuros(gasto.importe)}`;
                tarjeta.appendChild(textos);
                tarjeta.appendChild(importe);
                li.appendChild(tarjeta);
                lista.appendChild(li);
            });

            seccion.appendChild(cabecera);
            seccion.appendChild(lista);
            contenedor.appendChild(seccion);
        });
    } catch (error) {
        contenedor.textContent = `No se pudo cargar el kubo: ${error.message}`;
    }
}

// ---- Revisión (revision.html): qué gasto fijo ha variado y cuánto ----
async function pintarRevision() {
    const pill = document.querySelector('.card--informe .mensaje-ritmo');
    try {
        const [gastosFijos, resumenes, kubos, registros] = await Promise.all([
            obtenerTodos('gastosFijos'),
            obtenerTodos('resumen'),
            obtenerTodos('kubos'),
            obtenerTodos('gastos')
        ]);
        const resumen = resumenes[0];
        // Dos formas de llevar los gastos fijos:
        // - desglosados: se suman previsto y real de cada concepto (gastosFijos)
        // - sin desglosar: total previsto del mes anterior (resumen.gastosFijos)
        //   frente al total nuevo que ha puesto el usuario (resumen.gastosFijosReal)
        const desglosado = gastosFijos.length > 0;
        const totalPrevisto = desglosado
            ? gastosFijos.reduce((total, gasto) => total + Number(gasto.previsto), 0)
            : Number(resumen.gastosFijos) || 0;
        const totalReal = desglosado
            ? gastosFijos.reduce((total, gasto) => total + Number(gasto.real), 0)
            : Number(resumen.gastosFijosReal ?? resumen.gastosFijos) || 0;
        const diferencia = totalReal - totalPrevisto;
        const variado = desglosado
            ? [...gastosFijos].sort((a, b) =>
                Math.abs(b.real - b.previsto) - Math.abs(a.real - a.previsto))[0]
            : null;

        // informe del móvil: el concepto que ha variado; sin desglose, el total
        {
            const tituloInforme = desglosado && variado ? variado.concepto.toUpperCase() : 'GASTOS FIJOS';
            const realInforme = desglosado && variado ? variado.real : totalReal;
            const previstoInforme = desglosado && variado ? variado.previsto : totalPrevisto;
            document.querySelector('#informe-title').textContent = `${tituloInforme} · MES`;
            const cifra = document.querySelector('#informe-cifra');
            cifra.textContent = `${formatearEuros(realInforme)} `;
            const previsto = document.createElement('span');
            previsto.className = 'card__informe-previsto';
            previsto.textContent = `(previsto ${formatearEuros(previstoInforme)})`;
            cifra.appendChild(previsto);
        }

        // píldora: roja si el real supera lo previsto, verde si es menor y neutra si es igual
        const textoPill = pill.querySelector('.mensaje-ritmo__texto');
        pill.classList.remove('mensaje-ritmo--warning', 'mensaje-ritmo--success', 'mensaje-ritmo--error', 'mensaje-ritmo--neutro');
        if (diferencia > 0) {
            pill.classList.add('mensaje-ritmo--error');
            textoPill.textContent = `${formatearEuros(diferencia)} más de lo esperado`;
        } else if (diferencia < 0) {
            pill.classList.add('mensaje-ritmo--success');
            textoPill.textContent = `${formatearEuros(Math.abs(diferencia))} menos de lo esperado`;
        } else {
            pill.classList.add('mensaje-ritmo--neutro');
            textoPill.textContent = 'Sin diferencias este mes';
        }

        // cifras de escritorio: previsto, real y diferencia de los gastos fijos
        document.querySelector('#cifra-previsto').textContent = formatearEuros(totalPrevisto);
        document.querySelector('#cifra-real').textContent = formatearEuros(totalReal);
        document.querySelector('#cifra-diferencia').textContent =
            diferencia > 0 ? `+${formatearEuros(diferencia)}` : formatearEuros(diferencia);

        // la tarjeta de la diferencia va en el mismo color que la píldora:
        // roja si te pasas, verde si te sobra y dorada (igual que siempre) si es 0
        const tarjetaDiferencia = document.querySelector('.card--revision-cifra--diferencia');
        if (tarjetaDiferencia) {
            tarjetaDiferencia.classList.remove(
                'card--revision-cifra--diferencia--error',
                'card--revision-cifra--diferencia--success'
            );
            if (diferencia > 0) {
                tarjetaDiferencia.classList.add('card--revision-cifra--diferencia--error');
            } else if (diferencia < 0) {
                tarjetaDiferencia.classList.add('card--revision-cifra--diferencia--success');
            }
        }

        const seccionRestar = document.querySelector('#restar-title').closest('section');
        const tarjetaAprende = document.querySelector('.card--aprende');
        const tituloPagina = document.querySelector('.pagina-titulo');
        const subtituloPagina = document.querySelector('.pagina-subtitulo');
        if (diferencia === 0) {
            if (tituloPagina) {
                tituloPagina.textContent = 'Sin diferencias este mes';
            }
            if (subtituloPagina) {
                subtituloPagina.textContent = 'Tus gastos fijos coinciden con lo previsto.';
            }
            seccionRestar.hidden = true;
            tarjetaAprende.hidden = true;
            return;
        }

        const cantidad = Math.abs(diferencia);
        const sobraDinero = diferencia < 0;
        // Kubos ordenados por el dinero que les queda por gastar (presupuesto − gastado):
        // al restar va primero el que más libres tiene (se puede recortar sin bajar
        // de lo ya gastado); al añadir, el que menos libres tiene (el que más lo necesita)
        const libresDelKubo = kubo => kubo.presupuesto - gastadoDelKubo(kubo.id, registros);
        const kubosOrdenados = [...kubos].sort((a, b) => sobraDinero
            ? libresDelKubo(a) - libresDelKubo(b)
            : libresDelKubo(b) - libresDelKubo(a));
        const kuboRecomendado = kubosOrdenados[0];

        // cabecera y título de las opciones según el sentido de la diferencia
        if (tituloPagina) {
            tituloPagina.textContent = sobraDinero ? 'Un gasto ha bajado' : 'Un gasto ha variado';
        }
        if (subtituloPagina) {
            subtituloPagina.textContent = sobraDinero
                ? 'Revisa el ajuste de este mes y elige qué hacer con el dinero que sobra.'
                : 'Revisa el ajuste de este mes y elige de dónde sale la diferencia.';
        }
        document.querySelector('#restar-title').textContent = sobraDinero
            ? `¿Qué hacemos con esos ${formatearEuros(cantidad)} de más?`
            : `¿De dónde restamos esos ${formatearEuros(cantidad)}?`;

        if (sobraDinero) {
            // te sobra dinero: repartirlo entre colchón, semana, un kubo o el ahorro
            document.querySelector('#opcion-colchon-titulo').textContent = 'Añadir al colchón';
            document.querySelector('#opcion-colchon-desc').textContent =
                `Tu colchón pasaría de ${formatearEuros(resumen.colchon)} a ${formatearEuros(resumen.colchon + cantidad)}`;
            document.querySelector('#opcion-flexibles-desc').textContent =
                `Tu semana subiría a ${formatearEuros(resumen.disponibleSemana + cantidad)}`;
            document.querySelector('#opcion-kubo-titulo').textContent = 'Añadir a un Kubo';
            document.querySelector('#opcion-kubo-desc').textContent =
                `${kuboRecomendado.nombre} pasaría de ${formatearEuros(kuboRecomendado.presupuesto)} a ${formatearEuros(kuboRecomendado.presupuesto + cantidad)} este mes`;
            document.querySelector('#opcion-ahorro-titulo').textContent = 'Aumentar el ahorro';
            document.querySelector('#opcion-ahorro-desc').textContent =
                `Ahorro pasaría de ${formatearEuros(resumen.objetivoAhorro)} a ${formatearEuros(resumen.objetivoAhorro + cantidad)} este mes`;
        } else {
            // te pasas de lo previsto: elegir de dónde recortar la diferencia
            document.querySelector('#opcion-colchon-titulo').textContent = 'Colchón de imprevistos';
            document.querySelector('#opcion-colchon-desc').textContent = resumen.colchon >= cantidad
                ? `Quedan ${formatearEuros(resumen.colchon)} de colchón y tu semana no cambia`
                : `Tu colchón cubre ${formatearEuros(resumen.colchon)} de los ${formatearEuros(cantidad)}`;
            document.querySelector('#opcion-flexibles-desc').textContent =
                `Bajaría tu semana a ${formatearEuros(Math.max(0, resumen.disponibleSemana - cantidad))}`;
            document.querySelector('#opcion-kubo-titulo').textContent = 'Recortar de algún Kubo';
            document.querySelector('#opcion-kubo-desc').textContent =
                `${kuboRecomendado.nombre} pasaría de ${formatearEuros(kuboRecomendado.presupuesto)} a ${formatearEuros(Math.max(0, kuboRecomendado.presupuesto - cantidad))} este mes`;
            document.querySelector('#opcion-ahorro-titulo').textContent = 'Recortar de ahorro';
            document.querySelector('#opcion-ahorro-desc').textContent =
                `Ahorro pasaría de ${formatearEuros(resumen.objetivoAhorro)} a ${formatearEuros(Math.max(0, resumen.objetivoAhorro - cantidad))} este mes`;
        }

        // aprende: ajustar la previsión del mes que viene al gasto detectado
        {
            const conceptoAprende = desglosado && variado ? variado.concepto.toLowerCase() : 'gastos fijos';
            const realAprende = desglosado && variado ? variado.real : totalReal;
            document.querySelector('#aprende-texto').textContent = sobraDinero
                ? `¿Bajamos la previsión de ${conceptoAprende} a ${formatearEuros(realAprende)}? Así, para el mes que viene, ya lo tienes en cuenta.`
                : `¿Subimos la previsión de ${conceptoAprende} a ${formatearEuros(realAprende)}? Así, para el mes que viene, ya lo tienes en cuenta.`;
            const casillaAprende = tarjetaAprende.querySelector('.choice__control');
            if (casillaAprende) {
                casillaAprende.setAttribute('aria-label', `Aplicar el ajuste de la previsión de ${conceptoAprende} a ${formatearEuros(realAprende)} para el mes que viene`);
            }
        }

        // «Ahora no»: descarta el ajuste de este mes (la casilla queda desmarcada)
        const botonAhoraNo = document.querySelector('#aprende-ahora-no');
        if (botonAhoraNo && !botonAhoraNo.dataset.enlazado) {
            botonAhoraNo.dataset.enlazado = 'true';
            botonAhoraNo.addEventListener('click', () => {
                const casilla = tarjetaAprende.querySelector('.choice__control');
                if (casilla) {
                    casilla.checked = false;
                }
                tarjetaAprende.hidden = true;
            });
        }

        // elegir de dónde restar: una sola opción marcada (la recomendada, de entrada)
        const opciones = document.querySelectorAll('.card--opcion');
        opciones.forEach(opcion => opcion.setAttribute('aria-pressed', 'false'));
        const recomendada = document.querySelector('.card--recomendado') || opciones[0];
        if (recomendada) {
            recomendada.classList.add('card--opcion--elegida');
            recomendada.setAttribute('aria-pressed', 'true');
        }

        // selector de Kubo: se abre al marcar «Recortar/Añadir a un Kubo» y pinta
        // todos los Kubos (el más recomendable, preseleccionado y con etiqueta, es el del resumen)
        const panelKubos = document.querySelector('#panel-kubos');
        const listaKubos = document.querySelector('#lista-kubos-revision');
        const botonKubo = document.querySelector('#opcion-kubo-titulo')?.closest('.card--opcion');
        const mostrarPanelKubos = mostrar => {
            if (panelKubos) {
                panelKubos.hidden = !mostrar;
            }
            if (botonKubo) {
                botonKubo.setAttribute('aria-expanded', String(mostrar));
            }
        };
        const actualizarDescKubo = kubo => {
            document.querySelector('#opcion-kubo-desc').textContent = sobraDinero
                ? `${kubo.nombre} pasaría de ${formatearEuros(kubo.presupuesto)} a ${formatearEuros(kubo.presupuesto + cantidad)} este mes`
                : `${kubo.nombre} pasaría de ${formatearEuros(kubo.presupuesto)} a ${formatearEuros(Math.max(0, kubo.presupuesto - cantidad))} este mes`;
        };
        if (panelKubos && listaKubos) {
            document.querySelector('#revision-kubos-titulo').textContent = sobraDinero
                ? `Elige a qué Kubo añadir esos ${formatearEuros(cantidad)} de más:`
                : `Elige de qué Kubo restar esos ${formatearEuros(cantidad)}:`;
            listaKubos.textContent = '';
            kubosOrdenados.forEach((kubo, indice) => {
                const gastado = gastadoDelKubo(kubo.id, registros);
                const item = document.createElement('li');
                const boton = document.createElement('button');
                boton.type = 'button';
                boton.className = 'revision-kubo' + (indice === 0 ? ' revision-kubo--elegido' : '');
                boton.setAttribute('aria-pressed', indice === 0 ? 'true' : 'false');
                boton.dataset.kuboId = kubo.id;
                const textos = document.createElement('span');
                textos.className = 'revision-kubo__textos';
                const nombre = document.createElement('span');
                nombre.className = 'revision-kubo__nombre';
                nombre.textContent = kubo.nombre;
                const detalle = document.createElement('span');
                detalle.className = 'revision-kubo__detalle';
                detalle.textContent = `${formatearEuros(kubo.presupuesto)} de presupuesto · ${formatearEuros(gastado)} gastados · ${formatearEuros(libresDelKubo(kubo))} libres`;
                textos.append(nombre, detalle);
                boton.append(crearIcono(kubo), textos);
                if (indice === 0) {
                    const etiqueta = document.createElement('span');
                    etiqueta.className = 'revision-kubo__etiqueta';
                    etiqueta.textContent = 'RECOMENDADO';
                    boton.appendChild(etiqueta);
                }
                item.appendChild(boton);
                listaKubos.appendChild(item);
            });
            listaKubos.addEventListener('click', evento => {
                const boton = evento.target.closest('.revision-kubo');
                if (!boton) {
                    return;
                }
                listaKubos.querySelectorAll('.revision-kubo').forEach(item => {
                    item.classList.remove('revision-kubo--elegido');
                    item.setAttribute('aria-pressed', 'false');
                });
                boton.classList.add('revision-kubo--elegido');
                boton.setAttribute('aria-pressed', 'true');
                const elegido = kubos.find(kubo => kubo.id === boton.dataset.kuboId);
                if (elegido) {
                    actualizarDescKubo(elegido);
                }
            });
        }
        mostrarPanelKubos(false);

        document.querySelector('.opciones-lista').addEventListener('click', evento => {
            const opcion = evento.target.closest('.card--opcion');
            if (!opcion) {
                return;
            }
            opciones.forEach(item => {
                item.classList.remove('card--opcion--elegida');
                item.setAttribute('aria-pressed', 'false');
            });
            opcion.classList.add('card--opcion--elegida');
            opcion.setAttribute('aria-pressed', 'true');
            mostrarPanelKubos(opcion === botonKubo);
        });
    } catch (error) {
        const textoPill = pill.querySelector('.mensaje-ritmo__texto');
        if (textoPill) {
            textoPill.textContent = `Sin datos: ${error.message}`;
        }
    }
}

// ---- Historial de kubos apartados (mi-mes.html): apartados agrupados por meses ----
async function pintarHistorialApartados() {
    const contenido = document.querySelector('#historial-contenido');
    const estado = document.querySelector('#historial-estado');
    try {
        const apartados = await obtenerTodos('historialApartados');
        if (!apartados.length) {
            estado.textContent = 'Todavía no has apartado ningún kubo.';
        } else {
            // Mes más reciente primero; dentro del mes, día más tardío primero
            const ordenados = [...apartados].sort((a, b) =>
                b.mes.localeCompare(a.mes) || (b.dia || 0) - (a.dia || 0));
            const meses = [...new Set(ordenados.map(apartado => apartado.mes))];
            contenido.textContent = '';
            meses.forEach(mes => {
                const delMes = ordenados.filter(apartado => apartado.mes === mes);
                const totalMes = delMes.reduce((total, apartado) => total + Number(apartado.importe), 0);
                const seccion = document.createElement('section');
                seccion.className = 'historial-mes';
                const titulo = document.createElement('h3');
                titulo.className = 'historial-mes__titulo';
                const fecha = new Date(`${mes}-02T00:00:00`);
                const nombreMes = fecha.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
                titulo.textContent = `${nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)} · ${formatearEuros(totalMes)}`;
                seccion.appendChild(titulo);
                const lista = document.createElement('ul');
                lista.className = 'historial-mes__lista';
                lista.setAttribute('role', 'list');
                delMes.forEach(apartado => {
                    const item = document.createElement('li');
                    item.className = 'historial-apartado';
                    const nombre = document.createElement('span');
                    nombre.className = 'historial-apartado__nombre';
                    nombre.textContent = apartado.nombre;
                    const importe = document.createElement('span');
                    importe.className = 'historial-apartado__importe';
                    importe.textContent = formatearEuros(apartado.importe);
                    item.append(crearIcono(apartado), nombre, importe);
                    if (apartado.dia) {
                        const dia = document.createElement('span');
                        dia.className = 'historial-apartado__dia';
                        dia.textContent = `día ${apartado.dia}`;
                        item.appendChild(dia);
                    }
                    lista.appendChild(item);
                });
                seccion.appendChild(lista);
                contenido.appendChild(seccion);
            });
        }
    } catch (error) {
        estado.textContent = `Sin datos: ${error.message}`;
    }

    const dialogo = document.querySelector('#dialogo-historial');
    const botonAbrir = document.querySelector('#abrir-historial');
    if (botonAbrir && dialogo) {
        botonAbrir.addEventListener('click', () => {
            if (!dialogo.open) {
                dialogo.showModal();
            }
        });
    }
    document.querySelectorAll('.historial-cerrar').forEach(boton => {
        boton.addEventListener('click', () => {
            if (dialogo && dialogo.open) {
                dialogo.close();
            }
        });
    });
}

// ---- Selector de kubo en Registrar gasto (registrar-gasto.html) ----
async function pintarSelectorRegistro() {
    const lista = document.querySelector('.selector-kubos');
    try {
        const [kubos, registros] = await Promise.all([
            obtenerTodos('kubos'),
            obtenerTodos('gastos')
        ]);
        const preseleccionado = new URLSearchParams(window.location.search).get('kubo');
        lista.textContent = '';
        kubos.forEach((kubo, indice) => {
            const libres = kubo.presupuesto - gastadoDelKubo(kubo.id, registros);
            const etiqueta = document.createElement('label');
            etiqueta.className = 'selector-kubo';
            const control = document.createElement('input');
            control.className = 'selector-kubo__control u-visually-hidden';
            control.type = 'radio';
            control.name = 'kubo';
            control.value = kubo.id;
            control.checked = preseleccionado ? kubo.id === preseleccionado : indice === 0;
            const grupo = document.createElement('span');
            grupo.className = 'selector-kubo__grupo';
            grupo.appendChild(crearIcono(kubo));
            const nombre = document.createElement('span');
            nombre.className = 'selector-kubo__nombre';
            nombre.textContent = kubo.nombre;
            grupo.appendChild(nombre);
            const libresSpan = document.createElement('span');
            libresSpan.className = 'selector-kubo__libres';
            libresSpan.textContent = `${formatearEuros(libres)} libres`;
            etiqueta.appendChild(control);
            etiqueta.appendChild(grupo);
            etiqueta.appendChild(libresSpan);
            lista.appendChild(etiqueta);
        });
        const conceptoImporte = document.querySelector('.importe__concepto');
        const elegido = lista.querySelector('input:checked');
        if (conceptoImporte && elegido) {
            const kuboElegido = kubos.find(kubo => kubo.id === elegido.value);
            if (kuboElegido) {
                conceptoImporte.textContent = `${kuboElegido.nombre} · concepto`;
            }
        }
        lista.addEventListener('change', () => {
            const seleccionado = lista.querySelector('input:checked');
            if (conceptoImporte && seleccionado) {
                const kuboElegido = kubos.find(kubo => kubo.id === seleccionado.value);
                if (kuboElegido) {
                    conceptoImporte.textContent = `${kuboElegido.nombre} · concepto`;
                }
            }
        });
    } catch (error) {
        // sin API se quedan los tres kubos fijos del HTML como reserva
        console.warn('No se pudo cargar el selector de kubos:', error.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('#resumen-cantidad')) {
        pintarPortada();
    } else if (document.querySelector('#total-mes')) {
        pintarKubos();
    } else if (document.querySelector('#detalle-kubo')) {
        pintarDetalle();
    } else if (document.querySelector('.card--informe')) {
        pintarRevision();
    } else if (document.querySelector('#historial-contenido')) {
        pintarHistorialApartados();
    } else if (document.querySelector('.selector-kubos')) {
        pintarSelectorRegistro();
    }
});
