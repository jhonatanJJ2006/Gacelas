import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { estiloEscalon } from '../../../shared/lib/movimiento'
import { useIdentidad } from '../../identidad/api'
import { Ajustes } from './Ajustes'
import { Estadisticas } from './Estadisticas'
import { Moderacion } from './Moderacion'
import { NavegacionAdmin, type Destino } from './NavegacionAdmin'
import { UsuariosDominio } from './Comunidad'
import { EnVivo } from './EnVivo'
import { Clubes } from './Clubes'
import { EventosYPagos } from './Pagos'
import { Rutas } from './Rutas'
import { ConTab, Redirigir } from './Redirecciones'
import { Resumen } from './Resumen'
import { CampanaAdmin } from './CampanaAdmin'
import { Boton, Icono, iniciales, useCarga } from './kit'
import { fuenteDemo, fuenteSupabase, type FuenteAdmin } from './fuente'
import { LoginPulso } from './pulso/LoginPulso'
import './escenario.css'
import './tablero.css'
import './secciones.css'
import './limpio.css'

function Marco({ children }: { children: ReactNode }) {
  return (
    <div className="adm" style={{ display: 'grid', placeItems: 'center', padding: 16 }}>
      {children}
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

  if (!f?.demo && !sesion) return <LoginPulso />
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
  const sos = useCarga(() => f.sos(), [f])
  const pendientes = m.datos?.reportes_pendientes
  const pagos = useCarga(() => f.comprobantes('pendiente'), [f])
  const sosActivas = (sos.datos ?? []).filter((a) => a.activa).length
  const pagosPendientes = pagos.datos?.length
  // Una seccion por dominio. En movil van Inicio, Casos, En vivo y Eventos; el resto en "Más".
  const destinos: Destino[] = [
    { ruta: '', etiqueta: 'Inicio', icono: 'home', grupo: 'operacion' },
    {
      ruta: 'en-vivo',
      etiqueta: 'SOS y en vivo',
      etiquetaCorta: 'En vivo',
      icono: 'my_location',
      grupo: 'operacion',
      tambien: ['mapa'],
      insignia: sosActivas || undefined,
      tonoInsignia: 'peligro',
    },
    {
      ruta: 'moderacion',
      etiqueta: 'Moderación',
      icono: 'shield',
      grupo: 'operacion',
      insignia: pendientes,
    },
    {
      ruta: 'usuarios',
      etiqueta: 'Usuarios',
      icono: 'group',
      grupo: 'comunidad',
      tambien: ['comunidad', 'rachas'],
    },
    { ruta: 'rutas', etiqueta: 'Rutas', icono: 'route', grupo: 'comunidad' },
    {
      ruta: 'eventos',
      etiqueta: 'Eventos',
      icono: 'event',
      grupo: 'comunidad',
      insignia: pagosPendientes || undefined,
      tonoInsignia: 'ambar',
    },
    { ruta: 'clubes', etiqueta: 'Clubes', icono: 'groups', grupo: 'comunidad' },
    {
      ruta: 'estadisticas',
      etiqueta: 'Estadísticas',
      etiquetaCorta: 'Datos',
      icono: 'monitoring',
      grupo: 'analisis',
    },
    {
      ruta: 'ajustes',
      etiqueta: 'Ajustes',
      icono: 'tune',
      tambien: ['versiones'],
      grupo: 'analisis',
    },
  ]
  const enInicio = lugar.pathname.replace(/\/+$/, '') === '/admin'
  return (
    <div className="adm adm-app">
      <NavegacionAdmin
        destinos={destinos}
        usuario={{ nombre, rol: 'Administrador' }}
        sufijo={sufijo}
      />
      <main key={lugar.pathname} className="adm-main mov-escalon" style={estiloEscalon(0)}>
        {/* El Inicio trae su propia cabecera con el saludo, la campana y la cuenta. */}
        {!enInicio && (
          <BarraAdmin f={f} nombre={nombre} titulo={tituloSeccion(destinos, lugar.pathname)} />
        )}
        <Routes>
          <Route index element={<Resumen f={f} nombre={nombre} />} />
          <Route path="en-vivo" element={<EnVivo f={f} />} />
          <Route path="mapa" element={<Redirigir a="en-vivo" />} />
          <Route path="usuarios" element={<UsuariosDominio f={f} />} />
          <Route
            path="comunidad"
            element={<Redirigir a="usuarios" extra={{ vista: 'publicaciones' }} />}
          />
          <Route path="rachas" element={<Redirigir a="usuarios" extra={{ vista: 'rachas' }} />} />
          <Route path="estadisticas" element={<Estadisticas f={f} />} />
          <Route path="moderacion" element={<Moderacion f={f} />} />
          <Route
            path="rutas"
            element={
              <ConTab actual="rutas">
                <Rutas f={f} />
              </ConTab>
            }
          />
          <Route
            path="eventos"
            element={
              <ConTab actual="eventos">
                <EventosYPagos f={f} />
              </ConTab>
            }
          />
          <Route
            path="clubes"
            element={
              <ConTab actual="clubes">
                <Clubes f={f} />
              </ConTab>
            }
          />
          <Route path="ajustes" element={<Ajustes f={f} />} />
          <Route path="versiones" element={<Navigate to={`/admin/ajustes${sufijo}`} replace />} />
          <Route path="*" element={<Navigate to={`/admin${sufijo}`} replace />} />
        </Routes>
      </main>
    </div>
  )
}

/** Titulo de la seccion actual para la barra superior. */
function tituloSeccion(destinos: Destino[], ruta: string): string {
  const vista = ruta.replace(/^\/admin\/?/, '').split('/')[0]
  const d = destinos.find((x) => x.ruta === vista || x.tambien?.includes(vista))
  return d?.etiqueta ?? 'Inicio'
}

/** Barra superior de las secciones: fecha, titulo grande como en la app, campana y cuenta. */
function BarraAdmin({ f, nombre, titulo }: { f: FuenteAdmin; nombre: string; titulo: string }) {
  const fecha = new Date().toLocaleDateString('es-EC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return (
    <div
      className="sticky top-0 z-40 -mx-4 -mt-5 mb-4 lg:-mx-5 lg:-mt-4 px-4 lg:px-5 py-3 flex items-center justify-between gap-3 bg-c2-bg/95 border-b border-c2-linea/60"
      data-testid="barra-admin"
    >
      <div className="flex flex-col min-w-0">
        <span className="text-[11px] font-bold tracking-[0.1em] uppercase text-c2-violeta truncate">
          {fecha}
        </span>
        <span className="font-display text-2xl uppercase text-text-primary truncate">{titulo}</span>
      </div>
      <div className="flex items-center gap-2">
        <CampanaAdmin f={f} />
        <span
          className="w-10 h-10 rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white text-xs font-bold flex items-center justify-center"
          title={nombre}
          aria-hidden
        >
          {iniciales(nombre)}
        </span>
      </div>
    </div>
  )
}
