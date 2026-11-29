import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { TOKEN_KEY, fetchMe } from './redux/userSlice'
import { fetchCart, resetCart } from './redux/cartSlice'
import { claveFavoritos, clearFavorites, leerFavoritos, setFavorites } from './redux/favoriteSlice'
import Navigation from './components/Navigation'
import Notifications from './components/Notifications'
import Vines from './components/Vines'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './views/Home'
import Catalog from './views/Catalog'
import ProductDetail from './views/ProductDetail'
import Login from './views/Login'
import Register from './views/Register'
import Cart from './views/Cart'
import Orders from './views/Orders'
import Favorites from './views/Favorites'
import AdminLayout from './views/admin/AdminLayout'
import AdminProducts from './views/admin/AdminProducts'
import AdminCategories from './views/admin/AdminCategories'
import AdminUsers from './views/admin/AdminUsers'
import NotFound from './views/NotFound'
import Footer from './components/Footer'

// Pantallas que llevan las enredaderas a los costados.
const CON_ENREDADERAS = ['/', '/catalogo', '/login', '/registro', '/favoritos']

// App es el unico componente que vive durante toda la sesion, asi que aca
// estan los tres efectos de arranque: verificar el token guardado, guardar
// o borrar ese token en el navegador, y traer el carrito de quien se
// loguea. Ninguna vista tiene que ocuparse de esto.
function App() {
  const { pathname } = useLocation()
  const dispatch = useDispatch()

  // El componente se suscribe a la porcion de usuario del estado global.
  const { token, user } = useSelector((state) => state.user)
  const { favorites } = useSelector((state) => state.favorite)
  const isBuyer = user?.role === 'USER'

  // Valor derivado de la URL en cada render: no es estado ni efecto.
  const showVines = CON_ENREDADERAS.includes(pathname)

  // Al cambiar de pantalla, arrancar desde arriba.
  //
  // El navegador conserva la posicion del scroll al cambiar de ruta: si
  // venis scrolleado en el catalogo y entras a un producto, el detalle
  // aparece empezado por la mitad. Pasa igual entre las pestañas del
  // panel, que tambien son rutas.
  //
  // La dependencia es pathname y NO toda la location: asi cambiar un
  // filtro del catalogo (que solo cambia el ?categoria=...) te deja
  // donde estabas, que es lo que se espera al filtrar.
  //
  // Sin "smooth" a proposito: al cambiar de pagina el salto tiene que
  // ser instantaneo. La animacion se usa en la paginacion del catalogo,
  // donde la persona se queda en la misma pantalla.
  useEffect(() => {
    // El navegador guarda la posicion y la restaura el solo al volver
    // atras o al refrescar, incluso despues de que nosotros subimos. En
    // "manual" deja de hacerlo y la posicion la decidimos nosotros.
    history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
  }, [pathname])

  // MONTAJE: si al abrir la pagina ya habia un token guardado, se le
  // pregunta al back de quien es. Corre una sola vez.
  //
  // El token se lee de localStorage y no del estado global para que la
  // unica dependencia sea dispatch: asi el efecto se dispara al montarse
  // y no cada vez que el token cambia (el login ya trae el usuario).
  useEffect(() => {
    if (localStorage.getItem(TOKEN_KEY)) dispatch(fetchMe())
  }, [dispatch])

  // Guardar el token en el navegador es un efecto secundario, y los
  // reducers tienen que ser funciones puras. Por eso localStorage se toca
  // en un unico lugar: este efecto, que sigue al token del estado global.
  // Si hay token lo guarda, y si se cerro sesion o vencio, lo borra.
  useEffect(() => {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  }, [token])

  // Los favoritos son de cada comprador y se guardan en el navegador,
  // por el mismo motivo que el token: el estado global de redux vive en
  // memoria y se pierde al refrescar.
  //
  // Son dos efectos. Este CARGA los del comprador que inicio sesion, y
  // los vacia cuando se va o cuando el que entra es administrador.
  useEffect(() => {
    if (isBuyer) dispatch(setFavorites(leerFavoritos(user.id)))
    else dispatch(clearFavorites())
  }, [dispatch, isBuyer, user?.id])

  // Y este los GUARDA cada vez que cambian.
  //
  // Escribir en el navegador es un efecto secundario, asi que no va en el
  // reducer -que tiene que ser una funcion pura- sino aca. Y solo escribe
  // si hay comprador: al cerrar sesion la lista queda vacia, pero lo
  // guardado no se pisa, asi que al volver a entrar sigue estando.
  //
  // El try/catch es por si el navegador tiene el almacenamiento
  // bloqueado: no poder guardar los favoritos no puede romper la pagina.
  useEffect(() => {
    if (!isBuyer) return
    try {
      localStorage.setItem(claveFavoritos(user.id), JSON.stringify(favorites))
    } catch {
      // sin lugar para guardar: duran lo que dure la sesion
    }
  }, [favorites, isBuyer, user?.id])

  // El UNICO GET del carrito en toda la aplicacion. Se despacha cuando
  // cambia quien esta logueado. Agregar, cambiar cantidad o quitar items
  // NUNCA vuelve a disparar esto: esas acciones ya guardan en el estado
  // global el carrito que devuelve el back.
  //
  // El admin no compra, asi que para el se limpia la copia local.
  useEffect(() => {
    if (token && isBuyer) dispatch(fetchCart())
    else dispatch(resetCart())
  }, [dispatch, token, isBuyer])

  return (
    <>
      {showVines && <Vines />}
      <Navigation />
      <Notifications />

      <main className="page">
        <Routes>
          {/* Publicas: cualquiera puede ver el catalogo */}
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/productos/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Register />} />


          {/* Solo comprador (rol USER) */}
          <Route
            path="/carrito"
            element={
              <ProtectedRoute role="USER">
                <Cart />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mis-compras"
            element={
              <ProtectedRoute role="USER">
                <Orders />
              </ProtectedRoute>
            }
          />
          {/* Guardar favoritos es solo de compradores con sesion */}
          <Route
            path="/favoritos"
            element={
              <ProtectedRoute role="USER">
                <Favorites />
              </ProtectedRoute>
            }
          />

          {/* Solo administrador (rol ADMIN) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="ADMIN">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminProducts />} />
            <Route path="categorias" element={<AdminCategories />} />
            <Route path="usuarios" element={<AdminUsers />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
    </>
  )
}

export default App
