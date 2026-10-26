import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { URL, handleResponse } from '../api/config'
import ProductCard from '../components/ProductCard'

const CUANTOS_DESTACADOS = 4

// Portada. No es el catalogo: muestra una presentacion, las categorias y
// unas pocas piezas, y de ahi se entra a /catalogo, que es donde estan los
// filtros y la paginacion.
function Home() {
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // MONTAJE: los dos pedidos salen juntos y se esperan de una (array vacio).
  useEffect(() => {
    let active = true

    Promise.all([
      fetch(`${URL}/categories`).then(handleResponse),
      fetch(`${URL}/products?page=0&size=${CUANTOS_DESTACADOS}`).then(handleResponse),
    ])
      .then(([categoryPage, productPage]) => {
        if (!active) return
        setCategories(categoryPage.content)
        setFeatured(productPage.content)
      })
      .catch((err) => {
        console.error('Error al cargar la portada', err)
        // Ademas de la consola, se le avisa al usuario en pantalla.
        if (active) setError('No se pudieron cargar los productos. Probá de nuevo en un rato.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    // DESMONTAJE
    return () => {
      active = false
    }
  }, [])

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

      {categories.length > 0 && (
        <section className="home-section">
          <h2>Elegí por ambiente</h2>
          <ul className="category-grid">
            {categories.map((category) => ( //map esta mostrando las categorias y cada categoria es un link que lleva a catalogo con el filtro de categoria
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
            {featured.map((product) => ( //map esta mostrando los productos con product card
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}

export default Home