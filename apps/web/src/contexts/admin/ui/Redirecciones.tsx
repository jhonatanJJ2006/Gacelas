import type { ReactNode } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'

/*
 * Redirecciones de enlaces viejos del panel: /admin/mapa, /admin/comunidad, /admin/rachas y el
 * ?tab= de Rutas (PR #265). Conservan el resto de la consulta (por ejemplo ?demo).
 */

function consulta(params: URLSearchParams): string {
  const q = params.toString().replace(/(^|&)demo=(?=&|$)/, '$1demo')
  return q ? `?${q}` : ''
}

/** Lleva a /admin/{a} con la consulta actual y los parametros extra. */
export function Redirigir({ a, extra = {} }: { a: string; extra?: Record<string, string> }) {
  const [params] = useSearchParams()
  const n = new URLSearchParams(params)
  for (const [k, v] of Object.entries(extra)) n.set(k, v)
  return <Navigate to={`/admin/${a}${consulta(n)}`} replace />
}

const DESTINOS_TAB = ['rutas', 'eventos', 'clubes', 'en-vivo']

/** /admin/rutas?tab=eventos (enlaces de #265) abre la seccion propia de ese dominio. */
export function ConTab({ actual, children }: { actual: string; children: ReactNode }) {
  const [params] = useSearchParams()
  const tab = params.get('tab')
  if (tab && tab !== actual && DESTINOS_TAB.includes(tab)) {
    const resto = new URLSearchParams(params)
    resto.delete('tab')
    return <Navigate to={`/admin/${tab}${consulta(resto)}`} replace />
  }
  if (tab) {
    const resto = new URLSearchParams(params)
    resto.delete('tab')
    return <Navigate to={`/admin/${actual}${consulta(resto)}`} replace />
  }
  return <>{children}</>
}
