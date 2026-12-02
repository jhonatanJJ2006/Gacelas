import { useMap } from '@vis.gl/react-google-maps'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { guardarDestino } from '../../../shared/lib/destino'
import { estiloEscalon } from '../../../shared/lib/movimiento'
import { MapaBase } from '../../../shared/ui/mapa/MapaBase'
import { MensajeError } from '../../../shared/ui/ui'
import { RECUADRO_LOJA } from './MapaEscenario'
import { useIdentidad } from '../../identidad/api'
import {
  AtrasC4,
  BotonC4,
  ChipC4,
  claseCampoC4,
  claseEtiquetaC4,
  FondoMapaC4,
  IconoCampoC4,
  IndicadorZonaC4,
  MarcaC4,
  SeparadorC4,
  TarjetaC4,
} from '../../identidad/ui/acceso/AccesoC4'
import { BotonGoogle } from '../../identidad/ui/acceso/BotonGoogle'
import { CampoContrasena } from '../../identidad/ui/acceso/CampoContrasena'
import { Ajustes } from './Ajustes'
import { Estadisticas } from './Estadisticas'
import { Moderacion } from './Moderacion'
import { NavegacionAdmin, type Destino } from './NavegacionAdmin'
import { Comunidad, MapaVivo, Rachas } from './Pantallas'
import { Resumen } from './Resumen'
import { RutasEventos } from './RutasEventos'
import { Usuarios } from './Usuarios'
import { Boton, Icono, useCarga } from './kit'
import { fuenteDemo, fuenteSupabase, type FuenteAdmin } from './fuente'
import './escenario.css'

/** Encuadra la ciudad entera; el tilt del panel la deja en 3D sin acercar a una calle. */
function EncuadrarLoja() {
  const mapa = useMap()
  const hecho = useRef(false)
  useEffect(() => {
    if (!mapa || hecho.current) return
    mapa.fitBounds(
      new google.maps.LatLngBounds(
        { lat: RECUADRO_LOJA.sur, lng: RECUADRO_LOJA.oeste },
        { lat: RECUADRO_LOJA.norte, lng: RECUADRO_LOJA.este },
      ),
      28,
    )
    const aviso = mapa.addListener('idle', () => {
      if (hecho.current) return
      hecho.current = true
      mapa.setTilt(55)
      aviso.remove()
    })
    return () => aviso.remove()
  }, [mapa])
  return null
}

function Marco({ children }: { children: ReactNode }) {
  return (
    <div className="adm" style={{ display: 'grid', placeItems: 'center', padding: 16 }}>
      {children}
    </div>
  )
}

