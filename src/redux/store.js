import { configureStore } from '@reduxjs/toolkit'
import productReducer from './productSlice'
import categoryReducer from './categorySlice'
import cartReducer from './cartSlice'
import orderReducer from './orderSlice'
import userReducer from './userSlice'
import uiReducer from './uiSlice'
import favoriteReducer from './favoriteSlice'

// El store es el almacen unico donde viven todos los estados globales.
//
// configureStore ya deja armado el middleware que maneja las promesas
// (redux-thunk) y la conexion con la extension Redux DevTools: no hay que
// configurar nada a mano.
//
// Cada clave de "reducer" es una porcion del estado global, y su nombre es
// el que se usa despues para suscribirse:
//
//     useSelector((state) => state.product)
//
// El nombre de la clave tiene que coincidir con el "name" del slice.
export const store = configureStore({
  reducer: {
    product: productReducer,
    category: categoryReducer,
    cart: cartReducer,
    order: orderReducer,
    user: userReducer,
    ui: uiReducer,
    favorite: favoriteReducer,
  },
})

export default store
