import { inicioDia, inicioSemana } from '../../../shared/kernel/estadisticas'
import { rachaEnRiesgo, type Racha } from '../../../shared/kernel/rachas'

export const HITOS_RACHA = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365] as const
export const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const

export type FaseRacha = 'encendida' | 'riesgo' | 'apagada'

export interface DiaSemanaRacha {
  letra: string
  corrio: boolean
  hoy: boolean
  futuro: boolean
}

export interface VistaRachaDatos {
  fase: FaseRacha
  dias: number
  semana: DiaSemanaRacha[]
  hito: number
  faltan: number
  /** 0 a 1: avance desde el hito anterior hasta el proximo. */
  avanceHito: number
  titulo: string
  mensaje: string
}

/** Proximo hito estrictamente mayor que la racha (o el ultimo si ya los paso todos). */
export function proximoHito(dias: number): { hito: number; anterior: number } {
  const i = HITOS_RACHA.findIndex((h) => h > dias)
  if (i === -1) return { hito: dias + 100 - (dias % 100), anterior: dias - (dias % 100) }
  return { hito: HITOS_RACHA[i], anterior: i === 0 ? 0 : HITOS_RACHA[i - 1] }
}

/** Datos de la vista de racha: fase, semana con los dias encendidos, hito y mensaje. */
export function vistaRacha(
  r: Racha,
  inicios: number[],
  ahoraMs: number = Date.now()
): VistaRachaDatos {
  const hoy = inicioDia(ahoraMs)
  const lunes = inicioSemana(ahoraMs)
  const dias = new Set(inicios.map(inicioDia))
  const semana = DIAS_CORTOS.map((letra, i) => {
    const d = new Date(lunes)
    d.setDate(d.getDate() + i)
    const ms = d.getTime()
    return { letra, corrio: dias.has(ms), hoy: ms === hoy, futuro: ms > hoy }
  })
  const fase: FaseRacha =
    r.diaria <= 0 ? 'apagada' : rachaEnRiesgo(r, ahoraMs) ? 'riesgo' : 'encendida'
  const { hito, anterior } = proximoHito(r.diaria)
  const faltan = Math.max(0, hito - r.diaria)
  const avanceHito = Math.min(1, Math.max(0, (r.diaria - anterior) / Math.max(1, hito - anterior)))
  const plural = (n: number) => (n === 1 ? 'día' : 'días')
  const titulo =
    fase === 'apagada'
      ? 'Enciende tu racha'
      : fase === 'riesgo'
        ? 'Tu racha se apaga hoy'
        : r.diaria >= 7
          ? 'Estás en llamas'
          : 'Racha encendida'
  const mensaje =
    fase === 'apagada'
      ? r.mejorDiaria > 0
        ? 'Tu mejor racha fue de ' +
          r.mejorDiaria +
          ' ' +
          plural(r.mejorDiaria) +
          '. Corre hoy y empieza una nueva.'
        : 'Corre hoy aunque sean 2 km y empieza a sumar días seguidos.'
      : fase === 'riesgo'
        ? 'Aún no corres hoy. Sal antes de medianoche para no perder ' +
          r.diaria +
          ' ' +
          plural(r.diaria) +
          '.'
        : 'Hoy ya sumaste. Vuelve mañana para llegar a ' +
          (r.diaria + 1) +
          ' ' +
          plural(r.diaria + 1) +
          '.'
  return { fase, dias: r.diaria, semana, hito, faltan, avanceHito, titulo, mensaje }
}
