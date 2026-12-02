import { useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

/* Enlaces internos del panel: conservan ?demo (solo en desarrollo) al pasar de una vista a otra. */

export type ParamsAdmin = Record<string, string | number | null | undefined>

/**
 * Ruta de una vista del panel con sus parametros. `destino` es la vista sin /admin
 * ("moderacion", "estadisticas#ecu911" o "" para el Resumen).
 */
export function rutaAdmin(destino: string, params: ParamsAdmin = {}, demo = false): string {
  const [vista, ancla] = destino.split('#')
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v != null && v !== '') q.set(k, String(v))
  const partes = [q.toString(), demo ? 'demo' : ''].filter(Boolean).join('&')
  return `/admin${vista ? `/${vista}` : ''}${partes ? `?${partes}` : ''}${ancla ? `#${ancla}` : ''}`
}

/** href e ir() con el mismo modo (demo o real) que la vista actual. */
export function useEnlaces() {
  const [params] = useSearchParams()
  const demo = import.meta.env.DEV && params.has('demo')
  const navigate = useNavigate()
  const href = useCallback(
    (destino: string, p: ParamsAdmin = {}) => rutaAdmin(destino, p, demo),
    [demo]
  )
  const ir = useCallback(
    (destino: string, p: ParamsAdmin = {}) => navigate(rutaAdmin(destino, p, demo)),
    [navigate, demo]
  )
  return { href, ir, demo }
}

/** Cambia un parametro de la URL actual sin sumar una entrada al historial. */
export function useParamUrl(clave: string): [string | null, (v: string | null) => void] {
  const [params, setParams] = useSearchParams()
  const valor = params.get(clave)
  const poner = useCallback(
    (v: string | null) =>
      setParams(
        (prev) => {
          const n = new URLSearchParams(prev)
          if (v) n.set(clave, v)
          else n.delete(clave)
          return n
        },
        { replace: true }
      ),
    [clave, setParams]
  )
  return [valor, poner]
}
