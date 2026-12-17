import { formatearMs, formatearRitmo, Unidades } from '../../../shared/lib/geo'
import { ritmoPromedio } from './runTracker'

/**
 * Objetivo que se elige en Correr y se sigue en la carrera. Libre = sin meta.
 * Igual que ObjetivoCarrera en Android: se guarda en prefs.objetivoTipo y prefs.objetivoValor
 * (metros, segundos o segundos por km segun el tipo).
 */
export type TipoObjetivo = 'libre' | 'distancia' | 'tiempo' | 'ritmo'

export interface ObjetivoCarrera {
  tipo: TipoObjetivo
  valor: number
}

export const TIPOS_OBJETIVO: { tipo: Exclude<TipoObjetivo, 'libre'>; titulo: string }[] = [
  { tipo: 'distancia', titulo: 'Distancia' },
  { tipo: 'tiempo', titulo: 'Tiempo' },
  { tipo: 'ritmo', titulo: 'Ritmo' },
]

const TIPOS: TipoObjetivo[] = ['libre', 'distancia', 'tiempo', 'ritmo']

export function objetivoDe(tipo: string | undefined, valor: number | undefined): ObjetivoCarrera {
  const t = TIPOS.find((x) => x === tipo) ?? 'libre'
  return { tipo: t, valor: Math.max(0, Math.round(valor ?? 0)) }
}

export const objetivoActivo = (o: ObjetivoCarrera) => o.tipo !== 'libre' && o.valor > 0

/** Valores por defecto al elegir un tipo: 6 km, 30 min y un ritmo algo mas rapido que el habitual. */
export function objetivoPredeterminado(
  tipo: TipoObjetivo,
  ritmoMedio: number | null
): ObjetivoCarrera {
  switch (tipo) {
    case 'distancia':
      return { tipo, valor: 6000 }
    case 'tiempo':
      return { tipo, valor: 30 * 60 }
    case 'ritmo':
      return { tipo, valor: ritmoMedio != null ? Math.max(180, ritmoMedio - 10) : 330 }
    default:
      return { tipo: 'libre', valor: 0 }
  }
}

/** Paso de los botones menos y mas, con su minimo y maximo (los mismos que en Android). */
export function rangoObjetivo(tipo: TipoObjetivo): { paso: number; min: number; max: number } {
  switch (tipo) {
    case 'distancia':
      return { paso: 1000, min: 1000, max: 42000 }
    case 'tiempo':
      return { paso: 5 * 60, min: 10 * 60, max: 300 * 60 }
    case 'ritmo':
      return { paso: 5, min: 150, max: 900 }
    default:
      return { paso: 0, min: 0, max: 0 }
  }
}

export function cambiarObjetivo(o: ObjetivoCarrera, pasos: number): ObjetivoCarrera {
  const { paso, min, max } = rangoObjetivo(o.tipo)
  return { ...o, valor: Math.min(max, Math.max(min, o.valor + pasos * paso)) }
}

/** Texto corto del valor: "6 km", "30 min", "5:30". */
export function textoObjetivo(o: ObjetivoCarrera, metricas: boolean): string {
  switch (o.tipo) {
    case 'distancia': {
      const decimales = o.valor % 1000 === 0 && metricas ? 0 : 1
      return `${Unidades.texto(o.valor / 1000, metricas, decimales)} ${Unidades.etiquetaDistancia(metricas)}`
    }
    case 'tiempo':
      return `${Math.floor(o.valor / 60)} min`
    case 'ritmo':
      return formatearRitmo(Unidades.ritmo(o.valor, metricas))
    default:
      return 'Sin meta'
  }
}

interface Avance {
  segundos: number
  distanciaKm: number
}

/** Progreso de 0 a 1; el ritmo no se acumula, asi que no tiene progreso. */
export function progresoObjetivo(o: ObjetivoCarrera, e: Avance): number | null {
  if (!objetivoActivo(o)) return null
  if (o.tipo === 'distancia') return Math.min(1, Math.max(0, (e.distanciaKm * 1000) / o.valor))
  if (o.tipo === 'tiempo') return Math.min(1, Math.max(0, e.segundos / o.valor))
  return null
}

/** "Faltan 3,66 km", "Faltan 12:30", "Vas 6:21, 0:51 más lento". */
export function estadoObjetivo(o: ObjetivoCarrera, e: Avance, metricas: boolean): string {
  if (!objetivoActivo(o)) return ''
  if (o.tipo === 'distancia') {
    const falta = o.valor / 1000 - e.distanciaKm
    return falta <= 0
      ? 'Objetivo cumplido'
      : `Faltan ${Unidades.texto(falta, metricas)} ${Unidades.etiquetaDistancia(metricas)}`
  }
  if (o.tipo === 'tiempo') {
    const falta = o.valor - e.segundos
    return falta <= 0 ? 'Objetivo cumplido' : `Faltan ${formatearMs(Math.ceil(falta))}`
  }
  const actual = ritmoPromedio(e)
  if (actual == null || actual <= 0) return 'Aún sin ritmo'
  const vas = formatearRitmo(Unidades.ritmo(actual, metricas))
  const d = actual - o.valor
  return d > 0 ? `Vas ${vas}, ${formatearMs(d)} más lento` : `Vas ${vas}, en ritmo`
}
