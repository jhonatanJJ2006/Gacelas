import type { Parcial } from '../../../shared/kernel/tipos'
import { distanciaPuntos, type PuntoGps } from '../../../shared/lib/geo'
import { parcialesPorKm } from './analisis'

/**
 * Cuentas del resumen al terminar una carrera: cada kilometro con su ritmo y su desnivel,
 * el perfil de altura, la subida mas dura y donde cae cada kilometro en el mapa.
 */

/** Cambios de altura menores que esto se toman como ruido del GPS. */
export const UMBRAL_DESNIVEL_M = 2

export interface KmResumen {
  numero: number
  distanciaKm: number
  segundos: number
  ritmoSegKm: number
  subidaM: number
  bajadaM: number
  /** 0 es el kilometro mas rapido de la carrera y 1 el mas lento. */
  lentitud: number
  mejor: boolean
}

export interface ElevacionResumen {
  subidaM: number
  bajadaM: number
  maxM: number
  minM: number
}

interface Tramo {
  metros: number
  altitudM: number | null
}

/** Distancia acumulada (m) y altura de cada punto. */
function recorrido(puntos: PuntoGps[]): Tramo[] {
  let metros = 0
  return puntos.map((p, i) => {
    if (i > 0) metros += distanciaPuntos(puntos[i - 1], p)
    return { metros, altitudM: p.altitudM ?? null }
  })
}

/**
 * Subida y bajada entre dos distancias. Con histeresis: un cambio cuenta cuando se aleja
 * UMBRAL_DESNIVEL_M de la ultima altura aceptada, asi el ruido no suma metros.
 */
function desnivelEntre(tramos: Tramo[], desdeM: number, hastaM: number) {
  let subida = 0
  let bajada = 0
  let base: number | null = null
  for (const t of tramos) {
    if (t.altitudM == null || t.metros < desdeM || t.metros > hastaM) continue
    if (base == null) {
      base = t.altitudM
      continue
    }
    const d = t.altitudM - base
    if (Math.abs(d) < UMBRAL_DESNIVEL_M) continue
    if (d > 0) subida += d
    else bajada -= d
    base = t.altitudM
  }
  return { subidaM: Math.round(subida), bajadaM: Math.round(bajada) }
}

/** Cada kilometro (y el tramo final) con su ritmo, su desnivel y lo rapido que fue. */
export function kilometros(parciales: Parcial[], puntos: PuntoGps[]): KmResumen[] {
  const km = parcialesPorKm(parciales)
  if (km.length === 0) return []
  const tramos = recorrido(puntos)
  const ritmos = km.map((p) => p.segundos / p.distanciaKm)
  // El tramo final corto no compite por el mejor kilometro: su ritmo engana.
  const completos = km.map((p, i) => (p.distanciaKm >= 0.95 ? ritmos[i] : Infinity))
  const rapido = Math.min(...(completos.some(isFinite) ? completos : ritmos))
  const lento = Math.max(...ritmos)
  let inicioM = 0
  return km.map((p, i) => {
    const finM = inicioM + p.distanciaKm * 1000
    const des = desnivelEntre(tramos, inicioM, finM)
    inicioM = finM
    const r = ritmos[i]
    return {
      numero: p.numero,
      distanciaKm: p.distanciaKm,
      segundos: p.segundos,
      ritmoSegKm: r,
      ...des,
      lentitud: lento - rapido < 1 ? 0 : Math.min(Math.max((r - rapido) / (lento - rapido), 0), 1),
      mejor: r === rapido,
    }
  })
}

/** Subida y bajada de toda la carrera, y la altura maxima y minima. null sin alturas. */
export function elevacion(puntos: PuntoGps[]): ElevacionResumen | null {
  const alturas = puntos.map((p) => p.altitudM).filter((a): a is number => a != null)
  if (alturas.length < 2) return null
  const tramos = recorrido(puntos)
  const total = tramos[tramos.length - 1].metros
  return {
    ...desnivelEntre(tramos, 0, total),
    maxM: Math.round(Math.max(...alturas)),
    minM: Math.round(Math.min(...alturas)),
  }
}

/** El kilometro con mas subida, si sube al menos 5 m. */
export function subidaMasDura(kms: KmResumen[]): KmResumen | null {
  let peor: KmResumen | null = null
  for (const k of kms) if (k.subidaM >= 5 && (!peor || k.subidaM > peor.subidaM)) peor = k
  return peor
}

/** Donde termina cada kilometro completo, para marcarlo en el mapa. */
export function marcasKm(puntos: PuntoGps[]): { km: number; lat: number; lng: number }[] {
  const tramos = recorrido(puntos)
  const marcas: { km: number; lat: number; lng: number }[] = []
  let siguiente = 1000
  for (let i = 1; i < puntos.length; i++) {
    while (tramos[i].metros >= siguiente) {
      const a = tramos[i - 1].metros
      const t = tramos[i].metros === a ? 0 : (siguiente - a) / (tramos[i].metros - a)
      marcas.push({
        km: siguiente / 1000,
        lat: puntos[i - 1].lat + (puntos[i].lat - puntos[i - 1].lat) * t,
        lng: puntos[i - 1].lng + (puntos[i].lng - puntos[i - 1].lng) * t,
      })
      siguiente += 1000
    }
  }
  return marcas
}

/** Los puntos del kilometro `numero` (el 1 va de 0 a 1000 m), para resaltarlo. */
export function puntosDelKm(puntos: PuntoGps[], kms: KmResumen[], numero: number): PuntoGps[] {
  const i = kms.findIndex((k) => k.numero === numero)
  if (i < 0) return []
  const desdeM = kms.slice(0, i).reduce((s, k) => s + k.distanciaKm * 1000, 0)
  const hastaM = desdeM + kms[i].distanciaKm * 1000
  const tramos = recorrido(puntos)
  return puntos.filter((_, j) => tramos[j].metros >= desdeM - 1 && tramos[j].metros <= hastaM + 1)
}

/** Diferencia de ritmo contra la media, en segundos por km (negativo es mas rapido). */
export const contraMedia = (ritmoSegKm: number, mediaSegKm: number) =>
  Math.round(ritmoSegKm - mediaSegKm)

export const SENSACIONES = [
  { valor: 1, texto: 'Muy mal', icono: 'sentiment_very_dissatisfied' },
  { valor: 2, texto: 'Mal', icono: 'sentiment_dissatisfied' },
  { valor: 3, texto: 'Normal', icono: 'sentiment_neutral' },
  { valor: 4, texto: 'Bien', icono: 'sentiment_satisfied' },
  { valor: 5, texto: 'Genial', icono: 'sentiment_very_satisfied' },
] as const
