import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '../../redux/categorySlice'
import { notify } from '../../redux/uiSlice'
import ConfirmButton from '../../components/ConfirmButton'

function AdminCategories() {
  const dispatch = useDispatch()
  const { categories, loading, error } = useSelector((state) => state.category)

  // Estado LOCAL: los formularios. Lo que la persona escribe no es
  // informacion del back. Los avisos de "listo" van al slice de
  // interfaz con notify().
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')

  // MONTAJE: unica vez que se piden las categorias en esta pantalla.
  // Solo se piden si todavia no estan en el estado global.
  useEffect(() => {
    if (categories.length === 0) dispatch(fetchCategories())
  }, [dispatch, categories.length])

  // POST: el back devuelve la categoria creada, con su id, y el reducer
  // la agrega al estado global. No se vuelve a pedir la lista.
  const handleCreate = (e) => {
    e.preventDefault()
    const description = newName.trim()
    if (!description) return

    dispatch(createCategory(description))
      .unwrap()
      .then((created) => {
        setNewName('')
        dispatch(notify(`Creaste la categoría ${created.description}.`))
      })
      .catch((err) => dispatch(notify(err.message, 'error')))
  }

  const startEdit = (category) => {
    setEditingId(category.id)
    setEditName(category.description)
  }

  // PUT: el reducer reemplaza solo la categoria editada.
  const handleRename = (e) => {
    e.preventDefault()
    const description = editName.trim()
    if (!description) return

    dispatch(updateCategory({ id: editingId, description }))
      .unwrap()
      .then((updated) => {
        setEditingId(null)
        dispatch(notify(`La categoría ahora se llama ${updated.description}.`))
      })
      .catch((err) => dispatch(notify(err.message, 'error')))
  }

  // DELETE: aca el borrado es real, asi que el reducer la saca del array.
  // El back lo rechaza si la categoria todavia tiene productos.
  const handleDelete = (category) => {
    dispatch(deleteCategory(category.id))
      .unwrap()
      .then(() => dispatch(notify(`Borraste la categoría ${category.description}.`)))
      .catch((err) => dispatch(notify(err.message, 'error')))
  }

  if (loading && categories.length === 0) return <p className="loading">Cargando categorías…</p>

  return (
    <>
      {error && <div className="alert">{error}</div>}

      <form className="panel" onSubmit={handleCreate}>
        <h2>Nueva categoría</h2>
        <div className="inline-form">
          <input
            aria-label="Nombre de la categoría"
            placeholder="Ej: Iluminación"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="btn" disabled={loading || !newName.trim()}>
            Crear categoría
          </button>
        </div>
      </form>

      {categories.length === 0 ? (
        <div className="empty-state">
          <h2>Todavía no hay categorías</h2>
          <p>Creá la primera para poder ordenar los productos.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Categoría</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  {editingId === category.id ? (
                    <td colSpan={2}>
                      <form className="inline-form" onSubmit={handleRename}>
                        <input
                          aria-label="Nuevo nombre"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          autoFocus
                        />
                        <button type="submit" className="btn btn-small" disabled={loading}>
                          Guardar
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-small"
                          onClick={() => setEditingId(null)}
                        >
                          Cancelar
                        </button>
                      </form>
                    </td>
                  ) : (
                    <>
                      <td>{category.description}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            onClick={() => startEdit(category)}
                          >
                            Renombrar
                          </button>
                          <ConfirmButton
                            label="Borrar"
                            question="¿Borrar la categoría?"
                            className="btn btn-danger btn-small"
                            onConfirm={() => handleDelete(category)}
                          />
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default AdminCategories
