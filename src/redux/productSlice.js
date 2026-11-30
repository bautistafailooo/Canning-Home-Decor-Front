import { createAsyncThunk, createSlice, isFulfilled } from '@reduxjs/toolkit'
import { api, auth } from '../api/config'
import { checkout } from './cartSlice'

// Estado global de los productos.
//
// Este archivo es, para el front, lo que un service es para el back: tiene
// juntos todos los metodos HTTP que tocan productos. Primero las acciones,
// despues el estado inicial, y al final los reducers que modifican ese
// estado global.
//
// Las imagenes del producto viven aca y no en un slice aparte: son una
// tabla distinta en la base, pero pertenecen al producto y afectan a este
// mismo estado global.

// ---------------------------------------------------------------------
// ACCIONES
// ---------------------------------------------------------------------
// createAsyncThunk es el middleware que maneja los tres estados de la
// promesa por nosotros (pending, fulfilled, rejected). Por eso no hay
// ningun try/catch ni ningun .then aca adentro.
//
// Cada accion recibe dos parametros: el tipo ("estadoGlobal/accion") y la
// operacion asincrona, cuyo return es el payload de la accion.

// Catalogo publico. La consulta ya viene armada como texto desde la vista.
export const fetchProducts = createAsyncThunk('product/fetchProducts', async (query) => {
  const { data } = await api.get(`/products?${query}`)
  return data
})

// Las pocas piezas de la portada. Se guardan en un estado aparte para que
// no pisen al catalogo: si compartieran estado, volver al catalogo
// mostraria solo los cuatro de la portada.
export const fetchFeatured = createAsyncThunk('product/fetchFeatured', async (size) => {
  const { data } = await api.get(`/products?page=0&size=${size}`)
  return data.content
})

// Un producto por id, para la pantalla de detalle.
export const fetchProductById = createAsyncThunk('product/fetchProductById', async (id) => {
  const { data } = await api.get(`/products/${id}`)
  return data
})

// La lista del panel, que incluye los dados de baja. El back solo acepta
// includeInactive si quien pregunta es administrador, por eso va el token.
//
// getState da acceso al estado global: asi la accion saca el token del
// slice de usuario y ningun componente tiene que andar pasandoselo.
export const fetchAdminProducts = createAsyncThunk(
  'product/fetchAdminProducts',
  async (_, { getState }) => {
    const { token } = getState().user
    const { data } = await api.get('/products?includeInactive=true', auth(token))
    return data.content
  },
)

// Alta. El back devuelve el producto ya creado, con su id.
export const createProduct = createAsyncThunk(
  'product/createProduct',
  async (product, { getState }) => {
    const { token } = getState().user
    const { data } = await api.post('/products', product, auth(token))
    return data
  },
)

// Edicion. El id va en la URL y el resto en el cuerpo.
export const updateProduct = createAsyncThunk(
  'product/updateProduct',
  async ({ id, ...product }, { getState }) => {
    const { token } = getState().user
    const { data } = await api.put(`/products/${id}`, product, auth(token))
    return data
  },
)

// Correccion rapida del stock desde la tabla del panel.
export const updateStock = createAsyncThunk(
  'product/updateStock',
  async ({ id, stock }, { getState }) => {
    const { token } = getState().user
    const { data } = await api.patch(`/products/${id}/stock?stock=${stock}`, null, auth(token))
    return data
  },
)

// Baja logica. El back responde 204 sin cuerpo, asi que no hay nada que
// devolver: se retorna el id para saber a cual marcar como inactivo.
export const deactivateProduct = createAsyncThunk(
  'product/deactivateProduct',
  async (id, { getState }) => {
    const { token } = getState().user
    await api.delete(`/products/${id}`, auth(token))
    return id
  },
)

// Vuelve a publicarlo. Aca si devuelve el producto actualizado.
export const reactivateProduct = createAsyncThunk(
  'product/reactivateProduct',
  async (id, { getState }) => {
    const { token } = getState().user
    const { data } = await api.patch(`/products/${id}/active?active=true`, null, auth(token))
    return data
  },
)

// Sube una foto y devuelve su direccion.
//
// Es la unica llamada que no modifica un estado global: la URL que vuelve
// va al formulario que esta abierto, que es estado local. Igual la accion
// vive aca, porque todas las llamadas al back van en los slices, y porque
// las fotos son del producto.
//
// Ojo con los headers: en multipart NO se pone Content-Type a mano. El
// navegador lo arma solo con el "boundary" que separa las partes del
// cuerpo; si lo escribimos nosotros falta ese boundary y el back no puede
// leer el archivo.
export const uploadPhoto = createAsyncThunk(
  'product/uploadPhoto',
  async (file, { getState }) => {
    const { token } = getState().user
    const body = new FormData()
    body.append('file', file)

    const { data } = await api.post('/uploads', body, auth(token))
    return data.url
  },
)

