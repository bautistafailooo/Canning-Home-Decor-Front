import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCategories } from '../redux/categorySlice'
import { addItem } from '../redux/cartSlice'
import Filters from '../components/Filters'
import ProductList from '../components/ProductList'

const PAGE_SIZE = 12

// Catalogo con filtros.
//
// Los filtros NO viven en un useState ni en el estado global: viven en la
// URL. Asi el filtro se puede compartir o guardar en favoritos, y el boton
// Atras del navegador deshace el ultimo filtro, que es lo que la gente
// espera. Tener el mismo dato en dos lugares es justo lo que hay que
// evitar.
function Catalog() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const { user } = useSelector((state) => state.user)
  const { categories } = useSelector((state) => state.category)

  // Estado local: cual producto se esta agregando y el cartel de aviso.
  // Son cosas de esta pantalla, no informacion del back.
  const [addingId, setAddingId] = useState(null)
  const [notice, setNotice] = useState(null)

  // Las categorias de los filtros se piden solo si todavia no estan en
  // el estado global: puede haberlas traido ya la portada.
  useEffect(() => {
    if (categories.length === 0) dispatch(fetchCategories())
  }, [dispatch, categories.length])

  // Lo que hay en la URL, leido en cada render. No es estado.
  const categoryParam = searchParams.get('categoria')
  const filters = {
    categoryId: categoryParam === null ? null : Number(categoryParam),
    search: searchParams.get('buscar') ?? '',
    minPrice: searchParams.get('min') ?? '',
    maxPrice: searchParams.get('max') ?? '',
    page: Number(searchParams.get('pagina') ?? 0),
  }

  // La consulta que viaja al back, ya armada como texto.
  //
  // Se le pasa a ProductList como string y no como objeto a proposito: su
  // useEffect depende de este valor, y un objeto nuevo en cada render haria
  // que el efecto corra siempre, en un bucle sin fin. Dos textos iguales,
  // en cambio, son iguales.
  const params = new URLSearchParams({ page: filters.page, size: PAGE_SIZE })
  if (filters.categoryId !== null) params.set('categoryId', filters.categoryId)
  if (filters.search) params.set('search', filters.search)
  if (filters.minPrice !== '') params.set('minPrice', filters.minPrice)
  if (filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice)
  const query = params.toString()

  // Al cambiar de pagina o de filtro, volver arriba de la lista.
  //
  // Hace falta un efecto propio aca: el scroll general de App mira el
  // pathname, y tocar "Siguiente" o un filtro NO cambia el pathname, solo
  // la consulta (?pagina=2). Sin esto, al pasar de pagina te quedabas
  // abajo de todo mirando el final de la lista nueva.
  //
  // Con "smooth" a proposito, al reves que el de App: aca no se cambia de
  // pantalla, y el movimiento ayuda a entender que la lista se renovo.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [query])

  // Escribe los filtros en la URL. Cambiar cualquiera vuelve a la pagina 1.
  const applyFilters = (changes) => {
    const next = { ...filters, ...changes, page: 0 }
    const url = new URLSearchParams()
    if (next.categoryId !== null) url.set('categoria', next.categoryId)
    if (next.search) url.set('buscar', next.search)
    if (next.minPrice !== '') url.set('min', next.minPrice)
    if (next.maxPrice !== '') url.set('max', next.maxPrice)
    setSearchParams(url)
  }

  const resetFilters = () =>
    applyFilters({ categoryId: null, search: '', minPrice: '', maxPrice: '' })

  const goToPage = (page) => {
    const url = new URLSearchParams(searchParams)
    if (page === 0) url.delete('pagina')
    else url.set('pagina', page)
    setSearchParams(url)
  }

  // Despacha la accion de agregar al carrito.
  //
  // unwrap() convierte el resultado del dispatch en una promesa normal: se
  // resuelve si la accion salio bien y se rechaza si fallo. Se usa solo
  // para mostrar el aviso en el momento; el carrito en si ya quedo
  // guardado en el estado global por el reducer, y no se vuelve a pedir.
  const handleAdd = (product) => {
    if (!user) {
      navigate('/login', { state: { from: '/catalogo' } })
      return
    }

    setAddingId(product.id)
    setNotice(null)

    dispatch(addItem({ productId: product.id, quantity: 1 }))
      .unwrap()
      .then(() => setNotice({ ok: true, text: `Agregaste ${product.description} al carrito.` }))
      .catch((error) => setNotice({ ok: false, text: error.message }))
      .finally(() => setAddingId(null))
  }

  // El admin no compra: a el no se le muestra el boton de agregar.
  const canBuy = !user || user.role === 'USER'

  return (
    <>
      <header className="shop-header">
        <h1>Catálogo</h1>
        <p>
          Elegí por categoría o buscá lo que necesitás. Los precios que ves ya tienen el descuento
          aplicado.
        </p>
      </header>

      <div className="shop">
        {/* Si los filtros de texto cambian desde afuera (Limpiar filtros),
            la key cambia y el panel se arma de cero con los valores nuevos.
            Escribir no cambia la key, asi que no se pierde el foco. */}
        <Filters
          key={`${filters.search}|${filters.minPrice}|${filters.maxPrice}`}
          categories={categories}
          filters={filters}
          onApply={applyFilters}
        />

        <section aria-live="polite">
          {notice && <div className={notice.ok ? 'alert alert-ok' : 'alert'}>{notice.text}</div>}

          <ProductList
            query={query}
            page={filters.page}
            onPageChange={goToPage}
            onAdd={canBuy ? handleAdd : undefined}
            addingId={addingId}
            onReset={resetFilters}
          />
        </section>
      </div>
    </>
  )
}

export default Catalog
