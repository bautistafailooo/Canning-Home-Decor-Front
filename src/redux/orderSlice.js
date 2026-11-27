import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api, auth } from '../api/config'

// Estado global de las compras del usuario logueado.
//
// Es el slice mas chico: una orden se crea desde el carrito (checkout) y
// despues solo se lee. No se edita ni se borra.

// ---------------------------------------------------------------------
// ACCIONES
// ---------------------------------------------------------------------

// El back las devuelve ya ordenadas, de la mas nueva a la mas vieja.
export const fetchOrders = createAsyncThunk('order/fetchOrders', async (_, { getState }) => {
  const { token } = getState().user
  const { data } = await api.get('/orders', auth(token))
  return data
})

// ---------------------------------------------------------------------
// EL SLICE
// ---------------------------------------------------------------------
const orderSlice = createSlice({
  name: 'order',

  initialState: {
    orders: [],
    loading: false,
    error: null,
  },

  // Al cerrar sesion se limpian: las compras son de quien estaba logueado.
  reducers: {
    resetOrders: (state) => {
      state.orders = []
      state.error = null
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false
        state.orders = action.payload
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
  },
})

export const { resetOrders } = orderSlice.actions

export default orderSlice.reducer
