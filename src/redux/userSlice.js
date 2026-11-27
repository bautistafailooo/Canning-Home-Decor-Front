import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api, auth } from '../api/config'

// Estado global de los usuarios.
//
// Aca adentro esta TODO lo que tiene que ver con usuarios: el login, el
// registro, el usuario logueado, su token, y tambien la lista completa
// que ve el administrador.
//
// No hay un slice de "auth" aparte a proposito. El token es del usuario
// que inicio sesion, asi que pertenece a este estado global. Separarlos
// seria partir en dos algo que es una sola cosa.
//
// No se divide por tipo de usuario: que el admin vea la lista y el
// comprador no, lo decide el back con JWT, no el front.

// La clave con la que se guarda el token en el navegador.
//
// El estado global de redux se pierde al refrescar la pagina (vive en
// memoria). localStorage es lo unico que sobrevive, por eso el token se
// guarda ahi: si no, cada F5 te desloguearia.
//
// Escribir y borrar en localStorage es un efecto secundario, asi que no
// pasa ni en los reducers (tienen que ser funciones puras) ni en las
// acciones: lo hace un unico useEffect en App.jsx que mira este token.
export const TOKEN_KEY = 'canning-token'

// ---------------------------------------------------------------------
// ACCIONES
// ---------------------------------------------------------------------

// Login. Son dos llamadas seguidas, y por eso estan juntas en una sola
// accion: el back devuelve nada mas que { access_token }, asi que con ese
// token hay que preguntarle a /me quien es, para saber el nombre y el rol.
//
// El /me NO es una recarga despues de modificar algo: es la lectura de
// otro recurso, el usuario, que el POST del login no devuelve.
export const login = createAsyncThunk('user/login', async ({ email, password }) => {
  const { data } = await api.post('/api/v1/auth/authenticate', { email, password })
  const token = data.access_token

  const me = await api.get('/api/v1/auth/me', auth(token))
  return { token, user: me.data }
})

// Registro. Igual que el login: el back ya devuelve el token, asi que la
// persona queda logueada sin pasar por la pantalla de inicio de sesion.
// No se manda "role": el back asigna USER (comprador) por defecto.
export const register = createAsyncThunk('user/register', async (form) => {
  const { data } = await api.post('/api/v1/auth/register', form)
  const token = data.access_token

  const me = await api.get('/api/v1/auth/me', auth(token))
  return { token, user: me.data }
})

// Al abrir la pagina, si habia un token guardado, se le pregunta al back
// de quien es. Si el token vencio, esta accion falla y se cierra sesion.
export const fetchMe = createAsyncThunk('user/fetchMe', async (_, { getState }) => {
  const { token } = getState().user
  const { data } = await api.get('/api/v1/auth/me', auth(token))
  return data
})

// La lista completa. El back solo la devuelve si el token es de un ADMIN.
export const fetchUsers = createAsyncThunk('user/fetchUsers', async (_, { getState }) => {
  const { token } = getState().user
  const { data } = await api.get('/users', auth(token))
  return data
})

// Cambiar el rol. El back pide los cuatro campos de UserRequest, no solo
// el que cambia.
export const updateUser = createAsyncThunk(
  'user/updateUser',
  async ({ id, username, name, surname, role }, { getState }) => {
    const { token } = getState().user
    const { data } = await api.put(`/users/${id}`, { username, name, surname, role }, auth(token))
    return data
  },
)

// Borrar una cuenta. Responde 204 sin cuerpo, por eso se devuelve el id.
export const deleteUser = createAsyncThunk('user/deleteUser', async (id, { getState }) => {
  const { token } = getState().user
  await api.delete(`/users/${id}`, auth(token))
  return id
})

// ---------------------------------------------------------------------
// EL SLICE
// ---------------------------------------------------------------------
const userSlice = createSlice({
  name: 'user',

  initialState: {
    // El token guardado de la sesion anterior, si lo hay. Leerlo aca es
    // sincronico: no hace falta ningun efecto para esto.
    token: localStorage.getItem(TOKEN_KEY),
    // El usuario logueado. Null hasta que /me conteste.
    user: null,
    // Todos los usuarios: solo lo usa el panel de administracion.
    users: [],
    // True mientras se verifica el token guardado al abrir la pagina.
    // Sin esto, ProtectedRoute te mandaria al login durante medio
    // segundo antes de confirmar que si estabas logueado.
    checking: Boolean(localStorage.getItem(TOKEN_KEY)),
    loading: false,
    error: null,
  },

  // Operaciones SINCRONAS.
  reducers: {
    // Cerrar sesion no llama al back: el token simplemente se descarta.
    // Este reducer solo toca el estado global, como tiene que ser: sacar
    // el token de localStorage lo hace el efecto de App.jsx.
    logout: (state) => {
      state.token = null
      state.user = null
      state.users = []
      state.error = null
    },
    // Limpia el cartel de error al cambiar de pantalla.
    clearUserError: (state) => {
      state.error = null
    },
  },

  extraReducers: (builder) => {
    builder
      // --- login ---
      .addCase(login.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.token = action.payload.token
        state.user = action.payload.user
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false
        // Aca el mensaje se arma a mano en vez de usar el del back: un 403
        // del login significa credenciales incorrectas, y el texto general
        // ("no tenes permiso") no se entenderia. ERR_NETWORK es el codigo
        // que pone axios cuando no hubo respuesta: el back esta apagado.
        state.error =
          action.error.code === 'ERR_NETWORK'
            ? action.error.message
            : 'El email o la contraseña no son correctos.'
      })

      // --- registro ---
      .addCase(register.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false
        state.token = action.payload.token
        state.user = action.payload.user
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false
        state.error =
          action.error.code === 'ERR_NETWORK'
            ? action.error.message
            : 'No pudimos crear la cuenta. Puede que el email o el usuario ya estén registrados.'
      })

      // --- verificar el token guardado ---
      .addCase(fetchMe.pending, (state) => {
        state.checking = true
        state.error = null
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.checking = false
        state.user = action.payload
      })
      .addCase(fetchMe.rejected, (state) => {
        // El token vencio o es invalido: se descarta y queda deslogueado.
        // No se guarda el error: no es algo que la persona tenga que ver.
        state.checking = false
        state.token = null
        state.user = null
      })

      // --- lista de usuarios (panel) ---
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false
        state.users = action.payload
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })

      // --- cambiar el rol ---
      .addCase(updateUser.pending, (state) => {
        state.error = null
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        const index = state.users.findIndex((u) => u.id === action.payload.id)
        if (index !== -1) state.users[index] = action.payload
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.error = action.error.message
      })

      // --- borrar una cuenta ---
      .addCase(deleteUser.pending, (state) => {
        state.error = null
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        // El payload es el id: el DELETE no devuelve cuerpo.
        state.users = state.users.filter((u) => u.id !== action.payload)
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.error = action.error.message
      })
  },
})

export const { logout, clearUserError } = userSlice.actions

export default userSlice.reducer
