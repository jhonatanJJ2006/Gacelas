import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icono, iniciales } from './kit'

/*
 * Navegacion del panel con el estilo de la app de usuario. En escritorio (>= 1024 px) un riel
 * azul noche con las secciones agrupadas, la activa en pastilla violeta y la cuenta abajo. En
 * movil la barra flotante de la app: Inicio, Casos, En vivo al centro en un circulo con
 * degradado, Eventos y Más, que abre una hoja con las 9 secciones.
 */

export interface Destino {
  /** Ruta relativa a /admin ('' es el Inicio). */
  ruta: string
  etiqueta: string
  /** Etiqueta de una linea para la hoja "Más". */
  etiquetaCorta?: string
  icono: string
  /** Otras rutas que mantienen este destino activo. */
  tambien?: string[]
  /** Cuenta real (por ejemplo casos pendientes); se omite si no hay numero. */
  insignia?: number
  /** Color de la insignia: rojo para SOS, ambar para pagos; violeta por defecto. */
  tonoInsignia?: 'peligro' | 'ambar'
  grupo?: string
}

export interface UsuarioNav {
  nombre: string
  rol: string
}

/** true si la ruta actual pertenece al destino. */
export function destinoActivo(d: Destino, pathname: string): boolean {
  const actual = pathname.replace(/^\/admin\/?/, '').split('/')[0]
  return actual === d.ruta || (d.tambien ?? []).includes(actual)
}

const cuenta = (n?: number) => (n && n > 0 ? (n > 99 ? '99+' : String(n)) : null)
const idDe = (d: Destino) => d.ruta || 'resumen'
const etiquetaAccesible = (d: Destino) => {
  const n = cuenta(d.insignia)
  return n ? `${d.etiqueta}, ${n} pendientes` : d.etiqueta
}

const GRUPOS: [string, string][] = [
  ['operacion', 'Operación'],
  ['comunidad', 'Comunidad'],
  ['analisis', 'Análisis'],
]

const COLOR_INSIGNIA = {
  peligro: 'bg-rose-600 text-white',
  ambar: 'bg-amber-300 text-black',
  violeta: 'bg-c2-morado text-white',
}

