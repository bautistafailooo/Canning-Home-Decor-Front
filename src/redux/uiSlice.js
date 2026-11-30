import { createSlice, nanoid } from '@reduxjs/toolkit'

// Estado global de la interfaz: los avisos que aparecen arriba a la
// derecha cuando una accion sale bien ("Publicaste la reposera").
//
// Es el unico slice que NO habla con el backend. Por eso no tiene ninguna
// accion asincrona ni extraReducers: son dos operaciones sincronas,
// agregar un aviso y sacarlo.
//
// Y es global, no local, justamente porque cualquier pantalla tiene que
// poder avisar sin que cada una se arme su propio cartel. Antes habia un
// useState de "notice" repetido en las tres pantallas del panel.
const uiSlice = createSlice({
  name: 'ui',

  initialState: {
    notifications: [],
  },

  reducers: {
    notify: {
      // prepare es la parte que ARMA la accion, antes de que llegue al
      // reducer. El id se genera aca y no adentro del reducer porque un
      // reducer tiene que ser una funcion pura: con la misma entrada
      // tiene que dar siempre la misma salida, y un id al azar rompe eso.
      //
      // nanoid viene con Redux Toolkit.
      prepare: (text, tone = 'ok') => ({ payload: { id: nanoid(), text, tone } }),

      // Se muestra un aviso por vez: el nuevo reemplaza al anterior.
      reducer: (state, action) => {
        state.notifications = [action.payload]
      },
    },

    // Saca un aviso de la lista, por id. Lo despacha el propio aviso
    // cuando se le termina el tiempo o cuando lo cierran a mano.
    dismiss: (state, action) => {
      state.notifications = state.notifications.filter((n) => n.id !== action.payload)
    },
  },
})

export const { notify, dismiss } = uiSlice.actions

export default uiSlice.reducer
