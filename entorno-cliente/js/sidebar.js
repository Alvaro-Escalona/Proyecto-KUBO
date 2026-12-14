/* exported abrirSidebar, cerrarSidebar */

// el menú lateral que se abre desde el icono del perfil
function montarSidebar() {
    // Si la página ya trae el sidebar de kubo-movil en el HTML, solo se engancha (esta linea es nueva)
    if (document.querySelector('#sidebar')) {
        const fondo = document.querySelector('#sidebar-fondo');
        if (fondo) {
            fondo.addEventListener('click', cerrarSidebar);
        }
        const boton = document.querySelector('#abrir-sidebar');
        if (boton) {
            boton.addEventListener('click', abrirSidebar);
        }
        document.addEventListener('keydown', evento => {
            if (evento.key === 'Escape') {
                cerrarSidebar();
            }
        });
        return;
    }

    // sin icono de perfil en la página (acceso), no hay cajón que abrir (esta linea es nueva)
    if (!document.querySelector('.perfil')) { // esta linea es nueva
        return; // esta linea es nueva
    } // esta linea es nueva

    const sidebar = document.createElement('div');
    sidebar.className = 'sidebar';
    sidebar.id = 'sidebar';
    sidebar.hidden = true;
    sidebar.innerHTML = [
        '  <div class="sidebar__fondo" data-cerrar-sidebar></div>',
        '  <aside class="sidebar__panel" role="dialog" aria-modal="true" aria-label="Menú de usuario">',
        '    <img class="sidebar__foto" src="img/perfil.svg" alt="" width="48" height="48">',
        '    <p class="sidebar__nombre" id="sidebar-nombre">Sin sesión</p>',
        '    <nav class="sidebar__menu" aria-label="Menú de usuario">',
        '      <a class="sidebar__enlace" href="registrarse.html">Usuario</a>',
        '      <button class="sidebar__enlace" id="sidebar-ayuda" type="button">Ayuda</button>',
        '    </nav>',
        '    <div class="sidebar__pie" id="sidebar-pie"></div>',
        '  </aside>'
    ].join('\n');

    document.body.appendChild(sidebar);

    sidebar.querySelectorAll('[data-cerrar-sidebar]').forEach(elemento => {
        elemento.addEventListener('click', cerrarSidebar);
    });

    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape' && !sidebar.hidden) {
            cerrarSidebar();
        }
    });

    // el icono del perfil abre el menú en vez de navegar
    document.querySelectorAll('.perfil').forEach(perfil => {
        perfil.addEventListener('click', evento => {
            evento.preventDefault();
            abrirSidebar();
        });
    });
}

// pintar el pie del menú según si hay sesión o no
function pintarPieSidebar() {
    const pie = document.querySelector('#sidebar-pie');
    if (!pie) {
        return;
    }

    pie.textContent = '';

    if (haySesion()) {
        const salir = document.createElement('button');
        salir.className = 'sidebar__salir';
        salir.type = 'button';
        salir.textContent = 'Cerrar sesión';
        salir.addEventListener('click', () => {
            cerrarSesion();
            cerrarSidebar();
            actualizarCabecera();

            const aviso = document.querySelector('#estado-acceso');
            if (aviso) {
                aviso.textContent = 'Has cerrado la sesión.';
                aviso.hidden = false;
            }
        });
        pie.appendChild(salir);
        return;
    }

    const entrar = document.createElement('a');
    entrar.className = 'sidebar__enlace sidebar__enlace--pie';
    entrar.href = 'acceso.html';
    entrar.textContent = 'Iniciar sesión';
    pie.appendChild(entrar);
}

// abrir el menú lateral
function abrirSidebar() {
    const sidebar = document.querySelector('#sidebar');
    if (!sidebar) {
        return;
    }

    const sesion = leerSesion();
    const nombre = document.querySelector('#sidebar-nombre');
    if (nombre) {
        nombre.textContent = sesion === null ? 'Sin sesión' : (sesion.usuario || sesion.nombre);
    }
    pintarPieSidebar();

    sidebar.hidden = false;
    sidebar.classList.add('sidebar--abierta');
    const fondo = document.querySelector('#sidebar-fondo'); // esta linea es nueva
    if (fondo) { // esta linea es nueva
        fondo.classList.add('sidebar-fondo--visible'); // esta linea es nueva
        sidebar.querySelector('.sidebar__enlace').focus(); // esta linea es nueva
    } // esta linea es nueva
    const boton = document.querySelector('#abrir-sidebar'); // esta linea es nueva
    if (boton) { // esta linea es nueva
        boton.setAttribute('aria-expanded', 'true'); // esta linea es nueva
    } // esta linea es nueva
}

// cerrar el menú lateral
function cerrarSidebar() {
    const sidebar = document.querySelector('#sidebar');
    if (sidebar) {
        sidebar.classList.remove('sidebar--abierta');
        const fondo = document.querySelector('#sidebar-fondo'); // esta linea es nueva
        if (fondo) { // esta linea es nueva
            fondo.classList.remove('sidebar-fondo--visible'); // esta linea es nueva
        } // esta linea es nueva
        const boton = document.querySelector('#abrir-sidebar'); // esta linea es nueva
        if (boton) { // esta linea es nueva
            boton.setAttribute('aria-expanded', 'false'); // esta linea es nueva
        } // esta linea es nueva
        // el atributo hidden solo lo usa el cajón creado por este fichero; el sidebar fijo de kubo-movil no se oculta así (esta linea es nueva)
        if (sidebar.querySelector('.sidebar__panel')) { // esta linea es nueva
            sidebar.hidden = true; // esta linea es nueva
        } // esta linea es nueva
    }
}

document.addEventListener('DOMContentLoaded', () => {
    montarSidebar();

    // el botón de ayuda del menú abre el modal (js/ayuda.js)
    const botonAyuda = document.querySelector('#sidebar-ayuda');
    if (botonAyuda) {
        botonAyuda.addEventListener('click', () => {
            cerrarSidebar();
            abrirAyuda();
        });
    }
});
