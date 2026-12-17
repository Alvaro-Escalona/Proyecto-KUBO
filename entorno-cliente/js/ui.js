/* exported limpiarHTML, crearTarjetaKubo, crearTarjetaFecha, crearRegistro */

// pasar un número a euros (espacio inseparable: el € nunca queda solo al final de línea)
function formatearEuros(numero) {
    return `${numero.toLocaleString('es-ES', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    })}\u00A0€`;
}

// pasar una fecha a "16 nov"
function formatearFecha(fechaISO) {
    const fecha = new Date(`${fechaISO}T00:00:00`);
    const dia = fecha.getDate();
    const mes = fecha.toLocaleString('es-ES', { month: 'short' });
    return `${dia} ${mes}`;
}

// sumar lo gastado de un kubo
function gastadoDelKubo(kuboId, registros) {
    let total = 0;
    registros.forEach(registro => {
        if (registro.kuboId === kuboId) {
            total += registro.importe;
        }
    });
    return total;
}

// semana del mes por bloques de siete días: 1–7, 8–14, 15–21, etc.
function numeroSemana(fechaISO) {
    const fecha = new Date(`${fechaISO}T00:00:00`);
    return Math.ceil(fecha.getDate() / 7);
}

// clave única para no mezclar, por ejemplo, la semana 3 de diciembre con la de noviembre
function claveSemana(fechaISO) {
    const fecha = new Date(`${fechaISO}T00:00:00`);
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${numeroSemana(fechaISO)}`;
}

// sumar lo gastado de un kubo en una semana concreta
function gastadoDeLaSemana(kuboId, registros, semana) {
    let total = 0;
    registros.forEach(registro => {
        if (registro.kuboId === kuboId && claveSemana(registro.fecha) === semana) {
            total += registro.importe;
        }
    });
    return total;
}

// vaciar un contenedor
function limpiarHTML(contenedor) {
    while (contenedor.firstChild) {
        contenedor.removeChild(contenedor.firstChild);
    }
}

// icono elegido al crear el kubo (valor del campo "icono")
const ICONOS_POR_ICONO = {
    perro: 'perro',
    gato: 'gato',
    ropa: 'ropa',
    gym: 'gym',
    suscripciones: 'suscripciones',
    regalo: 'regalo',
    viaje: 'viaje',
    plus: 'plus',
    comida: 'comida',
    cine: 'cine',
    transporte: 'transporte',
    veterinario: 'veterinario',
    regalo2: 'regalo'
};

// el icono de un kubo: la imagen de su categoría en img/; si no hay para esa categoría, su emoji de db.json
const ICONOS_KUBOS = {
    comida: 'comida',
    ocio: 'cine',
    transporte: 'transporte',
    salud: 'gym',
    ropa: 'ropa',
    restaurantes: 'comida',
    mascotas: 'perro',
    suscripciones: 'suscripciones',
    imprevistos: 'plus',
    'regalo-maria': 'regalo',
    veterinario: 'veterinario'
};

function crearIconoKubo(kubo) {
    // emoji del dispositivo (valor «emoji:<carácter>»): se dibuja en estilo
    // Fluent Emoji Flat desde el CDN; sin red o sin mapeo, el carácter tal cual
    if (kubo && typeof kubo.icono === 'string' && kubo.icono.startsWith('emoji:')) {
        const texto = kubo.icono.slice('emoji:'.length);
        if (!/\p{Extended_Pictographic}/u.test(texto)) { // una letra tecleada no es un icono
            const porDefecto = document.createElement('img');
            porDefecto.className = 'card__icon';
            porDefecto.src = 'img/categoria-plus.svg';
            porDefecto.alt = '';
            porDefecto.width = 32;
            porDefecto.height = 32;
            return porDefecto;
        }
        const clave = [...texto].map(c => c.codePointAt(0).toString(16).toUpperCase()).join('-');
        const ruta = typeof EMOJIS_FLUENT !== 'undefined' ? EMOJIS_FLUENT[clave] : null;
        if (ruta) {
            const imagen = document.createElement('img');
            imagen.className = 'card__icon';
            imagen.src = `https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/${ruta.split('/').map(encodeURIComponent).join('/')}`;
            imagen.alt = '';
            imagen.width = 32;
            imagen.height = 32;
            imagen.addEventListener('error', () => {
                const respaldo = document.createElement('span');
                respaldo.className = 'card__icon card__icon--emoji';
                respaldo.setAttribute('aria-hidden', 'true');
                respaldo.textContent = texto;
                imagen.replaceWith(respaldo);
            }, { once: true });
            return imagen;
        }
        const spanEmoji = document.createElement('span');
        spanEmoji.className = 'card__icon card__icon--emoji';
        spanEmoji.setAttribute('aria-hidden', 'true');
        spanEmoji.textContent = texto;
        return spanEmoji;
    }

    const categoria = ICONOS_POR_ICONO[kubo.icono] || ICONOS_KUBOS[kubo.id];
    if (categoria) {
        const icono = document.createElement('img');
        icono.className = 'card__icon';
        icono.src = `img/categoria-${categoria}.svg`;
        icono.alt = '';
        icono.width = 32;
        icono.height = 32;
        return icono;
    }

    const emoji = document.createElement('span');
    emoji.className = 'card__icon card__icon--emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = kubo.icono;
    return emoji;
}

// crear la tarjeta de un kubo (misma estructura que las tarjetas de kubo-movil)
function crearTarjetaKubo(kubo, registros, enlace, semanal, resumen) {
    let gastado;
    let tope;
    if (semanal) {
        const hoyISO = fechaLocalISO(new Date());
        gastado = gastadoDeLaSemana(kubo.id, registros, claveSemana(hoyISO));
        tope = kubo.presupuesto / resumen.semana.total;
    } else {
        gastado = gastadoDelKubo(kubo.id, registros);
        tope = kubo.presupuesto;
    }

    const porcentaje = Math.round(Math.min(100, (gastado / tope) * 100));

    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--kubo';

    const fila = document.createElement('div');
    fila.className = 'card__row';

    const info = document.createElement('div');
    info.className = 'card__info';

    const cabecera = document.createElement('div');
    cabecera.className = 'card__heading';
    cabecera.appendChild(crearIconoKubo(kubo));

    const nombre = document.createElement('h3');
    nombre.className = 'card__title';
    nombre.textContent = kubo.nombre;
    cabecera.appendChild(nombre);
    info.appendChild(cabecera);

    const importe = document.createElement('p');
    importe.className = 'card__amount';
    importe.textContent = formatearEuros(gastado);

    const objetivo = document.createElement('span');
    objetivo.className = 'card__amount-rest';
    objetivo.textContent = ` de ${formatearEuros(tope)}`;
    importe.appendChild(objetivo);
    info.appendChild(importe);

    if (!enlace) {
        const gastos = registros.filter(registro => registro.kuboId === kubo.id);
        const suma = gastos.reduce((total, registro) => total + registro.importe, 0);
        const detalle = document.createElement('p');
        detalle.className = 'card__meta';
        detalle.textContent = `${gastos.length} gastos · ${formatearEuros(suma)}`;
        info.appendChild(detalle);
    }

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

    if (enlace) {
        const enlaceTarjeta = document.createElement('a');
        enlaceTarjeta.className = 'card__enlace';
        // en la SPA la ficha es una ruta; en kubo.html, un parámetro
        enlaceTarjeta.href = document.body.classList.contains('spa')
            ? `#/kubo/${kubo.id}`
            : `kubo.html?id=${kubo.id}`;
        enlaceTarjeta.setAttribute('aria-label', `Ver el detalle de ${kubo.nombre}`);
        enlaceTarjeta.appendChild(fila);
        enlaceTarjeta.appendChild(barra);
        tarjeta.appendChild(enlaceTarjeta);
    } else {
        tarjeta.appendChild(fila);
        tarjeta.appendChild(barra);
    }

    return tarjeta;
}

