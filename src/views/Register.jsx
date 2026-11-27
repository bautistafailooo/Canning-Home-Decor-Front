import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearUserError, register } from '../redux/userSlice'

// Los nombres coinciden con RegisterRequest del back.
const EMPTY_FORM = {
  firstname: '',
  lastname: '',
  username: '',
  email: '',
  password: '',
}

function Register() {
  const dispatch = useDispatch()
  const { user, loading, error } = useSelector((state) => state.user)

  // Estado local: el formulario.
  const [form, setForm] = useState(EMPTY_FORM)
  // La validacion de la contraseña es nuestra, no viene del back, asi que
  // tambien es local.
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    dispatch(clearUserError())
  }, [dispatch])

  if (user) return <Navigate to="/" replace />

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (form.password.length < 6) {
      setAviso('La contraseña tiene que tener al menos 6 caracteres.')
      return
    }

    setAviso('')
    // Si sale bien, el usuario queda en el estado global y el <Navigate>
    // de arriba lleva a la tienda.
    dispatch(register(form))
  }

  return (
    <section className="auth">
      <h1>Crear cuenta</h1>

      {(aviso || error) && <div className="alert">{aviso || error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field-row">
          <div className="field">
            <label htmlFor="firstname">Nombre</label>
            <input
              id="firstname"
              name="firstname"
              autoComplete="given-name"
              required
              value={form.firstname}
              onChange={handleChange}
            />
          </div>
          <div className="field">
            <label htmlFor="lastname">Apellido</label>
            <input
              id="lastname"
              name="lastname"
              autoComplete="family-name"
              required
              value={form.lastname}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="username">Nombre de usuario</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            required
            value={form.username}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={form.password}
            onChange={handleChange}
          />
          <small>Mínimo 6 caracteres.</small>
        </div>

        <button type="submit" className="btn btn-block" disabled={loading}>
          {loading ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="muted">
        ¿Ya tenés cuenta? <Link to="/login">Ingresá</Link>
      </p>
    </section>
  )
}

export default Register
