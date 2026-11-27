import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearUserError, login } from '../redux/userSlice'

function Login() {
  const dispatch = useDispatch()
  const location = useLocation()

  // El usuario, el cartel de error y el "ingresando" salen del estado
  // global: ya no hacen falta estados locales para ninguno de los tres.
  const { user, loading, error } = useSelector((state) => state.user)

  // Estado LOCAL: lo que la persona va escribiendo en el formulario. Esto
  // no es informacion del back, asi que no tiene por que ser global.
  const [form, setForm] = useState({ email: '', password: '' })

  // MONTAJE: limpia un error que haya quedado de un intento anterior.
  useEffect(() => {
    dispatch(clearUserError())
  }, [dispatch])

  // Con sesion iniciada no se muestra el formulario: se redirige.
  // Es el UNICO lugar que decide a donde ir despues del login:
  // a la pagina que queria ver antes, o al panel si es administrador.
  if (user) {
    const fallback = user.role === 'ADMIN' ? '/admin' : '/'
    return <Navigate to={location.state?.from ?? fallback} replace />
  }

  // Un solo handleChange para todos los inputs, usando el "name" de cada uno.
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e) => {
    // Sin esto el formulario recarga la pagina, que es su comportamiento
    // por defecto, y se perderia lo que la persona escribio.
    e.preventDefault()

    // Se despacha la accion de redux. Si sale bien, el usuario queda en el
    // estado global, este componente se vuelve a dibujar y el <Navigate>
    // de arriba hace la redireccion. Si sale mal, el reducer guarda el
    // error y se muestra el cartel.
    dispatch(login(form))
  }

  return (
    <section className="auth">
      <h1>Ingresar</h1>

      {error && <div className="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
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
            autoComplete="current-password"
            required
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="btn btn-block" disabled={loading}>
          {loading ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>

      <p className="muted">
        ¿No tenés cuenta? <Link to="/registro">Creá una</Link>
      </p>
    </section>
  )
}

export default Login