// crear la tarjeta de un kubo con fecha (misma estructura que en kubo-movil)
function crearTarjetaFecha(kuboFecha) {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--kubo card--fecha';

    const fila = document.createElement('div');
    fila.className = 'card__row';

    const cabecera = document.createElement('div');
    cabecera.className = 'card__heading';
    cabecera.appendChild(crearIconoKubo(kuboFecha));

    const nombre = document.createElement('h3');
    nombre.className = 'card__title';
    nombre.textContent = kuboFecha.nombre;
    cabecera.appendChild(nombre);
    fila.appendChild(cabecera);

    const lado = document.createElement('div');
    lado.className = 'card__fecha-lado';

    const importe = document.createElement('p');
    importe.className = 'card__fecha-importe';
    importe.textContent = formatearEuros(kuboFecha.importe);
    lado.appendChild(importe);

    const dia = document.createElement('p');
    dia.className = 'card__fecha';
    dia.textContent = `dia ${kuboFecha.dia}`;
    lado.appendChild(dia);

    fila.appendChild(lado);
    tarjeta.appendChild(fila);

    return tarjeta;
}

// crear una fila de gasto del detalle (misma estructura que en el detalle de kubo-movil)
function crearRegistro(registro) {
    const fila = document.createElement('li');

    const tarjeta = document.createElement('article');
    tarjeta.className = 'card card--registro';

    const textos = document.createElement('div');
    textos.className = 'card__registro-textos';

    const concepto = document.createElement('h3');
    concepto.className = 'text text--heading-2';
    concepto.textContent = registro.concepto;
    textos.appendChild(concepto);

    const fecha = document.createElement('p');
    fecha.className = 'card__meta';
    fecha.textContent = formatearFecha(registro.fecha);
    textos.appendChild(fecha);

    const importe = document.createElement('p');
    importe.className = 'card__registro-importe';
    importe.textContent = `-${formatearEuros(registro.importe)}`;

    tarjeta.appendChild(textos);
    tarjeta.appendChild(importe);
    fila.appendChild(tarjeta);

    return fila;
}

