import { useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { uploadPhoto } from '../redux/productSlice'

// 10 MB: es el limite que tiene puesto el back en application.properties
// (spring.servlet.multipart.max-file-size). Se chequea tambien aca para no
// mandar al pedo un archivo que va a rebotar.
const MAX_BYTES = 10 * 1024 * 1024

// Subida de fotos de producto.
//
// La llamada al back vive en la accion uploadPhoto, dentro del slice de
// productos, como todas las demas. Lo que vuelve es la direccion de la
// foto, que no es un estado global: va al formulario que esta abierto, que
// si es estado local. Por eso se usa unwrap(), para quedarse con esa URL.
//
// El valor que maneja es un array de URLs: la primera es la portada.
const PhotoUploader = ({ urls, onChange, disabled }) => {
  const dispatch = useDispatch()
  const { uploading } = useSelector((state) => state.product)
  const inputRef = useRef(null)
  const [error, setError] = useState('')

  const handleFiles = (event) => {
    const files = Array.from(event.target.files)
    if (files.length === 0) return

    const tooBig = files.find((file) => file.size > MAX_BYTES)
    if (tooBig) {
      setError(`${tooBig.name} pesa más de 10 MB. Achicala antes de subirla.`)
      event.target.value = ''
      return
    }

    setError('')

    // Promise.all las sube en paralelo y respeta el orden en que se
    // eligieron, aunque una termine antes que otra.
    Promise.all(files.map((file) => dispatch(uploadPhoto(file)).unwrap()))
      .then((nuevas) => onChange([...urls, ...nuevas]))
      .catch((err) => setError(err.message))
      .finally(() => {
        // Se limpia el input para poder volver a elegir el mismo archivo.
        event.target.value = ''
      })
  }

  const remove = (url) => onChange(urls.filter((u) => u !== url))

  // La portada es simplemente la primera del array.
  const makeCover = (url) => onChange([url, ...urls.filter((u) => u !== url)])

  return (
    <div className="uploader">
      <div className="uploader-actions">
        <input
          ref={inputRef}
          id="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="sr-only"
          onChange={handleFiles}
          disabled={disabled || uploading}
        />
        <button
          type="button"
          className="btn btn-outline btn-small"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || uploading}
        >
          {uploading ? 'Subiendo…' : 'Elegir fotos'}
        </button>
        <small>JPG, PNG, WEBP o GIF, hasta 10 MB cada una.</small>
      </div>

      {error && <div className="alert">{error}</div>}

      {urls.length === 0 ? (
        <p className="muted">Todavía no hay fotos. La primera que subas va a ser la portada.</p>
      ) : (
        <ul className="uploader-list">
          {urls.map((url, index) => (
            <li key={url} className="uploader-item">
              <div className="uploader-frame">
                <img src={url} alt="" />
                {index === 0 && <span className="uploader-cover">Portada</span>}
              </div>
              <div className="uploader-item-actions">
                {index !== 0 && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => makeCover(url)}
                    disabled={disabled || uploading}
                  >
                    Hacer portada
                  </button>
                )}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => remove(url)}
                  disabled={disabled || uploading}
                >
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PhotoUploader
