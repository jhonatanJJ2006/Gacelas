import type { TipoEvento } from './eventos'
import { validarEvento } from './validacion'

/** Lo que se va llenando en los tres pasos de Crear evento. */
export interface BorradorEvento {
  titulo: string
  descripcion: string
  tipo: TipoEvento
  /** AAAA-MM-DD en hora local. */
  fecha: string
  /** HH:MM */
  hora: string
  ubicacion: string
  distanciaKm: number
  rutaId: string | null
  conCupo: boolean
  cupo: number
}

export const borradorVacio = (): BorradorEvento => ({
  titulo: '',
  descripcion: '',
  tipo: 'grupal',
  fecha: '',
  hora: '',
  ubicacion: '',
  distanciaKm: 5,
  rutaId: null,
  conCupo: false,
  cupo: 30,
})

export type PasoCrear = 1 | 2 | 3

export const HORAS_RAPIDAS = ['05:30', '06:00', '06:30', '07:00'] as const
export const DISTANCIAS_RAPIDAS = [5, 10, 21, 42] as const

const DIAS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const dos = (n: number) => String(n).padStart(2, '0')

/** Fecha local AAAA-MM-DD. */
export const fechaLocal = (d: Date) =>
  `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

export interface DiaElegible {
  fecha: string
  /** "SÁB" */
  dia: string
  numero: number
}

/** Los próximos `n` días desde hoy para elegir con un toque. */
export function diasProximos(ahoraMs: number, n = 7): DiaElegible[] {
  const base = new Date(ahoraMs)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)
    return { fecha: fechaLocal(d), dia: DIAS[d.getDay()], numero: d.getDate() }
  })
}

const comoFormulario = (b: BorradorEvento) => ({
  titulo: b.titulo,
  fecha: b.fecha,
  hora: b.hora,
  ubicacion: b.ubicacion,
  distanciaKm: String(b.distanciaKm),
})

/** Error del paso o null. El paso 1 pide nombre, día y hora; el 2, lugar y distancia. */
export function errorPaso(paso: PasoCrear, b: BorradorEvento): string | null {
  if (paso === 1) {
    if (b.titulo.trim().length < 3) return 'El título debe tener al menos 3 caracteres'
    if (!b.fecha) return 'Elige el día'
    if (!b.hora) return 'Elige la hora'
    return null
  }
  if (paso === 2) {
    if (!b.ubicacion.trim()) return 'Indica el punto de encuentro'
    if (!(b.distanciaKm > 0 && b.distanciaKm <= 100))
      return 'La distancia debe estar entre 1 y 100 km'
    return null
  }
  return validarEvento(comoFormulario(b))
}

/** Sube o baja la distancia en pasos de 1 km, entre 1 y 100. */
export const ajustarDistancia = (km: number, delta: number) =>
  Math.min(100, Math.max(1, Math.round(km) + delta))

/** Sube o baja el cupo en pasos de 5, entre 1 y 5000. */
export const ajustarCupo = (cupo: number, delta: number) =>
  Math.min(5000, Math.max(1, cupo + delta))

/** Milisegundos del inicio, o null si falta día u hora. */
export function inicioBorrador(b: BorradorEvento): number | null {
  if (!b.fecha || !b.hora) return null
  const t = new Date(`${b.fecha}T${b.hora}`).getTime()
  return Number.isFinite(t) ? t : null
}
