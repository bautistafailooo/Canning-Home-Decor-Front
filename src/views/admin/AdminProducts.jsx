import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { formatPrice } from '../../api/config'
import {
  createProduct,
  deactivateProduct,
  fetchAdminProducts,
  reactivateProduct,
  updateProduct,
  updateStock,
} from '../../redux/productSlice'
import { fetchCategories } from '../../redux/categorySlice'
import { notify } from '../../redux/uiSlice'
import ProductForm from '../../components/ProductForm'
import ProductPhoto from '../../components/ProductPhoto'
import StockCell from '../../components/StockCell'
import ConfirmButton from '../../components/ConfirmButton'

function AdminProducts() {
  const dispatch = useDispatch()

  const { products, loadedQuery, loading, error } = useSelector((state) => state.product)
  const { categories } = useSelector((state) => state.category)
  const { user } = useSelector((state) => state.user)

  // Estado LOCAL: que formulario esta abierto.
  // null = cerrado, 'new' = alta, o el producto que se edita.
  //
  // Los avisos de "listo" ya no son estado local: se despachan al slice
  // de interfaz con notify() y los dibuja el componente Notifications.
  const [editing, setEditing] = useState(null)

  // MONTAJE: productos y categorias se piden UNA vez.
  //
  // Despues, toda alta, edicion o baja actualiza el estado global con lo
  // que devuelve el back: no se vuelve a pedir la lista nunca.
  // Un efecto por cosa que se pide, cada uno con SU dependencia. Si
  // compartieran el array, al llegar las categorias cambiaria
  // categories.length y la lista de productos se pediria dos veces.

  // La lista del panel, al montarse.
  useEffect(() => {
    if (loadedQuery !== 'admin') dispatch(fetchAdminProducts())
  }, [dispatch, loadedQuery])

  // Las categorias, solo si todavia no estan en el estado global: ya las
  // trajo la primera pantalla que las necesito, y si el admin crea una,
  // el reducer la agrego ahi mismo.
  useEffect(() => {
    if (categories.length === 0) dispatch(fetchCategories())
  }, [dispatch, categories.length])

  // POST (alta) o PUT (edicion). El back devuelve el producto guardado y
  // el reducer lo agrega o lo reemplaza en el estado global.
  const handleSave = (data) => {
    const isNew = editing === 'new'
    const body = { ...data, sellerId: user.id }

    const accion = isNew ? createProduct(body) : updateProduct({ id: editing.id, ...body })

    dispatch(accion)
      .unwrap()
      .then((saved) => {
        dispatch(
          notify(
            isNew
              ? `Publicaste ${saved.description}.`
              : `Guardaste los cambios de ${saved.description}.`,
          ),
        )
        setEditing(null)
      })
      // El error de una mutacion NO se guarda en el estado global: lo
      // muestra el componente que la despacho, como aviso. Si viviera en
      // el slice, lo veria cualquier otra pantalla suscrita.
      .catch((err) => dispatch(notify(err.message, 'error')))
  }

  // PATCH del stock. Devuelve la promesa para que StockCell sepa cuando
  // termino de guardar.
  const handleStock = (product, stock) =>
    dispatch(updateStock({ id: product.id, stock }))
      .unwrap()
      .then((updated) =>
        dispatch(notify(`El stock de ${updated.description} quedó en ${updated.stock}.`)),
      )
      .catch((err) => dispatch(notify(err.message, 'error')))

  // DELETE: es una baja logica. El producto no se saca de la lista, se
  // marca inactivo, igual que en la base de datos.
  const handleDelete = (product) => {
    dispatch(deactivateProduct(product.id))
      .unwrap()
      .then(() => dispatch(notify(`${product.description} salió del catálogo.`)))
      .catch((err) => dispatch(notify(err.message, 'error')))
  }

  // PATCH: vuelve a publicarlo.
  const handleReactivate = (product) => {
    dispatch(reactivateProduct(product.id))
      .unwrap()
      .then((updated) => dispatch(notify(`${updated.description} volvió al catálogo.`)))
      .catch((err) => dispatch(notify(err.message, 'error')))
  }

  // Mientras se edita, la tabla se esconde: el formulario queda solo en
  // pantalla y no hace falta mover la pagina.
  const startEdit = (product) => setEditing(product)

  // Valor derivado: no necesita estado propio.
  const activos = products.filter((product) => product.active)

  if (loading && products.length === 0) return <p className="loading">Cargando productos…</p>

  return (
    <>
      {error && <div className="alert">{error}</div>}

      {editing ? (
        // La key hace que el formulario se arme de cero al cambiar de
        // producto, sin un useEffect que copie la prop al estado.
        <ProductForm
          key={editing === 'new' ? 'new' : editing.id}
          product={editing === 'new' ? null : editing}
          categories={categories}
          saving={loading}
          onSubmit={handleSave}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <div className="admin-header">
          <p className="muted">
            {activos.length} {activos.length === 1 ? 'producto publicado' : 'productos publicados'}
            {products.length > activos.length && `, ${products.length - activos.length} fuera del catálogo`}
          </p>
          <button type="button" className="btn" onClick={() => setEditing('new')}>
            Nuevo producto
          </button>
        </div>
      )}

      {editing ? null : products.length === 0 ? (
        <div className="empty-state">
          <h2>Todavía no hay productos</h2>
          <p>Publicá el primero con el botón Nuevo producto.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>
                  <span className="sr-only">Foto</span>
                </th>
                <th>Producto</th>
                <th>Categoría</th>
                <th className="num">Precio final</th>
                <th>Stock</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className={product.active ? undefined : 'row-inactive'}>
                  <td>
                    <ProductPhoto product={product} className="thumb" />
                  </td>
                  <td>
                    {product.description}
                    {!product.active && <div className="product-meta">Fuera del catálogo</div>}
                    {product.active && product.discount > 0 && (
                      <div className="product-meta">{product.discount}% de descuento</div>
                    )}
                  </td>
                  <td>{product.category?.description ?? <span className="muted">Sin categoría</span>}</td>
                  <td className="num">{formatPrice(product.finalPrice)}</td>
                  <td>
                    {/* La key incluye el stock: si cambia, la celda se reinicia sola. */}
                    <StockCell
                      key={`${product.id}-${product.stock}`}
                      product={product}
                      onSave={handleStock}
                    />
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        onClick={() => startEdit(product)}
                      >
                        Editar
                      </button>
                      {product.active ? (
                        <ConfirmButton
                          label="Dar de baja"
                          question="¿Sacarlo del catálogo?"
                          className="btn btn-danger btn-small btn-toggle"
                          onConfirm={() => handleDelete(product)}
                        />
                      ) : (
                        <button
                          type="button"
                          className="btn btn-small btn-toggle"
                          onClick={() => handleReactivate(product)}
                        >
                          Volver a publicar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default AdminProducts
