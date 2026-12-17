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
    return fechaLocalISO(fecha); // esta linea es nueva: la función vive en js/periodo.js
} // esta linea es nueva

// barra lateral: mes del presupuesto siempre, y la tarjeta amarilla cambia según
// la vista (clave: 'ahorro' | 'movimientos' | 'colchon' | 'revision')
function pintarSidebar(resumen, clave, numeroGastos) {
    const sesion = leerSesion();
    const mesDelPeriodo = mesMayoritarioDelPeriodo(resumen.periodo);
    const mesLargo = mesDelPeriodo.fecha.toLocaleDateString('es-ES', { month: 'long' }).toUpperCase();
    const mesCorto = mesDelPeriodo.fecha.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase().replace('.', '') + '.';

    const presupuestoSidebar = document.querySelector('.sidebar__presupuesto');
    if (presupuestoSidebar) {
        presupuestoSidebar.textContent = `PRESUPUESTO · ${mesLargo}`;
    }

    const ahorroTitulo = document.querySelector('.sidebar__ahorro-titulo');
    const ahorroTexto = document.querySelector('.sidebar__ahorro-texto');
    const tarjetaAhorro = document.querySelector('.sidebar__ahorro');
    if (!ahorroTitulo || !ahorroTexto) {
        return;
    }

    let titulo = `AHORRO · ${mesCorto}`;
    let texto = '';
    let etiqueta = `Ahorro de ${mesDelPeriodo.fecha.toLocaleDateString('es-ES', { month: 'long' })}`;

    if (clave === 'movimientos') {
        const numero = numeroGastos || 0;
        titulo = 'Este mes';
        texto = `<strong>${numero} ${numero === 1 ? 'gasto' : 'gastos'}</strong>`;
        etiqueta = 'Gastos de este mes';
    } else if (clave === 'colchon') {
        const saldo = saldoColchon(sesion, new Date());
        titulo = 'Colchón de imprevistos';
        if (saldo.usadoMes > 0) {
            const antes = Math.round((saldo.disponible + saldo.usadoMes) * 100) / 100;
            texto = `<strong>${formatearEuros(antes)} → ${formatearEuros(saldo.disponible)}</strong>`
                + `<br>${formatearEuros(saldo.usadoMes)} usados este mes`;
        } else {
            texto = `<strong>${formatearEuros(saldo.disponible)}</strong> intacto este mes`
                + `<br>Objetivo: ${formatearEuros(saldo.objetivo)}`;
        }
        etiqueta = 'Colchón de imprevistos';
    } else if (clave === 'revision') {
        const fechaRevision = proximaRevision(new Date(), sesion && sesion.diaCobro);
        const fechaLarga = fechaRevision.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
        titulo = 'Próxima revisión';
        texto = `<strong>${fechaLarga}</strong><br>5 minutos, una vez al mes`;
        etiqueta = `Próxima revisión el ${fechaLarga}`;
    } else {
        const porcentaje = resumen.objetivoAhorro > 0
            ? Math.round((resumen.ahorroMesActual / resumen.objetivoAhorro) * 100)
            : 0;
        texto = `${formatearEuros(resumen.ahorroMesActual)} de ${formatearEuros(resumen.objetivoAhorro)}<br>${porcentaje} % · Sem. ${resumen.semana.actual}/${resumen.semana.total}`;
    }

    ahorroTitulo.textContent = titulo;
    ahorroTexto.innerHTML = texto;
    if (tarjetaAhorro) {
        tarjetaAhorro.setAttribute('aria-label', etiqueta);
    }
}

// llamada común desde el alEntrar de cada ruta (y desde Mi mes al guardar un dato)
async function actualizarSidebar(clave = 'ahorro') {
    const sesion = leerSesion();
    if (!sesion) {
        return;
    }
    try {
        let numeroGastos = 0;
        if (clave === 'movimientos') {
            const gastos = await obtenerTodos('gastos');
            const mesEnCurso = fechaLocalISO(new Date()).slice(0, 7);
            numeroGastos = gastos.filter(gasto => String(gasto.fecha).slice(0, 7) === mesEnCurso).length;
        }
        pintarSidebar(calcularResumenUsuario(sesion), clave, numeroGastos);
    } catch (error) {
        console.error('No se pudo actualizar el sidebar:', error);
    }
}

