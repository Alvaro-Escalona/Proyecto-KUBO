/* exported obtenerTodos, obtenerPorId, crear, actualizar, parchear, borrar */

// dirección de la API falsa (json-server)
const URL_API = 'http://localhost:3000';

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
    const respuesta = await fetch(`${URL_API}/${coleccion}/${id}`);
    if (!respuesta.ok) {
        throw new Error(`No se encontró "${coleccion}/${id}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}

// crear un elemento (sin id: lo genera json-server)
async function crear(coleccion, dato) {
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

// modificar solo los campos que se envían (PATCH): el resto se queda como estaba
async function parchear(coleccion, id, dato) {
    const respuesta = await fetch(`${URL_API}/${coleccion}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dato)
    });
    if (!respuesta.ok) {
        throw new Error(`No se pudo modificar "${coleccion}/${id}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}

// borrar un elemento
async function borrar(coleccion, id) {
    const respuesta = await fetch(`${URL_API}/${coleccion}/${id}`, {
        method: 'DELETE'
    });
    if (!respuesta.ok) {
        throw new Error(`No se pudo borrar "${coleccion}/${id}" (${respuesta.status}).`);
    }
    return await respuesta.json();
}
