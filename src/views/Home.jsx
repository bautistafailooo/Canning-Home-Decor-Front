import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchFeatured } from '../redux/productSlice'
import { fetchCategories } from '../redux/categorySlice'
import ProductCard from '../components/ProductCard'

const CUANTOS_DESTACADOS = 4

// Portada. No es el catalogo: muestra una presentacion, las categorias y
// unas pocas piezas, y de ahi se entra a /catalogo, que es donde estan los
// filtros y la paginacion.
function Home() {
  const dispatch = useDispatch()

  // Esta vista se suscribe a dos porciones del estado global, porque
  // muestra dos cosas distintas: categorias y productos.
  const { featured, loading: cargandoProductos, error: errorProductos } = useSelector(
    (state) => state.product,
  )
  const { categories, loading: cargandoCategorias, error: errorCategorias } = useSelector(
    (state) => state.category,
  )

  // Un efecto por cosa que se pide, cada uno con SU dependencia.
  //
  // Estan separados a proposito y no juntos en un mismo useEffect: si
  // compartieran el array, cualquier cambio en una dependencia volveria
  // a disparar las dos llamadas. Cuando estaban juntos, al llegar las
  // categorias cambiaba categories.length, el efecto corria de nuevo y
  // los destacados se pedian dos veces.

  // Las categorias se piden SOLO si todavia no estan en el estado
  // global. Es una de las ventajas concretas de redux sobre tener el
  // estado en cada vista: antes, entrar al home, ir al catalogo y volver
  // pedia las categorias tres veces; ahora se piden una.
  useEffect(() => {
    if (categories.length === 0) dispatch(fetchCategories())
  }, [dispatch, categories.length])

  // Los destacados, en cambio, se piden al montarse y nada mas.
  useEffect(() => {
    if (featured.length === 0) dispatch(fetchFeatured(CUANTOS_DESTACADOS))
  }, [dispatch, featured.length])

  // Valores derivados: se calculan en el render, no son estados.
  // La tienda muestra solo las categorias activas.
  const activas = categories.filter((c) => c.active)
  const loading = cargandoProductos || cargandoCategorias
  const error = errorProductos || errorCategorias

  return (
    <>
      <header className="hero">
        <div className="hero-text">
          <h1>Muebles y objetos para la casa</h1>
          <p>
            Trabajamos con series cortas: cada pieza se elige, se fotografía y se publica de a una.
          </p>
          <Link to="/catalogo" className="btn">
            Ver el catálogo
          </Link>
        </div>
      </header>

      {loading && <p className="loading">Cargando…</p>}
      {error && <div className="alert">{error}</div>}

      {activas.length > 0 && (
        <section className="home-section">
          <h2>Elegí por ambiente</h2>
          <ul className="category-grid">
            {activas.map((category) => (
              <li key={category.id}>
                {/* El filtro viaja en la URL, asi que este link abre el
                    catalogo ya filtrado por esa categoria. */}
                <Link to={`/catalogo?categoria=${category.id}`}>{category.description}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured.length > 0 && (
        <section className="home-section">
          <div className="home-section-header">
            <h2>Algunas piezas</h2>
            <Link to="/catalogo" className="link-button">
              Ver todo el catálogo
            </Link>
          </div>
          <div className="product-grid">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}

export default Home