// ---------------------------------------------------------------------
// EL SLICE
// ---------------------------------------------------------------------
const productSlice = createSlice({
  name: 'product',

  initialState: {
    // El catalogo, con los datos de paginado que manda Spring.
    products: [],
    // Que consulta trajo la lista que esta guardada: la del catalogo
    // (los filtros) o 'admin' (el panel, con los dados de baja).
    // Si la vista pide lo mismo que ya esta, no se vuelve a llamar al back.
    loadedQuery: null,
    totalPages: 0,
    totalElements: 0,
    // El de la pantalla de detalle, aparte para no pisar el catalogo.
        product: null,
    // El id del detalle que se pidio. Se anota apenas sale el pedido, asi
    // la vista sabe que ese producto ya se esta trayendo y no lo pide dos veces.
    productId: null,
    // Las piezas de la portada.
    featured: [],
    loading: false,
    error: null,
    // Estado propio de la subida de fotos: tarda y se avisa aparte.
    uploading: false,
  },

  // Operaciones SINCRONAS (las que no llaman al back).
  reducers: {
    // Al salir de la pantalla de detalle se limpia, asi al entrar a otro
    // producto no se ve por un instante el anterior.
    clearProduct: (state) => {
      state.product = null
    },
  },

  // Operaciones ASINCRONAS: los tres estados de cada promesa.
  extraReducers: (builder) => {
    builder
      // --- catalogo ---
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true
        // El error vuelve a null por las dudas: si quedo guardado uno
        // viejo, nunca veriamos que esta vez salio bien.
        state.error = null
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false
        state.products = action.payload.content
        state.loadedQuery = action.meta.arg
        state.totalPages = action.payload.totalPages
        state.totalElements = action.payload.totalElements
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- portada ---
      .addCase(fetchFeatured.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchFeatured.fulfilled, (state, action) => {
        state.loading = false
        state.featured = action.payload
      })
      .addCase(fetchFeatured.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- detalle ---
            .addCase(fetchProductById.pending, (state, action) => {
        state.loading = true
        state.error = null
        state.product = null
        state.productId = action.meta.arg
      })
      .addCase(fetchProductById.fulfilled, (state, action) => {
        state.loading = false
        state.product = action.payload
      })
      .addCase(fetchProductById.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- lista del panel ---
      .addCase(fetchAdminProducts.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchAdminProducts.fulfilled, (state, action) => {
        state.loading = false
        state.products = action.payload
        state.loadedQuery = 'admin'
      })
      .addCase(fetchAdminProducts.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- alta ---
      .addCase(createProduct.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.loading = false
        // Se conserva lo que ya habia y se agrega el nuevo adelante.
        // NO se vuelve a pedir la lista: el back ya devolvio el producto.
        state.products = [action.payload, ...state.products]
      })
      .addCase(createProduct.rejected, (state) => {
        state.loading = false
        // El error de una MUTACION no se guarda en el estado global: la
        // pantalla ya esta dibujada y solo fallo la accion, asi que el
        // aviso lo muestra el componente que la despacho. Si se guardara
        // aca, lo veria cualquier otra pantalla suscrita a este slice.
      })

      // --- edicion ---
      .addCase(updateProduct.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        state.loading = false
        // findIndex recorre el array hasta encontrar el id y corta.
        // Si no lo encuentra devuelve -1, por eso se pregunta antes.
        const index = state.products.findIndex((p) => p.id === action.payload.id)
        if (index !== -1) state.products[index] = action.payload
      })
      .addCase(updateProduct.rejected, (state) => {
        state.loading = false
      })

      // --- stock ---
      .addCase(updateStock.pending, (state) => {
        state.error = null
      })
      .addCase(updateStock.fulfilled, (state, action) => {
        const index = state.products.findIndex((p) => p.id === action.payload.id)
        if (index !== -1) state.products[index] = action.payload
      })
      .addCase(updateStock.rejected, () => {})

      // --- baja logica ---
      .addCase(deactivateProduct.pending, (state) => {
        state.error = null
      })
      .addCase(deactivateProduct.fulfilled, (state, action) => {
        // El payload es el id, porque el DELETE no devuelve cuerpo.
        // El producto no se saca del array: se marca inactivo, que es
        // justamente lo que hace la baja logica en la base.
        const index = state.products.findIndex((p) => p.id === action.payload)
        if (index !== -1) state.products[index].active = false
      })
      .addCase(deactivateProduct.rejected, () => {})

      // --- volver a publicar ---
      .addCase(reactivateProduct.pending, (state) => {
        state.error = null
      })
      .addCase(reactivateProduct.fulfilled, (state, action) => {
        const index = state.products.findIndex((p) => p.id === action.payload.id)
        if (index !== -1) state.products[index] = action.payload
      })
      .addCase(reactivateProduct.rejected, () => {})

      // --- subir foto ---
      .addCase(uploadPhoto.pending, (state) => {
        state.uploading = true
        state.error = null
      })
      .addCase(uploadPhoto.fulfilled, (state) => {
        state.uploading = false
      })
      .addCase(uploadPhoto.rejected, (state) => {
        state.uploading = false
      })

      // Una compra cambia el stock: la proxima vez que se entre al
      // catalogo o a la portada se vuelven a pedir, para no mostrar
      // stock viejo.
      .addCase(checkout.fulfilled, (state) => {
        state.loadedQuery = null
        state.featured = []
      })

      // Si el admin cambia un producto, la portada se vuelve a pedir la
      // proxima vez que se entre, para no mostrar datos viejos.
      .addMatcher(
        isFulfilled(createProduct, updateProduct, updateStock, deactivateProduct, reactivateProduct),
        (state) => {
          state.featured = []
        },
      )
  },
})

export const { clearProduct } = productSlice.actions

export default productSlice.reducer
