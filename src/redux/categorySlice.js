import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api, auth } from '../api/config'
import { fetchMe, login, logout } from './userSlice'

// Estado global de las categorias.
//
// Va en un slice propio y no adentro del de productos porque una categoria
// existe por si misma: tiene su alta, su edicion y su baja, y se consume
// desde varias pantallas (la portada, los filtros del catalogo y el panel).

// ---------------------------------------------------------------------
// ACCIONES
// ---------------------------------------------------------------------

// Publica: la ve cualquiera, logueado o no. Si el que pide es admin, trae
// tambien las dadas de baja, para el panel. La tienda filtra las activas.
export const fetchCategories = createAsyncThunk(
  'category/fetchCategories',
  async (_, { getState }) => {
    const { token, user } = getState().user
    const config =
      user?.role === 'ADMIN' ? { ...auth(token), params: { includeInactive: true } } : {}
    const { data } = await api.get('/categories', config)
    return data.content
  },
)

// Alta. Solo admin. El back devuelve la categoria creada, con su id.
export const createCategory = createAsyncThunk(
  'category/createCategory',
  async (description, { getState }) => {
    const { token } = getState().user
    const { data } = await api.post('/categories', { description }, auth(token))
    return data
  },
)

// Renombrar.
export const updateCategory = createAsyncThunk(
  'category/updateCategory',
  async ({ id, description }, { getState }) => {
    const { token } = getState().user
    const { data } = await api.put(`/categories/${id}`, { description }, auth(token))
    return data
  },
)

// Baja logica, igual que en productos: la categoria queda en la base con
// active en false. El back la rechaza si todavia tiene productos publicados.
// Responde 204 sin cuerpo, por eso se devuelve el id.
export const deactivateCategory = createAsyncThunk(
  'category/deactivateCategory',
  async (id, { getState }) => {
    const { token } = getState().user
    await api.delete(`/categories/${id}`, auth(token))
    return id
  },
)

// Volver a activar una categoria dada de baja.
export const reactivateCategory = createAsyncThunk(
  'category/reactivateCategory',
  async (id, { getState }) => {
    const { token } = getState().user
    const { data } = await api.patch(`/categories/${id}/active?active=true`, null, auth(token))
    return data
  },
)

// ---------------------------------------------------------------------
// EL SLICE
// ---------------------------------------------------------------------
const categorySlice = createSlice({
  name: 'category',

  initialState: {
    categories: [],
    loading: false,
    error: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      // --- listar ---
      .addCase(fetchCategories.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.loading = false
        state.categories = action.payload
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- alta ---
      .addCase(createCategory.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(createCategory.fulfilled, (state, action) => {
        state.loading = false
        // Se conserva todo lo que habia y se agrega la nueva al final.
        state.categories = [...state.categories, action.payload]
      })
      .addCase(createCategory.rejected, (state) => {
        state.loading = false
        // El error de una MUTACION no se guarda en el estado global: la
        // pantalla ya esta dibujada y solo fallo la accion, asi que el
        // aviso lo muestra el componente que la despacho. Si se guardara
        // aca, lo veria cualquier otra pantalla suscrita a este slice.
      })

      // --- renombrar ---
      .addCase(updateCategory.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateCategory.fulfilled, (state, action) => {
        state.loading = false
        const index = state.categories.findIndex((c) => c.id === action.payload.id)
        if (index !== -1) state.categories[index] = action.payload
      })
      .addCase(updateCategory.rejected, (state) => {
        state.loading = false
      })

      // --- dar de baja ---
      .addCase(deactivateCategory.pending, (state) => {
        state.error = null
      })
      .addCase(deactivateCategory.fulfilled, (state, action) => {
        // El payload es el id. No se saca del array: se marca inactiva,
        // que es lo que hace la baja logica en la base.
        const index = state.categories.findIndex((c) => c.id === action.payload)
        if (index !== -1) state.categories[index].active = false
      })
      .addCase(deactivateCategory.rejected, () => {})

      // --- volver a activar ---
      .addCase(reactivateCategory.pending, (state) => {
        state.error = null
      })
      .addCase(reactivateCategory.fulfilled, (state, action) => {
        const index = state.categories.findIndex((c) => c.id === action.payload.id)
        if (index !== -1) state.categories[index] = action.payload
      })
      .addCase(reactivateCategory.rejected, () => {})

      // Si entra o sale un admin, la lista cambia (el admin ve tambien las
      // dadas de baja): se vacia y la proxima pantalla la vuelve a pedir.
      .addCase(logout, (state) => {
        state.categories = []
      })
      // login devuelve { token, user } y fetchMe devuelve el usuario solo.
      .addMatcher(
        (action) =>
          (login.fulfilled.match(action) && action.payload.user.role === 'ADMIN') ||
          (fetchMe.fulfilled.match(action) && action.payload.role === 'ADMIN'),
        (state) => {
          state.categories = []
        },
      )
  },
})

export default categorySlice.reducer
