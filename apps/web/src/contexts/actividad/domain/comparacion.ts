import type { Parcial } from '../../../shared/kernel/tipos'
import { distanciaPuntos, type PuntoGps } from '../../../shared/lib/geo'
import { parcialesPorKm } from './analisis'

/** Lo minimo de una carrera para compararla con otra. */
export interface CarreraComparable {
  id: string
  distanciaKm: number
  segundos: number
  parciales: Parcial[]
  puntos: PuntoGps[]
}

/** Un tramo de la carrera: los km completos y, al final, el pedazo que sobra. */
export interface TramoKm {
  numero: number
  distanciaKm: number
  segundos: number
}

/** Salida y llegada a menos de esto, en metros, cuentan como el mismo lugar. */
const RADIO_MISMO_LUGAR_M = 200
/** Diferencia de distancia aceptada para "misma ruta" y para "distancia parecida". */
const TOLERANCIA_RUTA = 0.1
const TOLERANCIA_PARECIDA = 0.15

function diferenciaRelativa(a: number, b: number): number {
  const mayor = Math.max(a, b)
  return mayor <= 0 ? 1 : Math.abs(a - b) / mayor
}

/** Misma salida, misma llegada y casi la misma distancia: se toma como la misma ruta. */
export function mismaRuta(a: CarreraComparable, b: CarreraComparable): boolean {
  if (a.puntos.length < 2 || b.puntos.length < 2) return false
  if (diferenciaRelativa(a.distanciaKm, b.distanciaKm) > TOLERANCIA_RUTA) return false
  const salida = distanciaPuntos(a.puntos[0], b.puntos[0])
  const llegada = distanciaPuntos(a.puntos[a.puntos.length - 1], b.puntos[b.puntos.length - 1])
  return salida <= RADIO_MISMO_LUGAR_M && llegada <= RADIO_MISMO_LUGAR_M
}

export function distanciaParecida(a: CarreraComparable, b: CarreraComparable): boolean {
  return diferenciaRelativa(a.distanciaKm, b.distanciaKm) <= TOLERANCIA_PARECIDA
}

export type FiltroComparar = 'ruta' | 'parecida' | 'todas'

/** Las otras carreras para el filtro elegido, las mas recientes primero. */
export function candidatas<T extends CarreraComparable & { inicioMs: number }>(
  base: T,
  todas: T[],
  filtro: FiltroComparar
): T[] {
  return todas
    .filter((c) => c.id !== base.id)
    .filter((c) =>
      filtro === 'ruta'
        ? mismaRuta(base, c)
        : filtro === 'parecida'
          ? distanciaParecida(base, c)
          : true
    )
    .sort((x, y) => y.inicioMs - x.inicioMs)
}

/** Filtro con el que abrir: la misma ruta si hay alguna, si no distancia parecida, si no todas. */
export function filtroInicial<T extends CarreraComparable & { inicioMs: number }>(
  base: T,
  todas: T[]
): FiltroComparar {
  if (candidatas(base, todas, 'ruta').length > 0) return 'ruta'
  if (candidatas(base, todas, 'parecida').length > 0) return 'parecida'
  return 'todas'
}

/**
 * Km completos (parciales automaticos) y el tramo final que sobra, si mide al menos 50 m.
 * Sin parciales no hay tramos: la carrera vieja o manual no entra en el km a km.
 */
export function tramos(c: CarreraComparable): TramoKm[] {
  const km = parcialesPorKm(c.parciales)
  if (km.length === 0) return []
  const out: TramoKm[] = km.map((p, i) => ({
    numero: i + 1,
    distanciaKm: p.distanciaKm,
    segundos: p.segundos,
  }))
  const hechoKm = km.reduce((s, p) => s + p.distanciaKm, 0)
  const hechoSeg = km.reduce((s, p) => s + p.segundos, 0)
  const restoKm = c.distanciaKm - hechoKm
  const restoSeg = c.segundos - hechoSeg
  if (restoKm >= 0.05 && restoSeg > 0) {
    out.push({ numero: km.length + 1, distanciaKm: restoKm, segundos: restoSeg })
  }
  return out
}

/** Ritmo de un tramo en segundos por km. */
export const ritmoTramo = (t: TramoKm) => t.segundos / Math.max(t.distanciaKm, 0.001)

export interface FilaKm {
  numero: number
  distanciaKm: number
  ritmoA: number
  ritmoB: number
  /** Segundos por km de A menos los de B: negativo = A fue mas rapida en ese tramo. */
  diferencia: number
}

/** Tramo por tramo mientras las dos tengan tramos. */
export function kmAKm(a: CarreraComparable, b: CarreraComparable): FilaKm[] {
  const ta = tramos(a)
  const tb = tramos(b)
  const n = Math.min(ta.length, tb.length)
  const filas: FilaKm[] = []
  for (let i = 0; i < n; i++) {
    const ra = ritmoTramo(ta[i])
    const rb = ritmoTramo(tb[i])
    filas.push({
      numero: ta[i].numero,
      distanciaKm: Math.min(ta[i].distanciaKm, tb[i].distanciaKm),
      ritmoA: ra,
      ritmoB: rb,
      diferencia: Math.round(ra - rb),
    })
  }
  return filas
}

/** Segundos que tarda en llegar a `metros` segun sus tramos (lineal dentro de cada tramo). */
function tiempoHasta(t: TramoKm[], metros: number): number {
  let seg = 0
  let resto = metros
  for (const x of t) {
    const m = x.distanciaKm * 1000
    if (resto <= m) return seg + (x.segundos * resto) / m
    seg += x.segundos
    resto -= m
  }
  return seg
}

export interface PuntoVentaja {
  km: number
  /** Segundos de ventaja de A sobre B en ese punto: positivo = A va adelante. */
  segundos: number
}

/** Ventaja acumulada de A sobre B al final de cada tramo, empezando en 0. */
export function ventaja(a: CarreraComparable, b: CarreraComparable): PuntoVentaja[] {
  const ta = tramos(a)
  const tb = tramos(b)
  if (ta.length === 0 || tb.length === 0) return []
  const fin = Math.min(
    ta.reduce((s, x) => s + x.distanciaKm, 0),
    tb.reduce((s, x) => s + x.distanciaKm, 0)
  )
  const marcas: number[] = [0]
  let acum = 0
  for (const x of ta) {
    acum += x.distanciaKm
    if (acum >= fin - 1e-6) break
    marcas.push(acum)
  }
  marcas.push(fin)
  return marcas.map((km) => ({
    km,
    segundos: Math.round(tiempoHasta(tb, km * 1000) - tiempoHasta(ta, km * 1000)),
  }))
}

/** El tramo donde A le saco mas tiempo a B, o donde menos perdio si nunca gano. */
export function tramoClave(filas: FilaKm[]): FilaKm | null {
  const completos = filas.filter((f) => f.distanciaKm >= 0.95)
  const lista = completos.length > 0 ? completos : filas
  if (lista.length === 0) return null
  return lista.reduce((m, f) => (f.diferencia < m.diferencia ? f : m))
}
