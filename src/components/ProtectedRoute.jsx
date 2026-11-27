import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

// Envuelve una vista que solo puede ver un rol.
//   Sin sesion    -> al login.
//   Con otro rol  -> a la tienda.
function ProtectedRoute({ role, children }) {
  // useSelector suscribe al componente a la porcion de usuario del estado
  // global: cuando ese estado cambia, este componente se vuelve a dibujar.
  const { user, checking } = useSelector((state) => state.user)

  // Al recargar la pagina, mientras se verifica el token guardado todavia
  // no se sabe quien es. Sin esta espera, mandaria al login a alguien que
  // en realidad tenia la sesion abierta.
  if (checking) return <p className="loading">Verificando tu sesión…</p>

  // Sin "from": esta redireccion tambien es la que ocurre al cerrar
  // sesion, y guardar ahi la pantalla anterior haria que el proximo que
  // inicie sesion -aunque sea otra persona- termine en la pantalla del
  // anterior. Los dos lugares donde SI tiene sentido volver a donde
  // estabas (tocar "Agregar al carrito" sin sesion, desde el catalogo o
  // desde el detalle) mandan ese dato ellos mismos.
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to="/" replace />

  return children
}

export default ProtectedRoute
