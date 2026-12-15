/* global iniciarRevision */
/* global iniciarRegistro */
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
            alEntrar: () => pintarPortada()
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
            alEntrar: parametros => pintarDetalle(parametros.id)
        },
        {
            ruta: '#/registro',
            vista: 'vista-registro',
            nav: null,
            titulo: 'Registro · KUBO',
            clasesMain: 'o-container o-stack pagina--registro',
            cabecera: { semana: 'REGISTRO RÁPIDO', fecha: '' },
            botonRegistro: false,
            alEntrar: () => { if (typeof iniciarRegistro === 'function') iniciarRegistro(); }
        },
        {
            ruta: '#/revision',
            vista: 'vista-revision',
            nav: null,
            titulo: 'Revisión · KUBO',
            clasesMain: 'o-container o-stack pagina--revision',
            cabecera: { semana: 'REVISIÓN', fecha: '' },
            botonRegistro: false,
            alEntrar: () => { if (typeof iniciarRevision === 'function') iniciarRevision(); }
        },
        {
            ruta: '#/mi-mes',
            vista: 'vista-mimes',
            nav: null,
            titulo: 'Mi mes · KUBO',
            clasesMain: 'o-container o-stack pagina--mimes',
            cabecera: { semana: 'MI MES', fecha: '' },
            botonRegistro: false,
            alEntrar: () => {}
        },
    ]
});

document.addEventListener('DOMContentLoaded', () => enrutador.iniciar());
