/* exported diasDelMes, periodoCobro, porcentajeColchon, colchonDelCiclo, disponibleDelCiclo, umbralAhorro, fechaLocalISO, diasEntre, periodoDeCuenta, diasDeSemanaEnPeriodo, diasTranscurridosDeSemana, mesMayoritarioDelPeriodo, proximaRevision, saldoColchon, claveMes, porcentajeColchonDeCuenta */

// funciones puras del dinero y del ciclo de cobro: sin DOM y sin API, para poder
// usarlas desde el alta (bienvenida.js) y desde la portada (main.js)

// días que tiene un mes concreto (mes 0 = enero)
function diasDelMes(anio, mes) {
    return new Date(anio, mes + 1, 0).getDate();
}

// fecha local en formato AAAA-MM-DD: toISOString se va a UTC y a medianoche
// el lunes saldría como domingo
function fechaLocalISO(fecha) {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

// días que hay entre dos fechas locales a medianoche (sin contar la última)
function diasEntre(desde, hasta) {
    const unDia = 24 * 60 * 60 * 1000;
    return Math.round((hasta.getTime() - desde.getTime()) / unDia);
}

// día de cobro real dentro de un mes: el 31 no existe en todos
function diaCobroEnMes(anio, mes, diaCobro) {
    return Math.min(diaCobro, diasDelMes(anio, mes));
}

// período de cobro que contiene la fecha indicada: del día de cobro al día anterior
// del siguiente. Devuelve fechas locales a medianoche: { desde, hasta, dias, diasTranscurridos }
function periodoCobro(hoy, diaCobro) {
    const dia = Math.min(Math.max(Math.trunc(Number(diaCobro) || 1), 1), 31);
    const inicioEsteMes = new Date(
        hoy.getFullYear(),
        hoy.getMonth(),
        diaCobroEnMes(hoy.getFullYear(), hoy.getMonth(), dia)
    );

    // si todavía no ha llegado el día de cobro, el período empezó el mes pasado
    let anio = hoy.getFullYear();
    let mes = hoy.getMonth();
    if (hoy.getTime() < inicioEsteMes.getTime()) {
        mes -= 1;
        if (mes < 0) {
            mes = 11;
            anio -= 1;
        }
    }

    const siguiente = new Date(anio, mes + 1, 1);
    const desde = new Date(anio, mes, diaCobroEnMes(anio, mes, dia));
    const hasta = new Date(
        siguiente.getFullYear(),
        siguiente.getMonth(),
        diaCobroEnMes(siguiente.getFullYear(), siguiente.getMonth(), dia)
    );

    const unDia = 24 * 60 * 60 * 1000;
    const dias = Math.round((hasta.getTime() - desde.getTime()) / unDia);
    const inicioDeHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    const diasTranscurridos = Math.min(
        dias,
        Math.max(0, Math.round((inicioDeHoy.getTime() - desde.getTime()) / unDia))
    );

    return { desde, hasta, dias, diasTranscurridos, diaCobro: dia };
}

// colchón de imprevistos que recomienda la app según el margen
function porcentajeColchon(margen) {
    if (margen >= 0.4) {
        return 0.10;
    }
    if (margen >= 0.2) {
        return 0.06;
    }
    if (margen >= 0.1) {
        return 0.04;
    }
    return 0.02;
}

// libre = ingresos − gastos fijos − ahorro de una cuenta
function libreDeCuenta(cuenta) {
    const ingresos = Number(cuenta && cuenta.ingresos) || 0;
    const gastosFijos = Number(cuenta && cuenta.gastosFijos) || 0;
    const objetivoAhorro = Number(cuenta && cuenta.objetivoAhorro) || 0;
    return ingresos - gastosFijos - objetivoAhorro;
}

// colchón de imprevistos de un mes completo (el 10 % del libre con margen alto, etc.);
// si el usuario eligió su propio porcentaje en Mi mes, manda el suyo
function porcentajeColchonDeCuenta(cuenta) {
    const elegido = Number(cuenta && cuenta.colchonPorcentaje);
    if (cuenta && typeof cuenta.colchonPorcentaje === 'number' && elegido >= 0 && elegido <= 0.15) {
        return elegido;
    }
    const libre = libreDeCuenta(cuenta);
    const ingresos = Number(cuenta && cuenta.ingresos) || 0;
    const margen = ingresos > 0 ? libre / ingresos : 0;
    return porcentajeColchon(margen);
}

function colchonDelCiclo(cuenta) {
    const libre = libreDeCuenta(cuenta);
    if (libre <= 0) {
        return 0;
    }
    return Math.round(libre * porcentajeColchonDeCuenta(cuenta) * 100) / 100;
}

// dinero disponible de un ciclo de cobro completo a partir de la cuenta:
// libre = ingresos − gastos fijos − ahorro; disponible = libre − colchón
function disponibleDelCiclo(cuenta) {
    const libre = libreDeCuenta(cuenta);
    if (libre <= 0) {
        return 0;
    }
    return Math.round((libre - colchonDelCiclo(cuenta)) * 100) / 100;
}

// período que se está planificando (modelo B): el dinero va por mes natural.
// Solo el primer mes es de transición: del día del alta al último día de ese mes,
// con el disponible prorrateado por los días que quedan. Desde el día 1 siguiente,
// el período es el mes natural completo. Devuelve { desde, hasta, inicioPlan,
// diasPlan, dias, esTransicion, disponibleCiclo, disponiblePeriodo, diaCobro }.
function periodoDeCuenta(cuenta, hoy) {
    const fecha = hoy || new Date();
    const diaCobro = Math.min(Math.max(Math.trunc(Number(cuenta && cuenta.diaCobro) || 1), 1), 31);
    const disponibleCiclo = disponibleDelCiclo(cuenta);

    const inicioMes = new Date(fecha.getFullYear(), fecha.getMonth(), 1);
    const siguienteMes = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 1);

    let alta = null;
    if (cuenta && cuenta.altaEn) {
        alta = new Date(`${cuenta.altaEn}T00:00:00`);
        if (Number.isNaN(alta.getTime())) {
            alta = null;
        }
    }

    // transición solo mientras el alta cae en el mismo mes natural que hoy
    const esTransicion = Boolean(
        alta &&
        alta.getTime() > inicioMes.getTime() &&
        alta.getTime() <= fecha.getTime()
    );

    const inicioPlan = esTransicion ? alta : inicioMes;
    const diasPlan = Math.max(1, diasEntre(inicioPlan, siguienteMes));
    const diasMesCompleto = diasEntre(inicioMes, siguienteMes);
    const disponiblePeriodo = esTransicion
        ? Math.round((disponibleCiclo * diasPlan) / diasMesCompleto * 100) / 100
        : disponibleCiclo;

    return {
        desde: inicioMes,
        hasta: siguienteMes,
        dias: diasMesCompleto,
        diasTranscurridos: Math.min(
            diasMesCompleto,
            Math.max(0, diasEntre(inicioPlan, new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())))
        ),
        diaCobro,
        esTransicion,
        inicioPlan,
        diasPlan,
        disponibleCiclo,
        disponiblePeriodo
    };
}

