// cargar todos los datos que necesita la app desde la API
/* global gastadoDeLaSemana, crearIconoKubo */ // esta linea es nueva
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

// fecha local en formato AAAA-MM-DD (esta linea es nueva)
// toISOString se va a UTC: a medianoche el lunes saldría como domingo
function aISO(fecha) { // esta linea es nueva
    const anio = fecha.getFullYear(); // esta linea es nueva
    const mes = String(fecha.getMonth() + 1).padStart(2, '0'); // esta linea es nueva
    const dia = String(fecha.getDate()).padStart(2, '0'); // esta linea es nueva
    return `${anio}-${mes}-${dia}`; // esta linea es nueva
} // esta linea es nueva

// pintar la portada
// pintar la portada
async function pintarPortada() {
    const caja = document.querySelector('#kubos-portada');
    limpiarHTML(caja);
    caja.appendChild(avisoLi('Cargando…'));

    try {
        const sesion = leerSesion();
        const resumen = calcularResumenUsuario(sesion);
        const presupuestos = presupuestosKubos(resumen.disponibleMes, resumen.margen);

        const { kubos: kubosApi, registros, kubosConFecha } = await cargarDatos();
        const kubos = kubosApi.map(kubo =>
            ['comida', 'ocio', 'transporte'].includes(kubo.id)
                ? { ...kubo, presupuesto: presupuestos[kubo.id] || 0 }
                : kubo
        );

        limpiarHTML(caja);

        const hoy = new Date();
        const hoyISO = aISO(hoy); // esta linea es nueva: antes toISOString, se iba a UTC
        const diasSemana = hoy.getDay() === 0 ? 7 : hoy.getDay();
        const lunesSemana = new Date(hoy);
        lunesSemana.setDate(hoy.getDate() - (diasSemana - 1));
        const lunesISO = aISO(lunesSemana); // esta linea es nueva: antes toISOString
        const gastadoSemana = (registros || [])
            .filter(gasto => gasto.fecha >= lunesISO && gasto.fecha <= hoyISO)
            .reduce((total, gasto) => total + (Number(gasto.importe) || 0), 0);

        const restanteSemana = resumen.disponibleSemana - gastadoSemana;
        document.querySelector('#resumen-cantidad').textContent = formatearEuros(restanteSemana);
        document.querySelector('#resumen-detalle').textContent = rangoSemanaActual();

        const ritmoSem = document.querySelector('#ritmo-sem');
        if (ritmoSem) {
            ritmoSem.textContent = formatearEuros(resumen.disponibleSemana);
        }
        // ritmo diario objetivo: el semanal partido entre 7 (esta linea es nueva)
        const ritmoDiario = document.querySelector('#ritmo-diario');
        const ritmoDiarioValor = resumen.disponibleSemana / 7; // esta linea es nueva
        if (ritmoDiario) {
            ritmoDiario.textContent = `≈ ${formatearEuros(ritmoDiarioValor)}`; // esta linea es nueva: antes ~
        }

        const loQueTocaHastaHoy = resumen.disponibleSemana * (diasSemana / 7);
        resumen.buenRitmo = gastadoSemana <= loQueTocaHastaHoy;

        // tu ritmo diario: media real de la semana (gastado ÷ días transcurridos),
        // que es con lo que se compara el ritmo diario objetivo de la píldora (esta linea es nueva)
        const llevasDia = document.querySelector('#llevas-dia'); // esta linea es nueva
        if (llevasDia) { // esta linea es nueva
            const tuRitmoDiario = diasSemana > 0 ? gastadoSemana / diasSemana : 0; // esta linea es nueva
            llevasDia.textContent = `≈ ${formatearEuros(tuRitmoDiario)}`; // esta linea es nueva: antes ~
        } // esta linea es nueva
        const saldoFechaWeb = document.querySelector('.saldo-fecha-web');
        if (saldoFechaWeb) {
            saldoFechaWeb.textContent = rangoSemanaActual().replace('del ', 'Del ').replace(' al ', ' al ');
        }

        const semanaTexto = document.querySelector('.header__semana');
        if (semanaTexto) {
            semanaTexto.textContent = `Semana ${resumen.semana.actual}/${resumen.semana.total}`;
        }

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

        const porcentaje = resumen.objetivoAhorro > 0
            ? Math.round((resumen.ahorroMesActual / resumen.objetivoAhorro) * 100)
            : 0;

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

        // últimos movimientos reales (máximo 3), sin datos de ejemplo
        const ultimosLista = document.querySelector('#ultimos-lista');
        if (ultimosLista) {
            limpiarHTML(ultimosLista);
            const ultimos = [...(registros || [])]
                .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
                .slice(0, 3);
            ultimos.forEach(gasto => {
                const fila = document.createElement('li');
                fila.className = 'ultimos__fila';
                const concepto = document.createElement('span');
                concepto.textContent = gasto.concepto || 'Gasto';
                const kubo = document.createElement('span');
                kubo.textContent = gasto.kuboId;
                const fecha = document.createElement('span');
                fecha.textContent = formatearFecha(gasto.fecha);
                const importe = document.createElement('span');
                importe.className = 'ultimos__importe';
                importe.textContent = `${formatearEuros(gasto.importe)}`;
                fila.appendChild(concepto);
                fila.appendChild(kubo);
                fila.appendChild(fecha);
                fila.appendChild(importe);
                ultimosLista.appendChild(fila);
            });
        }

        // tarjetas del registro rápido con todos los kubos y su disponible real
        const contenedorRapido = document.querySelector('.registro-rapido__kubos');
        if (contenedorRapido) {
            limpiarHTML(contenedorRapido);
            kubos.forEach((kubo, indice) => {
                const tarjeta = document.createElement('div');
                tarjeta.className = `registro-rapido__kubo${indice === 0 ? ' registro-rapido__kubo--seleccionado' : ''}`;

                const nombre = document.createElement('p');
                nombre.className = 'registro-rapido__nombre';
                const icono = crearIconoKubo(kubo); // esta linea es nueva: antes el emoji de db.json como fichero (404)
                icono.className = icono.tagName === 'IMG' ? 'registro-rapido__icono' : 'registro-rapido__icono card__icon--emoji'; // esta linea es nueva
                nombre.appendChild(icono);
                nombre.appendChild(document.createTextNode(kubo.nombre));
                tarjeta.appendChild(nombre);

                const libres = document.createElement('p');
                libres.className = 'registro-rapido__libres';
                const gastado = gastadoDeLaSemana(kubo.id, registros, resumen.semana.actual);
                const restante = (kubo.presupuesto / resumen.semana.total) - gastado;
                libres.textContent = `${formatearEuros(restante)} libres`;
                tarjeta.appendChild(libres);

                contenedorRapido.appendChild(tarjeta);
            });
        }

        // en la principal la sección se enseña siempre: con apartados, sus tarjetas; sin ellos, un aviso (esta linea es nueva)
        const seccionFecha = document.querySelector('.kubos-fecha-principal'); // esta linea es nueva
        if (seccionFecha) { // esta linea es nueva
            seccionFecha.hidden = false; // esta linea es nueva
        } // esta linea es nueva
        const listaFechaPrincipal = document.querySelector('.kubos-fecha-principal ul'); // esta linea es nueva
        if (listaFechaPrincipal) { // esta linea es nueva
            limpiarHTML(listaFechaPrincipal); // esta linea es nueva
            if (kubosConFecha && kubosConFecha.length > 0) { // esta linea es nueva
                kubosConFecha.forEach(kuboFecha => { // esta linea es nueva
                    listaFechaPrincipal.appendChild(envolverLi(crearTarjetaFecha(kuboFecha))); // esta linea es nueva
                }); // esta linea es nueva
            } else { // esta linea es nueva
                listaFechaPrincipal.appendChild(avisoLi('No hay todavía kubos con fecha apartados')); // esta linea es nueva
            } // esta linea es nueva
        } // esta linea es nueva
        const listaFecha = document.querySelector('#lista-fecha');
        if (listaFecha && kubosConFecha) {
            limpiarHTML(listaFecha);
            kubosConFecha.forEach(kuboFecha => {
                listaFecha.appendChild(envolverLi(crearTarjetaFecha(kuboFecha)));
            });
        }

        // tarjeta «Factura de la luz»: solo se enseña si hay datos de un mes anterior
        const tarjetaFactura = document.querySelector('.card--factura');
        const tituloFactura = document.querySelector('#factura-titulo');
        if (tituloFactura) {
            const mesLargo = new Date().toLocaleDateString('es-ES', { month: 'long' }).toUpperCase();
            tituloFactura.textContent = `REVISIÓN · ${mesLargo}`;
        }
        if (tarjetaFactura) {
            const mesActual = new Date().toISOString().slice(0, 7);
            const gastosMesAnterior = (registros || []).filter(gasto => String(gasto.fecha).slice(0, 7) !== mesActual);
            if (gastosMesAnterior.length === 0) {
                tarjetaFactura.hidden = false;
                const cifraFactura = tarjetaFactura.querySelector('.card__factura-cifra');
                if (cifraFactura) {
                    cifraFactura.textContent = '—';
                }
                const previstoTexto = tarjetaFactura.querySelector('.card__factura-previsto');
                if (previstoTexto) {
                    previstoTexto.textContent = '(sin datos todavía)';
                }
                const mensaje = tarjetaFactura.querySelector('.mensaje-ritmo__texto');
                if (mensaje) {
                    mensaje.textContent = 'Sin datos de revisión todavía';
                }
            } else {
                tarjetaFactura.hidden = false;
                const previstoFactura = resumen.disponibleMes;
                const realFactura = gastosMesAnterior.reduce((total, gasto) => total + (Number(gasto.importe) || 0), 0);
                const diferenciaFactura = realFactura - previstoFactura;

                const cifraFactura = tarjetaFactura.querySelector('.card__factura-cifra');
                if (cifraFactura) {
                    cifraFactura.textContent = `${formatearEuros(realFactura)}`;
                }
                const previstoTexto = tarjetaFactura.querySelector('.card__factura-previsto');
                if (previstoTexto) {
                    previstoTexto.textContent = `(previsto ${formatearEuros(previstoFactura)})`;
                }
                const mensaje = tarjetaFactura.querySelector('.mensaje-ritmo__texto');
                if (mensaje && diferenciaFactura > 0) {
                    mensaje.textContent = `${formatearEuros(diferenciaFactura)} más de lo esperado`;
                }
            }
        }

        // sidebar: presupuesto y ahorro con el mes actual y los datos reales
        const mesLargo = new Date().toLocaleDateString('es-ES', { month: 'long' }).toUpperCase();
        const mesCorto = new Date().toLocaleDateString('es-ES', { month: 'short' }).toUpperCase().replace('.', '') + '.';

        const presupuestoSidebar = document.querySelector('.sidebar__presupuesto');
        if (presupuestoSidebar) {
            presupuestoSidebar.textContent = `PRESUPUESTO · ${mesLargo}`;
        }

        const ahorroTitulo = document.querySelector('.sidebar__ahorro-titulo');
        if (ahorroTitulo) {
            ahorroTitulo.textContent = `AHORRO · ${mesCorto}`;
        }

        const ahorroTexto = document.querySelector('.sidebar__ahorro-texto');
        if (ahorroTexto) {
            ahorroTexto.innerHTML = `${formatearEuros(resumen.ahorroMesActual)} de ${formatearEuros(resumen.objetivoAhorro)}<br>${porcentaje} % · Sem. ${resumen.semana.actual}/${resumen.semana.total}`;
        }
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
        const sesionKubos = leerSesion();
        const resumenKubos = calcularResumenUsuario(sesionKubos);
        const presupuestosKubosUsuario = presupuestosKubos(resumenKubos.disponibleMes, resumenKubos.margen);
        const { kubos: kubosApi, registros, kubosConFecha } = await cargarDatos();
        const kubos = kubosApi.map(kubo =>
            ['comida', 'ocio', 'transporte'].includes(kubo.id)
                ? { ...kubo, presupuesto: presupuestosKubosUsuario[kubo.id] || 0 }
                : kubo
        );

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

        const presupuestoTotal = resumenKubos.disponibleMes;

        let gastadoTotal = 0;
        registros.forEach(registro => {
            gastadoTotal += registro.importe;
        });

        const disponibleTotal = presupuestoTotal - gastadoTotal;

        document.querySelector('#total-mes').textContent = formatearEuros(disponibleTotal);
        document.querySelector('#gastado-mes').textContent =
            `de ${formatearEuros(presupuestoTotal)} · ${formatearEuros(gastadoTotal)} gastados este mes`;

        const totalPresupuesto = document.querySelector('#total-presupuesto');
        if (totalPresupuesto) {
            totalPresupuesto.textContent = formatearEuros(presupuestoTotal);
        }
        const totalGastado = document.querySelector('#total-gastado');
        if (totalGastado) {
            totalGastado.textContent = formatearEuros(gastadoTotal);
        }

        limpiarHTML(lista);
        if (kubos.length === 0) {
            lista.appendChild(avisoLi('Todavía no hay kubos.'));
        } else {
            kubos.forEach(kubo => {
                lista.appendChild(envolverLi(crearTarjetaKubo(kubo, registros, true, false, resumenKubos)));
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

        // el icono del título es el del kubo que se abre, no siempre el de Comida (esta linea es nueva)
        const iconoTitulo = document.querySelector('#detalle-titulo-icono'); // esta linea es nueva
        if (iconoTitulo) { // esta linea es nueva
            const iconoNuevo = crearIconoKubo(kubo); // esta linea es nueva
            iconoNuevo.className = iconoNuevo.tagName === 'IMG' ? 'detalle-titulo__icono' : 'detalle-titulo__icono card__icon--emoji'; // esta linea es nueva
            iconoNuevo.id = 'detalle-titulo-icono'; // esta linea es nueva
            if (iconoNuevo.tagName === 'IMG') { // esta linea es nueva
                iconoNuevo.width = 36; // esta linea es nueva
                iconoNuevo.height = 36; // esta linea es nueva
            } // esta linea es nueva
            iconoTitulo.replaceWith(iconoNuevo); // esta linea es nueva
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

const NOMBRES_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// resumen calculado a partir de la cuenta logueada (sin datos de ejemplo)
function calcularResumenUsuario(sesion) {
    const ingresos = Number(sesion && sesion.ingresos) || 0;
    const gastosFijos = Number(sesion && sesion.gastosFijos) || 0;
    const objetivoAhorro = Number(sesion && sesion.objetivoAhorro) || 0;

    const libre = ingresos - gastosFijos - objetivoAhorro;
    const margen = ingresos > 0 ? libre / ingresos : 0;

    let porcentajeColchon = 0;
    if (libre > 0) {
        if (margen >= 0.4) {
            porcentajeColchon = 0.10;
        } else if (margen >= 0.2) {
            porcentajeColchon = 0.06;
        } else if (margen >= 0.1) {
            porcentajeColchon = 0.04;
        } else {
            porcentajeColchon = 0.02;
        }
    }

    const colchon = Math.round(libre * porcentajeColchon * 100) / 100;
    const disponibleMes = Math.round((libre - colchon) * 100) / 100;

    const hoy = new Date();
    const year = hoy.getFullYear();
    const month = hoy.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const dayOfWeek = hoy.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const lunes = new Date(hoy);
    lunes.setDate(hoy.getDate() + mondayOffset);
    const domingo = new Date(lunes);
    domingo.setDate(lunes.getDate() + 6);

    let daysInWeekInMonth = 0;
    for (let i = 0; i < 7; i++) {
        const dia = new Date(lunes);
        dia.setDate(lunes.getDate() + i);
        if (dia.getMonth() === month && dia.getFullYear() === year) {
            daysInWeekInMonth += 1;
        }
    }

    const disponibleSemana = daysInMonth > 0
        ? Math.round((disponibleMes / daysInMonth) * daysInWeekInMonth * 100) / 100
        : 0;

    const semanaActual = Math.min(5, Math.ceil(hoy.getDate() / 7));
    const semanaTotal = Math.ceil(daysInMonth / 7);

    // el ahorro se acumula solo: cada semana suma objetivoAhorro / semanasDelMes
    const ahorroMesActual = semanaTotal > 0
        ? Math.round((objetivoAhorro / semanaTotal) * semanaActual * 100) / 100
        : 0;

    return {
        ingresos,
        gastosFijos,
        objetivoAhorro,
        ahorroMesActual,
        colchon,
        colchonObjetivo: 300,
        colchonPorcentaje: porcentajeColchon,
        margen,
        libre,
        disponibleMes,
        disponibleSemana,
        // buenRitmo ya no viene fijo: lo calcula pintarPortada con el gasto real de la semana
        semana: {
            actual: semanaActual,
            total: semanaTotal,
            desde: `${NOMBRES_DIA[lunes.getDay()]} ${lunes.getDate()}`,
            hasta: `${NOMBRES_DIA[domingo.getDay()]} ${domingo.getDate()}`
        }
    };
}

// reparto del disponible del mes entre comida, ocio y transporte
function presupuestosKubos(disponibleMes, margen) {
    const comida = Math.round(disponibleMes * 0.60 * 100) / 100;
    const ocioPorcentaje = margen < 0.2 ? 0.15 : 0.25;
    const transportePorcentaje = margen < 0.2 ? 0.25 : 0.15;
    const ocio = Math.round(disponibleMes * ocioPorcentaje * 100) / 100;
    const transporte = Math.round(disponibleMes * transportePorcentaje * 100) / 100;
    return { comida, ocio, transporte };
}

// rango de la semana actual (lunes a domingo), por ejemplo "del lunes 14 al domingo 20"
function rangoSemanaActual() {
    const hoy = new Date();
    const diaSemana = hoy.getDay(); // 0 = domingo
    const desplazamiento = diaSemana === 0 ? -6 : 1 - diaSemana;
    const lunes = new Date(hoy);
    lunes.setDate(hoy.getDate() + desplazamiento);
    const domingo = new Date(lunes);
    domingo.setDate(lunes.getDate() + 6);

    const nombres = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    return `del ${nombres[lunes.getDay()]} ${lunes.getDate()} al ${nombres[domingo.getDay()]} ${domingo.getDate()}`;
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
