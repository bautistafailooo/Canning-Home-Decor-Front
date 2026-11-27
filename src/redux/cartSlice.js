import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api, auth } from '../api/config'

// Estado global del carrito.
//
// El carrito vive en la base desde que se agrega el primer producto: hay
// una tabla cart y una tabla cart_item. Lo que hay aca es una copia para
// poder dibujarlo sin volver a pedirlo todo el tiempo.
//
// Todos los endpoints del carrito devuelven el carrito YA actualizado. Por
// eso cada fulfilled guarda esa respuesta y no se hace nunca un GET /cart
// despues de un POST, un PUT o un DELETE.

const CARRITO_VACIO = { items: [], total: 0 }

// ---------------------------------------------------------------------
// ACCIONES
// ---------------------------------------------------------------------

// El unico GET del carrito en toda la aplicacion. Se despacha cuando
// cambia quien esta logueado, no cuando se toca el carrito.
export const fetchCart = createAsyncThunk('cart/fetchCart', async (_, { getState }) => {
  const { token } = getState().user
  const { data } = await api.get('/cart', auth(token))
  return data
})

export const addItem = createAsyncThunk(
  'cart/addItem',
  async ({ productId, quantity = 1 }, { getState }) => {
    const { token } = getState().user
    const { data } = await api.post('/cart/items', { productId, quantity }, auth(token))
    return data
  },
)

export const updateItem = createAsyncThunk(
  'cart/updateItem',
  async ({ itemId, quantity }, { getState }) => {
    const { token } = getState().user
    const { data } = await api.put(`/cart/items/${itemId}?quantity=${quantity}`, null, auth(token))
    return data
  },
)

export const removeItem = createAsyncThunk('cart/removeItem', async (itemId, { getState }) => {
  const { token } = getState().user
  const { data } = await api.delete(`/cart/items/${itemId}`, auth(token))
  return data
})

export const clearCart = createAsyncThunk('cart/clearCart', async (_, { getState }) => {
  const { token } = getState().user
  const { data } = await api.delete('/cart', auth(token))
  return data
})

// Confirmar la compra. Es la unica accion del carrito que no devuelve el
// carrito: devuelve la ORDEN creada. El back deja el carrito vacio, asi
// que aca se vacia tambien, sin volver a pedirlo.
export const checkout = createAsyncThunk('cart/checkout', async (_, { getState }) => {
  const { token } = getState().user
  const { data } = await api.post('/cart/checkout', null, auth(token))
  return data
})

// ---------------------------------------------------------------------
// EL SLICE
// ---------------------------------------------------------------------
const cartSlice = createSlice({
  name: 'cart',

  initialState: {
    cart: CARRITO_VACIO,
    loading: false,
    error: null,
  },

  // Operacion SINCRONA: vaciar la copia local.
  // Se usa al cerrar sesion y cuando entra un admin, que no tiene
  // carrito. No llama al back: solo limpia lo que se esta mostrando.
  reducers: {
    resetCart: (state) => {
      state.cart = CARRITO_VACIO
      state.error = null
    },
  },

  extraReducers: (builder) => {
    builder
      // --- traer el carrito ---
      .addCase(fetchCart.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false
        state.cart = action.payload
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- agregar ---
      .addCase(addItem.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(addItem.fulfilled, (state, action) => {
        state.loading = false
        // El payload ES el carrito actualizado que devolvio el back.
        state.cart = action.payload
      })
      .addCase(addItem.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- cambiar la cantidad ---
      .addCase(updateItem.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateItem.fulfilled, (state, action) => {
        state.loading = false
        state.cart = action.payload
      })
      .addCase(updateItem.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- quitar un producto ---
      .addCase(removeItem.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(removeItem.fulfilled, (state, action) => {
        state.loading = false
        state.cart = action.payload
      })
      .addCase(removeItem.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- vaciar ---
      .addCase(clearCart.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(clearCart.fulfilled, (state, action) => {
        state.loading = false
        state.cart = action.payload
      })
      .addCase(clearCart.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- confirmar la compra ---
      .addCase(checkout.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(checkout.fulfilled, (state) => {
        state.loading = false
        // El payload es la orden, no el carrito. El back ya lo vacio.
        state.cart = CARRITO_VACIO
      })
      .addCase(checkout.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
  },
})

export const { resetCart } = cartSlice.actions

export default cartSlice.reducer