function Insignia({ d, className = '' }: { d: Destino; className?: string }) {
  const n = cuenta(d.insignia)
  if (!n) return null
  return (
    <span
      aria-hidden
      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold leading-none ${COLOR_INSIGNIA[d.tonoInsignia ?? 'violeta']} ${className}`}
    >
      {n}
    </span>
  )
}

export function NavegacionAdmin({
  destinos,
  usuario,
  sufijo,
}: {
  destinos: Destino[]
  usuario: UsuarioNav
  /** Query a conservar en los enlaces (por ejemplo ?demo). */
  sufijo: string
}) {
  return (
    <>
      <RielAdmin destinos={destinos} usuario={usuario} sufijo={sufijo} />
      <BarraAppAdmin destinos={destinos} sufijo={sufijo} />
    </>
  )
}

/** Riel de escritorio: logo, secciones por grupo y la cuenta. */
function RielAdmin({
  destinos,
  usuario,
  sufijo,
}: {
  destinos: Destino[]
  usuario: UsuarioNav
  sufijo: string
}) {
  const { pathname } = useLocation()
  return (
    <aside
      className="hidden lg:flex flex-col w-60 h-screen sticky top-0 shrink-0 bg-c2-bg border-r border-c2-linea/70"
      data-testid="nav-riel"
    >
      <Link
        to={'/admin' + sufijo}
        className="flex items-center gap-3 px-5 pt-6 pb-5"
        aria-label="Gacelas Admin, ir al inicio"
      >
        <img src="/icon-512.png" alt="" className="w-9 h-9 rounded-xl" />
        <span className="flex flex-col leading-none">
          <span className="font-display text-xl tracking-wide text-text-primary uppercase">
            Gacelas
          </span>
          <span className="text-[11px] font-bold text-c2-violeta mt-1">Admin</span>
        </span>
      </Link>
      <nav aria-label="Secciones del panel" className="flex-1 overflow-y-auto px-3 pb-4">
        {GRUPOS.map(([id, titulo]) => {
          const items = destinos.filter((d) => (d.grupo ?? 'operacion') === id)
          if (items.length === 0) return null
          return (
            <div key={id} className="mt-4 first:mt-0">
              <p className="px-3 mb-1.5 text-[10.5px] font-bold tracking-[0.12em] uppercase text-c2-muted/80">
                {titulo}
              </p>
              <ul className="flex flex-col gap-1">
                {items.map((d) => {
                  const activo = destinoActivo(d, pathname)
                  return (
                    <li key={idDe(d)}>
                      <Link
                        to={'/admin/' + d.ruta + sufijo}
                        aria-current={activo ? 'page' : undefined}
                        aria-label={etiquetaAccesible(d)}
                        data-testid={'nav-' + idDe(d)}
                        className={`flex items-center gap-3 h-10 px-3 rounded-full border text-[13.5px] transition-colors ${
                          activo
                            ? 'bg-c2-morado/25 border-c2-violeta/45 text-text-primary font-bold'
                            : 'border-transparent text-text-secondary font-medium hover:bg-c2-card hover:text-text-primary'
                        }`}
                      >
                        <Icono nombre={d.icono} tam={20} />
                        <span className="flex-1 truncate">{d.etiqueta}</span>
                        <Insignia d={d} />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </nav>
      <div className="m-3 mt-0 flex items-center gap-3 p-3 rounded-2xl bg-c2-card border border-c2-linea/70">
        <span
          aria-hidden
          className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white text-xs font-bold flex items-center justify-center"
        >
          {iniciales(usuario.nombre)}
        </span>
        <span className="flex flex-col min-w-0">
          <span className="text-[13px] font-bold text-text-primary truncate">{usuario.nombre}</span>
          <span className="text-[11px] text-text-secondary">{usuario.rol}</span>
        </span>
      </div>
    </aside>
  )
}

/** Rutas que van a la vista en la barra movil; el resto se abre con "Más". */
const EN_BARRA = ['', 'moderacion', 'en-vivo', 'eventos']

/** Una pestana de la barra movil con su icono, su nombre corto y la insignia. */
function Pestana({
  d,
  corta,
  pathname,
  sufijo,
}: {
  d?: Destino
  corta: string
  pathname: string
  sufijo: string
}) {
  if (!d) return null
  const activo = destinoActivo(d, pathname)
  return (
    <Link
      to={'/admin/' + d.ruta + sufijo}
      aria-current={activo ? 'page' : undefined}
      aria-label={etiquetaAccesible(d)}
      data-testid={'navm-' + idDe(d)}
      className={`flex flex-1 flex-col items-center justify-center gap-0.5 h-full text-[10.5px] ${
        activo ? 'text-c2-violeta font-bold' : 'text-text-secondary font-medium'
      }`}
    >
      <span className="relative">
        <Icono nombre={d.icono} tam={22} />
        <Insignia d={d} className="absolute -top-1.5 -right-3 ring-2 ring-c2-card" />
      </span>
      {corta}
    </Link>
  )
}

/** Barra flotante de movil, la misma forma que la de la app de usuario. */
function BarraAppAdmin({ destinos, sufijo }: { destinos: Destino[]; sufijo: string }) {
  const { pathname } = useLocation()
  const [abierta, setAbierta] = useState(false)
  useEffect(() => setAbierta(false), [pathname])
  const [inicio, casos, vivo, eventos] = EN_BARRA.map((r) => destinos.find((d) => d.ruta === r))
  const resto = destinos.filter((d) => !EN_BARRA.includes(d.ruta))
  const enResto = resto.some((d) => destinoActivo(d, pathname))
  const pendientesResto = resto.reduce((s, d) => s + (d.insignia ?? 0), 0)
  const comun = { pathname, sufijo }

  return (
    <>
      <nav
        aria-label="Secciones del panel (móvil)"
        data-testid="nav-secciones"
        className="lg:hidden fixed inset-x-3 z-40 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] h-[66px] flex items-center rounded-3xl bg-c2-card/95 backdrop-blur-xl border border-white/10 shadow-[0_16px_40px_rgb(0_0_0/0.45)]"
      >
        <Pestana d={inicio} corta="Inicio" {...comun} />
        <Pestana d={casos} corta="Casos" {...comun} />
        {vivo && (
          <Link
            to={'/admin/' + vivo.ruta + sufijo}
            aria-current={destinoActivo(vivo, pathname) ? 'page' : undefined}
            aria-label={etiquetaAccesible(vivo)}
            data-testid={'navm-' + idDe(vivo)}
            className="flex flex-1 items-center justify-center h-full"
          >
            <span className="relative w-14 h-14 rounded-full bg-gradient-to-br from-c2-morado to-fuchsia-500 text-white flex items-center justify-center shadow-[0_8px_24px_rgb(168_85_247/0.45)] active:scale-95 transition-transform">
              <Icono nombre={vivo.icono} tam={26} />
              <Insignia d={vivo} className="absolute -top-0.5 -right-0.5 ring-2 ring-c2-card" />
            </span>
          </Link>
        )}
        <Pestana d={eventos} corta="Eventos" {...comun} />
        <button
          type="button"
          onClick={() => setAbierta(true)}
          aria-haspopup="dialog"
          aria-expanded={abierta}
          aria-label={
            pendientesResto ? `Más secciones, ${pendientesResto} pendientes` : 'Más secciones'
          }
          data-testid="navm-mas"
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 h-full text-[10.5px] ${
            enResto ? 'text-c2-violeta font-bold' : 'text-text-secondary font-medium'
          }`}
        >
          <Icono nombre="menu" tam={22} />
          Más
        </button>
      </nav>
      {abierta && (
        <HojaMas destinos={destinos} sufijo={sufijo} onCerrar={() => setAbierta(false)} />
      )}
    </>
  )
}

