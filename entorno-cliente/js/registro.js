/* exported iniciarRegistro */

// fecha de hoy en formato ISO (aaaa-mm-dd)
function fechaHoyISO() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}

async function actualizarMovimientosMes() {
    const caja = document.querySelector('#registro-movimientos-mes');
    if (!caja) {
        return;
    }
    try {
        const gastos = await obtenerTodos('gastos');
        const mesActual = new Date().toISOString().slice(0, 7);
        const cantidad = gastos.filter(gasto => String(gasto.fecha).slice(0, 7) === mesActual).length;
        caja.innerHTML = `<strong>${cantidad} ${cantidad === 1 ? 'movimiento' : 'movimientos'}</strong>`;
    } catch (error) {
        console.error('No se pudieron contar los movimientos:', error);
    }
}

// convertir «25,95» en número; null si no es válido
function leerImporteRegistro(texto) {
    const limpio = texto.trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return null;
    }
    return Number(limpio);
}

// pintar el selector de kubos desde la API (incluye los creados por el usuario)
async function pintarSelectorKubos() {
    const fieldset = document.querySelector('.selector-kubos');
    if (!fieldset) {
        return;
    }

    try {
        const kubos = await obtenerTodos('kubos');
        limpiarHTML(fieldset);

        kubos.forEach((kubo, indice) => {
            const etiqueta = document.createElement('label');
            etiqueta.className = 'selector-kubo';

            const control = document.createElement('input');
            control.className = 'selector-kubo__control u-visually-hidden';
            control.type = 'radio';
            control.name = 'kubo';
            control.value = kubo.id;
            if (indice === 0) {
                control.checked = true;
            }

            const grupo = document.createElement('span');
            grupo.className = 'selector-kubo__grupo';

            const icono = document.createElement('img');
            icono.className = 'card__icon';
            icono.src = `img/categoria-${kubo.icono || 'plus'}.svg`;
            icono.alt = '';
            icono.width = 32;
            icono.height = 32;

            const nombre = document.createElement('span');
            nombre.className = 'selector-kubo__nombre';
            nombre.textContent = kubo.nombre;

            grupo.appendChild(icono);
            grupo.appendChild(nombre);

            const libres = document.createElement('span');
            libres.className = 'selector-kubo__libres';
            libres.textContent = `${formatearEuros(kubo.presupuesto || 0)} € libres`;

            etiqueta.appendChild(control);
            etiqueta.appendChild(grupo);
            etiqueta.appendChild(libres);
            fieldset.appendChild(etiqueta);
        });

        // reenganchar el cambio de concepto
        document.querySelectorAll('input[name="kubo"]').forEach(radio => {
            radio.addEventListener('change', () => {
                const concepto = document.querySelector('#concepto');
                const importeConcepto = document.querySelector('.importe__concepto');
                if (!concepto || !importeConcepto) {
                    return;
                }
                const kubo = document.querySelector('input[name="kubo"]:checked');
                const nombre = kubo ? kubo.value : '';
                const texto = concepto.value.trim();
                importeConcepto.textContent = `${nombre} · ${texto || 'sin concepto'}`;
            });
        });
    } catch (error) {
        console.error('No se pudieron cargar los kubos:', error);
    }
}

