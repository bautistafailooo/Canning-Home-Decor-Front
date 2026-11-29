import { Link, NavLink } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../redux/userSlice'
import { resetCart } from '../redux/cartSlice'
import { resetOrders } from '../redux/orderSlice'

// Mismo papel que Navigation del proyecto base, con un menu distinto
// segun quien este logueado.
function Navigation() {
  const dispatch = useDispatch()

  // Se suscribe a tres porciones del estado global: usuario, carrito y
  // favoritos. Cada una viene de su propio slice.
  const { user } = useSelector((state) => state.user)
  const { cart } = useSelector((state) => state.cart)
  const { favorites } = useSelector((state) => state.favorite)

  // Valores derivados: se calculan en cada render, no son estados aparte.
  const isAdmin = user?.role === 'ADMIN'
  const isBuyer = user?.role === 'USER'
  const units = cart.items.reduce((sum, item) => sum + item.quantity, 0)

  // Cerrar sesion son tres acciones sincronas, una por cada estado global
  // que era de quien estaba logueado: se descarta el token, se vacia la
  // copia del carrito y se borran las compras.
  //
  // Aca NO se cambia de ruta a mano. Si estaba en una pantalla protegida
  // (Mis compras, el panel), al quedarse sin usuario ProtectedRoute lo
  // lleva solo al login; y si estaba en una publica, se queda donde
  // estaba. Navegar ademas desde aca seria pelearle al ruteo por quien
  // decide primero.
  const handleLogout = () => {
    dispatch(logout())
    dispatch(resetCart())
    dispatch(resetOrders())
  }

  return (
    <header className="navbar">


      <nav className="navbar-links">
        <NavLink to="/" end>
          Inicio
        </NavLink>
        <NavLink to="/catalogo">Catálogo</NavLink>

        {isBuyer && (
          <>
            <NavLink to="/favoritos" className="cart-link">
              Favoritos
              {favorites.length > 0 && <span className="badge">{favorites.length}</span>}
            </NavLink>
            <NavLink to="/mis-compras">Mis compras</NavLink>
            <NavLink to="/carrito" className="cart-link">
              Carrito
              {units > 0 && <span className="badge">{units}</span>}
            </NavLink>
          </>
        )}

        {isAdmin && <NavLink to="/admin">Panel</NavLink>}

        {user ? (
          <>
            <span className="navbar-user">Hola, {user.name}</span>
            <button type="button" className="btn btn-quiet" onClick={handleLogout}>
              Salir
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Ingresar</NavLink>
            <Link to="/registro" className="btn btn-small">
              Crear cuenta
            </Link>
          </>
        )}
      </nav>
                  <Link to="/" className="brand">
        <img src="/logo.svg" alt="Canning Home Decor" className="brand-logo" />
      </Link>
    </header>
  )
}

export default Navigation
