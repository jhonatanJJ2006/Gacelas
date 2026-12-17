import { Link, Outlet, useLocation } from 'react-router-dom'
import { useEntradaPagina } from '../shared/lib/movimiento'
import { MenuNotificaciones } from '../contexts/avisos/ui/MenuNotificaciones'
import { FotoPerfil } from '../contexts/identidad'
import { useIdentidad } from '../contexts/identidad/api'
import { BarraSuperior } from './BarraSuperior'
import { traducir } from '../shared/i18n/textos'
import { iniciales } from '../shared/ui/Visual'

export function AppLayout() {
  const location = useLocation()
  const refPagina = useEntradaPagina<HTMLDivElement>(location.pathname)

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`)
  const ajustes = useIdentidad((s) => s.ajustes)
  const sesion = useIdentidad((s) => s.sesion)

  // Inicio, Rutas, Comunidad, Eventos y Perfil traen su propio titulo en movil, como en las maquetas.
  const sinBarra = ['/inicio', '/rutas', '/comunidad', '/eventos', '/perfil'].includes(
    location.pathname
  )

  const navItems = [
    { path: '/inicio', label: 'Inicio', icon: 'home' },
    { path: '/rutas', label: 'Rutas', icon: 'map' },
    { path: '/correr', label: '', icon: 'directions_run', isMain: true },
    { path: '/comunidad', label: 'Comunidad', icon: 'groups' },
    { path: '/perfil', label: 'Perfil', icon: 'person' },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-bg-primary text-text-primary">
      <header
        className={`${sinBarra ? 'hidden' : 'lg:hidden'} fixed top-0 inset-x-0 z-50 bg-bg-secondary/95 backdrop-blur-xl shadow-[0_1px_8px_rgb(var(--c-sombra)/0.25)] pt-safe`}
      >
        <div className="h-16 px-margin flex items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm min-w-0">
            <Link to="/perfil" aria-label="Ir a mi perfil">
              {sesion?.foto ? (
                <FotoPerfil foto={sesion.foto} nombre={sesion.nombre} className="h-8 w-8" />
              ) : (
                <div className="h-8 w-8 bg-primary-200 rounded-full flex items-center justify-center">
                  <span className="text-c2-sobre-violeta font-bold text-sm">
                    {iniciales(sesion?.nombre ?? 'Runcity')}
                  </span>
                </div>
              )}
            </Link>
            <div className="flex flex-col min-w-0">
              <span className="font-display italic text-[18px] leading-none text-text-primary truncate">
                Runcity
              </span>
              <span className="rotulo-c2 !text-c2-violeta mt-0.5">Loja, Ecuador</span>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <MenuNotificaciones variante="redonda" />
          </div>
        </div>
      </header>

      <main
        className={`flex-1 ${sinBarra ? 'pt-0' : 'pt-16'} pb-24 lg:pt-0 lg:pb-12 overflow-auto lg:overflow-visible lg:overflow-x-clip`}
      >
        <BarraSuperior />
        <div className="hidden lg:block h-8" aria-hidden="true" />
        <div ref={refPagina}>
          <Outlet />
        </div>
      </main>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pointer-events-none">
        <div className="pointer-events-auto flex items-center justify-around h-[62px] px-1 rounded-[24px] bg-c2-card/95 border border-text-primary/10 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
          {navItems.map((item) =>
            item.isMain ? (
              <Link
                key={item.path}
                to={item.path}
                aria-label="Correr"
                className="flex items-center justify-center"
              >
                <div className="w-[50px] h-[50px] rounded-full bg-gradient-to-r from-c2-morado to-fuchsia-500 shadow-[0_6px_18px_rgba(168,85,247,0.45)] flex items-center justify-center text-white active:scale-95 transition-transform">
                  <span
                    className="material-symbols-outlined text-[28px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {item.icon}
                  </span>
                </div>
              </Link>
            ) : (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 transition-colors ${
                  isActive(item.path) || (item.path === '/comunidad' && isActive('/eventos'))
                    ? 'text-c2-violeta'
                    : 'text-c2-muted hover:text-text-primary'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${isActive(item.path) ? 'mov-icono-activo' : ''}`}
                >
                  {item.icon}
                </span>
                <span className="text-[10px] font-semibold">
                  {item.label ? traducir(ajustes.idioma, item.label) : ''}
                </span>
              </Link>
            )
          )}
        </div>
      </nav>
    </div>
  )
}
