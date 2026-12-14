/* exported iniciarRevision */

function iniciarRevision() {
    if (typeof haySesion === 'function' && !haySesion()) {
        window.location.replace('acceso.html');
        return;
    }

    const cifraPrevisto = document.querySelector('#cifra-previsto');
    const cifraReal = document.querySelector('#cifra-real');
    const cifraDiferencia = document.querySelector('#cifra-diferencia');
    const informeCifra = document.querySelector('#informe-cifra');

    function datosUsuario(sesion) {
        const ingresos = Number(sesion && sesion.ingresos) || 0;
        const gastosFijos = Number(sesion && sesion.gastosFijos) || 0;
        const objetivoAhorro = Number(sesion && sesion.objetivoAhorro) || 0;
        const libre = ingresos - gastosFijos - objetivoAhorro;
        const margen = ingresos > 0 ? libre / ingresos : 0;

        let porcentajeColchon = 0;
        if (libre > 0) {
            if (margen >= 0.4) porcentajeColchon = 0.10;
            else if (margen >= 0.2) porcentajeColchon = 0.06;
            else if (margen >= 0.1) porcentajeColchon = 0.04;
            else porcentajeColchon = 0.02;
        }
        const colchon = Math.round(libre * porcentajeColchon * 100) / 100;
        const disponibleMes = Math.round((libre - colchon) * 100) / 100;
        return { ingresos, gastosFijos, objetivoAhorro, libre, margen, colchon, disponibleMes };
    }

    function disponibleMesUsuario(sesion) {
        return datosUsuario(sesion).disponibleMes;
    }

    async function pintar() {
        try {
            const gastos = await obtenerTodos('gastos');
            const sesion = leerSesion();

            const mesActual = new Date().toISOString().slice(0, 7);
            const hayMesAnterior = gastos.some(gasto => String(gasto.fecha).slice(0, 7) !== mesActual);

            if (!hayMesAnterior) {
                if (cifraPrevisto) cifraPrevisto.textContent = '—';
                if (cifraReal) cifraReal.textContent = '—';
                if (cifraDiferencia) cifraDiferencia.textContent = '—';
                if (informeCifra) informeCifra.textContent = 'Sin datos de revisión todavía.';
                return;
            }

            const datos = datosUsuario(sesion);
            const previsto = disponibleMesUsuario(sesion);
            const real = gastos
                .filter(gasto => String(gasto.fecha).slice(0, 7) !== mesActual)
                .reduce((total, gasto) => total + (Number(gasto.importe) || 0), 0);
            const diferencia = real - previsto;

            // marcar la opción recomendada cuando hay diferencia positiva
            const botones = document.querySelectorAll('.card--opcion');
            botones.forEach(boton => {
                boton.classList.remove('card--recomendado');
                const etiqueta = boton.querySelector('.card__opcion-etiqueta');
                if (etiqueta) {
                    etiqueta.remove();
                }
            });

            if (diferencia > 0) {
                let recomendado = 'colchon';
                if (datos.colchon < diferencia) {
                    recomendado = 'kubo';
                }

                const descColchon = document.querySelector('#opcion-colchon-desc');
                const botonColchon = descColchon ? descColchon.closest('button') : null;
                const botonKubo = document.querySelector('#opcion-kubo-desc')?.closest('button');
                const botonFlexibles = document.querySelector('#opcion-flexibles-desc')?.closest('button');
                const botonAhorro = document.querySelector('#opcion-ahorro-desc')?.closest('button');

                const elegido = recomendado === 'colchon' ? botonColchon
                    : recomendado === 'kubo' ? botonKubo
                    : recomendado === 'flexibles' ? botonFlexibles
                    : botonAhorro;

                if (elegido) {
                    elegido.classList.add('card--recomendado');
                    const etiqueta = document.createElement('span');
                    etiqueta.className = 'card__opcion-etiqueta';
                    etiqueta.textContent = 'RECOMENDADO';
                    const fila = elegido.querySelector('.card__opcion-fila');
                    if (fila) {
                        fila.appendChild(etiqueta);
                    }
                }

                // descripciones con datos reales
                if (descColchon) {
                    descColchon.textContent = datos.colchon >= diferencia
                        ? `Quedan ${formatearEuros(datos.colchon - diferencia)} de colchón y tu semana no cambia`
                        : 'El colchón no cubre la diferencia';
                }
                const descFlexibles = document.querySelector('#opcion-flexibles-desc');
                if (descFlexibles) {
                    const semanaRestante = datos.disponibleMes / 4 - diferencia;
                    descFlexibles.textContent = `Bajaría tu semana a ${formatearEuros(semanaRestante)}`;
                }
                const descAhorro = document.querySelector('#opcion-ahorro-desc');
                if (descAhorro) {
                    descAhorro.textContent = `Ahorro pasaría de ${formatearEuros(datos.objetivoAhorro)} a ${formatearEuros(datos.objetivoAhorro - diferencia)}`;
                }

                // kubo recomendado: el de mayor presupuesto
                try {
                    const kubos = await obtenerTodos('kubos');
                    if (kubos.length > 0) {
                        const recomendadoKubo = kubos.reduce((mejor, kubo) =>
                            (Number(kubo.presupuesto) || 0) > (Number(mejor.presupuesto) || 0) ? kubo : mejor
                        , kubos[0]);
                        const descKubo = document.querySelector('#opcion-kubo-desc');
                        if (descKubo) {
                            descKubo.textContent = `Recortar de ${recomendadoKubo.nombre} (mayor presupuesto)`;
                        }
                    }
                } catch (error) {
                    console.error('No se pudo recomendar un Kubo:', error);
                }
            }

            if (cifraPrevisto) {
                cifraPrevisto.textContent = `${formatearEuros(previsto)}`;
            }
            if (cifraReal) {
                cifraReal.textContent = `${formatearEuros(real)}`;
            }
            if (cifraDiferencia) {
                const signo = diferencia > 0 ? '+' : '';
                cifraDiferencia.textContent = `${signo}${formatearEuros(diferencia)}`;
            }
            if (informeCifra) {
                informeCifra.innerHTML = `${formatearEuros(real)} <span class="card__informe-previsto" id="informe-previsto">(previsto ${formatearEuros(previsto)})</span>`;
            }
        } catch (error) {
            console.error('No se pudo pintar la revisión:', error);
        }
    }

    // panel de kubos: mostrar/ocultar y rellenar con los kubos reales
    const botonKubo = document.querySelector('[aria-controls="panel-kubos"]');
    const panelKubos = document.querySelector('#panel-kubos');
    const listaKubos = document.querySelector('#lista-kubos-revision');

    if (botonKubo && panelKubos) {
        botonKubo.addEventListener('click', async () => {
            const abierto = !panelKubos.hidden;
            panelKubos.hidden = abierto;
            botonKubo.setAttribute('aria-expanded', String(!abierto));

            if (!abierto && listaKubos) {
                try {
                    const kubos = await obtenerTodos('kubos');
                    limpiarHTML(listaKubos);
                    kubos.forEach(kubo => {
                        const li = document.createElement('li');
                        li.textContent = `${kubo.nombre} · ${formatearEuros(kubo.presupuesto)}`;
                        listaKubos.appendChild(li);
                    });
                } catch (error) {
                    console.error('No se pudo cargar los kubos de revisión:', error);
                }
            }
        });
    }

    // «Ahora no» oculta el bloque de aprendizaje
    const ahoraNo = document.querySelector('#aprende-ahora-no');
    if (ahoraNo) {
        ahoraNo.addEventListener('click', () => {
            const bloque = ahoraNo.closest('section');
            if (bloque) {
                bloque.hidden = true;
            }
        });
    }

    pintar();
}

document.addEventListener('DOMContentLoaded', iniciarRevision);