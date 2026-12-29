import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { aplicarMeta } from '../shared/lib/seo'

/** Pone el titulo, la descripcion, el canonico y robots de la pantalla actual (shared/lib/seo.ts). */
export function MetaRuta() {
  const { pathname } = useLocation()
  useEffect(() => aplicarMeta(pathname), [pathname])
  return null
}
