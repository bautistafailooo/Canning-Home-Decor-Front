import { useState } from 'react'
import { formatPrice } from '../api/config'

// Paso de pago, SIMULADO.
//
// Nada de lo que se escribe aca viaja al backend: la entidad Order no
// tiene medio de pago ni datos de tarjeta, y el endpoint de checkout no
// recibe ningun cuerpo. Es una pantalla intermedia para que la compra se
// parezca a la de una tienda de verdad.
//
// Por eso todo esto es estado LOCAL y no estado global de redux: el
// estado global guarda lo que viene del back, y esto no viene ni va.
//
// Tampoco se guarda en ningun lado: al confirmar solo se le avisa al
// padre con que medio se pago, para mostrarlo en el comprobante.
const MEDIOS = [
  {
    id: 'credito',
    label: 'Tarjeta de crédito',
    detalle: 'Hasta 3 cuotas sin interés',
    pideTarjeta: true,
  },
  {
    id: 'debito',
    label: 'Tarjeta de débito',
    detalle: 'Se acredita al instante',
    pideTarjeta: true,
  },
  {
    id: 'transferencia',
    label: 'Transferencia bancaria',
    detalle: 'Te enviamos el CBU por mail',
    pideTarjeta: false,
  },
  {
    id: 'efectivo',
    label: 'Efectivo al recibir',
    detalle: 'Solo en Canning y alrededores',
    pideTarjeta: false,
  },
]

const TARJETA_VACIA = { numero: '', titular: '', vencimiento: '', codigo: '' }

// Deja solo numeros y los agrupa de a cuatro: 4509 9535 6623 3704
const formatearNumero = (valor) =>
  valor
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')

// Mete la barra sola: 09/29
const formatearVencimiento = (valor) => {
  const digitos = valor.replace(/\D/g, '').slice(0, 4)
  if (digitos.length <= 2) return digitos
  return `${digitos.slice(0, 2)}/${digitos.slice(2)}`
}

function PaymentStep({ total, procesando, onConfirm, onBack }) {
  const [medio, setMedio] = useState('credito')
  const [tarjeta, setTarjeta] = useState(TARJETA_VACIA)
  const [aviso, setAviso] = useState('')

  // Valor derivado: se calcula en cada render.
  const elegido = MEDIOS.find((m) => m.id === medio)

  const handleTarjeta = (e) => {
    const { name, value } = e.target
    const limpio =
      name === 'numero'
        ? formatearNumero(value)
        : name === 'vencimiento'
          ? formatearVencimiento(value)
          : name === 'codigo'
            ? value.replace(/\D/g, '').slice(0, 4)
            : value

    setTarjeta({ ...tarjeta, [name]: limpio })
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    // Validacion minima, solo para que el paso se sienta real. No se
    // valida si la tarjeta existe: no hay con que, y no corresponde.
    if (elegido.pideTarjeta) {
      const numeroCompleto = tarjeta.numero.replace(/\s/g, '').length === 16
      if (!numeroCompleto) {
        setAviso('El número de la tarjeta tiene que tener 16 dígitos.')
        return
      }
      if (!tarjeta.titular.trim()) {
        setAviso('Falta el nombre que figura en la tarjeta.')
        return
      }
      if (tarjeta.vencimiento.length !== 5) {
        setAviso('El vencimiento va como MM/AA.')
        return
      }
      if (tarjeta.codigo.length < 3) {
        setAviso('Falta el código de seguridad.')
        return
      }
    }

    setAviso('')
    onConfirm(elegido.label)
  }

  return (
    <form className="payment" onSubmit={handleSubmit}>
      <div className="payment-head">
        <h2>¿Cómo querés pagar?</h2>
        <p className="payment-sim">
          Este paso es una simulación: no se procesa ningún pago real y los datos de la tarjeta no
          se guardan ni se envían a ninguna parte.
        </p>
      </div>

      {aviso && <div className="alert">{aviso}</div>}

      <ul className="payment-methods">
        {MEDIOS.map((m) => (
          <li key={m.id}>
            <label className={m.id === medio ? 'payment-method selected' : 'payment-method'}>
              <input
                type="radio"
                name="medio"
                value={m.id}
                checked={m.id === medio}
                onChange={() => {
                  setMedio(m.id)
                  setAviso('')
                }}
                disabled={procesando}
              />
              <span className="payment-method-text">
                <strong>{m.label}</strong>
                <small>{m.detalle}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>

      {/* Los campos de la tarjeta aparecen solo si el medio elegido los
          necesita. Es un valor derivado del medio, no un estado aparte. */}
      {elegido.pideTarjeta && (
        <fieldset className="payment-card">
          <legend>Datos de la tarjeta</legend>

          <div className="field">
            <label htmlFor="numero">Número</label>
            <input
              id="numero"
              name="numero"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0000 0000 0000 0000"
              value={tarjeta.numero}
              onChange={handleTarjeta}
              disabled={procesando}
            />
          </div>

          <div className="field">
            <label htmlFor="titular">Nombre como figura en la tarjeta</label>
            <input
              id="titular"
              name="titular"
              autoComplete="off"
              value={tarjeta.titular}
              onChange={handleTarjeta}
              disabled={procesando}
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="vencimiento">Vencimiento</label>
              <input
                id="vencimiento"
                name="vencimiento"
                inputMode="numeric"
                autoComplete="off"
                placeholder="MM/AA"
                value={tarjeta.vencimiento}
                onChange={handleTarjeta}
                disabled={procesando}
              />
            </div>
            <div className="field">
              <label htmlFor="codigo">Código de seguridad</label>
              <input
                id="codigo"
                name="codigo"
                inputMode="numeric"
                autoComplete="off"
                placeholder="123"
                value={tarjeta.codigo}
                onChange={handleTarjeta}
                disabled={procesando}
              />
            </div>
          </div>
        </fieldset>
      )}

      <div className="payment-total">
        <span>Total a pagar</span>
        <strong>{formatPrice(total)}</strong>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={procesando}>
          {procesando ? 'Procesando…' : 'Pagar y confirmar'}
        </button>
        <button type="button" className="btn btn-outline" onClick={onBack} disabled={procesando}>
          Volver al carrito
        </button>
      </div>
    </form>
  )
}

export default PaymentStep
