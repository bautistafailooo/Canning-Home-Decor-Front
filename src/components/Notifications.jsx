import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { dismiss } from '../redux/uiSlice'

const SEGUNDOS = 5

// Un aviso. Cada uno tiene su propio temporizador, por eso es un
// componente aparte y no un bucle dentro del de abajo.
//
// Fijate en el return del useEffect: esa es la funcion de limpieza, y
// aca hace falta de verdad. React la ejecuta al desmontarse el
// componente, o sea cuando el aviso se cierra. Sin ella, si lo cerras a
// mano antes de los 5 segundos, el setTimeout sigue vivo y mas tarde
// intenta despachar el dismiss de un aviso que ya no existe.
function Toast({ item }) {
  const dispatch = useDispatch()

  useEffect(() => {
    const temporizador = setTimeout(() => dispatch(dismiss(item.id)), SEGUNDOS * 1000)
    return () => clearTimeout(temporizador)
  }, [dispatch, item.id])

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