/** Hoja inferior con las 9 secciones, para llegar a cualquiera desde la barra movil. */
function HojaMas({
  destinos,
  sufijo,
  onCerrar,
}: {
  destinos: Destino[]
  sufijo: string
  onCerrar: () => void
}) {
  const { pathname } = useLocation()
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])
  return (
    <div className="lg:hidden fixed inset-0 z-50 flex items-end" data-testid="hoja-mas">
      <button
        type="button"
        aria-label="Cerrar"
        onClick={onCerrar}
        className="absolute inset-0 bg-black/55 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Todas las secciones"
        className="relative w-full rounded-t-[28px] bg-c2-bg border-t border-white/10 px-4 pt-3 pb-[calc(20px+env(safe-area-inset-bottom,0px))] mov-escalon"
      >
        <span aria-hidden className="block mx-auto mb-4 w-10 h-1 rounded-full bg-white/20" />
        <p className="font-display text-2xl uppercase text-text-primary px-1 mb-3">Secciones</p>
        <ul className="grid grid-cols-3 gap-2.5">
          {destinos.map((d) => {
            const activo = destinoActivo(d, pathname)
            return (
              <li key={idDe(d)}>
                <Link
                  to={'/admin/' + d.ruta + sufijo}
                  onClick={onCerrar}
                  aria-current={activo ? 'page' : undefined}
                  aria-label={etiquetaAccesible(d)}
                  data-testid={'mas-' + idDe(d)}
                  className={`relative flex flex-col items-center justify-center gap-1.5 h-[88px] rounded-2xl border text-[12px] font-semibold ${
                    activo
                      ? 'bg-c2-morado/25 border-c2-violeta/45 text-text-primary'
                      : 'bg-c2-card border-c2-linea/70 text-text-secondary'
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-c2-s2 text-c2-violeta flex items-center justify-center">
                    <Icono nombre={d.icono} tam={22} />
                  </span>
                  {d.etiquetaCorta ?? d.etiqueta}
                  <Insignia d={d} className="absolute top-2 right-2" />
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
