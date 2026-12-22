import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MensajeError } from '../../../../shared/ui/ui'
import { useIdentidad } from '../../application/estado'
import { TEXTO_NIVEL, nivelContrasena, reglasContrasena } from '../../domain/contrasena'
import { CampoContrasena } from './CampoContrasena'
import { BOTON_CLAVE, ENTRADA_CLAVE, Emblema, PantallaClave, TITULO_CLAVE } from './PiezasClave'

const COLOR_NIVEL = ['bg-white/10', 'bg-rose-400', 'bg-amber-400', 'bg-c2-menta', 'bg-c2-menta']

/** Pantalla a la que lleva el enlace de recuperacion: pide la contrasena nueva. */
export function NuevaContrasena() {
  const navigate = useNavigate()
  const cambiar = useIdentidad((s) => s.cambiarContrasena)
  const email = useIdentidad((s) => s.sesion?.email ?? '')
  const [password, setPassword] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const reglas = reglasContrasena(password, email)
  const nivel = nivelContrasena(password, email)
  const coinciden = repetida.length > 0 && repetida === password

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (repetida && repetida !== password) return setError('Las contraseñas no coinciden')
    setCargando(true)
    const r = await cambiar(password)
    setCargando(false)
    if (r.ok) navigate('/inicio', { replace: true })
    else setError(r.error)
  }

  return (
    <PantallaClave>
      <Emblema icono="shield_lock" />
      <h1 className={TITULO_CLAVE}>Nueva contraseña</h1>
      <p className="mt-3 text-[15px] text-c2-muted">
        {email ? `Para ${email}` : 'Escribe la contraseña que quieres usar desde ahora.'}
      </p>
      <form onSubmit={enviar} noValidate className="mt-7 w-full space-y-4 text-left">
        <div>
          <label htmlFor="nueva" className="block text-[12px] font-semibold text-c2-muted mb-2">
            Contraseña nueva
          </label>
          <CampoContrasena
            id="nueva"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError(null)
            }}
            className={ENTRADA_CLAVE}
          />
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((k) => (
              <span
                key={k}
                className={`h-1.5 flex-1 rounded-full ${k <= nivel ? COLOR_NIVEL[nivel] : 'bg-white/10'}`}
              />
            ))}
          </div>
          <div className="mt-2 flex items-start justify-between gap-3">
            <ul className="space-y-1.5" aria-label="Requisitos de la contraseña">
              {reglas.map((r) => (
                <li
                  key={r.texto}
                  className={`flex items-center gap-2 text-[13px] ${r.cumple ? 'text-white' : 'text-c2-muted'}`}
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${r.cumple ? 'text-c2-menta' : 'text-white/30'}`}
                    aria-hidden="true"
                  >
                    {r.cumple ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                  {r.texto}
                  <span className="sr-only">{r.cumple ? ', cumple' : ', falta'}</span>
                </li>
              ))}
            </ul>
            {nivel > 0 && (
              <span
                className="text-[12px] font-semibold text-c2-menta"
                data-testid="nivel-contrasena"
              >
                {TEXTO_NIVEL[nivel]}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="repetida" className="block text-[12px] font-semibold text-c2-muted">
              Repítela
            </label>
            {coinciden && (
              <span className="text-[12px] font-semibold text-c2-menta">Coinciden</span>
            )}
          </div>
          <CampoContrasena
            id="repetida"
            autoComplete="new-password"
            value={repetida}
            onChange={(e) => {
              setRepetida(e.target.value)
              setError(null)
            }}
            className={ENTRADA_CLAVE}
          />
        </div>
        <MensajeError mensaje={error} />
        <button type="submit" disabled={cargando} className={BOTON_CLAVE}>
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            check_circle
          </span>
          {cargando ? 'Guardando…' : 'Guardar y entrar'}
        </button>
      </form>
    </PantallaClave>
  )
}
