export default [
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: {
        document: "readonly",
        window: "readonly",
        history: "readonly",
        URLSearchParams: "readonly",
        URL: "readonly",
        fetch: "readonly",
        Promise: "readonly",
        localStorage: "readonly",
        sessionStorage: "readonly",
        console: "readonly",
        confirm: "readonly",
        getComputedStyle: "readonly",
        // Variables y funciones que se comparten entre archivos
        // (se cargan unos .js antes que otros en el HTML).
        kubos: "readonly",
        registros: "readonly",
        resumen: "readonly",
        kubosConFecha: "readonly",
        formatearEuros: "readonly",
        formatearFecha: "readonly",
        limpiarHTML: "readonly",
        numeroSemana: "readonly",
        crearTarjetaKubo: "readonly",
        crearTarjetaFecha: "readonly",
        crearRegistro: "readonly",
        // Pintado (js/main.js), lo llama el enrutador (js/router.js)
        pintarPortada: "readonly",
        pintarKubos: "readonly",
        pintarDetalle: "readonly",
        iniciarFiltrosKubos: "readonly",
        // Almacén (js/almacen.js)
        URL_API: "readonly",
        obtenerTodos: "readonly",
        obtenerPorId: "readonly",
        crear: "readonly",
        actualizar: "readonly",
        parchear: "readonly",
        borrar: "readonly",
        // Validación (js/validacion.js)
        validarRequerido: "readonly",
        validarNombre: "readonly",
        validarUsuario: "readonly",
        validarEmail: "readonly",
        validarPassword: "readonly",
        validarRepetirPassword: "readonly",
        validarFechaNacimiento: "readonly",
        validarCondiciones: "readonly",
        validarTelefono: "readonly",
        validarMotivo: "readonly",
        validarMensaje: "readonly",
        calcularEdad: "readonly",
        // Sesión (js/sesion.js)
        CLAVE_RUTA_PENDIENTE: "readonly",
        CLAVE_CUENTA_NUEVA: "readonly",
        leerSesion: "readonly",
        haySesion: "readonly",
        guardarSesion: "readonly",
        cerrarSesion: "readonly",
        actualizarCabecera: "readonly",
        tieneImporte: "readonly",
        pasoOnboardingPendiente: "readonly",
        // Enrutador (js/router.js)
        Router: "readonly",
        // Sidebar (js/sidebar.js)
        abrirSidebar: "readonly",
        cerrarSidebar: "readonly",
        // Ayuda (js/ayuda.js)
        montarAyuda: "readonly",
        cargarAyuda: "readonly",
        abrirAyuda: "readonly",
        cerrarAyuda: "readonly"
      }
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "error"
    }
  }
];
