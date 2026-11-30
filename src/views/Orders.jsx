import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchOrders } from '../redux/orderSlice'
import OrderCard from '../components/OrderCard'

// Historial de compras. La vista despacha la accion y cada orden se dibuja
// con OrderCard, que es un componente tonto.
function Orders() {
  const dispatch = useDispatch()
  const { orders, loaded, loading, error } = useSelector((state) => state.order)

  // MONTAJE: una sola accion. El back ya las devuelve de la mas nueva a
  // la mas vieja, y la accion saca el token del estado global.
  useEffect(() => {
    if (!loaded) dispatch(fetchOrders())
  }, [dispatch, loaded])

  if (loading) return <p className="loading">Cargando tus compras…</p>
  if (error) return <div className="alert">{error}</div>

  if (orders.length === 0) {
    return (
      <section className="empty-state">
        <h1>Todavía no compraste nada</h1>
        <p>Cuando confirmes una compra desde el carrito, la vas a ver acá.</p>
        <Link to="/catalogo" className="btn">
          Ir al catálogo
        </Link>
      </section>
    )
  }

  return (
    <>
      <h1>Mis compras</h1>
      <div className="orders">
        {orders.map((order, index) => (
          <OrderCard key={order.id} order={order} defaultOpen={index === 0} />
        ))}
      </div>
    </>
  )
}

export default Orders
