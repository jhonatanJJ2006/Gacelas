import type { Evento } from '../../../mocks/data'

export const TIPOS_EVENTO = {
  grupal: 'Carrera grupal',
  carrera: 'Competencia',
  entrenamiento: 'Entrenamiento',
} as const

export type TipoEvento = keyof typeof TIPOS_EVENTO

export interface EstadoEvento {
  inscritos: number
  enEspera: number
  cupo: number | null
  miEstado: 'going' | 'waitlist' | null
  miPosicion: number | null
}

export function textoCupo(e: EstadoEvento) {
  if (e.cupo == null) return `${e.inscritos} inscritos`
  const libres = Math.max(e.cupo - e.inscritos, 0)
  return libres > 0
    ? `${e.inscritos}/${e.cupo} · ${libres} ${libres === 1 ? 'cupo libre' : 'cupos libres'}`
    : `Lleno · ${e.enEspera} en espera`
}

export interface DiaCalendario {
  fecha: Date
  delMes: boolean
  eventos: Evento[]
}

const clave = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

/** Semanas (lunes a domingo) del mes con los eventos de cada dia. */
export function calendarioMes(anio: number, mes: number, eventos: Evento[]): DiaCalendario[][] {
  const porDia = new Map<string, Evento[]>()
  for (const e of eventos) {
    if (e.inicioMs == null) continue
    const k = clave(new Date(e.inicioMs))
    porDia.set(k, [...(porDia.get(k) ?? []), e])
  }
  const primero = new Date(anio, mes, 1)
  const inicio = new Date(anio, mes, 1 - ((primero.getDay() + 6) % 7))
  const semanas: DiaCalendario[][] = []
  const d = new Date(inicio)
  do {
    const semana: DiaCalendario[] = []
    for (let i = 0; i < 7; i++) {
      semana.push({
        fecha: new Date(d),
        delMes: d.getMonth() === mes,
        eventos: porDia.get(clave(d)) ?? [],
      })
      d.setDate(d.getDate() + 1)
    }
    semanas.push(semana)
  } while (d.getMonth() === mes)
  return semanas
}

export interface CorredorEvento {
  sesionId: string
  usuarioId: string
  nombre: string
  distanciaM: number
  segundos: number
  lat: number | null
  lng: number | null
  oculto: boolean
  terminado: boolean
  puntos: { lat: number; lng: number }[]
}

/** Clasificacion: mas distancia primero; a igual distancia, menos tiempo. */
export const clasificacion = (c: CorredorEvento[]) =>
  [...c].sort((a, b) => b.distanciaM - a.distanciaM || a.segundos - b.segundos)

/** Posicion de cada corredor en la repeticion (fraccion 0..1 del recorrido de cada uno). */
export function posicionesRepeticion(c: CorredorEvento[], t: number) {
  return c
    .filter((x) => x.puntos.length > 0)
    .map((x) => {
      const i = Math.min(x.puntos.length - 1, Math.floor(t * (x.puntos.length - 1)))
      return { usuarioId: x.usuarioId, nombre: x.nombre, ...x.puntos[i] }
    })
}

/** Une eventos de la base con los de ejemplo sin duplicar ids (gana la base). */
export function unirEventos(base: Evento[], ejemplo: Evento[]): Evento[] {
  const ids = new Set(base.map((e) => e.id))
  return [...base, ...ejemplo.filter((e) => !ids.has(e.id))]
}
export { colorCorredor } from '../../../shared/lib/colores'

export const DIA_MS = 86_400_000

/** Dias, horas y minutos que faltan para el inicio (todo en 0 si ya empezo). */
export function partesFalta(inicioMs: number, ahora = Date.now()) {
  const d = Math.max(0, inicioMs - ahora)
  return {
    dias: Math.floor(d / DIA_MS),
    horas: Math.floor((d % DIA_MS) / 3_600_000),
    minutos: Math.floor((d % 3_600_000) / 60_000),
  }
}

/** "Empieza en 2 d 7 h", "Empieza en 3 h", "Empieza en 40 min" o "Ya empezó". */
export function textoEmpieza(inicioMs: number, ahora = Date.now()) {
  if (inicioMs <= ahora) return 'Ya empezó'
  const { dias, horas, minutos } = partesFalta(inicioMs, ahora)
  if (dias > 0) return `Empieza en ${dias} d ${horas} h`
  if (horas > 0) return `Empieza en ${horas} h`
  return `Empieza en ${Math.max(1, minutos)} min`
}

/** Lunes 00:00 (hora local) de la semana del instante. */
export function lunesDe(ms: number) {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

const DIA_CORTO = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MES_CORTO = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
]

/** Rango de la semana que empieza en ese lunes: "lun 14 – dom 20" o "lun 28 dic – dom 3 ene". */
export function rangoSemana(lunesMs: number) {
  const ini = new Date(lunesMs)
  const fin = new Date(lunesMs)
  fin.setDate(fin.getDate() + 6)
  const mismoMes = ini.getMonth() === fin.getMonth()
  const dia = (f: Date, conMes: boolean) =>
    `${DIA_CORTO[f.getDay()]} ${f.getDate()}${conMes ? ` ${MES_CORTO[f.getMonth()]}` : ''}`
  return `${dia(ini, !mismoMes)} – ${dia(fin, !mismoMes)}`
}

/** Dia corto y numero para el bloque de fecha de las portadas: { dia: 'SÁB', numero: 19 }. */
export function bloqueFecha(ms: number) {
  const f = new Date(ms)
  return { dia: DIA_CORTO[f.getDay()]!.toUpperCase(), numero: f.getDate() }
}

export interface GrupoSemana {
  nombre: string
  /** "lun 14 – dom 20"; null para los eventos sin fecha. */
  rango: string | null
  eventos: Evento[]
}

/** Agrupa por semana relativa a hoy: Esta semana, Próxima semana, Semana pasada o la del lunes. */
export function agruparPorSemana(eventos: Evento[], ahora = Date.now()): GrupoSemana[] {
  const base = lunesDe(ahora)
  const grupos = new Map<string, GrupoSemana>()
  for (const e of eventos) {
    let nombre = 'Sin fecha'
    let rango: string | null = null
    if (e.inicioMs != null) {
      const lunes = lunesDe(e.inicioMs)
      const dif = Math.round((lunes - base) / (7 * DIA_MS))
      rango = rangoSemana(lunes)
      nombre =
        dif === 0
          ? 'Esta semana'
          : dif === 1
            ? 'Próxima semana'
            : dif === -1
              ? 'Semana pasada'
              : `Semana del ${new Date(lunes).getDate()} de ${MES_LARGO[new Date(lunes).getMonth()]}`
    }
    const g = grupos.get(nombre) ?? { nombre, rango, eventos: [] }
    g.eventos.push(e)
    grupos.set(nombre, g)
  }
  return [...grupos.values()]
}

const MES_LARGO = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** Ritmo medio (s/km) de las carreras guardadas, o null si no hay distancia registrada. */
export function ritmoMedio(carreras: { segundos: number; distanciaKm: number }[]) {
  const km = carreras.reduce((s, c) => s + (c.distanciaKm > 0 ? c.distanciaKm : 0), 0)
  const seg = carreras.reduce((s, c) => s + (c.distanciaKm > 0 ? c.segundos : 0), 0)
  return km >= 1 && seg > 0 ? seg / km : null
}
