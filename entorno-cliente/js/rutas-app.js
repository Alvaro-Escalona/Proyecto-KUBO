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
        }
    ]
});

document.addEventListener('DOMContentLoaded', () => enrutador.iniciar());
