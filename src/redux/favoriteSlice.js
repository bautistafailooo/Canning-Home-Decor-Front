import { createSlice } from '@reduxjs/toolkit'

// Estado global de la lista de deseados.
//
// Este slice es el unico de todo el proyecto que es 100% sincrono: tiene
// reducers y NO tiene extraReducers, porque no hace ni una llamada al
// back. Los favoritos se manejan enteros desde el front.
//
// Antes de redux esto no se podia hacer prolijo: el corazon esta en la
// tarjeta del catalogo, en la portada y en el detalle, y la pantalla de
// favoritos los lista. Con el estado en los componentes habria que
// pasarse la lista de uno a otro; aca cada uno se suscribe y listo.

// Los favoritos son de cada comprador, asi que se guardan con su id en la
// clave. Si dos personas usan la misma computadora, cada una ve los
// suyos: sin el id, la segunda heredaria los de la primera.
export const claveFavoritos = (userId) => `canning-favoritos-${userId}`

// El try/catch es porque en una ventana de incognito, o con el
// almacenamiento bloqueado, leer puede fallar. Si falla se devuelve la
// lista vacia en vez de romper la aplicacion entera.
export const leerFavoritos = (userId) => {
  try {
    const texto = localStorage.getItem(claveFavoritos(userId))
    return texto ? JSON.parse(texto) : []
  } catch {
    return []
  }
}

const favoriteSlice = createSlice({
  name: 'favorite',

  initialState: {
    // Arranca vacia: hasta saber quien se logueo no se sabe de quien son.
    // Las carga un efecto de App.jsx cuando hay un comprador.
    //
    // Se guarda el producto entero, no solo el id, para que la pantalla
    // de favoritos pueda mostrarlos sin pedirle nada al back.
    //
    // La contra: es una foto del producto en el momento en que lo
    // marcaste. Si despues le cambian el precio, el favorito queda con el
    // viejo hasta que lo vuelvas a marcar desde el catalogo. Si esto
    // fuera del back seria una tabla favoritos(user_id, product_id) y no
    // pasaria.
    favorites: [],
  },

  // Las cuatro operaciones son SINCRONAS: cambian el estado global al
  // instante, sin promesas y sin esperar a nadie.
  reducers: {
    // El corazon: si ya estaba, lo saca; si no estaba, lo agrega.
    toggleFavorite: (state, action) => {
      const product = action.payload
      const estaba = state.favorites.some((f) => f.id === product.id)

      state.favorites = estaba
        ? state.favorites.filter((f) => f.id !== product.id)
        : [product, ...state.favorites]
    },

    // Quitar desde la pantalla de favoritos.
    removeFavorite: (state, action) => {
      state.favorites = state.favorites.filter((f) => f.id !== action.payload)
    },

    // Reemplaza la lista entera. La usa App al cargar los favoritos
    // guardados del comprador que acaba de iniciar sesion.
    setFavorites: (state, action) => {
      state.favorites = action.payload
    },

    // Vaciar a mano, y tambien al cerrar sesion.
    clearFavorites: (state) => {
      state.favorites = []
    },
  },
})

export const { toggleFavorite, removeFavorite, setFavorites, clearFavorites } =
  favoriteSlice.actions

export default favoriteSlice.reducer
