import type { Ruta } from '../../../mocks/data'
import { haversineM, type PuntoGps } from '../../../shared/lib/geo'

const distM = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  haversineM(a.lat, a.lng, b.lat, b.lng)

/** Distancia maxima (m) entre la salida de la carrera y la de la ruta (igual que 035_ruta_sugerida). */
export const RADIO_SALIDA_M = 300

/**
 * Ruta oficial o de la comunidad que corrio esta carrera: salio a menos de 300 m de la salida de la
 * ruta y la distancia se parece (15 % o medio km). Se calcula en el cliente porque route_runs solo
 * deja ver las corridas propias. Entre varias gana la oficial y luego la de distancia mas parecida.
 */
export function rutaDeCarrera(
  puntos: { lat: number; lng: number }[],
  distanciaKm: number,
  rutas: Ruta[]
): Ruta | null {
  const salida = puntos[0]
  if (!salida || distanciaKm <= 0) return null
  let mejor: { r: Ruta; dif: number } | null = null
  for (const r of rutas) {
    const inicio = r.puntos?.[0]
    if (!inicio || r.distanciaKm <= 0) continue
    if (distM(salida, inicio) > RADIO_SALIDA_M) continue
    const dif = Math.abs(distanciaKm - r.distanciaKm)
    if (dif > Math.max(0.5, r.distanciaKm * 0.15)) continue
    const puntaje = dif - (r.oficial ? 1000 : 0)
    if (!mejor || puntaje < mejor.dif) mejor = { r, dif: puntaje }
  }
  return mejor?.r ?? null
}

/** Logro corto que se muestra como chip sobre el mapa; null si la carrera no tiene uno. */
export function logroCarrera(distanciaKm: number, desnivelM = 0): string | null {
  if (distanciaKm >= 42.195) return 'Maratón'
  if (distanciaKm >= 21.0975) return 'Media maratón'
  if (desnivelM >= 300) return `Montaña +${Math.round(desnivelM)} m`
  if (distanciaKm >= 15) return 'Fondo largo'
  if (distanciaKm >= 10) return 'Más de 10 km'
  return null
}

export interface TramoRitmo {
  a: { lat: number; lng: number }
  b: { lat: number; lng: number }
  /** 0 = lo mas lento de la carrera, 1 = lo mas rapido. */
  t: number
}

/**
 * Tramos del trazo coloreados por ritmo. Junta los puntos en unos 40 tramos, mide la velocidad de
 * cada uno y la escala entre el percentil 10 y el 90 para que un punto raro no apague el resto.
 * Sin tiempos en los puntos devuelve null (el mapa se pinta con un solo degradado).
 */
export function tramosPorRitmo(puntos: PuntoGps[], maxTramos = 40): TramoRitmo[] | null {
  if (puntos.length < 3) return null
  const conTiempo = puntos.every((p) => Number.isFinite(p.tiempoMs))
  if (!conTiempo || puntos[puntos.length - 1].tiempoMs - puntos[0].tiempoMs <= 0) return null
  const paso = Math.max(1, Math.ceil((puntos.length - 1) / maxTramos))
  const crudos: { a: PuntoGps; b: PuntoGps; v: number }[] = []
  for (let i = 0; i < puntos.length - 1; i += paso) {
    const a = puntos[i]
    const b = puntos[Math.min(puntos.length - 1, i + paso)]
    let m = 0
    for (let k = i; k < Math.min(puntos.length - 1, i + paso); k++)
      m += distM(puntos[k], puntos[k + 1])
    const s = (b.tiempoMs - a.tiempoMs) / 1000
    crudos.push({ a, b, v: s > 0 ? m / s : 0 })
  }
  const orden = crudos.map((c) => c.v).sort((x, y) => x - y)
  const p = (q: number) => orden[Math.min(orden.length - 1, Math.floor(q * (orden.length - 1)))]
  const [lento, rapido] = [p(0.1), p(0.9)]
  const rango = rapido - lento
  return crudos.map((c) => ({
    a: { lat: c.a.lat, lng: c.a.lng },
    b: { lat: c.b.lat, lng: c.b.lng },
    t: rango > 0 ? Math.min(1, Math.max(0, (c.v - lento) / rango)) : 0.5,
  }))
}

/** Personas distintas que corrieron hoy (publicaciones con inicio de hoy mas quien corre en vivo). */
export function salieronHoy(
  carreras: { autor: string; inicioMs?: number }[],
  enVivo: { nombre: string }[],
  ahora: number
): number {
  const hoy = new Date(ahora)
  hoy.setHours(0, 0, 0, 0)
  const nombres = new Set(
    carreras.filter((c) => (c.inicioMs ?? 0) >= hoy.getTime()).map((c) => c.autor)
  )
  enVivo.forEach((v) => nombres.add(v.nombre))
  return nombres.size
}
