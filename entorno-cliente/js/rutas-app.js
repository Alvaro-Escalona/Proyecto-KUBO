/* global iniciarRevision */
/* global iniciarRegistro */
/* global iniciarMiMes */
/* global iniciarMiCuenta */
/* global cargarSaldosOrigenReales */
// rutas de la app (SPA) y puesta en marcha del enrutador.
// La clase Router vive en js/router.js; aquí solo se configura la app.

const enrutador = new Router({
    contenedor: '#main',
    rutaPorDefecto: '#/principal',
    // con la sesión a medias (falta nombre de usuario o algún dato del mes)
    // la app no se abre: se vuelve a la bienvenida por el paso pendiente
    guardia: () => pasoOnboardingPendiente(leerSesion()),
    rutas: [
        {
            ruta: '#/principal',
            vista: 'vista-principal',
            nav: '#/principal',
            titulo: 'Inicio · KUBO',
            clasesMain: 'o-container o-stack o-stack--principal pagina--principal',
            cabecera: { semana: 'Semana 3/4', fecha: 'dd-dd mes' },
            botonRegistro: false,
            alEntrar: () => { actualizarSidebar('ahorro'); pintarPortada(); }
        },
        {
            ruta: '#/kubos',
            vista: 'vista-kubos',
            nav: '#/kubos',
            titulo: 'Kubos · KUBO',
            clasesMain: 'o-container o-stack o-stack--kubos pagina--kubos',
            cabecera: { semana: 'KUBOS', fecha: '' },
            botonRegistro: true,
            alEntrar: () => {
                actualizarSidebar('movimientos');
                iniciarFiltrosKubos();
                pintarKubos();
            }
        },
        {
            ruta: '#/kubo/:id',
            vista: 'vista-kubo',
            nav: '#/kubos',
            titulo: 'Kubo · KUBO',
            clasesMain: 'o-container pagina--comida',
            cabecera: { semana: 'KUBOS', fecha: 'Kubo' },
            botonRegistro: true,
            alEntrar: parametros => { actualizarSidebar('ahorro'); pintarDetalle(parametros.id); }
        },
        {
            ruta: '#/crear-kubo',
            vista: 'vista-crear-kubo',
            nav: '#/kubos',
            titulo: 'Crear kubo · KUBO',
            clasesMain: 'o-container o-stack pagina--crear',
            cabecera: { semana: 'CREAR KUBO', fecha: '' },
            botonRegistro: true,
            alEntrar: () => actualizarSidebar('movimientos')
        },
        {
            ruta: '#/apartar-kubo',
            vista: 'vista-apartar-kubo',
            nav: '#/kubos',
            titulo: 'Apartar kubo · KUBO',
            clasesMain: 'o-container o-stack pagina--apartar',
            cabecera: { semana: 'APARTAR KUBO', fecha: '' },
            botonRegistro: true,
            alEntrar: () => {
                actualizarSidebar('movimientos');
                if (typeof cargarSaldosOrigenReales === 'function') {
                    cargarSaldosOrigenReales();
                }
            }
        },
        {
            ruta: '#/registro',
            vista: 'vista-registro',
            nav: null,
            titulo: 'Registro · KUBO',
            clasesMain: 'o-container o-stack pagina--registro',
            cabecera: { semana: 'REGISTRO RÁPIDO', fecha: '' },
            botonRegistro: false,
            alEntrar: () => { actualizarSidebar('movimientos'); if (typeof iniciarRegistro === 'function') iniciarRegistro(); }
        },
        {
            ruta: '#/revision',
            vista: 'vista-revision',
            nav: null,
            titulo: 'Revisión · KUBO',
            clasesMain: 'o-container o-stack pagina--revision',
            cabecera: { semana: 'REVISIÓN', fecha: '' },
            botonRegistro: false,
            alEntrar: () => { actualizarSidebar('colchon'); if (typeof iniciarRevision === 'function') iniciarRevision(); }
        },
        {
            ruta: '#/mi-cuenta',
            vista: 'vista-mi-cuenta',
            nav: null,
            titulo: 'Mi cuenta · KUBO',
            clasesMain: 'o-container o-stack pagina--mi-cuenta',
            cabecera: { semana: 'MI CUENTA', fecha: '' },
            botonRegistro: false,
            alEntrar: () => { actualizarSidebar('ahorro'); if (typeof iniciarMiCuenta === 'function') iniciarMiCuenta(); }
        },
        {
            ruta: '#/mi-mes',
            vista: 'vista-mimes',
            nav: null,
            titulo: 'Mi mes · KUBO',
            clasesMain: 'o-container o-stack pagina--mimes',
            cabecera: { semana: 'MI MES', fecha: '' },
            botonRegistro: false,
            alEntrar: () => { actualizarSidebar('revision'); if (typeof iniciarMiMes === 'function') iniciarMiMes(); }
        },
    ]
});

document.addEventListener('DOMContentLoaded', () => enrutador.iniciar());
