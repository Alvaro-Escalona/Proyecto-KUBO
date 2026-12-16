/* exported iniciarMiMes */
/* global calcularResumenUsuario, saldoColchon, proximaRevision, porcentajeColchon, porcentajeColchonDeCuenta, libreDeCuenta, mesMayoritarioDelPeriodo, actualizarSidebar, validarDiaCobro, avisoLi, envolverLi */

// Mi mes en la SPA: pinta los datos reales de la sesión y abre los diálogos de
// edición de cada tarjeta (el mismo patrón que mi-mes.html fuera de la SPA).
// Regla de todos los diálogos: guardar con el campo vacío no cambia el dato,
// se queda el valor anterior y no se toca la API.

let guardandoDatoMiMes = false;

function leerImporteMiMes(texto) {
    const limpio = String(texto).trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

function numeroParaCampo(valor) {
    const numero = Number(valor);
    return Number.isFinite(numero) ? String(numero) : '';
}

function mostrarErrorMiMes(id, mensaje) {
    const elemento = document.getElementById(id);
    if (elemento) {
        elemento.textContent = mensaje || '';
    }
}

function pintarDatosMiMes() {
    const vista = document.querySelector('#vista-mimes');
    const cuenta = leerSesion();
    if (!vista || !cuenta) {
        return;
    }

    const resumen = calcularResumenUsuario(cuenta);
    const saldo = saldoColchon(cuenta, new Date());

    const fijar = (id, texto) => {
        const elemento = document.getElementById(id);
        if (elemento) {
            elemento.textContent = texto;
        }
    };

    fijar('dato-ingresos', formatearEuros(Number(cuenta.ingresos) || 0));
    fijar('dato-gastos', formatearEuros(Number(cuenta.gastosFijos) || 0));
    fijar('dato-objetivo', formatearEuros(Number(cuenta.objetivoAhorro) || 0));

    const datoColchon = document.getElementById('dato-colchon');
    if (datoColchon) {
        datoColchon.innerHTML = `${formatearEuros(saldo.disponible)} <span class="card__informe-previsto">· objetivo ${formatearEuros(saldo.objetivo)}</span>`;
    }
    const porcentajeColchonTexto = Math.round(resumen.colchonPorcentaje * 100);
    fijar(
        'dato-colchon-desc',
        `Apartas ${formatearEuros(saldo.aportacion)} al mes (${porcentajeColchonTexto} % de lo que queda libre)`
    );

    const subtitulo = vista.querySelector('.pagina-subtitulo');
    if (subtitulo) {
        const mes = mesMayoritarioDelPeriodo(resumen.periodo).fecha
            .toLocaleDateString('es-ES', { month: 'long' });
        subtitulo.textContent = `Un vistazo a tus ingresos, gastos y objetivos de ${mes}.`;
    }

    fijar('dato-cobro', cuenta.diaCobro ? String(cuenta.diaCobro) : '—');
    const proximoCobro = proximaRevision(new Date(), cuenta.diaCobro);
    const proximoLargo = proximoCobro.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
    fijar('dato-cobro-desc', `Próximo cobro: ${proximoLargo} · Revisión al cobrar`);

    fijar('mimes-ritmo-cifra', formatearEuros(resumen.disponibleSemana));
    fijar(
        'mimes-ritmo-total',
        `de ${formatearEuros(resumen.disponiblePeriodo)} repartidos en todo el mes`
    );

    const porcentajeAhorro = resumen.objetivoAhorro > 0
        ? Math.round((resumen.ahorroMesActual / resumen.objetivoAhorro) * 100)
        : 0;
    fijar(
        'mimes-objetivo-texto',
        `Llevas ${formatearEuros(resumen.ahorroMesActual)} de ${formatearEuros(resumen.objetivoAhorro)} · ${porcentajeAhorro} %`
    );
    const barra = document.getElementById('mimes-objetivo-barra');
    if (barra) {
        const avance = Math.min(100, porcentajeAhorro);
        barra.setAttribute('aria-valuenow', String(avance));
        const relleno = barra.querySelector('.card__fill');
        if (relleno) {
            relleno.style.setProperty('--avance', `${avance}%`);
        }
    }
}

// kubos con fecha reales de la API, con la misma tarjeta que usa la página Kubos
async function pintarKubosFechaMiMes() {
    const lista = document.getElementById('mimes-lista-fecha');
    if (!lista) {
        return;
    }
    try {
        const kubosConFecha = await obtenerTodos('kubosConFecha');
        limpiarHTML(lista);
        if (!kubosConFecha || kubosConFecha.length === 0) {
            lista.appendChild(avisoLi('No hay todavía kubos con fecha apartados'));
            return;
        }
        kubosConFecha.forEach(kuboFecha => {
            lista.appendChild(envolverLi(crearTarjetaFecha(kuboFecha)));
        });
    } catch (error) {
        console.error('No se pudieron cargar los kubos con fecha:', error);
    }
}

// guardar cambios en la cuenta, refrescar la sesión y repintar Mi mes y el sidebar
async function guardarDatosMiMes(cambios) {
    const cuenta = leerSesion();
    if (!cuenta || cuenta.id === undefined) {
        throw new Error('No hay una cuenta abierta.');
    }
    const actualizada = await parchear('usuarios', cuenta.id, cambios);
    guardarSesion({ ...cuenta, ...actualizada });
    pintarDatosMiMes();
    if (typeof actualizarSidebar === 'function') {
        actualizarSidebar('revision');
    }
    return { ...cuenta, ...actualizada };
}

// --- Diálogo de colchón: textos de ayuda según el deslizador ---

function actualizarColchonMiMes() {
    const deslizador = document.getElementById('colchon-porcentaje');
    if (!deslizador) {
        return;
    }
    const cuenta = leerSesion() || {};
    const porcentaje = parseInt(deslizador.value, 10) || 0;
    const libre = libreDeCuenta(cuenta);
    const apartado = libre > 0 ? (libre * porcentaje) / 100 : 0;
    const ingresos = Number(cuenta.ingresos) || 0;
    const margen = ingresos > 0 ? libre / ingresos : 0;
    const recomendado = Math.round(porcentajeColchon(margen) * 100);

    const valor = document.getElementById('colchon-porcentaje-valor');
    if (valor) {
        valor.textContent = `${porcentaje} %`;
    }
    deslizador.style.setProperty('--valor', `${(porcentaje / 15) * 100}%`);

    const apartadoElemento = document.getElementById('colchon-apartado');
    if (apartadoElemento) {
        apartadoElemento.innerHTML = `Con el ${porcentaje} % apartarías <strong>${formatearEuros(apartado)}</strong> al mes.`;
    }
    const escala = document.getElementById('colchon-recomendado-escala');
    if (escala) {
        escala.textContent = `Recomendado: ${recomendado} %`;
    }
    const recomendacion = document.getElementById('colchon-recomendacion');
    if (recomendacion) {
        recomendacion.textContent = libre > 0
            ? `Te recomendamos el ${recomendado} % (${formatearEuros((libre * recomendado) / 100)} al mes) para que tu semana siga siendo viable mientras te acercas a tu tope. Máximo orientativo: 15 %.`
            : 'No queda dinero libre para apartar al colchón. Máximo orientativo: 15 %.';
    }
}

// --- Diálogo de gastos fijos: lista editable cuyo total se guarda ---

function totalGastosMiMes() {
    let total = 0;
    document.querySelectorAll('#lista-gastos .gasto-importe').forEach(entrada => {
        const valor = leerImporteMiMes(entrada.value);
        if (valor !== null) {
            total += valor;
        }
    });
    return Math.round(total * 100) / 100;
}

function actualizarTotalGastos() {
    const elemento = document.getElementById('total-gastos');
    if (!elemento) {
        return;
    }
    const lista = document.getElementById('lista-gastos');
    const hayFilas = lista && lista.querySelector('.gasto');
    if (!hayFilas) {
        const cuenta = leerSesion() || {};
        elemento.textContent = formatearEuros(Number(cuenta.gastosFijos) || 0);
        return;
    }
    elemento.textContent = formatearEuros(totalGastosMiMes());
}

function filaGastoMiMes(nombre, importe) {
    const fila = document.createElement('div');
    fila.className = 'gasto';

    const campoNombre = document.createElement('div');
    campoNombre.className = 'campo gasto__nombre';
    const etiquetaNombre = document.createElement('label');
    etiquetaNombre.className = 'u-visually-hidden';
    etiquetaNombre.textContent = 'Nombre del gasto';
    const entradaNombre = document.createElement('input');
    entradaNombre.className = 'campo__entrada gasto-nombre';
    entradaNombre.type = 'text';
    entradaNombre.value = nombre || '';
    campoNombre.appendChild(etiquetaNombre);
    campoNombre.appendChild(entradaNombre);

    const campoImporte = document.createElement('div');
    campoImporte.className = 'campo gasto__importe';
    const etiquetaImporte = document.createElement('label');
    etiquetaImporte.className = 'u-visually-hidden';
    etiquetaImporte.textContent = 'Importe';
    const entradaImporte = document.createElement('input');
    entradaImporte.className = 'campo__entrada gasto-importe';
    entradaImporte.type = 'text';
    entradaImporte.inputMode = 'decimal';
    entradaImporte.placeholder = '0';
    entradaImporte.value = importe || '';
    const sufijo = document.createElement('span');
    sufijo.className = 'campo__sufijo';
    sufijo.setAttribute('aria-hidden', 'true');
    sufijo.textContent = '€';
    campoImporte.appendChild(etiquetaImporte);
    campoImporte.appendChild(entradaImporte);
    campoImporte.appendChild(sufijo);

    const botonBorrar = document.createElement('button');
    botonBorrar.className = 'gasto__borrar';
    botonBorrar.type = 'button';
    botonBorrar.setAttribute('aria-label', nombre ? `Borrar gasto ${nombre}` : 'Borrar gasto');
    const icono = document.createElement('span');
    icono.className = 'gasto__borrar-icono';
    icono.setAttribute('aria-hidden', 'true');
    botonBorrar.appendChild(icono);

    fila.appendChild(campoNombre);
    fila.appendChild(campoImporte);
    fila.appendChild(botonBorrar);
    return fila;
}

function anadirGastoMiMes(nombre, importe) {
    const lista = document.getElementById('lista-gastos');
    if (!lista) {
        return;
    }
    const fila = filaGastoMiMes(nombre, importe);
    lista.appendChild(fila);
    const entrada = fila.querySelector('.gasto-importe');
    if (entrada) {
        entrada.focus();
    }
    actualizarTotalGastos();
}

// --- Apertura de cada diálogo, con el valor guardado ya puesto ---

function abrirDialogoMiMes(boton) {
    if (!boton) {
        return;
    }
    const dialogo = document.getElementById(boton.dataset.dialog);
    if (!dialogo) {
        return;
    }
    const cuenta = leerSesion() || {};

    if (boton.dataset.dialog === 'dialogo-ingresos') {
        document.getElementById('ingresos-importe').value = numeroParaCampo(cuenta.ingresos);
        mostrarErrorMiMes('error-ingresos-importe', '');
    } else if (boton.dataset.dialog === 'dialogo-objetivo') {
        document.getElementById('objetivo-importe').value = numeroParaCampo(cuenta.objetivoAhorro);
        mostrarErrorMiMes('error-objetivo-importe', '');
    } else if (boton.dataset.dialog === 'dialogo-colchon') {
        document.getElementById('colchon-tope').value = numeroParaCampo(cuenta.colchonObjetivo || 300);
        document.getElementById('colchon-porcentaje').value = String(
            Math.round(porcentajeColchonDeCuenta(cuenta) * 100)
        );
        mostrarErrorMiMes('error-colchon-tope', '');
        actualizarColchonMiMes();
    } else if (boton.dataset.dialog === 'dialogo-gastos') {
        const lista = document.getElementById('lista-gastos');
        if (lista) {
            lista.innerHTML = '';
        }
        actualizarTotalGastos();
    } else if (boton.dataset.dialog === 'dialogo-cobro') {
        document.getElementById('cobro-dia').value = numeroParaCampo(cuenta.diaCobro);
        mostrarErrorMiMes('error-cobro-dia', '');
    }

    if (!dialogo.open) {
        dialogo.showModal();
    }
}

// --- Guardados: campo vacío = se queda el valor anterior, sin tocar la API ---

async function guardarImporteMiMes(campoId, errorId, propiedad, dialogoId) {
    const campo = document.getElementById(campoId);
    const dialogo = document.getElementById(dialogoId);
    const texto = campo.value.trim();
    if (texto === '') {
        dialogo.close();
        return;
    }
    const valor = leerImporteMiMes(texto);
    if (valor === null) {
        mostrarErrorMiMes(errorId, 'Escribe solo números y, si quieres, dos decimales: 900 o 900,50.');
        campo.focus();
        return;
    }
    if (guardandoDatoMiMes) {
        return;
    }
    guardandoDatoMiMes = true;
    try {
        await guardarDatosMiMes({ [propiedad]: valor });
        dialogo.close();
    } catch (error) {
        mostrarErrorMiMes(errorId, `No se pudo guardar: ${error.message}`);
    } finally {
        guardandoDatoMiMes = false;
    }
}

async function guardarCobroMiMes() {
    const campo = document.getElementById('cobro-dia');
    const dialogo = document.getElementById('dialogo-cobro');
    if (campo.value.trim() === '') {
        dialogo.close();
        return;
    }
    const motivo = validarDiaCobro(campo.value);
    if (motivo) {
        mostrarErrorMiMes('error-cobro-dia', motivo);
        campo.focus();
        return;
    }
    if (guardandoDatoMiMes) {
        return;
    }
    guardandoDatoMiMes = true;
    try {
        await guardarDatosMiMes({ diaCobro: Number(campo.value.trim()) });
        dialogo.close();
    } catch (error) {
        mostrarErrorMiMes('error-cobro-dia', `No se pudo guardar: ${error.message}`);
    } finally {
        guardandoDatoMiMes = false;
    }
}

async function guardarColchonMiMes() {
    const campoTope = document.getElementById('colchon-tope');
    const dialogo = document.getElementById('dialogo-colchon');
    const textoTope = campoTope.value.trim();
    const cambios = {
        colchonPorcentaje: (parseInt(document.getElementById('colchon-porcentaje').value, 10) || 0) / 100
    };
    if (textoTope !== '') {
        const tope = leerImporteMiMes(textoTope);
        if (tope === null) {
            mostrarErrorMiMes('error-colchon-tope', 'Escribe solo números y, si quieres, dos decimales: 300 o 300,50.');
            campoTope.focus();
            return;
        }
        cambios.colchonObjetivo = tope;
    }
    if (guardandoDatoMiMes) {
        return;
    }
    guardandoDatoMiMes = true;
    try {
        await guardarDatosMiMes(cambios);
        dialogo.close();
    } catch (error) {
        mostrarErrorMiMes('error-colchon-tope', `No se pudo guardar: ${error.message}`);
    } finally {
        guardandoDatoMiMes = false;
    }
}

async function guardarGastosMiMes() {
    const dialogo = document.getElementById('dialogo-gastos');
    const total = totalGastosMiMes();
    if (!(total > 0)) {
        dialogo.close();
        return;
    }
    if (guardandoDatoMiMes) {
        return;
    }
    guardandoDatoMiMes = true;
    try {
        await guardarDatosMiMes({ gastosFijos: total });
        dialogo.close();
    } catch (error) {
        console.error('No se pudieron guardar los gastos fijos:', error);
    } finally {
        guardandoDatoMiMes = false;
    }
}

// --- Arranque (una sola vez; pintarDatosMiMes corre en cada entrada) ---

function iniciarMiMes() {
    const vista = document.querySelector('#vista-mimes');
    if (!vista) {
        return;
    }
    const pagina = document.querySelector('#main');
    if (pagina) {
        pagina.classList.add('pagina--mi-mes');
    }
    pintarDatosMiMes();
    pintarKubosFechaMiMes();

    if (window.miMesIniciado) {
        return;
    }
    window.miMesIniciado = true;

    vista.querySelectorAll('[data-dialog]').forEach(boton => {
        boton.addEventListener('click', () => abrirDialogoMiMes(boton));
    });

    const botonEditarMes = document.getElementById('editar-mes');
    if (botonEditarMes && pagina) {
        botonEditarMes.addEventListener('click', () => {
            const editando = pagina.classList.toggle('mi-mes--editando');
            botonEditarMes.setAttribute('aria-pressed', String(editando));
            botonEditarMes.textContent = editando ? 'Listo' : 'Editar mes';
        });
    }

    vista.querySelectorAll('.card--datos').forEach(tarjeta => {
        tarjeta.addEventListener('click', () => {
            if (!pagina || !pagina.classList.contains('mi-mes--editando')) {
                return;
            }
            abrirDialogoMiMes(tarjeta.querySelector('[data-dialog]'));
        });
    });

    document.querySelectorAll('[data-cerrar-dialogo]').forEach(boton => {
        boton.addEventListener('click', () => {
            const dialogo = boton.closest('dialog');
            if (dialogo) {
                dialogo.close();
            }
        });
    });

    document.querySelectorAll('dialog.dialogo').forEach(dialogo => {
        dialogo.addEventListener('click', evento => {
            const rect = dialogo.getBoundingClientRect();
            const dentro = evento.clientX >= rect.left && evento.clientX <= rect.right
                && evento.clientY >= rect.top && evento.clientY <= rect.bottom;
            if (!dentro) {
                dialogo.close();
            }
        });
    });

    document.getElementById('guardar-ingresos')
        .addEventListener('click', () => guardarImporteMiMes('ingresos-importe', 'error-ingresos-importe', 'ingresos', 'dialogo-ingresos'));
    document.getElementById('guardar-objetivo')
        .addEventListener('click', () => guardarImporteMiMes('objetivo-importe', 'error-objetivo-importe', 'objetivoAhorro', 'dialogo-objetivo'));
    document.getElementById('guardar-colchon')
        .addEventListener('click', () => guardarColchonMiMes());
    document.getElementById('guardar-cobro')
        .addEventListener('click', () => guardarCobroMiMes());
    document.getElementById('guardar-gastos')
        .addEventListener('click', () => guardarGastosMiMes());

    document.getElementById('colchon-porcentaje')
        .addEventListener('input', actualizarColchonMiMes);
    document.getElementById('colchon-tope')
        .addEventListener('input', actualizarColchonMiMes);

    const lista = document.getElementById('lista-gastos');
    if (lista) {
        lista.addEventListener('click', evento => {
            const botonBorrar = evento.target.closest('.gasto__borrar');
            if (!botonBorrar) {
                return;
            }
            botonBorrar.closest('.gasto').remove();
            actualizarTotalGastos();
        });
        lista.addEventListener('input', actualizarTotalGastos);
    }

    document.getElementById('anadir-gasto').addEventListener('click', () => {
        const nombre = document.getElementById('nuevo-gasto-nombre').value.trim();
        const importe = document.getElementById('nuevo-gasto-importe').value.trim();
        if (!nombre && !importe) {
            return;
        }
        anadirGastoMiMes(nombre || 'Gasto', importe);
        document.getElementById('nuevo-gasto-nombre').value = '';
        document.getElementById('nuevo-gasto-importe').value = '';
    });
    document.getElementById('form-nuevo-gasto')
        .addEventListener('submit', evento => evento.preventDefault());

    document.querySelectorAll('.dialogo__chip').forEach(chip => {
        chip.addEventListener('click', () => anadirGastoMiMes(chip.dataset.nombre, ''));
    });

    ['cerrar-gastos', 'cancelar-gastos'].forEach(id => {
        const boton = document.getElementById(id);
        if (boton) {
            boton.addEventListener('click', () => document.getElementById('dialogo-gastos').close());
        }
    });
}
