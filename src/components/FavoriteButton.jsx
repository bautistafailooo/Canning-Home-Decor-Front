import { useDispatch, useSelector } from 'react-redux'
import { toggleFavorite } from '../redux/favoriteSlice'

// El corazon. Se usa en la tarjeta del catalogo y en el detalle.
//
// Se conecta SOLO al estado global: no recibe ni la lista de favoritos ni
// una funcion desde arriba, nada mas que el producto. Por eso se puede
// meter en cualquier lado sin tocar a los componentes de alrededor
// (ProductCard sigue sin saber que existen los favoritos).
//
// Esto es lo que evita redux: sin el, la lista de favoritos tendria que
// viajar como prop desde la vista hasta cada tarjeta, y la funcion de
// marcar tambien.
function FavoriteButton({ product, className = '' }) {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.user)
  const { favorites } = useSelector((state) => state.favorite)

  // Valores derivados: se calculan en cada render, no son estados aparte.
  const isBuyer = user?.role === 'USER'
  const marcado = favorites.some((f) => f.id === product.id)

  // Guardar favoritos es solo para compradores con la sesion iniciada.
  // Sin sesion no hay a quien asignarselos, y el administrador no compra.
  // El componente directamente no se dibuja: asi no aparece un boton que
  // al tocarlo no hace nada.
  if (!isBuyer) return null

  return (
    <button
      type="button"
      className={marcado ? `fav-btn is-fav ${className}` : `fav-btn ${className}`}
      // aria-pressed le dice a un lector de pantalla si esta marcado.
      aria-pressed={marcado}
      aria-label={
        marcado
          ? `Quitar ${product.description} de favoritos`
          : `Guardar ${product.description} en favoritos`
      }
      title={marcado ? 'Quitar de favoritos' : 'Guardar en favoritos'}
      onClick={(e) => {
        // La tarjeta entera es un link al producto: sin esto, tocar el
        // corazon tambien abriria el detalle.
        e.preventDefault()
        e.stopPropagation()
        dispatch(toggleFavorite(product))
      }}
    >
      {/* El mismo corazon siempre: relleno o solo contorno segun el
          estado. Dos iconos distintos saltarian al cambiar. */}
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20.5 3.8 12.3a5 5 0 0 1 7.1-7.1l1.1 1.1 1.1-1.1a5 5 0 0 1 7.1 7.1Z" />
      </svg>
    </button>
  )
}

export default FavoriteButton
