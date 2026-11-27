import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import store from './redux/store'
import App from './App.jsx'
import './index.css'

// Provider es el componente de react-redux que conecta la aplicacion de
// React con el store de Redux. Envuelve a toda la app, igual que
// BrowserRouter, para que cualquier componente pueda suscribirse a los
// estados globales con useSelector y despachar acciones con useDispatch.
createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </Provider>,
)
