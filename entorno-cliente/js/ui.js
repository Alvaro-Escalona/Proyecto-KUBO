/* exported limpiarHTML, crearTarjetaKubo, crearTarjetaFecha, crearRegistro */

// pasar un número a euros
function formatearEuros(numero) {
    return `${numero.toLocaleString('es-ES', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    })} €`;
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

// sacar el número de semana del mes (noviembre: la 1 es del 2 al 8)
function numeroSemana(fechaISO) {
    const dia = new Date(`${fechaISO}T00:00:00`).getDate();
    return Math.ceil((dia - 1) / 7);
}

// sumar lo gastado de un kubo en una semana concreta
function gastadoDeLaSemana(kuboId, registros, semana) {
    let total = 0;
    registros.forEach(registro => {
        if (registro.kuboId === kuboId && numeroSemana(registro.fecha) === semana) {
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
        gastado = gastadoDeLaSemana(kubo.id, registros, resumen.semana.actual);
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