// clave de mes natural en formato AAAA-MM
function claveMes(fecha) {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${anio}-${mes}`;
}

// próxima revisión: el día que el usuario cobra la nómina (hoy incluido si ya cobra)
function proximaRevision(hoy, diaCobro) {
    const fecha = hoy || new Date();
    const dia = Math.min(Math.max(Math.trunc(Number(diaCobro) || 1), 1), 31);
    const inicioDia = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
    const cobroEsteMes = new Date(
        fecha.getFullYear(),
        fecha.getMonth(),
        diaCobroEnMes(fecha.getFullYear(), fecha.getMonth(), dia)
    );
    if (inicioDia.getTime() <= cobroEsteMes.getTime()) {
        return cobroEsteMes;
    }
    const siguiente = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 1);
    return new Date(
        siguiente.getFullYear(),
        siguiente.getMonth(),
        diaCobroEnMes(siguiente.getFullYear(), siguiente.getMonth(), dia)
    );
}

// fondo del colchón: una aportación al mes que se va acumulando (tope 300 € por
// defecto, o el que el usuario tenga guardado) menos lo que se haya elegido pagar
// con él en las revisiones. Devuelve { aportacion, objetivo, meses, bruto,
// usadoTotal, usadoMes, disponible }.
function saldoColchon(cuenta, hoy) {
    const fecha = hoy || new Date();
    const aportacion = colchonDelCiclo(cuenta);
    const objetivoGuardado = Number(cuenta && cuenta.colchonObjetivo);
    const objetivo = objetivoGuardado > 0 ? objetivoGuardado : 300;

    let alta = null;
    if (cuenta && cuenta.altaEn) {
        alta = new Date(`${cuenta.altaEn}T00:00:00`);
        if (Number.isNaN(alta.getTime())) {
            alta = null;
        }
    }

    const meses = alta
        ? Math.max(
            1,
            (fecha.getFullYear() - alta.getFullYear()) * 12 + (fecha.getMonth() - alta.getMonth()) + 1
        )
        : 1;

    const bruto = Math.round(Math.min(objetivo, aportacion * meses) * 100) / 100;
    const usadoTotal = Math.max(0, Number(cuenta && cuenta.colchonUsadoTotal) || 0);
    const usadoMes = cuenta && cuenta.colchonMes === claveMes(fecha)
        ? Math.max(0, Number(cuenta.colchonUsadoMes) || 0)
        : 0;

    return {
        aportacion,
        objetivo,
        meses,
        bruto,
        usadoTotal,
        usadoMes,
        disponible: Math.max(0, Math.round((bruto - usadoTotal) * 100) / 100)
    };
}

// días de la semana en curso (lunes a domingo) que caen dentro del período
function diasDeSemanaEnPeriodo(hoy, periodo) {
    const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    const diaSemana = lunes.getDay(); // 0 = domingo
    lunes.setDate(lunes.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));

    let dias = 0;
    for (let i = 0; i < 7; i++) {
        const dia = new Date(lunes);
        dia.setDate(lunes.getDate() + i);
        if (dia.getTime() >= periodo.inicioPlan.getTime() && dia.getTime() < periodo.hasta.getTime()) {
            dias += 1;
        }
    }
    return dias;
}

// días de la semana en curso que ya han pasado (del lunes al domingo, cortados a hoy)
function diasTranscurridosDeSemana(hoy, periodo) {
    const inicioDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    const desde = periodo.inicioPlan.getTime() > inicioDia.getTime()
        ? 0
        : diasEntre(periodo.inicioPlan, inicioDia) + 1; // el día del alta también cuenta
    return Math.min(desde, diasDeSemanaEnPeriodo(hoy, periodo));
}

// mes que tiene más días dentro del período: es el que se enseña en las etiquetas
// («PRESUPUESTO · DICIEMBRE») cuando el ciclo cruza de mes
function mesMayoritarioDelPeriodo(periodo) {
    const cuenta = {};
    let dia = new Date(periodo.inicioPlan);
    while (dia.getTime() < periodo.hasta.getTime()) {
        const clave = `${dia.getFullYear()}-${dia.getMonth()}`;
        cuenta[clave] = (cuenta[clave] || 0) + 1;
        dia.setDate(dia.getDate() + 1);
    }

    let mejor = `${periodo.inicioPlan.getFullYear()}-${periodo.inicioPlan.getMonth()}`;
    Object.keys(cuenta).forEach(clave => {
        if (cuenta[clave] > cuenta[mejor]) {
            mejor = clave;
        }
    });

    const [anio, mes] = mejor.split('-').map(Number);
    const fecha = new Date(anio, mes, 1);
    return { anio, mes, fecha };
}

// dinero que debería tener ahorrado para cubrir los días del ciclo de los que no
// tenemos datos (desde el cobro hasta hoy). Se redondea de 5 en 5 hacia arriba.
function umbralAhorro(disponibleCiclo, diasTranscurridos, dias) {
    if (!(disponibleCiclo > 0) || !(dias > 0)) {
        return 0;
    }
    const diasSinDatos = Math.min(Math.max(diasTranscurridos, 0), dias);
    return Math.ceil((disponibleCiclo * diasSinDatos) / dias / 5) * 5;
}
