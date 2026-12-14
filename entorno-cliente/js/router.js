/* exported Router */

// Enrutador de una SPA. Lee el hash de la URL (#/principal, #/kubos,
// #/kubo/:id), enseña la vista que toca y avisa para que se pinten sus datos.
// No recarga la página: el hash ya forma parte del historial del navegador.
// Lo reutilizan la app (js/rutas-app.js) y la bienvenida (js/bienvenida.js).
class Router {
    constructor(opciones = {}) {
        this.contenedor = document.querySelector(opciones.contenedor || '#main');
        this.rutas = opciones.rutas || [];
        this.rutaPorDefecto = opciones.rutaPorDefecto || '#/principal';
        this.rutaAcceso = opciones.rutaAcceso || 'acceso.html';
        this.claveRutaPendiente = opciones.claveRutaPendiente || 'kubo:ruta-pendiente';
        // guarda de entrada: devuelve a dónde mandar la página entera, o null
        this.guardia = opciones.guardia || null;
        this.rutaActual = null;
        this.definicionActual = null;
        this.escuchando = false;
    }

    // arrancar: sin sesión se va al acceso; si hay sesión y la guarda lo pide,
    // se redirige; si no, se pinta la vista
    iniciar() {
        if (!this.tieneSesion()) {
            this.irAlAcceso();
            return this;
        }

        const desvio = this.comprobarGuardia();
        if (desvio) {
            window.location.replace(desvio);
            return this;
        }

        this.escuchar();
        this.resolver();
        return this;
    }

    // ¿hay alguien con la sesión iniciada? (js/sesion.js)
    tieneSesion() {
        return typeof haySesion === 'function' ? haySesion() : true;
    }

    // la guarda de entrada de cada caparazón, si tiene
    comprobarGuardia() {
        return this.guardia ? this.guardia() : null;
    }

    // la ruta que pide la URL. Si el hash no es una ruta válida, la de por defecto
    leerRuta() {
        return window.location.hash.startsWith('#/')
            ? window.location.hash
            : this.rutaPorDefecto;
    }

    // buscar qué ruta encaja con el hash y sacar sus parámetros (:id)
    coincidir(ruta) {
        const partes = this.partirRuta(ruta);

        for (const definicion of this.rutas) {
            const patron = this.partirRuta(definicion.ruta);

            if (patron.length !== partes.length) {
                continue;
            }

            const parametros = {};
            let encaja = true;

            for (let i = 0; i < patron.length; i++) {
                if (patron[i].startsWith(':')) {
                    parametros[patron[i].slice(1)] = decodeURIComponent(partes[i]);
                } else if (patron[i] !== partes[i]) {
                    encaja = false;
                    break;
                }
            }

            if (encaja) {
                return { definicion, parametros };
            }
        }

        return null;
    }