// arranque de la página de registro
function iniciarRegistro() {
    if (typeof haySesion === 'function' && !haySesion()) {
        window.location.replace('acceso.html');
        return;
    }

    const formulario = document.querySelector('.formulario-registro');
    const importeCifra = document.querySelector('.importe__cifra');
    const importeConcepto = document.querySelector('.importe__concepto');
    const concepto = document.querySelector('#concepto');

    let textoImporte = '0';

    function pintarImporte() {
        const partes = textoImporte.split(',');
        const entero = partes[0] || '0';
        const tieneComa = textoImporte.includes(',');
        const decimal = partes.length > 1 ? partes[1] : '';
        const decimalHTML = tieneComa
            ? `,<span class="importe__decimal">${decimal}</span>`
            : '';
        importeCifra.innerHTML = `${entero}${decimalHTML}<span class="importe__moneda"> €</span>`;
    }

    // teclado numérico
    document.querySelectorAll('.keypad__key').forEach(tecla => {
        tecla.addEventListener('click', () => {
            if (tecla.dataset.tecla === 'borrar') {
                textoImporte = textoImporte.length > 1 ? textoImporte.slice(0, -1) : '0';
                pintarImporte();
                return;
            }

            const valor = tecla.textContent.trim();
            if (valor === ',') {
                if (!textoImporte.includes(',')) {
                    textoImporte = textoImporte === '0' ? '0,' : `${textoImporte},`;
                }
            } else if (/^\d$/.test(valor)) {
                if (textoImporte === '0') {
                    textoImporte = valor;
                } else {
                    textoImporte += valor;
                }
            }
            pintarImporte();
        });
    });

    // al cambiar el kubo o el concepto, se actualiza la línea inferior
    function actualizarConcepto() {
        const kubo = document.querySelector('input[name="kubo"]:checked');
        const nombre = kubo ? kubo.value : '';
        const texto = concepto.value.trim();
        importeConcepto.textContent = `${nombre} · ${texto || 'sin concepto'}`;
    }

    document.querySelectorAll('input[name="kubo"]').forEach(radio => {
        radio.addEventListener('change', actualizarConcepto);
    });
    concepto.addEventListener('input', actualizarConcepto);

    pintarSelectorKubos().then(() => {
        const concepto = document.querySelector('#concepto');
        const importeConcepto = document.querySelector('.importe__concepto');
        if (concepto && importeConcepto) {
            const kubo = document.querySelector('input[name="kubo"]:checked');
            const nombre = kubo ? kubo.value : '';
            const texto = concepto.value.trim();
            importeConcepto.textContent = `${nombre} · ${texto || 'sin concepto'}`;
        }
    });

    // escritura con el teclado del ordenador (no solo con el ratón)
    document.addEventListener('keydown', (evento) => {
        const activo = document.activeElement;
        if (activo && (activo.tagName === 'INPUT' || activo.tagName === 'TEXTAREA')) {
            return;
        }

        const tecla = evento.key;
        if (/^\d$/.test(tecla)) {
            if (textoImporte === '0') {
                textoImporte = tecla;
            } else {
                textoImporte += tecla;
            }
            evento.preventDefault();
            pintarImporte();
        } else if (tecla === ',' || tecla === '.') {
            if (!textoImporte.includes(',')) {
                textoImporte = textoImporte === '0' ? '0,' : `${textoImporte},`;
            }
            evento.preventDefault();
            pintarImporte();
        } else if (tecla === 'Backspace') {
            textoImporte = textoImporte.length > 1 ? textoImporte.slice(0, -1) : '0';
            evento.preventDefault();
            pintarImporte();
        } else if (tecla === 'Enter') {
            evento.preventDefault();
            formulario.requestSubmit();
        }
    });

    formulario.addEventListener('submit', async (evento) => {
        evento.preventDefault();

        const kubo = document.querySelector('input[name="kubo"]:checked');
        const importe = leerImporteRegistro(textoImporte);
        if (importe === null || importe <= 0) {
            window.alert('Escribe un importe válido antes de guardar.');
            return;
        }

        const boton = formulario.querySelector('.formulario__guardar');
        boton.disabled = true;

        try {
            await crear('gastos', {
                kuboId: kubo ? kubo.value : 'comida',
                concepto: concepto.value.trim() || 'Gasto',
                importe,
                fecha: fechaHoyISO()
            });

            textoImporte = '0';
            concepto.value = '';
            pintarImporte();
            actualizarConcepto();
            actualizarMovimientosMes();
        } catch (error) {
            window.alert(`No se pudo guardar el gasto: ${error.message}`);
        } finally {
            boton.disabled = false;
        }
    });

    pintarImporte();
    actualizarMovimientosMes();
}

document.addEventListener('DOMContentLoaded', iniciarRegistro);