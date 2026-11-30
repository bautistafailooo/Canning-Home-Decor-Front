import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { deleteUser, fetchUsers, updateUser } from '../../redux/userSlice'
import { notify } from '../../redux/uiSlice'
import ConfirmButton from '../../components/ConfirmButton'

function AdminUsers() {
  const dispatch = useDispatch()

  // Los usuarios y el usuario logueado viven en el MISMO slice: los dos
  // son informacion de usuarios. Que uno lo vea solo el admin lo decide
  // el back con JWT, no el front.
  const { users, user: me, loading, error } = useSelector((state) => state.user)

  // Estado local: que fila esta ocupada. Los avisos de "listo" van al
  // slice de interfaz con notify().
  const [busyId, setBusyId] = useState(null)

  // MONTAJE: unica vez que se pide la lista. El back solo la devuelve si
  // el token es de un administrador, y ese token lo saca la accion del
  // estado global.
  useEffect(() => {
    if (users.length === 0) dispatch(fetchUsers())
  }, [dispatch, users.length])

  // PUT: el back pide los cuatro campos de UserRequest, no solo el que
  // cambia. Devuelve el usuario actualizado y el reducer lo reemplaza.
  const handleRole = (target) => {
    const role = target.role === 'ADMIN' ? 'USER' : 'ADMIN'
    setBusyId(target.id)

    dispatch(
      updateUser({
        id: target.id,
        username: target.username,
        name: target.name,
        surname: target.surname,
        role,
      }),
    )
      .unwrap()
      .then((updated) =>
        dispatch(
          notify(
            `${updated.name} ${updated.surname} ahora es ${updated.role === 'ADMIN' ? 'administrador' : 'comprador'}.`,
          ),
        ),
      )
      .catch((err) => dispatch(notify(err.message, 'error')))
      .finally(() => setBusyId(null))
  }

  // DELETE: el borrado es real, asi que el reducer lo saca del array.
  const handleDelete = (target) => {
    setBusyId(target.id)

    dispatch(deleteUser(target.id))
      .unwrap()
      .then(() => dispatch(notify(`Borraste la cuenta de ${target.name} ${target.surname}.`)))
      .catch((err) => dispatch(notify(err.message, 'error')))
      .finally(() => setBusyId(null))
  }

  if (loading && users.length === 0) return <p className="loading">Cargando usuarios…</p>

  return (
    <>
      {error && <div className="alert">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Usuario</th>
              <th>Email</th>
              <th>Rol</th>
              <th>
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isMe = u.id === me.id
              return (
                <tr key={u.id}>
                  <td>
                    {u.name} {u.surname}
                    {isMe && <div className="product-meta">Tu cuenta</div>}
                  </td>
                  <td>{u.username}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={u.role === 'ADMIN' ? 'role-pill admin' : 'role-pill'}>
                      {u.role === 'ADMIN' ? 'Administrador' : 'Comprador'}
                    </span>
                  </td>
                  <td>
                    {/* Un admin no puede quitarse permisos ni borrarse a si mismo. */}
                    {!isMe && (
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-small"
                          onClick={() => handleRole(u)}
                          disabled={busyId === u.id}
                        >
                          {u.role === 'ADMIN' ? 'Hacer comprador' : 'Hacer administrador'}
                        </button>
                        <ConfirmButton
                          label="Borrar"
                          question="¿Borrar la cuenta?"
                          className="btn btn-danger btn-small"
                          onConfirm={() => handleDelete(u)}
                          disabled={busyId === u.id}
                        />
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default AdminUsers