function LoginAdmin() {
  const navigate = useNavigate()
  const lugar = useLocation()
  const iniciar = useIdentidad((s) => s.iniciarSesion)
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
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
    <div className="relative min-h-[100dvh] w-full bg-c2-bg lg:grid lg:grid-cols-2">
      <div className="lg:hidden">
        <FondoMapaC4 login />
      </div>
      <aside className="relative hidden min-h-[100dvh] overflow-hidden lg:block">
        <MapaBase
          modo3d
          zoom={13}
          controles={false}
          className="absolute inset-0 h-full w-full"
          alternativa={
            <img
              src="/images/mapa-login-c4.webp"
              alt="Mapa de Loja"
              className="h-full w-full object-cover object-center"
            />
          }
        >
          <EncuadrarLoja />
        </MapaBase>
        <div className="pointer-events-none absolute left-8 top-8 z-10">
          <MarcaC4 />
        </div>
      </aside>
      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-md flex-col lg:mx-0 lg:max-w-none lg:items-center lg:justify-center lg:bg-c2-bg lg:px-12">
        <header className="flex items-center gap-3 px-5 pt-4 lg:hidden">
          <AtrasC4 onClick={() => navigate('/')} />
          <MarcaC4 />
          <span className="flex-1" />
          <ChipC4 texto="Administración" />
        </header>
        <div className="flex min-h-0 flex-1 items-end px-5 pb-3 lg:hidden">
          <span className="short:hidden">
            <IndicadorZonaC4 />
          </span>
        </div>
        <div className="w-full px-5 pt-2 pb-6 lg:max-w-[400px] lg:px-0 lg:pt-0 lg:pb-0">
          <div className="mb-6 hidden lg:block">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-[13px] font-medium text-c2-violeta"
            >
              Volver a la app
            </button>
          </div>
          <TarjetaC4 alpha={0.96}>
            <h1 className="font-display text-[24px] leading-[30px] tracking-[0.015em] text-text-primary">
              Panel de administración
            </h1>
            <p className="mt-1.5 text-[13px] leading-[18px] text-text-secondary">
              Entra con tu cuenta de administrador.
            </p>
            <form onSubmit={(e) => void entrar(e)} noValidate className="mt-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-email" className={claseEtiquetaC4}>
                  Correo electrónico
                </label>
                <div className="relative">
                  <IconoCampoC4 icono="mail" />
                  <input
                    type="email"
                    id="admin-email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setError(null)
                    }}
                    className={claseCampoC4}
                    placeholder="tu@email.com"
                    required
                  />
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-1.5">
                <div className="flex items-center">
                  <label htmlFor="admin-password" className={`${claseEtiquetaC4} flex-1`}>
                    Contraseña
                  </label>
                  <Link
                    to="/recuperar-contrasena"
                    className="text-[11px] font-medium leading-[14px] text-c2-violeta"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <div className="relative">
                  <IconoCampoC4 icono="lock" />
                  <CampoContrasena
                    id="admin-password"
                    autoComplete="current-password"
                    value={pass}
                    onChange={(e) => {
                      setPass(e.target.value)
                      setError(null)
                    }}
                    className={claseCampoC4}
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              <div className="mt-2">
                <MensajeError mensaje={error} />
              </div>
              <div className="mt-5">
                <BotonC4
                  type="submit"
                  texto={cargando ? 'Entrando...' : 'Entrar al panel'}
                  alto={48}
                  tamTexto={16}
                  disabled={cargando}
                />
              </div>
            </form>
            <SeparadorC4 />
            <BotonGoogle />
            <p className="pt-4 text-center text-[12px] leading-[18px] text-c2-muted">
              Solo cuentas con rol de administrador.
            </p>
          </TarjetaC4>
        </div>
      </div>
    </div>
  )
}

/** Panel /admin: solo para quien tenga rol admin en user_roles (verificado en el servidor con RLS). */
export function Admin() {
  const sesion = useIdentidad((s) => s.sesion)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const demo = import.meta.env.DEV && params.has('demo')
  const f = useMemo(() => (demo ? fuenteDemo() : fuenteSupabase()), [demo])
  const [permitido, setPermitido] = useState<boolean | null>(null)
  useEffect(() => {
    if (!f || (!sesion && !f.demo)) return
    void f.esAdmin().then(setPermitido)
  }, [f, sesion])

  if (!f?.demo && !sesion) return <LoginAdmin />
  if (!f || permitido === false)
    return (
      <Marco>
        <div
          className="adm-card adm-pad"
          style={{ maxWidth: 420, textAlign: 'center' }}
          data-testid="admin-sin-acceso"
        >
          <span style={{ color: 'hsl(var(--peligro-texto))' }}>
            <Icono nombre="lock" tam={44} />
          </span>
          <h1 className="adm-h2" style={{ fontSize: 24, margin: '6px 0' }}>
            Acceso restringido
          </h1>
          <p className="adm-t2">
            {f
              ? 'Tu cuenta no tiene rol de administrador.'
              : 'El panel necesita conexión con el servidor.'}
          </p>
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
            <Boton onClick={() => navigate('/')}>Volver a la app</Boton>
          </div>
        </div>
      </Marco>
    )
  if (permitido === null) return <div className="adm" />
  return <Panel f={f} nombre={sesion?.nombre || 'Administrador'} sufijo={demo ? '?demo' : ''} />
}

