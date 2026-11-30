import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchProductById } from '../redux/productSlice'
import { addItem } from '../redux/cartSlice'
import Price from '../components/Price'
import FavoriteButton from '../components/FavoriteButton'
import ProductPhoto from '../components/ProductPhoto'
import QuantityPicker from '../components/QuantityPicker'

function ProductDetail() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()

    const { product, productId, loading, error } = useSelector((state) => state.product)
  const { user } = useSelector((state) => state.user)

  // Estado LOCAL: cosas de esta pantalla que no vienen del back.
  const [photoIndex, setPhotoIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState(null)

  // MONTAJE / ACTUALIZACION: un pedido por producto.
  // La dependencia es el id de la URL: solo se vuelve a pedir si cambia.
  // Al cambiar de producto se vuelve a la primera foto y a la cantidad 1.
  // Si el producto guardado ya es este, no se vuelve a pedir.
    useEffect(() => {
    if (productId !== id) dispatch(fetchProductById(id))
  }, [dispatch, id, productId])

  // Al cambiar de producto se vuelve a la primera foto y a la cantidad 1.
  useEffect(() => {
    setPhotoIndex(0)
    setQuantity(1)
    setNotice(null)
  }, [id])

  const handleAdd = () => {
    if (!user) {
      navigate('/login', { state: { from: `/productos/${id}` } })
      return
    }

    setAdding(true)
    setNotice(null)

    // unwrap() deja usar el resultado del dispatch como una promesa
    // normal, solo para mostrar el aviso. El carrito ya quedo guardado en
    // el estado global por el reducer: no se vuelve a pedir.
    dispatch(addItem({ productId: product.id, quantity }))
      .unwrap()
      .then(() => setNotice({ ok: true, text: 'Listo, lo agregaste al carrito.' }))
      .catch((err) => setNotice({ ok: false, text: err.message }))
      .finally(() => setAdding(false))
  }

  if (loading) return <p className="loading">Cargando producto…</p>

  // Si el producto no existe o lo dieron de baja, el back responde 404 y
  // la accion queda rechazada.
  if (error || !product) {
    return (
      <section className="empty-state">
        <h1>No encontramos este producto</h1>
        <p>Puede que lo hayan dado de baja.</p>
        <Link to="/catalogo" className="btn">
          Volver al catálogo
        </Link>
      </section>
    )
  }

  const photos = product.imageUrls ?? []
  const canBuy = !user || user.role === 'USER'

  return (
    <>
      <Link to="/catalogo" className="back-link">
        ← Volver al catálogo
      </Link>

      <div className="detail">
        <div>
          <div className="gallery-main">
            <ProductPhoto product={product} src={photos[photoIndex]} />
          </div>

          {photos.length > 1 && (
            <div className="gallery-thumbs">
              {photos.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  aria-label={`Ver foto ${index + 1}`}
                  aria-pressed={index === photoIndex}
                  onClick={() => setPhotoIndex(index)}
                >
                  <ProductPhoto product={product} src={url} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          {product.category && <p className="product-meta">{product.category.description}</p>}

          <div className="detail-title">
            <h1>{product.description}</h1>
            <FavoriteButton product={product} />
          </div>

          <Price product={product} big />
          {product.discount > 0 && <p className="muted">Tiene {product.discount}% de descuento.</p>}

          {/* details es la descripcion larga; description, mas arriba, es
              el nombre. Es opcional: si el producto no la tiene, no se
              dibuja nada en lugar de un hueco vacio. */}
          {product.details && <p className="detail-text">{product.details}</p>}

          {/* El inventario no se muestra. Lo unico que ve quien compra
              es si puede comprar o no. */}
          {!product.available && <p className="stock-note out">Sin stock por ahora.</p>}

          {notice && (
            <div className={notice.ok ? 'alert alert-ok' : 'alert'}>
              {notice.text} {notice.ok && <Link to="/carrito">Ir al carrito</Link>}
            </div>
          )}

          {canBuy && product.available && (
            <div className="buy-row">
              <QuantityPicker
                value={quantity}
                max={product.stock}
                onChange={setQuantity}
                disabled={adding}
              />
              <button type="button" className="btn" onClick={handleAdd} disabled={adding}>
                {adding ? 'Agregando…' : 'Agregar al carrito'}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default ProductDetail