    // "#/kubo/comida" -> ["kubo", "comida"]
    partirRuta(ruta) {
        return ruta.replace(/^#\/?/, '').split('/').filter(Boolean);
    }

    // pintar la vista que corresponde al hash actual
    resolver() {
        if (!this.tieneSesion()) {
            this.irAlAcceso();
            return;
        }

        const desvio = this.comprobarGuardia();
        if (desvio) {
            window.location.replace(desvio);
            return;
        }

        const ruta = this.leerRuta();
        const coincidencia = this.coincidir(ruta);

        // ruta desconocida: se corrige la URL a la vista de inicio
        if (!coincidencia) {
            this.navegar(this.rutaPorDefecto, true);
            return;
        }

        this.pintar(coincidencia.definicion, coincidencia.parametros, ruta);
    }

    // enseñar una vista y ocultar el resto
    pintar(definicion, parametros, ruta) {
        // una vista puede exigir datos: si falta algo, devuelve la ruta a la que ir
        if (definicion.antesDeEntrar) {
            const destino = definicion.antesDeEntrar(parametros);
            if (destino && destino !== ruta) {
                this.navegar(destino, true);
                return;
            }
        }

        // avisar a la vista que se deja (para parar temporizadores, etc.)
        if (this.definicionActual && this.definicionActual.alSalir) {
            try {
                this.definicionActual.alSalir();
            } catch (error) {
                console.error(`No se pudo cerrar la vista ${this.definicionActual.vista}:`, error);
            }
        }

        document.querySelectorAll('[data-vista]').forEach(vista => {
            vista.hidden = vista.id !== definicion.vista;
        });

        if (this.contenedor) {
            this.contenedor.className = definicion.clasesMain;
        }

        document.title = definicion.titulo;

        this.pintarCabecera(definicion.cabecera);
        this.marcarNavegacion(definicion.nav, definicion.botonRegistro);

        this.rutaActual = ruta;
        this.definicionActual = definicion;

        // la vista carga sus datos. Cada una atrapa sus errores.
        try {
            definicion.alEntrar(parametros);
        } catch (error) {
            console.error(`No se pudo pintar la vista ${definicion.vista}:`, error);
        }
    }

    // textos de la cabecera de cada pantalla (en móvil)
    pintarCabecera(cabecera = {}) {
        const semana = document.querySelector('.header__semana');
        const punto = document.querySelector('.header__punto');
        const fecha = document.querySelector('#cabecera-dato');

        if (semana) {
            semana.textContent = cabecera.semana || '';
        }

        if (punto) {
            punto.hidden = !cabecera.fecha;
        }

        if (fecha) {
            let textoFecha = cabecera.fecha || '';
            if (textoFecha === 'dd-dd mes') {
                textoFecha = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
            }
            fecha.hidden = !cabecera.fecha;
            fecha.textContent = textoFecha;
        }
    }

    // marcar con aria-current el enlace del menú de la sección actual
    // y sacar el botón de Registro de la barra si la pantalla lo pide
    marcarNavegacion(nav, botonRegistro) {
        document.querySelectorAll('[data-nav]').forEach(enlace => {
            if (enlace.getAttribute('data-nav') === nav) {
                enlace.setAttribute('aria-current', 'page');
            } else {
                enlace.removeAttribute('aria-current');
            }
        });

        const itemRegistro = document.querySelector('[data-nav-registro]');
        const enlaceRegistro = document.querySelector('[data-nav-registro-enlace]');

        if (itemRegistro) {
            itemRegistro.classList.toggle('main-nav__item--registro', Boolean(botonRegistro));
        }
        if (enlaceRegistro) {
            enlaceRegistro.classList.toggle('main-nav__link--registro', Boolean(botonRegistro));
        }
    }

    // ir a una ruta. Con reemplazar=true no se añade una entrada al historial
    navegar(ruta, reemplazar = false) {
        const destino = ruta.startsWith('#') ? ruta : `#/${ruta.replace(/^\/+/, '')}`;

        if (destino === window.location.hash) {
            this.resolver();
            return;
        }

        if (reemplazar) {
            history.replaceState(null, '', destino);
            this.resolver();
            return;
        }

        window.location.hash = destino;
    }

    // guardar la ruta para volver después de iniciar sesión
    irAlAcceso() {
        sessionStorage.setItem(this.claveRutaPendiente, this.leerRuta());
        window.location.replace(this.rutaAcceso);
    }

    // escuchar los cambios de hash y los clics en enlaces internos
    escuchar() {
        if (this.escuchando) {
            return;
        }
        this.escuchando = true;

        window.addEventListener('hashchange', () => {
            if (!this.tieneSesion()) {
                this.irAlAcceso();
                return;
            }
            this.resolver();
        });

        document.addEventListener('click', evento => {
            if (evento.defaultPrevented || evento.button !== 0) {
                return;
            }
            if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) {
                return;
            }

            // el enlace «Saltar al contenido» no es una ruta: solo mueve el foco
            const salto = evento.target.closest('a[href="#main"]');
            if (salto) {
                evento.preventDefault();
                const principal = document.querySelector('#main');
                if (principal) {
                    principal.focus();
                }
                return;
            }

            const enlace = evento.target.closest('a[href^="#/"]');
            if (!enlace) {
                return;
            }
            // el cambio de vista lo hace el enrutador, sin recargar
            evento.preventDefault();
            this.navegar(enlace.getAttribute('href'));
        });
    }
}
