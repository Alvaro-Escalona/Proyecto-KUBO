/* exported obtenerTodos, obtenerPorId, crear, actualizar, borrar */

// Dos formas de acceder a los datos, con las mismas funciones:
// - En local (localhost) se usa json-server: npm run api en kubo-movil/ (puerto 3000)
// - En cualquier otro origen (GitHub Pages, donde no hay servidor) se lee db.json
//   y se trabaja sobre una copia guardada en localStorage, para que el enlace
//   que se pase funcione sin servidor. Con ?demo en la URL se fuerza este modo
const URL_API = 'http://localhost:3000';
const MODO_STATICO = new URLSearchParams(window.location.search).has('demo') ||
    !['localhost', '127.0.0.1', ''].includes(window.location.hostname);
const CLAVE_DB_ESTATICA = 'kubo-db-estatica-v1';

let dbEstatica = null;

function clonar(valor) {
    return JSON.parse(JSON.stringify(valor));
}

async function cargarDbEstatica() {
    if (dbEstatica) {
        return dbEstatica;
    }
    const guardada = localStorage.getItem(CLAVE_DB_ESTATICA);
    if (guardada) {
        try {
            dbEstatica = JSON.parse(guardada);
            return dbEstatica;
        } catch (error) {
            // si lo guardado está corrupto, se vuelve a leer db.json
        }
    }
    const respuesta = await fetch('db.json');
    if (!respuesta.ok) {
        throw new Error(`No se pudo leer "db.json" (${respuesta.status}).`);
    }
    dbEstatica = await respuesta.json();
    return dbEstatica;
}

function guardarDbEstatica() {
    try {
        localStorage.setItem(CLAVE_DB_ESTATICA, JSON.stringify(dbEstatica));
    } catch (error) {
        // sin espacio en localStorage la app sigue funcionando en memoria
    }
}

function coleccionEstatica(db, coleccion) {
    const items = db[coleccion];
    if (!Array.isArray(items)) {
        throw new Error(`No se encontró la colección "${coleccion}" (404).`);
    }
    return items;
}

// filtra y ordena como lo haría json-server (q, campos _gte/_lte…, _sort/_order)
function consultarEstatico(items, parametros) {
    let resultado = [...items];
    if (!parametros) {
        return resultado;
    }
    Object.entries(parametros).forEach(([clave, valor]) => {
        if (clave === '_sort' || clave === '_order') {
            return;
        }
        const valores = (Array.isArray(valor) ? valor : [valor]).map(v => String(v));
        if (clave === 'q') {
            const texto = valores[0].toLocaleLowerCase();
            resultado = resultado.filter(item =>
                Object.values(item).some(v => String(v).toLocaleLowerCase().includes(texto)));
            return;
        }
        const coincidencia = clave.match(/^(.+)_(gte|lte|gt|lt|ne)$/);
        const campo = coincidencia ? coincidencia[1] : clave;
        const operador = coincidencia ? coincidencia[2] : '';
        resultado = resultado.filter(item => valores.some(valorItem => {
            const actual = item[campo];
            if (operador === 'gte') return Number(actual) >= Number(valorItem);
            if (operador === 'lte') return Number(actual) <= Number(valorItem);
            if (operador === 'gt') return Number(actual) > Number(valorItem);
            if (operador === 'lt') return Number(actual) < Number(valorItem);
            if (operador === 'ne') return String(actual) !== valorItem;
            return String(actual) === valorItem;
        }));
    });
    if (parametros._sort) {
        const campo = parametros._sort;
        const direccion = parametros._order === 'desc' ? -1 : 1;
        resultado.sort((a, b) => {
            const valorA = a[campo];
            const valorB = b[campo];
            const comparacion = typeof valorA === 'number' && typeof valorB === 'number'
                ? valorA - valorB
                : String(valorA).localeCompare(String(valorB), 'es');
            return comparacion * direccion;
        });
    }
    return resultado;
}

