import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api, auth } from '../api/config'

// Estado global de las categorias.
//
// Va en un slice propio y no adentro del de productos porque una categoria
// existe por si misma: tiene su alta, su edicion y su baja, y se consume
// desde varias pantallas (la portada, los filtros del catalogo y el panel).

// ---------------------------------------------------------------------
// ACCIONES
// ---------------------------------------------------------------------

// Publica: la ve cualquiera, logueado o no.
export const fetchCategories = createAsyncThunk('category/fetchCategories', async () => {
  const { data } = await api.get('/categories')
  return data.content
})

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

// Borrado real: una categoria no figura en ninguna compra, asi que se
// puede borrar. El back la rechaza si todavia tiene productos.
// Responde 204 sin cuerpo, por eso se devuelve el id.
export const deleteCategory = createAsyncThunk(
  'category/deleteCategory',
  async (id, { getState }) => {
    const { token } = getState().user
    await api.delete(`/categories/${id}`, auth(token))
    return id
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

      // --- borrar ---
      .addCase(deleteCategory.pending, (state) => {
        state.error = null
      })
      .addCase(deleteCategory.fulfilled, (state, action) => {
        // El payload es el id. Aca si se saca del array, porque el
        // borrado es real: la fila ya no esta en la base.
        state.categories = state.categories.filter((c) => c.id !== action.payload)
      })
      .addCase(deleteCategory.rejected, () => {})
  },
})

export default categorySlice.reducer
