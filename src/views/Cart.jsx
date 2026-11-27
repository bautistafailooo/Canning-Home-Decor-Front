import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { formatPrice } from '../api/config'
import { checkout, clearCart, removeItem, updateItem } from '../redux/cartSlice'
import CartLine from '../components/CartLine'
import ConfirmButton from '../components/ConfirmButton'
import PaymentStep from '../components/PaymentStep'

// Esta vista NO tiene useEffect: el carrito ya lo trajo App una sola vez,
// cuando cambio quien estaba logueado. Cada accion de aca guarda en el
// estado global el carrito que devuelve el back, asi que nunca se vuelve
// a pedir con un GET.
//
// La compra tiene tres pasos, y cual se esta viendo es estado LOCAL:
//   'carrito'  -> la lista de productos
//   'pago'     -> el medio de pago (simulado)
//   y cuando hay orden confirmada, el comprobante.
function Cart() {
  const dispatch = useDispatch()
  const { cart, loading, error } = useSelector((state) => state.cart)

  // Estado local: el paso, que fila esta ocupada, la orden confirmada y
  // con que se pago. Nada de esto es informacion del back (el medio de
  // pago es simulado y no viaja a ninguna parte).
  const [step, setStep] = useState('carrito')
  const [busyItemId, setBusyItemId] = useState(null)
  const [order, setOrder] = useState(null)
  const [paidWith, setPaidWith] = useState('')

  // Valor derivado: cuantas unidades hay en total.
  const units = cart.items.reduce((sum, item) => sum + item.quantity, 0)

  // Marca la fila ocupada mientras viaja el pedido. unwrap() se usa solo
  // para saber cuando termino: el carrito ya lo guardo el reducer.
  const runOnItem = (itemId, accion) => {
    setBusyItemId(itemId)
    dispatch(accion)
      .unwrap()
      .catch(() => {})
      .finally(() => setBusyItemId(null))
  }

  const handleQuantity = (item, quantity) =>
    runOnItem(item.id, updateItem({ itemId: item.id, quantity }))

  const handleRemove = (item) => runOnItem(item.id, removeItem(item.id))

  const handleClear = () => dispatch(clearCart())

  // Recien aca se llama al back. El medio de pago llega como texto desde
  // PaymentStep y se guarda solo para mostrarlo en el comprobante.
  const handleCheckout = (medio) => {
    dispatch(checkout())
      .unwrap()
      .then((orden) => {
        setOrder(orden)
        setPaidWith(medio)
      })
      // Si falla (por ejemplo, se quedo sin stock mientras compraba), el
      // error ya quedo en el estado global y se vuelve al carrito para
      // que pueda verlo y corregir las cantidades.
      .catch(() => setStep('carrito'))
  }

  // ---- paso 3: comprobante ----
  if (order) {
    return (
      <section className="receipt">
        <h1>¡Gracias por tu compra!</h1>
        <p className="muted">
          Pedido número {order.id}. Ya descontamos el stock de cada producto.
          {paidWith && ` Pagaste con ${paidWith.toLowerCase()}.`}
        </p>
        <ul>
          {order.items.map((item) => (
            <li key={item.id}>
              <span>
                {item.quantity} × {item.product.description}
              </span>
              <strong>{formatPrice(item.subtotal)}</strong>
            </li>
          ))}
        </ul>
        <div className="summary-row summary-total">
          <span>Total</span>
          <span>{formatPrice(order.total)}</span>
        </div>
        <div className="form-actions">
          <Link to="/mis-compras" className="btn">
            Ver mis compras
          </Link>
          <Link to="/catalogo" className="btn btn-outline">
            Seguir comprando
          </Link>
        </div>
      </section>
    )
  }

  if (loading && cart.items.length === 0) return <p className="loading">Cargando tu carrito…</p>

  if (cart.items.length === 0) {
    return (
      <section className="empty-state">
        <h1>Tu carrito está vacío</h1>
        <p>Cuando agregues productos desde la tienda, van a aparecer acá.</p>
        <Link to="/catalogo" className="btn">
          Ir al catálogo
        </Link>
      </section>
    )
  }

  // ---- paso 2: pago ----
  if (step === 'pago') {
    return (
      <>
        <h1>Pagar</h1>
        {error && <div className="alert">{error}</div>}
        <PaymentStep
          total={cart.total}
          procesando={loading}
          onConfirm={handleCheckout}
          onBack={() => setStep('carrito')}
        />
      </>
    )
  }

  // ---- paso 1: el carrito ----
  return (
    <>
      <h1>Tu carrito</h1>

      {error && <div className="alert">{error}</div>}

      <div className="cart">
        <div>
          <ul className="cart-lines">
            {cart.items.map((item) => (
              <CartLine
                key={item.id}
                item={item}
                busy={busyItemId === item.id || loading}
                onQuantity={handleQuantity}
                onRemove={handleRemove}
              />
            ))}
          </ul>
          <ConfirmButton
            label="Vaciar el carrito"
            question="¿Vaciar el carrito?"
            confirmLabel="Sí, vaciar"
            className="link-button clear-cart"
            onConfirm={handleClear}
            disabled={loading}
          />
        </div>

        <aside className="summary">
          <h2>Resumen</h2>
          <div className="summary-row">
            <span className="muted">
              {units} {units === 1 ? 'unidad' : 'unidades'}
            </span>
            <span>{formatPrice(cart.total)}</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>{formatPrice(cart.total)}</span>
          </div>
          <button
            type="button"
            className="btn btn-block"
            onClick={() => setStep('pago')}
            disabled={loading}
          >
            Continuar al pago
          </button>
        </aside>
      </div>
    </>
  )
}

export default Cart