// pintar la portada
async function pintarPortada() {
    const caja = document.querySelector('#kubos-portada');
    limpiarHTML(caja);
    caja.appendChild(avisoLi('Cargando…'));

    try {
        const sesion = leerSesion();
        const resumen = calcularResumenUsuario(sesion);
        const presupuestos = presupuestosKubos(resumen.disponiblePeriodo, resumen.margen);

        const { kubos: kubosApi, registros, kubosConFecha } = await cargarDatos();
        const kubos = kubosApi.map(kubo => ({ ...kubo, presupuesto: presupuestoEfectivoKubo(kubo, presupuestos) }));

        limpiarHTML(caja);

        const hoy = new Date();
        const hoyISO = aISO(hoy); // esta linea es nueva: antes toISOString, se iba a UTC
        const diasSemana = hoy.getDay() === 0 ? 7 : hoy.getDay();
        const lunesSemana = new Date(hoy);
        lunesSemana.setDate(hoy.getDate() - (diasSemana - 1));
        const lunesISO = aISO(lunesSemana); // esta linea es nueva: antes toISOString
        // en el período de transición la semana empieza el día del alta, no el lunes (esta linea es nueva)
        const desdeSemanaISO = resumen.periodo.inicioPlan.getTime() > lunesSemana.getTime()
            ? aISO(resumen.periodo.inicioPlan)
            : lunesISO;
        const gastadoSemana = (registros || [])
            .filter(gasto => gasto.fecha >= desdeSemanaISO && gasto.fecha <= hoyISO)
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

        const loQueTocaHastaHoy = resumen.disponibleSemana *
            (diasTranscurridosDeSemana(hoy, resumen.periodo) / Math.max(1, resumen.diasSemanaPeriodo));
        resumen.buenRitmo = gastadoSemana <= loQueTocaHastaHoy;

        // tu ritmo diario: media real de la semana (gastado ÷ días transcurridos),
        // que es con lo que se compara el ritmo diario objetivo de la píldora (esta linea es nueva)
        const llevasDia = document.querySelector('#llevas-dia'); // esta linea es nueva
        if (llevasDia) { // esta linea es nueva
            const diasTranscurridos = diasTranscurridosDeSemana(hoy, resumen.periodo); // esta linea es nueva
            const tuRitmoDiario = diasTranscurridos > 0 ? gastadoSemana / diasTranscurridos : 0; // esta linea es nueva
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

        // la portada enseña el fondo acumulado del colchón, no solo el apartado del mes (esta linea es nueva)
        document.querySelector('#ahorro-colchon').textContent = formatearEuros(resumen.colchonSaldo); // esta linea es nueva
        const colchonPie = document.querySelector('#colchon-pie'); // esta linea es nueva
        if (colchonPie) { // esta linea es nueva
            colchonPie.textContent = resumen.colchonUsadoMes > 0
                ? `${formatearEuros(resumen.colchonUsadoMes)} usados este mes`
                : 'Intacto este mes';
        } // esta linea es nueva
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
                const previstoFactura = resumen.disponiblePeriodo;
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

        // sidebar: presupuesto y ahorro con el mes que tiene más días del período (esta linea es nueva)
        actualizarSidebar('ahorro'); // esta linea es nueva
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
        const presupuestosKubosUsuario = presupuestosKubos(resumenKubos.disponiblePeriodo, resumenKubos.margen);
        const { kubos: kubosApi, registros, kubosConFecha } = await cargarDatos();
        const kubos = kubosApi.map(kubo => ({ ...kubo, presupuesto: presupuestoEfectivoKubo(kubo, presupuestosKubosUsuario) }));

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

        const presupuestoTotal = resumenKubos.disponiblePeriodo;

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

        // la barra lateral no se queda con el mes de otro día (esta linea es nueva)
        actualizarSidebar('movimientos'); // esta linea es nueva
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
        const { registros } = await cargarDatos();
        const sesion = leerSesion();
        const resumenUsuario = calcularResumenUsuario(sesion);
        const presupuestos = presupuestosKubos(resumenUsuario.disponiblePeriodo, resumenUsuario.margen);
        const kuboApi = await obtenerPorId('kubos', kuboId);
        const kubo = { ...kuboApi, presupuesto: presupuestoEfectivoKubo(kuboApi, presupuestos) };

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

        contenedor.appendChild(crearTarjetaKubo(kubo, registros, false, false, resumenUsuario));

        // guardamos los gastos del kubo agrupados por semana y mes
        const porSemana = {};
        registros.forEach(registro => {
            if (registro.kuboId === kubo.id) {
                const semana = claveSemana(registro.fecha);
                if (!porSemana[semana]) {
                    porSemana[semana] = [];
                }
                porSemana[semana].push(registro);
            }
        });

        // de la semana más nueva a la más vieja; la clave empieza por año y mes
        const semanas = Object.keys(porSemana).sort((a, b) => b.localeCompare(a));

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
            const numero = Number(semana.split('-')[2]);
            titulo.textContent = `Semana ${numero} · ${rangoSemana(semana)}`;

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

// rango real de los bloques semanales dentro de su mes: "del 15 al 21 dic"
function rangoSemana(semana) {
    const [anio, mes, numero] = semana.split('-').map(Number);
    const primero = (numero - 1) * 7 + 1;
    const ultimo = Math.min(primero + 6, new Date(anio, mes, 0).getDate());
    const nombreMes = new Date(anio, mes - 1, 1)
        .toLocaleString('es-ES', { month: 'short' })
        .replace('.', '');
    return `del ${primero} al ${ultimo} ${nombreMes}`;
}

const NOMBRES_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// resumen calculado a partir de la cuenta logueada (sin datos de ejemplo)
function calcularResumenUsuario(sesion) {
    const ingresos = Number(sesion && sesion.ingresos) || 0;
    const gastosFijos = Number(sesion && sesion.gastosFijos) || 0;
    const objetivoAhorro = Number(sesion && sesion.objetivoAhorro) || 0;

    const libre = ingresos - gastosFijos - objetivoAhorro;
    const margen = ingresos > 0 ? libre / ingresos : 0;

    // el dinero sale del período (modelo B en js/periodo.js): transición el primer mes y mes natural después (esta linea es nueva)
    const periodo = periodoDeCuenta(sesion, new Date()); // esta linea es nueva
    const colchon = colchonDelCiclo(sesion); // esta linea es nueva: apartado mensual del fondo
    const saldoDelColchon = saldoColchon(sesion, new Date()); // esta linea es nueva: fondo acumulado
    const disponiblePeriodo = periodo.disponiblePeriodo; // esta linea es nueva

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

    // solo cuentan los días de esta semana que caen dentro del período de cobro (esta linea es nueva)
    const diasSemanaPeriodo = diasDeSemanaEnPeriodo(hoy, periodo); // esta linea es nueva

    // el disponible se reparte entre los días que se planifican (23 en el período de transición)
    const disponibleSemana = periodo.diasPlan > 0
        ? Math.round((disponiblePeriodo / periodo.diasPlan) * diasSemanaPeriodo * 100) / 100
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
        colchonSaldo: saldoDelColchon.disponible, // esta linea es nueva: fondo acumulado enseñado en la portada
        colchonUsadoMes: saldoDelColchon.usadoMes, // esta linea es nueva
        colchonObjetivo: saldoDelColchon.objetivo, // esta linea es nueva
        colchonPorcentaje: libre > 0 ? porcentajeColchonDeCuenta(sesion) : 0, // esta linea es nueva
        margen,
        libre,
        disponiblePeriodo, // esta linea es nueva: antes disponibleMes
        disponibleCiclo: periodo.disponibleCiclo, // esta linea es nueva
        disponibleSemana,
        periodo, // esta linea es nueva
        diasSemanaPeriodo, // esta linea es nueva
        // buenRitmo ya no viene fijo: lo calcula pintarPortada con el gasto real de la semana
        semana: {
            actual: semanaActual,
            total: semanaTotal,
            desde: `${NOMBRES_DIA[lunes.getDay()]} ${lunes.getDate()}`,
            hasta: `${NOMBRES_DIA[domingo.getDay()]} ${domingo.getDate()}`
        }
    };
}

// presupuesto que manda en las tarjetas: el calculado (o el guardado en kubos
// creados por el usuario) menos lo ya apartado restando de ese kubo
function presupuestoEfectivoKubo(kubo, presupuestos) {
    const base = ['comida', 'ocio', 'transporte'].includes(kubo.id)
        ? (presupuestos[kubo.id] || 0)
        : (Number(kubo.presupuesto) || 0);
    return Math.max(0, Math.round((base - (Number(kubo.apartadoRestado) || 0)) * 100) / 100);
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
