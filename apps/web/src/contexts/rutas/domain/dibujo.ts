import { haversineM } from '../../../shared/lib/geo'
import type { Dificultad } from '../../../mocks/data'
import type { Coordenada } from './rutas'

/** Ritmo que se usa para estimar el tiempo cuando no hay carreras guardadas (6:00 /km). */
export const RITMO_POR_DEFECTO = 360

/** Agrega la salida al final para cerrar la vuelta (si no está cerrada ya). */
export function cerrarVuelta(p: Coordenada[]): Coordenada[] {
  if (p.length < 2) return p
  const a = p[0]
  const z = p[p.length - 1]
  if (haversineM(a.lat, a.lng, z.lat, z.lng) < 15) return p
  return [...p, a]
}

/** Vuelve por el mismo camino hasta la salida. */
export function idaYVuelta(p: Coordenada[]): Coordenada[] {
  if (p.length < 2) return p
  return [...p, ...p.slice(0, -1).reverse()]
}

/** Puntos donde se cumple cada kilómetro entero del trazo, para marcarlos en el mapa. */
export function marcasKm(p: Coordenada[]): Coordenada[] {
  const marcas: Coordenada[] = []
  let acumulado = 0
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]
    const b = p[i]
    const tramo = haversineM(a.lat, a.lng, b.lat, b.lng)
    while (tramo > 0 && acumulado + tramo >= (marcas.length + 1) * 1000) {
      const t = ((marcas.length + 1) * 1000 - acumulado) / tramo
      marcas.push({
        lat: +(a.lat + (b.lat - a.lat) * t).toFixed(6),
        lng: +(a.lng + (b.lng - a.lng) * t).toFixed(6),
      })
    }
    acumulado += tramo
  }
  return marcas
}

/** Dificultad que se sugiere por distancia y subida; la persona puede cambiarla. */
export function dificultadSugerida(km: number, subidaM: number): Dificultad {
  if (km > 12 || subidaM > 300) return 'Difícil'
  if (km < 6 && subidaM < 100) return 'Fácil'
  return 'Moderado'
}

/** Minutos que tomaría a un ritmo (s/km); sin ritmo, a 6:00 /km. */
export const minutosARitmo = (km: number, ritmoSegKm: number | null) =>
  Math.max(0, Math.round((km * (ritmoSegKm ?? RITMO_POR_DEFECTO)) / 60))

/** Trazo con historial para deshacer y rehacer cada cambio (un punto, cerrar la vuelta, borrar). */
export interface Trazo {
  puntos: Coordenada[]
  atras: Coordenada[][]
  adelante: Coordenada[][]
}

export const trazoVacio = (): Trazo => ({ puntos: [], atras: [], adelante: [] })

/** Cambia el trazo y guarda el anterior para deshacer. */
export function reemplazar(t: Trazo, puntos: Coordenada[]): Trazo {
  if (puntos === t.puntos) return t
  return { puntos, atras: [...t.atras, t.puntos], adelante: [] }
}

export const agregarPunto = (t: Trazo, p: Coordenada): Trazo => reemplazar(t, [...t.puntos, p])

export const borrar = (t: Trazo): Trazo => (t.puntos.length ? reemplazar(t, []) : t)

export function deshacer(t: Trazo): Trazo {
  const previo = t.atras[t.atras.length - 1]
  if (!previo) return t
  return { puntos: previo, atras: t.atras.slice(0, -1), adelante: [...t.adelante, t.puntos] }
}

export function rehacer(t: Trazo): Trazo {
  const siguiente = t.adelante[t.adelante.length - 1]
  if (!siguiente) return t
  return { puntos: siguiente, atras: [...t.atras, t.puntos], adelante: t.adelante.slice(0, -1) }
}