function Panel({ f, nombre, sufijo }: { f: FuenteAdmin; nombre: string; sufijo: string }) {
  const lugar = useLocation()
  const m = useCarga(() => f.metricas(), [f])
  const pendientes = m.datos?.reportes_pendientes
  const destinos: Destino[] = [
    { ruta: '', etiqueta: 'Pulso', etiquetaCorta: 'Pulso', icono: 'dashboard', grupo: 'operacion' },
    { ruta: 'mapa', etiqueta: 'Mapa en vivo', etiquetaCorta: 'Mapa', icono: 'my_location', grupo: 'operacion' },
    { ruta: 'comunidad', etiqueta: 'Comunidad', icono: 'groups', grupo: 'comunidad' },
    { ruta: 'rutas', etiqueta: 'Rutas', icono: 'route', grupo: 'comunidad' },
    { ruta: 'rachas', etiqueta: 'Rachas', icono: 'local_fire_department', grupo: 'comunidad' },
    { ruta: 'usuarios', etiqueta: 'Usuarios', icono: 'group', grupo: 'comunidad' },
    {
      ruta: 'moderacion',
      etiqueta: 'Guardia',
      icono: 'shield',
      grupo: 'operacion',
      insignia: pendientes,
      globo: pendientes
        ? `Guardia · ${pendientes} ${pendientes === 1 ? 'caso' : 'casos'}`
        : undefined,
    },
    {
      ruta: 'clubes',
      etiqueta: 'Clubes y eventos',
      etiquetaCorta: 'Clubes',
      icono: 'event',
      tambien: ['eventos'],
      grupo: 'comunidad',
    },
    { ruta: 'estadisticas', etiqueta: 'Estadísticas', etiquetaCorta: 'Datos', icono: 'monitoring', grupo: 'analisis' },
    {
      ruta: 'ajustes',
      etiqueta: 'Ajustes',
      icono: 'tune',
      tambien: ['push', 'versiones'],
      grupo: 'analisis',
    },
  ]
  return (
    <div className="adm adm-app">
      <NavegacionAdmin
        destinos={destinos}
        usuario={{ nombre, rol: 'Administrador' }}
        sufijo={sufijo}
      />
      <main key={lugar.pathname} className="adm-main mov-escalon" style={estiloEscalon(0)}>
        <Routes>
          <Route index element={<Resumen f={f} nombre={nombre.split(' ')[0]} sufijo={sufijo} />} />
          <Route path="mapa" element={<MapaVivo f={f} sufijo={sufijo} />} />
          <Route path="comunidad" element={<Comunidad f={f} sufijo={sufijo} />} />
          <Route path="rachas" element={<Rachas f={f} />} />
          <Route path="usuarios" element={<Usuarios f={f} />} />
          <Route path="estadisticas" element={<Estadisticas f={f} />} />
          <Route path="moderacion" element={<Moderacion f={f} />} />
          <Route path="rutas" element={<RutasEventos f={f} pestana="rutas" sufijo={sufijo} />} />
          <Route
            path="eventos"
            element={<RutasEventos f={f} pestana="eventos" sufijo={sufijo} />}
          />
          <Route path="clubes" element={<RutasEventos f={f} pestana="clubes" sufijo={sufijo} />} />
          <Route path="ajustes" element={<Ajustes f={f} />} />
          <Route path="push" element={<Navigate to={`/admin/ajustes${sufijo}`} replace />} />
          <Route path="versiones" element={<Navigate to={`/admin/ajustes${sufijo}`} replace />} />
          <Route path="*" element={<Navigate to={`/admin${sufijo}`} replace />} />
        </Routes>
      </main>
    </div>
  )
}