// selector de iconos: el botón «+» de crear y apartar abre un diálogo con
// todos los iconos del proyecto; al elegir uno queda marcado en ese formulario
let destinoIconos = null;

function marcarIconoEnFormulario(formulario, valor) {
    if (!formulario) {
        return;
    }
    let radio = formulario.querySelector(`input[name="icono"][value="${valor}"]`);
    if (!radio) {
        radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'icono';
        radio.value = valor;
        radio.className = 'u-visually-hidden';
        formulario.appendChild(radio);
    }
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
}

function abrirSelectorIconos(destino) {
    destinoIconos = destino;
    const dialogo = document.getElementById('dialogo-iconos');
    if (dialogo && !dialogo.open) {
        dialogo.showModal();
    }
}

function iniciarSelectorIconos() {
    const dialogo = document.getElementById('dialogo-iconos');
    if (!dialogo || dialogo.dataset.enlazado === '1') {
        return;
    }
    dialogo.dataset.enlazado = '1';

    dialogo.querySelectorAll('[data-icono-elegido]').forEach(boton => {
        boton.addEventListener('click', () => {
            const formulario = destinoIconos === 'apartar'
                ? document.querySelector('#vista-apartar-kubo .formulario-apartar')
                : document.querySelector('#vista-crear-kubo .formulario-crear');
            marcarIconoEnFormulario(formulario, boton.dataset.iconoElegido);
            dialogo.close();
        });
    });

    dialogo.querySelectorAll('[data-cerrar-dialogo]').forEach(boton => {
        boton.addEventListener('click', () => dialogo.close());
    });

    document.querySelectorAll('.selector-icono--anadir').forEach(boton => {
        boton.addEventListener('click', () => abrirSelectorIconos(boton.dataset.iconoPara || 'crear'));
    });

    // emoji del dispositivo: el campo recibe el carácter (teclado emoji en móvil)
    const usarEmoji = document.getElementById('usar-emoji-dispositivo');
    if (usarEmoji) {
        usarEmoji.addEventListener('click', () => {
            const campo = document.getElementById('emoji-dispositivo');
            const error = document.getElementById('error-emoji-dispositivo');
            const primero = campo && campo.value.trim() ? [...campo.value.trim()][0] : '';
            if (primero && !/\p{Extended_Pictographic}/u.test(primero)) {
                if (error) {
                    error.textContent = 'Eso no es un emoji. Elige uno de tu teclado.';
                }
                campo.focus();
                return;
            }
            if (!primero) {
                if (error) {
                    error.textContent = 'Escribe o pega primero un emoji.';
                }
                if (campo) {
                    campo.focus();
                }
                return;
            }
            const formulario = destinoIconos === 'apartar'
                ? document.querySelector('#vista-apartar-kubo .formulario-apartar')
                : document.querySelector('#vista-crear-kubo .formulario-crear');
            marcarIconoEnFormulario(formulario, `emoji:${primero}`);
            campo.value = '';
            if (error) {
                error.textContent = '';
            }
            dialogo.close();
        });
    }
}

document.addEventListener('DOMContentLoaded', iniciarSelectorIconos);

// enlaces «< Volver» de crear y apartar: vuelven a la página anterior de verdad
function iniciarBotonesVolver() {
    document.querySelectorAll('[data-volver]').forEach(enlace => {
        enlace.addEventListener('click', evento => {
            evento.preventDefault();
            if (window.history.length > 1) {
                window.history.back();
            } else {
                window.location.hash = '#/kubos';
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', iniciarBotonesVolver);
