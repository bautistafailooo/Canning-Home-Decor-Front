import { useDispatch, useSelector } from 'react-redux'
import { dismiss } from '../redux/uiSlice'

// Un aviso. Se cierra con la cruz, o cuando llega el siguiente aviso
// (el slice guarda uno solo por vez).
function Toast({ item }) {
  const dispatch = useDispatch()

  return (
    <li className={item.tone === 'error' ? 'toast toast-error' : 'toast'}>
      <span>{item.text}</span>
      <button
        type="button"
        className="toast-close"
        aria-label="Cerrar aviso"
        onClick={() => dispatch(dismiss(item.id))}
      >
        ×
      </button>
    </li>
  )
}

// La pila de avisos. Vive en App, asi que esta en pantalla siempre y
// cualquier componente puede despachar notify() sin preocuparse de donde
// se dibuja.
//
// role="status" y aria-live hacen que un lector de pantalla lea el aviso
// cuando aparece, sin interrumpir lo que la persona este haciendo.
function Notifications() {
  const { notifications } = useSelector((state) => state.ui)

  if (notifications.length === 0) return null

  return (
    <ul className="toasts" role="status" aria-live="polite">
      {notifications.map((item) => (
        <Toast key={item.id} item={item} />
      ))}
    </ul>
  )
}

export default Notifications
