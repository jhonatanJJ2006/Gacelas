import { type Evento } from '../../../mocks/data'

/** El equipo que organiza los eventos oficiales de la app. */
export const EQUIPO_GACELAS = {
  nombre: 'Gacelas Running Team',
  usuario: 'gacelasrunningteam',
  instagram: 'https://www.instagram.com/gacelasrunningteam/',
} as const

export const esOficial = (e: Evento): boolean => !!e.oficial

/** Separa los eventos oficiales de Gacelas de los de la comunidad, sin cambiar su orden. */
export function separarOficiales(eventos: Evento[]): {
  oficiales: Evento[]
  comunidad: Evento[]
} {
  const oficiales: Evento[] = []
  const comunidad: Evento[] = []
  for (const e of eventos) (esOficial(e) ? oficiales : comunidad).push(e)
  return { oficiales, comunidad }
}

/** Enlace a la publicacion original; solo https para no abrir enlaces raros. */
export function enlaceFuente(e: Evento): string | null {
  const url = e.fuenteUrl?.trim()
  return url && /^https:\/\//i.test(url) ? url : null
}
