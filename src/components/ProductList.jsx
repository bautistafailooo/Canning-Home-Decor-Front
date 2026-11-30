import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchProducts } from '../redux/productSlice'
import ProductCard from './ProductCard'

// Este componente despacha la accion que trae el catalogo y le pasa cada
// producto a ProductCard, que es un componente tonto: recibe datos por
// props y los dibuja.
//
// Ya no tiene ningun useState: los productos, el paginado, el "cargando" y
// el error salen todos del estado global de redux.
//
// La dependencia del efecto es [dispatch, query]: se vuelve a pedir SOLO
// cuando cambia la consulta.
//
// query llega armado como texto y no como objeto por un motivo concreto:
// React compara las dependencias por identidad, y un objeto creado en cada
// render del padre nunca es igual al anterior, asi que el efecto correria
// siempre, en un bucle infinito. Dos textos iguales si son iguales.
function ProductList({ query, page, onPageChange, onAdd, addingId, onReset }) {
  const dispatch = useDispatch()

  // El componente se suscribe a la porcion de productos del estado global.
  const { products, loadedQuery, totalPages, totalElements, loading, error } = useSelector(
    (state) => state.product,
  )

  // Solo se pide si lo que esta guardado no es esta misma consulta.
  // Ir al detalle y volver no repite el GET; cambiar un filtro si.
  useEffect(() => {
    if (loadedQuery !== query) dispatch(fetchProducts(query))
  }, [dispatch, query, loadedQuery])

  if (loading) return <p className="loading">Cargando productos…</p>
  if (error) return <div className="alert">{error}</div>

  if (products.length === 0) {
    return (
      <div className="empty-state">
        <h2>No hay productos con estos filtros</h2>
        <p>Probá con otra categoría o ampliá el rango de precio.</p>
        <button type="button" className="btn btn-outline" onClick={onReset}>
          Ver todo el catálogo
        </button>
      </div>
    )
  }

  return (
    <>
      <p className="results-bar">
        {totalElements} {totalElements === 1 ? 'producto' : 'productos'}
      </p>

      <div className="product-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAdd={onAdd}
            adding={addingId === product.id}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="pagination" aria-label="Páginas">
          <button
            type="button"
            className="btn btn-outline btn-small"
            disabled={page === 0}
            onClick={() => onPageChange(page - 1)}
          >
            Anterior
          </button>
          <span className="muted">
            Página {page + 1} de {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-small"
            disabled={page >= totalPages - 1}
            onClick={() => onPageChange(page + 1)}
          >
            Siguiente
          </button>
        </nav>
      )}
    </>
  )
}

export default ProductList