// convertir los parámetros a texto de URL.
// Un mismo campo puede repetirse: si el valor es un array (por ejemplo,
// varios kuboId), la URL los repite y json-server los une con «o»
function montarConsulta(parametros) {
    const consulta = new URLSearchParams();
    Object.entries(parametros).forEach(([clave, valor]) => {
        const valores = Array.isArray(valor) ? valor : [valor];
        valores.forEach(item => consulta.append(clave, item));
    });
    return consulta.toString();
}

// leer una colección entera (parámetros opcional: búsqueda, filtro, orden…)
async function obtenerTodos(coleccion, parametros) {
    if (MODO_STATICO) {
        const db = await cargarDbEstatica();
        return clonar(consultarEstatico(coleccionEstatica(db, coleccion), parametros));
    }
    const url = new URL(`${URL_API}/${coleccion}`);
    if (parametros) {
        url.search = montarConsulta(parametros);
    }
    const respuesta = await fetch(url);
    if (!respuesta.ok) {
        throw new Error(`No se pudo leer "${coleccion}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}

// leer un elemento por su id
async function obtenerPorId(coleccion, id) {
    if (MODO_STATICO) {
        const db = await cargarDbEstatica();
        const encontrado = coleccionEstatica(db, coleccion)
            .find(item => String(item.id) === String(id));
        if (!encontrado) {
            throw new Error(`No se encontró "${coleccion}/${id}" (404).`);
        }
        return clonar(encontrado);
    }
    const respuesta = await fetch(`${URL_API}/${coleccion}/${id}`);
    if (!respuesta.ok) {
        throw new Error(`No se encontró "${coleccion}/${id}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}

// crear un elemento (sin id: lo genera json-server; en estático, el siguiente libre)
async function crear(coleccion, dato) {
    if (MODO_STATICO) {
        const db = await cargarDbEstatica();
        const items = coleccionEstatica(db, coleccion);
        const nuevo = clonar(dato);
        if (nuevo.id === undefined) {
            nuevo.id = items.reduce((maximo, item) => {
                const numero = Number(item.id);
                return !isNaN(numero) && numero > maximo ? numero : maximo;
            }, 0) + 1;
        }
        items.push(nuevo);
        guardarDbEstatica();
        return clonar(nuevo);
    }
    const respuesta = await fetch(`${URL_API}/${coleccion}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dato)
    });
    if (!respuesta.ok) {
        throw new Error(`No se pudo crear en "${coleccion}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}

// actualizar un elemento existente
async function actualizar(coleccion, id, dato) {
    if (MODO_STATICO) {
        const db = await cargarDbEstatica();
        const items = coleccionEstatica(db, coleccion);
        const indice = items.findIndex(item => String(item.id) === String(id));
        if (indice === -1) {
            throw new Error(`No se pudo actualizar "${coleccion}/${id}" (404).`);
        }
        items[indice] = { ...items[indice], ...clonar(dato), id: items[indice].id };
        guardarDbEstatica();
        return clonar(items[indice]);
    }
    const respuesta = await fetch(`${URL_API}/${coleccion}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dato)
    });
    if (!respuesta.ok) {
        throw new Error(`No se pudo actualizar "${coleccion}/${id}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}

// borrar un elemento
async function borrar(coleccion, id) {
    if (MODO_STATICO) {
        const db = await cargarDbEstatica();
        const items = coleccionEstatica(db, coleccion);
        const indice = items.findIndex(item => String(item.id) === String(id));
        if (indice === -1) {
            throw new Error(`No se pudo borrar "${coleccion}/${id}" (404).`);
        }
        items.splice(indice, 1);
        guardarDbEstatica();
        return {};
    }
    const respuesta = await fetch(`${URL_API}/${coleccion}/${id}`, {
        method: 'DELETE'
    });
    if (!respuesta.ok) {
        throw new Error(`No se pudo borrar "${coleccion}/${id}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}
