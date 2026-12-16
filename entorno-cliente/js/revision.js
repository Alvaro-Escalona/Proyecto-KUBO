/* exported iniciarRevision */

function iniciarRevision() {
    if (window.revisionIniciada) {
        return;
    }
    if (typeof haySesion === 'function' && !haySesion()) {
        window.location.replace('acceso.html');
        return;
    }
    window.revisionIniciada = true;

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

    // la cabecera de Revisión vive dentro de la vista de la SPA o del main de revision.html
    function cabeceraRevision() {
        const vista = document.querySelector('#vista-revision') || document.querySelector('.pagina--revision');
        return vista ? vista.querySelector('.pagina-cabecera') : null;
    }

    // sin datos de un mes anterior la página queda con un único mensaje; con datos, vuelve la cabecera normal
    function pintarCabecera(vacia) {
        const cabecera = cabeceraRevision();
        if (!cabecera) {
            return;
        }
        const titulo = cabecera.querySelector('.pagina-titulo');
        const subtitulo = cabecera.querySelector('.pagina-subtitulo');
        if (vacia) {
            cabecera.classList.remove('u-desktop-only');
            if (titulo) titulo.textContent = 'Disponible en el mes siguiente';
            if (subtitulo) subtitulo.textContent = 'Todavía no hay gastos de un mes anterior para comparar.';
        } else {
            cabecera.classList.add('u-desktop-only');
            if (titulo) titulo.textContent = 'Un gasto ha variado';
            if (subtitulo) subtitulo.textContent = 'Revisa el ajuste de este mes y elige de dónde sale la diferencia.';
        }
    }

    async function pintar() {
        try {
            const gastos = await obtenerTodos('gastos');
            const sesion = leerSesion();

            const hoy = new Date(); // esta linea es nueva
            const mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`; // esta linea es nueva: antes toISOString, se iba a UTC
            const hayMesAnterior = gastos.some(gasto => String(gasto.fecha).slice(0, 7) !== mesActual);

            if (!hayMesAnterior) {
                if (cifraPrevisto) cifraPrevisto.textContent = '—';
                if (cifraReal) cifraReal.textContent = '—';
                if (cifraDiferencia) cifraDiferencia.textContent = '—';
                if (informeCifra) informeCifra.textContent = '—';

                // el primer mes no hay nada que comparar: no se enseña ninguna tarjeta (esta linea es nueva)
                document.querySelectorAll('.card--informe, .revision-cifras, .opciones-lista, #panel-kubos, .card--aprende')
                    .forEach(tarjeta => { tarjeta.hidden = true; }); // esta linea es nueva
                const tituloRestar = document.querySelector('#restar-title'); // esta linea es nueva
                if (tituloRestar && tituloRestar.closest('section')) { // esta linea es nueva
                    tituloRestar.closest('section').hidden = true; // esta linea es nueva
                } // esta linea es nueva

                pintarCabecera(true); // esta linea es nueva
                return;
            }

            const datos = datosUsuario(sesion);
            const previsto = disponibleMesUsuario(sesion);
            const real = gastos
                .filter(gasto => String(gasto.fecha).slice(0, 7) !== mesActual)
                .reduce((total, gasto) => total + (Number(gasto.importe) || 0), 0);
            const diferencia = real - previsto;

            pintarCabecera(false); // esta linea es nueva

            // «Aprende para …» espera al desglose de gastos fijos: sin ese dato no hay mensaje honesto (esta linea es nueva)
            const aprende = document.querySelector('.card--aprende'); // esta linea es nueva
            if (aprende) aprende.hidden = true; // esta linea es nueva

            // la tarjeta móvil, la píldora y la pregunta llevan el mes y el importe reales (esta linea es nueva)
            const mesAnteriorLargo = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)
                .toLocaleDateString('es-ES', { month: 'long' }).toUpperCase(); // esta linea es nueva
            const tituloInforme = document.querySelector('#informe-title'); // esta linea es nueva
            if (tituloInforme) tituloInforme.textContent = `REVISIÓN · ${mesAnteriorLargo}`; // esta linea es nueva
            const tituloRestar = document.querySelector('#restar-title'); // esta linea es nueva
            if (tituloRestar) { // esta linea es nueva
                tituloRestar.textContent = diferencia > 0 // esta linea es nueva
                    ? `¿De dónde restamos esos ${formatearEuros(diferencia)}?` // esta linea es nueva
                    : 'La previsión cubrió el mes'; // esta linea es nueva
            } // esta linea es nueva
            const pildoraInforme = document.querySelector('.card--informe .mensaje-ritmo'); // esta linea es nueva
            if (pildoraInforme) { // esta linea es nueva
                pildoraInforme.classList.toggle('mensaje-ritmo--error', diferencia > 0); // esta linea es nueva
                pildoraInforme.classList.toggle('mensaje-ritmo--success', diferencia <= 0); // esta linea es nueva
                const textoPildora = pildoraInforme.querySelector('.mensaje-ritmo__texto'); // esta linea es nueva
                if (textoPildora) { // esta linea es nueva
                    textoPildora.textContent = diferencia > 0 // esta linea es nueva
                        ? `${formatearEuros(diferencia)} más de lo previsto` // esta linea es nueva
                        : `${formatearEuros(Math.abs(diferencia))} menos de lo previsto`; // esta linea es nueva
                } // esta linea es nueva
            } // esta linea es nueva
            const tituloPanel = document.querySelector('#revision-kubos-titulo'); // esta linea es nueva
            if (tituloPanel && diferencia > 0) { // esta linea es nueva
                tituloPanel.textContent = `Elige de qué Kubo restar los ${formatearEuros(diferencia)}:`; // esta linea es nueva
            } // esta linea es nueva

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
                const saldoColchonActual = saldoColchon(sesion, new Date()); // esta linea es nueva: fondo acumulado, no solo el apartado del mes
                let recomendado = 'colchon';
                if (saldoColchonActual.disponible < diferencia) { // esta linea es nueva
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
                    descColchon.textContent = saldoColchonActual.disponible >= diferencia // esta linea es nueva
                        ? `Quedan ${formatearEuros(saldoColchonActual.disponible - diferencia)} de colchón y tu semana no cambia` // esta linea es nueva
                        : 'El colchón no cubre la diferencia';
                }
                // elegir Colchón sí guarda el uso; si no se pulsa, el fondo no cambia (esta linea es nueva)
                if (botonColchon) { // esta linea es nueva
                    botonColchon.addEventListener('click', async () => { // esta linea es nueva
                        const cuenta = leerSesion(); // esta linea es nueva
                        if (!cuenta || cuenta.id === undefined) { // esta linea es nueva
                            return; // esta linea es nueva
                        } // esta linea es nueva
                        const saldoAhora = saldoColchon(cuenta, new Date()); // esta linea es nueva
                        if (cuenta.colchonMes === claveMes(new Date()) && saldoAhora.usadoMes > 0) { // esta linea es nueva
                            if (descColchon) { // esta linea es nueva
                                descColchon.textContent = `Colchón aplicado: quedan ${formatearEuros(saldoAhora.disponible)} de colchón`; // esta linea es nueva
                            } // esta linea es nueva
                            return; // esta linea es nueva
                        } // esta linea es nueva
                        if (diferencia <= 0 || saldoAhora.disponible < diferencia) { // esta linea es nueva
                            return; // esta linea es nueva
                        } // esta linea es nueva
                        try { // esta linea es nueva
                            const actualizada = await parchear('usuarios', cuenta.id, { // esta linea es nueva
                                colchonUsadoTotal: Math.round(((Number(cuenta.colchonUsadoTotal) || 0) + diferencia) * 100) / 100, // esta linea es nueva
                                colchonUsadoMes: diferencia, // esta linea es nueva
                                colchonMes: claveMes(new Date()) // esta linea es nueva
                            }); // esta linea es nueva
                            guardarSesion({ ...cuenta, ...actualizada }); // esta linea es nueva
                            botonColchon.disabled = true; // esta linea es nueva
                            if (descColchon) { // esta linea es nueva
                                descColchon.textContent = `Colchón aplicado: quedan ${formatearEuros(saldoAhora.disponible - diferencia)} de colchón`; // esta linea es nueva
                            } // esta linea es nueva
                            if (typeof actualizarSidebar === 'function') { // esta linea es nueva
                                actualizarSidebar('colchon'); // esta linea es nueva
                            } // esta linea es nueva
                        } catch (error) { // esta linea es nueva
                            console.error('No se pudo aplicar el colchón:', error); // esta linea es nueva
                        } // esta linea es nueva
                    }); // esta linea es nueva
                } // esta linea es nueva
                const descFlexibles = document.querySelector('#opcion-flexibles-desc');
                if (descFlexibles) {
                    const semanaRestante = datos.disponibleMes / 4 - diferencia;
                    descFlexibles.textContent = `Bajaría tu semana a ${formatearEuros(semanaRestante)}`;
                }
                const descAhorro = document.querySelector('#opcion-ahorro-desc');
                if (descAhorro) {
                    descAhorro.textContent = `Ahorro pasaría de ${formatearEuros(datos.objetivoAhorro)} a ${formatearEuros(datos.objetivoAhorro - diferencia)}`;
                }

                // kubo recomendado: nunca comida; ocio si margen >= 20%, si no transporte (esta linea es nueva)
                try {
                    const kubos = await obtenerTodos('kubos');
                    if (kubos.length > 0) {
                        const presupuestoOcio = Math.round(datos.disponibleMes * (datos.margen < 0.2 ? 0.15 : 0.25) * 100) / 100; // esta linea es nueva
                        const presupuestoTransporte = Math.round(datos.disponibleMes * (datos.margen < 0.2 ? 0.25 : 0.15) * 100) / 100; // esta linea es nueva
                        const presupuestosKubos = { ocio: presupuestoOcio, transporte: presupuestoTransporte }; // esta linea es nueva
                        const recomendadoId = datos.margen >= 0.2 ? 'ocio' : 'transporte'; // esta linea es nueva
                        const recomendadoKubo = kubos.find(kubo => kubo.id === recomendadoId); // esta linea es nueva
                        const descKubo = document.querySelector('#opcion-kubo-desc');
                        if (descKubo && recomendadoKubo) {
                            const desde = presupuestosKubos[recomendadoId]; // esta linea es nueva
                            const hasta = Math.max(0, desde - diferencia); // esta linea es nueva
                            descKubo.textContent = `${recomendadoKubo.nombre} pasaría de ${formatearEuros(desde)} a ${formatearEuros(hasta)} este mes`; // esta linea es nueva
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
                    const sesion = leerSesion();
                    const datos = datosUsuario(sesion);
                    const hoyPanel = new Date(); // esta linea es nueva
                    const mesActualPanel = `${hoyPanel.getFullYear()}-${String(hoyPanel.getMonth() + 1).padStart(2, '0')}`; // esta linea es nueva
                    const diferencia = (await obtenerTodos('gastos'))
                        .filter(g => String(g.fecha).slice(0, 7) !== mesActualPanel) // esta linea es nueva: antes toISOString
                        .reduce((t, g) => t + (Number(g.importe) || 0), 0) - datos.disponibleMes;

                    // sin diferencia positiva no hay recorte que elegir: el panel no se abre (esta linea es nueva)
                    if (diferencia <= 0) { // esta linea es nueva
                        panelKubos.hidden = true; // esta linea es nueva
                        botonKubo.setAttribute('aria-expanded', 'false'); // esta linea es nueva
                        return; // esta linea es nueva
                    } // esta linea es nueva

                    // presupuestos reales de los kubos (como en main.js)
                    const comidaPresupuesto = Math.round(datos.disponibleMes * 0.60 * 100) / 100;
                    const ocioPorcentaje = datos.margen < 0.2 ? 0.15 : 0.25;
                    const transportePorcentaje = datos.margen < 0.2 ? 0.25 : 0.15;
                    const presupuestos = {
                        comida: comidaPresupuesto,
                        ocio: Math.round(datos.disponibleMes * ocioPorcentaje * 100) / 100,
                        transporte: Math.round(datos.disponibleMes * transportePorcentaje * 100) / 100
                    };

                    // kubo recomendado: nunca comida; ocio si margen >= 20%, si no transporte
                    const recomendadoId = datos.margen >= 0.2 ? 'ocio' : 'transporte';
                    const recomendado = kubos.find(k => k.id === recomendadoId) || kubos.find(k => k.id !== 'comida');

                    limpiarHTML(listaKubos);
                    let seleccionadoId = recomendado ? recomendado.id : null; // esta linea es nueva
                    kubos.forEach(kubo => {
                        if (kubo.id === 'comida') {
                            return; // comida no se toca
                        }
                        const presupuesto = presupuestos[kubo.id] || Number(kubo.presupuesto) || 0;
                        const nuevoPresupuesto = Math.max(0, presupuesto - diferencia);
                        const esRecomendado = recomendado && kubo.id === recomendado.id; // esta linea es nueva

                        const li = document.createElement('li'); // esta linea es nueva
                        const boton = document.createElement('button'); // esta linea es nueva
                        boton.type = 'button'; // esta linea es nueva
                        boton.className = esRecomendado ? 'revision-kubo revision-kubo--elegido' : 'revision-kubo'; // esta linea es nueva

                        const textos = document.createElement('span'); // esta linea es nueva
                        textos.className = 'revision-kubo__textos'; // esta linea es nueva
                        const nombreKubo = document.createElement('span'); // esta linea es nueva
                        nombreKubo.className = 'revision-kubo__nombre'; // esta linea es nueva
                        nombreKubo.textContent = kubo.nombre; // esta linea es nueva
                        textos.appendChild(nombreKubo); // esta linea es nueva
                        const detalleKubo = document.createElement('span'); // esta linea es nueva
                        detalleKubo.className = 'revision-kubo__detalle'; // esta linea es nueva
                        detalleKubo.textContent = `pasaría de ${formatearEuros(presupuesto)} a ${formatearEuros(nuevoPresupuesto)} este mes`; // esta linea es nueva
                        textos.appendChild(detalleKubo); // esta linea es nueva
                        boton.appendChild(textos); // esta linea es nueva

                        if (esRecomendado) { // esta linea es nueva
                            const etiqueta = document.createElement('span'); // esta linea es nueva
                            etiqueta.className = 'revision-kubo__etiqueta'; // esta linea es nueva
                            etiqueta.textContent = 'RECOMENDADO'; // esta linea es nueva
                            boton.appendChild(etiqueta); // esta linea es nueva
                        } // esta linea es nueva

                        boton.addEventListener('click', () => { // esta linea es nueva
                            seleccionadoId = kubo.id; // esta linea es nueva
                            listaKubos.querySelectorAll('.revision-kubo--elegido').forEach(el => el.classList.remove('revision-kubo--elegido')); // esta linea es nueva
                            boton.classList.add('revision-kubo--elegido'); // esta linea es nueva
                        }); // esta linea es nueva

                        li.appendChild(boton); // esta linea es nueva
                        listaKubos.appendChild(li);
                    });

                    // botón de confirmar el recorte
                    let botonConfirmar = panelKubos.querySelector('#confirmar-recorte');
                    if (!botonConfirmar) {
                        botonConfirmar = document.createElement('button');
                        botonConfirmar.id = 'confirmar-recorte';
                        botonConfirmar.className = 'button button--guardar';
                        botonConfirmar.type = 'button';
                        botonConfirmar.textContent = 'Aplicar recorte';
                        panelKubos.appendChild(botonConfirmar);
                    }

                    botonConfirmar.onclick = async () => {
                        if (!seleccionadoId) { // esta linea es nueva
                            return;
                        }
                        // el recorte sale del presupuesto calculado que se enseña, no del de la API (esta linea es nueva)
                        const nuevoPresupuesto = Math.max(0, (presupuestos[seleccionadoId] || 0) - diferencia); // esta linea es nueva
                        try {
                            await actualizar('kubos', seleccionadoId, { presupuesto: nuevoPresupuesto }); // esta linea es nueva
                            window.location.reload();
                        } catch (error) {
                            window.alert(`No se pudo aplicar el recorte: ${error.message}`);
                        }
                    };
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