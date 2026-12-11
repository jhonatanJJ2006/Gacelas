import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { NavColapsable, type ItemNav } from '../../../shared/ui/navegacion/NavColapsable'
import { Icono } from './kit'

/*
 * Navegacion del panel. En escritorio usa el riel B colapsable compartido. En movil y pantallas
 * angostas (< 1024 px) el panel pinta su propia barra de secciones: las 9 secciones en una sola
 * fila desplazable, sin hoja "Más", con degradado y flecha en el borde que indican que hay mas,
 * una pista de posicion y la seccion activa centrada al entrar. La barra movil del componente
 * compartido se apaga con barraMovil={false}, asi la app de usuario no cambia.
 */

export interface Destino {
  /** Ruta relativa a /admin ('' es el Resumen). */
  ruta: string
  etiqueta: string
  /** Etiqueta de una linea para la barra movil. */
  etiquetaCorta?: string
  icono: string
  /** Otras rutas que mantienen este destino activo. */
  tambien?: string[]
  /** Cuenta real (por ejemplo casos pendientes); se omite si no hay numero. */
  insignia?: number
  /** Texto del globo del riel colapsado. */
  globo?: string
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
  const items: ItemNav[] = destinos.map((d) => ({
    id: idDe(d),
    etiqueta: d.etiqueta,
    etiquetaCorta: d.etiquetaCorta,
    a: '/admin/' + d.ruta + sufijo,
    icono: d.icono,
    insignia: d.insignia,
    globo: d.globo,
    grupo: d.grupo,
    activoEn: (p) => destinoActivo(d, p),
  }))
  return (
    <>
      <NavColapsable
        items={items}
        usuario={{ nombre: usuario.nombre, detalle: usuario.rol }}
        etiqueta="Secciones del panel"
        claveAlmacen="runcity.admin.nav.v2"
        colapsadoInicial={false}
        className="adm-nav"
        barraMovil={false}
      />
      <BarraSecciones destinos={destinos} sufijo={sufijo} />
    </>
  )
}

const movimientoReducido = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Barra inferior del panel en movil: todas las secciones, desplazable, sin "Más". */
export function BarraSecciones({ destinos, sufijo }: { destinos: Destino[]; sufijo: string }) {
  const { pathname } = useLocation()
  const lista = useRef<HTMLUListElement>(null)
  const [pista, setPista] = useState({ izq: false, der: false, ini: 0, tam: 1 })

  const medir = useCallback(() => {
    const el = lista.current
    if (!el || !el.scrollWidth) return
    const max = el.scrollWidth - el.clientWidth
    setPista({
      izq: el.scrollLeft > 4,
      der: el.scrollLeft < max - 4,
      ini: el.scrollLeft / el.scrollWidth,
      tam: Math.min(1, el.clientWidth / el.scrollWidth),
    })
  }, [])

  // La seccion activa queda centrada al entrar (sin animacion si se pidio menos movimiento). Se
  // repite tras la entrada escalonada de los items, cuando ya tienen su ancho final.
  const primera = useRef(true)
  useLayoutEffect(() => {
    const centrar = (suave: boolean) => {
      const el = lista.current
      const a = el?.querySelector<HTMLElement>('[aria-current="page"]')
      if (el && a && typeof el.scrollTo === 'function')
        el.scrollTo({
          left: Math.max(0, a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2),
          behavior: suave && !movimientoReducido() ? 'smooth' : 'auto',
        })
      medir()
    }
    const suave = !primera.current
    primera.current = false
    centrar(suave)
    // Reintentos cortos: la fuente de iconos y la entrada escalonada cambian el ancho de la fila.
    const t = [450, 1000, 1800].map((ms) => window.setTimeout(() => centrar(false), ms))
    return () => t.forEach((x) => window.clearTimeout(x))
  }, [pathname, medir])

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !lista.current) return
    const ro = new ResizeObserver(medir)
    ro.observe(lista.current)
    return () => ro.disconnect()
  }, [medir])

  const mover = (dir: 1 | -1) => {
    const el = lista.current
    if (el && typeof el.scrollBy === 'function')
      el.scrollBy({
        left: dir * el.clientWidth * 0.7,
        behavior: movimientoReducido() ? 'auto' : 'smooth',
      })
  }

  return (
    <nav
      aria-label="Secciones del panel (móvil)"
      className="adm-secbar"
      data-testid="nav-secciones"
    >
      <span className="adm-secbar-pista" aria-hidden>
        <i style={{ left: pista.ini * 100 + '%', width: pista.tam * 100 + '%' }} />
      </span>
      <div className="adm-secbar-marco" data-izq={pista.izq} data-der={pista.der}>
        <ul ref={lista} className="adm-secbar-lista" onScroll={medir}>
          {destinos.map((d, i) => {
            const n = cuenta(d.insignia)
            const activo = destinoActivo(d, pathname)
            return (
              <li key={idDe(d)} style={{ ['--i' as string]: i }}>
                <Link
                  to={'/admin/' + d.ruta + sufijo}
                  className="adm-secbar-item"
                  aria-current={activo ? 'page' : undefined}
                  aria-label={n ? d.etiqueta + ', ' + n + ' pendientes' : d.etiqueta}
                  data-testid={'navm-' + idDe(d)}
                >
                  <span className="adm-secbar-ico">
                    <Icono nombre={d.icono} tam={22} />
                    {n && <span className="adm-secbar-ins">{n}</span>}
                  </span>
                  <span className="adm-secbar-t">{d.etiquetaCorta ?? d.etiqueta}</span>
                </Link>
              </li>
            )
          })}
        </ul>
        {pista.izq && (
          <button
            type="button"
            className="adm-secbar-flecha izq"
            onClick={() => mover(-1)}
            aria-label="Ver secciones anteriores"
            tabIndex={-1}
          >
            <Icono nombre="chevron_left" tam={20} />
          </button>
        )}
        {pista.der && (
          <button
            type="button"
            className="adm-secbar-flecha der"
            onClick={() => mover(1)}
            aria-label="Ver más secciones"
            tabIndex={-1}
          >
            <Icono nombre="chevron_right" tam={20} />
          </button>
        )}
      </div>
    </nav>
  )
}

/**
 * Lanzador de secciones (solo movil, en el Resumen): las 9 secciones a la vista en una rejilla
 * de 3 x 3 con sus insignias, para ver todo el panel de un vistazo.
 */
export function LanzadorSecciones({ destinos, sufijo }: { destinos: Destino[]; sufijo: string }) {
  return (
    <nav aria-label="Todas las secciones" className="adm-lanzador" data-testid="lanzador-secciones">
      <ul>
        {destinos.map((d, i) => {
          const n = cuenta(d.insignia)
          return (
            <li key={idDe(d)} style={{ ['--i' as string]: i }}>
              <Link
                to={'/admin/' + d.ruta + sufijo}
                className="adm-lanzador-item"
                aria-label={n ? d.etiqueta + ', ' + n + ' pendientes' : d.etiqueta}
              >
                <span className="adm-lanzador-ico">
                  <Icono nombre={d.icono} tam={22} />
                  {n && <span className="adm-secbar-ins">{n}</span>}
                </span>
                <span className="adm-lanzador-t">{d.etiquetaCorta ?? d.etiqueta}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
