import { useEffect, useRef, useState, type FormEvent, type ReactNode, type SVGProps } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { guardarDestino } from '../../../../shared/lib/destino'
import { movimientoReducido } from '../../../../shared/lib/movimiento'
import { IconoGacelas } from '../../../../shared/ui/LogoGacelas'
import { MensajeError } from '../../../../shared/ui/ui'
import { useIdentidad } from '../../../identidad/api'
import { MapaPulso, type FaseMapa } from './MapaPulso'
import { KM_ROTULO } from './rutaLoja'
import './pulso.css'

/*
 * Cifras del mockup (corredores, rutas, en el mapa): no hay una consulta, RPC ni vista
 * publica que las devuelva juntas. admin_metricas solo la ejecuta un administrador con
 * sesion, y runner_positions no se lee sin autenticacion. No se inventan numeros.
 */

function Icono({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" {...props}>
      {children}
    </svg>
  )
}

function IconoCorreo() {
  return (
    <Icono className="pulso-icon" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </Icono>
  )
}

function IconoCandado() {
  return (
    <Icono className="pulso-icon" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Icono>
  )
}

function IconoOjo() {
  return (
    <Icono strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </Icono>
  )
}

function IconoFlecha() {
  return (
    <Icono strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icono>
  )
}

function MarcaGoogle() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"
      />
    </svg>
  )
}

/** Misma accion que BotonGoogle, con el estilo del dorsal. */
function GooglePulso() {
  const entrarConGoogle = useIdentidad((s) => s.entrarConGoogle)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  const entrar = async () => {
    setError(null)
    setCargando(true)
    const e = await entrarConGoogle()
    if (e) {
      setError(e)
      setCargando(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void entrar()}
        disabled={cargando}
        data-testid="boton-google"
        className="pulso-google"
      >
        <MarcaGoogle />
        {cargando ? 'Abriendo Google...' : 'Continuar con Google'}
      </button>
      <div className="pulso-error">
        <MensajeError mensaje={error} />
      </div>
    </div>
  )
}

/** Login /admin. La logica de acceso es la que ya tenia el panel; cambia solo la escena. */
export function LoginPulso() {
  const lugar = useLocation()
  const iniciar = useIdentidad((s) => s.iniciarSesion)
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [verPass, setVerPass] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [fase, setFase] = useState<FaseMapa>('cargando')
  const kmRef = useRef<HTMLElement>(null)

  useEffect(() => {
    guardarDestino(lugar.pathname + lugar.search)
  }, [lugar.pathname, lugar.search])

  const entrar = async (e: FormEvent) => {
    e.preventDefault()
    setCargando(true)
    const r = await iniciar(email, pass)
    setCargando(false)
    if (!r.ok) setError(r.error)
  }

  return (
    <div className="pulso" data-testid="login-admin" data-mapa={fase}>
      <img
        className="pulso-fallback"
        src="/images/landing-mapa-hero.webp"
        alt={fase === 'listo' ? '' : 'Mapa de Loja con la ruta de Runcity'}
        data-testid="mapa-pulso-fallback"
      />
      <MapaPulso kmRef={kmRef} onFase={setFase} />
      <div className="pulso-vignette" />
      <header className="pulso-top">
        <div className="pulso-top-izq">
          <span className="pulso-chip">
            <span className="pulso-dot" /> En vivo · Loja
          </span>
          <span className="pulso-chip pulso-chip-km">
            La Tebaida <span className="pulso-sep">→</span> Jipiro ·{' '}
            <b ref={kmRef}>{movimientoReducido() ? KM_ROTULO : '0.0'}</b> / {KM_ROTULO} km
          </span>
        </div>
        <Link className="pulso-back-hero" to="/">
          Volver
        </Link>
      </header>
      <div className="pulso-copy">
        <div className="pulso-place">Loja, Ecuador</div>
        <h2 className="pulso-titulo">
          El pulso
          <span>de la ciudad</span>
        </h2>
        <p className="pulso-tagline">
          Administra corredores, rutas y el mapa en vivo de la comunidad Runcity.
        </p>
      </div>
      <div className="pulso-form">
        <Link className="pulso-back" to="/">
          Volver a la app
        </Link>
        <div className="pulso-bib">
          <div className="pulso-pins" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="pulso-head">
            <div className="pulso-brand">
              <IconoGacelas tam={48} />
              <div>
                <div className="pulso-wordmark">RUNCITY</div>
                <div className="pulso-submark">LOJA RUNNING CO.</div>
              </div>
            </div>
            <div className="pulso-cat">
              <b>ADMIN</b>
              <span>Dorsal de acceso</span>
            </div>
          </div>
          <h1 className="pulso-h1">Panel de administración</h1>
          <p className="pulso-lead">Entra con tu cuenta de administrador.</p>
          <form onSubmit={(e) => void entrar(e)} noValidate>
            <div className="pulso-field">
              <div className="pulso-label-row">
                <label className="pulso-label" htmlFor="admin-email">
                  Correo electrónico
                </label>
              </div>
              <div className="pulso-control">
                <IconoCorreo />
                <input
                  className="pulso-input"
                  type="email"
                  id="admin-email"
                  autoComplete="email"
                  value={email}
                  onChange={(ev) => {
                    setEmail(ev.target.value)
                    setError(null)
                  }}
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>
            <div className="pulso-field">
              <div className="pulso-label-row">
                <label className="pulso-label" htmlFor="admin-password">
                  Contraseña
                </label>
                <Link className="pulso-forgot" to="/recuperar-contrasena">
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <div className="pulso-control">
                <IconoCandado />
                <input
                  className="pulso-input"
                  type={verPass ? 'text' : 'password'}
                  id="admin-password"
                  autoComplete="current-password"
                  value={pass}
                  onChange={(ev) => {
                    setPass(ev.target.value)
                    setError(null)
                  }}
                  placeholder="••••••••"
                  required
                />
                <button
                  className="pulso-toggle"
                  type="button"
                  aria-label={verPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={verPass}
                  aria-controls="admin-password"
                  onClick={() => setVerPass((v) => !v)}
                >
                  <IconoOjo />
                </button>
              </div>
            </div>
            <div className="pulso-error">
              <MensajeError mensaje={error} />
            </div>
            <button className="pulso-cta" type="submit" disabled={cargando}>
              {cargando ? 'Entrando...' : 'Entrar al panel'}
              <IconoFlecha />
            </button>
          </form>
          <div className="pulso-or">o</div>
          <GooglePulso />
          <p className="pulso-note">Solo cuentas con rol de administrador.</p>
          <p className="pulso-atrib">Mapa © colaboradores de OpenStreetMap · OpenFreeMap</p>
        </div>
      </div>
    </div>
  )
}
