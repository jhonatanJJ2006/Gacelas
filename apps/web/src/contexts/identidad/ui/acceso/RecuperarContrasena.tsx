import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MensajeError } from '../../../../shared/ui/ui'
import { useIdentidad } from '../../application/estado'
import { BOTON_CLAVE, ENTRADA_CLAVE, Emblema, PantallaClave, TITULO_CLAVE } from './PiezasClave'

export function RecuperarContrasena() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const recuperar = useIdentidad((s) => s.recuperarContrasena)
  const [espera, setEspera] = useState(0)
  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera(espera - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])
  const reenviar = async () => {
    const r = await recuperar(email)
    if (r.ok) setEspera(45)
    else setError(r.error)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    const r = await recuperar(email)
    setEnviando(false)
    if (r.ok) {
      setSubmitted(true)
      setEspera(45)
    } else setError(r.error)
  }

  const volver = () => navigate('/inicio-sesion')

  if (submitted) {
    return (
      <PantallaClave onAtras={volver}>
        <Emblema icono="mark_email_read" tono="menta" />
        <h1 className={TITULO_CLAVE}>Revisa tu correo</h1>
        <p className="mt-4 text-[15px] text-c2-muted">Te enviamos el enlace a</p>
        <p className="font-semibold break-all">{email.trim()}</p>
        <p className="mt-3 text-[14px] text-c2-muted">
          Ábrelo desde este teléfono. Si no llega en un minuto, mira en spam.
        </p>
        <div className="mt-8 w-full space-y-3">
          <a href="mailto:" className={BOTON_CLAVE}>
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              mail
            </span>
            Abrir mi correo
          </a>
          <button
            type="button"
            onClick={() => void reenviar()}
            disabled={espera > 0}
            className="w-full h-12 rounded-2xl border border-white/20 bg-white/[0.04] font-semibold text-[14px] disabled:text-c2-muted"
          >
            {espera > 0 ? `Reenviar en 0:${String(espera).padStart(2, '0')}` : 'Reenviar el enlace'}
          </button>
          <MensajeError mensaje={error} />
          <button
            type="button"
            onClick={() => {
              setSubmitted(false)
              setError(null)
            }}
            className="w-full py-2 text-[14px] font-semibold text-c2-violeta"
          >
            Usar otro correo
          </button>
        </div>
      </PantallaClave>
    )
  }

  return (
    <PantallaClave onAtras={volver}>
      <Emblema icono="lock_reset" />
      <h1 className={TITULO_CLAVE}>¿Olvidaste tu contraseña?</h1>
      <p className="mt-4 text-[15px] text-c2-muted">
        Escribe el correo de tu cuenta y te mandamos un enlace para crear una nueva.
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-8 w-full space-y-5 text-left">
        <div>
          <label htmlFor="email" className="block text-[12px] font-semibold text-c2-muted mb-2">
            Correo electrónico
          </label>
          <input
            type="email"
            id="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setError(null)
            }}
            className={ENTRADA_CLAVE}
            placeholder="tu@email.com"
            required
          />
        </div>
        <MensajeError mensaje={error} />
        <button type="submit" disabled={enviando} className={BOTON_CLAVE}>
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            mail
          </span>
          {enviando ? 'Enviando…' : 'Enviar enlace'}
        </button>
        <button
          type="button"
          onClick={volver}
          className="w-full py-2 text-center text-[14px] font-semibold text-c2-violeta"
        >
          Volver a iniciar sesión
        </button>
      </form>
    </PantallaClave>
  )
}
