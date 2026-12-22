import type { Parcial } from '../../../shared/kernel/tipos'
import { duracionTotalSeg, type ConfigIntervalos } from './intervalos'

/** Reglas de la pantalla del cronometro (Libre, Intervalos y Ritmo), iguales en Android. */

export interface VueltaComparada {
  numero: number
  segundos: number
  distanciaKm: number
  /** Segundos frente a la vuelta anterior del mismo tipo (positivo = mas lenta). */
  diferencia: number | null
  mejor: boolean
}

/** Vueltas de un tipo (manuales o kilometros) con su diferencia y la mejor marcada. */
export function vueltasComparadas(parciales: Parcial[], manual: boolean): VueltaComparada[] {
  const propias = parciales.filter((p) => p.manual === manual)
  const mejorSeg = propias.length >= 2 ? Math.min(...propias.map((p) => p.segundos)) : null
  return propias.map((p, i) => ({
    numero: p.numero,
    segundos: p.segundos,
    distanciaKm: p.distanciaKm,
    diferencia: i === 0 ? null : p.segundos - propias[i - 1].segundos,
    mejor: mejorSeg != null && p.segundos === mejorSeg,
  }))
}

export interface TramoEnCurso {
  tipo: 'vuelta' | 'km'
  numero: number
  segundos: number
  /** 0..1: frente al tramo anterior; sin anterior da una vuelta por minuto. */
  progreso: number
}

/** Vuelta en curso si ya se marco alguna; si no, kilometro en curso. */
export function tramoEnCurso(segundos: number, parciales: Parcial[]): TramoEnCurso {
  const manuales = parciales.filter((p) => p.manual)
  const tipo = manuales.length > 0 ? 'vuelta' : 'km'
  const propios = tipo === 'vuelta' ? manuales : parciales.filter((p) => !p.manual)
  const usados = propios.reduce((s, p) => s + p.segundos, 0)
  const seg = Math.max(0, segundos - usados)
  const referencia = propios.length > 0 ? propios[propios.length - 1].segundos : 0
  const progreso = referencia > 0 ? Math.min(1, seg / referencia) : (seg % 60) / 60
  return { tipo, numero: propios.length + 1, segundos: seg, progreso }
}

const mmss = (seg: number) => {
  const s = Math.abs(Math.round(seg))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** "+0:09", "-0:06" o "0:00". */
export const textoDiferencia = (seg: number) =>
  seg === 0 ? '0:00' : `${seg > 0 ? '+' : '-'}${mmss(seg)}`

// ---------- Intervalos ----------

export interface Tramo {
  fase: 'trabajo' | 'descanso'
  segundos: number
}

/** Todos los tramos del entreno; la ultima ronda no lleva descanso. */
export function tramosEntreno(c: ConfigIntervalos): Tramo[] {
  const lista: Tramo[] = []
  for (let r = 1; r <= c.rondas; r++) {
    lista.push({ fase: 'trabajo', segundos: c.trabajoSeg })
    if (r < c.rondas && c.descansoSeg > 0) lista.push({ fase: 'descanso', segundos: c.descansoSeg })
  }
  return lista
}

/** Indice del tramo en curso (igual a la cantidad de tramos cuando termino). */
export function indiceTramo(c: ConfigIntervalos, transcurrido: number): number {
  const tramos = tramosEntreno(c)
  let acumulado = 0
  for (let i = 0; i < tramos.length; i++) {
    acumulado += tramos[i].segundos
    if (transcurrido < acumulado) return i
  }
  return tramos.length
}

/** Segundo en que empieza el tramo siguiente (boton Saltar). */
export function inicioTramoSiguiente(c: ConfigIntervalos, transcurrido: number): number {
  const tramos = tramosEntreno(c)
  const i = indiceTramo(c, transcurrido)
  return tramos.slice(0, Math.min(i + 1, tramos.length)).reduce((s, t) => s + t.segundos, 0)
}

/** Lo que viene despues del tramo en curso. */
export function textoTramoSiguiente(c: ConfigIntervalos, transcurrido: number): string {
  const tramos = tramosEntreno(c)
  const sig = tramos[indiceTramo(c, transcurrido) + 1]
  if (!sig) return 'Último tramo: a darlo todo'
  return sig.fase === 'trabajo'
    ? `Luego: trabajo ${mmss(sig.segundos)} fuerte`
    : `Luego: descanso ${mmss(sig.segundos)} trotando`
}

export const faltanEntreno = (c: ConfigIntervalos, transcurrido: number) =>
  Math.max(0, duracionTotalSeg(c) - transcurrido)

/** "8 × 1:30 fuerte + 1:00 suave". */
export const resumenEntreno = (c: ConfigIntervalos) =>
  c.descansoSeg > 0
    ? `${c.rondas} × ${mmss(c.trabajoSeg)} fuerte + ${mmss(c.descansoSeg)} suave`
    : `${c.rondas} × ${mmss(c.trabajoSeg)} fuerte sin descanso`

export const ajustarTrabajo = (c: ConfigIntervalos, d: number) =>
  Math.min(1800, Math.max(10, c.trabajoSeg + d))
export const ajustarDescanso = (c: ConfigIntervalos, d: number) =>
  Math.min(900, Math.max(0, c.descansoSeg + d))
export const ajustarRondas = (c: ConfigIntervalos, d: number) =>
  Math.min(50, Math.max(1, c.rondas + d))

// ---------- Ritmo ----------

/** Segundos de margen a cada lado del objetivo que cuentan como "en ritmo". */
export const MARGEN_RITMO_SEG = 10

export interface LecturaRitmo {
  estado: 'sin-dato' | 'dentro' | 'lento' | 'rapido'
  /** -1 = muy lento (izquierda), 0 = en el objetivo, 1 = muy rapido (derecha). */
  aguja: number
  texto: string
}

export function lecturaRitmo(actual: number | null, objetivo: number): LecturaRitmo {
  if (actual == null)
    return { estado: 'sin-dato', aguja: 0, texto: 'Empieza a correr para medir tu ritmo' }
  const d = actual - objetivo
  const aguja = Math.max(-1, Math.min(1, -d / 30))
  const s = Math.abs(d)
  if (s <= MARGEN_RITMO_SEG)
    return {
      estado: 'dentro',
      aguja,
      texto:
        d === 0
          ? 'Vas justo en tu ritmo'
          : `Vas ${s} s más ${d > 0 ? 'lento' : 'rápido'}: dentro del margen`,
    }
  return d > 0
    ? { estado: 'lento', aguja, texto: `Vas ${s} s más lento: sube un poco` }
    : { estado: 'rapido', aguja, texto: `Vas ${s} s más rápido: baja un poco` }
}

export const ajustarObjetivoRitmo = (o: number, d: number) => Math.min(900, Math.max(150, o + d))
export const ajustarPasos = (bpm: number, d: number) => Math.min(220, Math.max(100, bpm + d))
