import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearFavorites } from '../redux/favoriteSlice'
import ProductCard from '../components/ProductCard'
import ConfirmButton from '../components/ConfirmButton'

// Lista de deseados.
//
// Es la unica vista del proyecto SIN useEffect y sin un solo pedido al
// back: los productos ya estan en el estado global desde que se tocaron
// los corazones. Por eso tampoco tiene "Cargando…" ni manejo de error.
function Favorites() {
  const dispatch = useDispatch()
  const { favorites } = useSelector((state) => state.favorite)

  if (favorites.length === 0) {
    return (
      <section className="empty-state">
        <h1>Todavía no guardaste nada</h1>
        <p>Tocá el corazón de un producto del catálogo para tenerlo a mano acá.</p>
        <Link to="/catalogo" className="btn">
          Ir al catálogo
        </Link>
      </section>
    )
  }

  return (
    <>
      <header className="shop-header">
        <h1>Mis favoritos</h1>
        <p>
          {favorites.length} {favorites.length === 1 ? 'pieza guardada' : 'piezas guardadas'}. Se
          mantienen aunque cierres la página y vuelvas más adelante.
        </p>
      </header>

      <div className="product-grid">
        {favorites.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="form-actions">
        <ConfirmButton
          label="Vaciar la lista"
          question="¿Vaciar los favoritos?"
          confirmLabel="Sí, vaciar"
          className="link-button"
          onConfirm={() => dispatch(clearFavorites())}
        />
      </div>
    </>
  )
}

export default Favorites
