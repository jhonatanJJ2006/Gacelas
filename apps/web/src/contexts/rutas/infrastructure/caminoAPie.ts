// Camino a pie por calles hasta el inicio de la ruta con el OSRM de FOSSGIS
// (routing.openstreetmap.de, perfil a pie): gratis, sin clave, datos de OpenStreetMap (ODbL).
// Es el mismo servicio con el que se trazaron las rutas oficiales (scripts/rutas-loja).
// Su uso justo pide pocas consultas (maximo una por segundo), por eso la app solo pide al empezar
// y cuando el corredor se aparta del camino (debePedirCamino). Si falla, se usa la linea recta.
import type { Coordenada } from '../../../shared/lib/mapas'
import type { CaminoCalles } from '../domain/guia'

export const URL_OSRM_A_PIE = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/'
export const TIMEOUT_CAMINO_MS = 6000
/** Lo que el mapa debe mostrar cuando dibuja un camino del servicio. */
export const ATRIBUCION_CAMINO = 'Camino a pie: © OpenStreetMap, OSRM (FOSSGIS)'

const coord = (c: Coordenada) => `${c.lng.toFixed(6)},${c.lat.toFixed(6)}`

export function urlCaminoAPie(desde: Coordenada, hasta: Coordenada): string {
  return `${URL_OSRM_A_PIE}${coord(desde)};${coord(hasta)}?overview=full&geometries=geojson`
}

/** Puntos del camino en la respuesta de OSRM, o null si no hay un camino usable. */
export function leerCamino(json: unknown): Coordenada[] | null {
  const r = json as {
    code?: unknown
    routes?: { geometry?: { coordinates?: unknown } }[]
  } | null
  if (r?.code !== 'Ok') return null
  const coordenadas = r.routes?.[0]?.geometry?.coordinates
  if (!Array.isArray(coordenadas)) return null
  const puntos = coordenadas
    .filter(
      (c): c is [number, number] =>
        Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])
    )
    .map(([lng, lat]) => ({ lat, lng }))
  return puntos.length >= 2 ? puntos : null
}

/** Pide el camino a pie; devuelve null si no hay red, el servicio falla o tarda demasiado. */
export async function buscarCaminoAPie(
  desde: Coordenada,
  hasta: Coordenada,
  f: typeof fetch = fetch,
  timeoutMs = TIMEOUT_CAMINO_MS
): Promise<CaminoCalles | null> {
  const ctrl = new AbortController()
  const reloj = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await f(urlCaminoAPie(desde, hasta), { signal: ctrl.signal })
    if (!r.ok) return null
    const puntos = leerCamino(await r.json())
    return puntos ? { puntos, destino: { lat: hasta.lat, lng: hasta.lng } } : null
  } catch {
    return null
  } finally {
    clearTimeout(reloj)
  }
}
