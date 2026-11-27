import axios from 'axios'

// Direccion del back (Spring Boot). Se puede cambiar sin tocar el codigo:
// se define en el archivo .env de la raiz del proyecto.
//
// Vite solo expone al navegador las variables que empiezan con VITE_, y las
// lee al arrancar: si cambias el .env hay que frenar y volver a correr
// "npm run dev". Si no hay .env, se usa el puerto de siempre.
export const URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4002'

// La instancia de axios con la que hablan TODAS las acciones de redux.
//
// axios reemplaza a fetch. La diferencia que nos importa: axios devuelve
// una promesa que se rechaza sola cuando el back responde 400, 403 o 404,
// y convierte el JSON por nosotros. Con fetch habia que revisar
// response.ok a mano y despues llamar a response.json().
export const api = axios.create({ baseURL: URL })

// Para los 4xx en los que el back no manda ningun motivo (por ejemplo un
// 403 con el cuerpo vacio).
const MENSAJE_POR_ESTADO = {
  400: 'Los datos enviados no son válidos.',
  401: 'Tu sesión venció. Volvé a ingresar.',
  403: 'No tenés permiso para hacer esto.',
  404: 'No encontramos lo que buscabas.',
}

// Lo unico que hace este interceptor es mejorar el mensaje del error.
//
// Sin esto, el texto que termina en action.error.message es siempre el
// generico de axios ("Request failed with status code 400") y se pierde el
// motivo que manda el back ("La categoria tiene productos asociados").
// Esta en un solo lugar para que las acciones queden limpias, sin un
// try/catch repetido en cada una.
//
// El mensaje del back se usa SOLO cuando el error es 4xx, o sea cuando el
// back lo decidio a proposito. Un 5xx es una falla interna y su mensaje
// puede traer detalles de la base o de la consulta SQL: eso no va a la
// pantalla del usuario.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Sin response no hubo respuesta: el back esta apagado o no hay red.
    if (!error.response) {
      error.message = 'No se pudo conectar con el servidor. Fijate que el back esté levantado.'
      return Promise.reject(error)
    }

    const { status, data } = error.response
    const mensajeDelBack = data?.message

    if (status >= 400 && status < 500) {
      error.message = mensajeDelBack || MENSAJE_POR_ESTADO[status] || error.message
    }

    return Promise.reject(error)
  },
)

// Config de axios para los endpoints que piden estar logueado.
// Se usa asi:  api.get('/orders', auth(token))
export const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } })

// Formato de precio argentino: $ 125.000
export const formatPrice = (value) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value ?? 0)

// "9 de octubre de 2026"
export const formatDate = (iso) =>
  new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso))
