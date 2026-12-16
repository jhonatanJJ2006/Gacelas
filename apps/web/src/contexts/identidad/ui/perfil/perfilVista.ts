import { inicioSemana } from '../../../../shared/kernel/estadisticas'
import type { CarreraGuardada } from '../../../../shared/kernel/tipos'
import { distanciaPuntos, type PuntoGps } from '../../../../shared/lib/geo'

/*
 * Cuentas de la pantalla de Perfil (sin React): periodos, tendencias, carreras por mes, tramos
 * de ritmo para pintar el mapa de cada carrera y siglas de las medallas.
 */

export const SEMANA_MS = 7 * 86_400_000

export const PERIODOS = [
  ['4 sem', 4],
  ['12 sem', 12],
  ['Año', 52],
  ['Todo', 0],
] as const
export type Periodo = (typeof PERIODOS)[number][0]

export const semanasDe = (p: Periodo) => PERIODOS.find(([x]) => x === p)![1]

/** Carreras del periodo elegido (semanas hacia atras desde hoy; 0 = todas). */
export function carrerasDelPeriodo(c: CarreraGuardada[], semanas: number, ahora = Date.now()) {
  if (!semanas) return c
  const desde = inicioSemana(ahora) - (semanas - 1) * SEMANA_MS
  return c.filter((x) => x.inicioMs >= desde)
}

/** Carreras del periodo anterior del mismo largo (para la tendencia); vacio con "Todo". */
export function carrerasPeriodoAnterior(
  c: CarreraGuardada[],
  semanas: number,
  ahora = Date.now()
) {
  if (!semanas) return []
  const hasta = inicioSemana(ahora) - (semanas - 1) * SEMANA_MS
  const desde = hasta - semanas * SEMANA_MS
  return c.filter((x) => x.inicioMs >= desde && x.inicioMs < hasta)
}

export interface Totales {
  carreras: number
  km: number
  segundos: number
  desnivelM: number
  /** s/km o null sin distancia. */
  ritmo: number | null
}

export function totales(c: CarreraGuardada[]): Totales {
  const km = c.reduce((s, x) => s + x.distanciaKm, 0)
  const segundos = c.reduce((s, x) => s + x.segundos, 0)
  return {
    carreras: c.length,
    km,
    segundos,
    desnivelM: c.reduce((s, x) => s + x.desnivelM, 0),
    ritmo: km > 0.01 ? Math.round(segundos / km) : null,
  }
}

/** Cambio en % respecto al periodo anterior, redondeado; null si antes no hubo nada. */
export function tendenciaPct(actual: number, anterior: number): number | null {
  if (anterior <= 0) return null
  return Math.round(((actual - anterior) / anterior) * 100)
}

/** Km por semana de las ultimas `n` semanas (la ultima es la actual). */
export function kmPorSemanas(c: CarreraGuardada[], n: number, ahora = Date.now()) {
  const actual = inicioSemana(ahora)
  return Array.from({ length: n }, (_, i) => {
    const desde = actual - (n - 1 - i) * SEMANA_MS
    const d = new Date(desde)
    return {
      etiqueta: `${d.getDate()}/${d.getMonth() + 1}`,
      km: c
        .filter((x) => x.inicioMs >= desde && x.inicioMs < desde + SEMANA_MS)
        .reduce((s, x) => s + x.distanciaKm, 0),
    }
  })
}

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

export interface GrupoMes {
  clave: string
  titulo: string
  carreras: CarreraGuardada[]
  km: number
}

/**
 * Agrupa carreras (ya ordenadas, la mas nueva primero) por mes. El año solo se muestra si no
 * es el actual.
 */
export function agruparPorMes(c: CarreraGuardada[], ahora = Date.now()): GrupoMes[] {
  const anio = new Date(ahora).getFullYear()
  const grupos: GrupoMes[] = []
  for (const x of c) {
    const d = new Date(x.inicioMs)
    const clave = `${d.getFullYear()}-${d.getMonth()}`
    let g = grupos.at(-1)
    if (!g || g.clave !== clave) {
      g = {
        clave,
        titulo: MESES[d.getMonth()]! + (d.getFullYear() === anio ? '' : ` ${d.getFullYear()}`),
        carreras: [],
        km: 0,
      }
      grupos.push(g)
    }
    g.carreras.push(x)
    g.km += x.distanciaKm
  }
  return grupos
}

/** "Hoy", "Ayer" o el dia de la semana con fecha corta, mas la hora (17:42). */
export function cuandoCorriste(ms: number, ahora = Date.now()): string {
  const d = new Date(ms)
  const hora = d.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false })
  const dias = Math.round((inicioDiaLocal(ahora) - inicioDiaLocal(ms)) / 86_400_000)
  const dia =
    dias === 0
      ? 'Hoy'
      : dias === 1
        ? 'Ayer'
        : d
            .toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'short' })
            .replace(/\./g, '')
            .replace(/,/g, '')
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} · ${hora}`
}

const inicioDiaLocal = (ms: number) => {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export interface TramoRitmo {
  puntos: PuntoGps[]
  /** 0 = el tramo mas rapido de la carrera, 1 = el mas lento. */
  lentitud: number
}

/**
 * Parte el recorrido en tramos de unos `metros` y les asigna su ritmo relativo dentro de la
 * carrera, para pintar el mapa del mas rapido (menta) al mas lento (rosa). Sin tiempos o con
 * pocos puntos devuelve un solo tramo neutro.
 */
export function tramosRitmo(puntos: PuntoGps[], metros = 250): TramoRitmo[] {
  if (puntos.length < 2) return []
  const tramos: { puntos: PuntoGps[]; m: number; ms: number }[] = []
  let actual = { puntos: [puntos[0]!], m: 0, ms: 0 }
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1]!
    const b = puntos[i]!
    actual.puntos.push(b)
    actual.m += distanciaPuntos(a, b)
    actual.ms += Math.max(0, (b.tiempoMs ?? 0) - (a.tiempoMs ?? 0))
    if (actual.m >= metros) {
      tramos.push(actual)
      actual = { puntos: [b], m: 0, ms: 0 }
    }
  }
  if (actual.puntos.length > 1) tramos.push(actual)
  const ritmos = tramos.map((t) => (t.m > 20 && t.ms > 0 ? t.ms / t.m : null))
  const validos = ritmos.filter((r): r is number => r != null).sort((x, y) => x - y)
  if (validos.length < 2) return [{ puntos, lentitud: 0.5 }]
  // Percentiles 10 y 90 para que una pausa o un sprint no se coman toda la escala.
  const rapido = validos[Math.floor(validos.length * 0.1)]!
  const lento = validos[Math.min(validos.length - 1, Math.floor(validos.length * 0.9))]!
  return tramos.map((t, i) => ({
    puntos: t.puntos,
    lentitud:
      ritmos[i] == null || lento - rapido < 1e-9
        ? 0.5
        : Math.min(1, Math.max(0, (ritmos[i]! - rapido) / (lento - rapido))),
  }))
}

/** Color del tramo: menta (rapido) -> violeta -> rosa (lento). */
export function colorRitmo(lentitud: number): string {
  const paradas: [number, [number, number, number]][] = [
    [0, [52, 211, 153]],
    [0.5, [192, 132, 252]],
    [1, [244, 114, 182]],
  ]
  const j = lentitud <= 0.5 ? 0 : 1
  const [t0, c0] = paradas[j]!
  const [t1, c1] = paradas[j + 1]!
  const f = (lentitud - t0) / (t1 - t0)
  const c = c0.map((v, k) => Math.round(v + (c1[k]! - v) * f))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

/**
 * Carreras que se ven juntas en la portada: las que empiezan a menos de ~30 km de la ultima
 * (si corriste en otra ciudad no se encoge todo el mapa).
 */
export function carrerasDeLaZona(c: CarreraGuardada[], max = 48): CarreraGuardada[] {
  const conTrazo = c.filter((x) => x.puntos.length > 1)
  const ref = conTrazo[0]?.puntos[0]
  if (!ref) return []
  return conTrazo
    .filter((x) => {
      const p = x.puntos[0]!
      return Math.abs(p.lat - ref.lat) < 0.3 && Math.abs(p.lng - ref.lng) < 0.3
    })
    .slice(0, max)
}

/** Texto corto dentro de cada medalla (5, 1.ª, 7d, 6:00); null usa el icono del logro. */
const SIGLAS: Record<string, string> = {
  km_5: '5',
  km_10: '10',
  km_15: '15',
  km_21: '21',
  km_42: '42',
  total_50: '50',
  total_100: '100',
  total_500: '500',
  total_1000: '1K',
  primera_carrera: '1.ª',
  racha_3: '3d',
  racha_7: '7d',
  racha_30: '30d',
  carreras_10: '10',
  carreras_50: '50',
  semanas_meta_4: '4s',
  ritmo_6: '6:00',
  ritmo_5: '5:00',
  ritmo_430: '4:30',
}
export const siglaLogro = (codigo: string): string | null => SIGLAS[codigo] ?? null

/** Numero del nivel (1 a 4) segun km acumulados, con los umbrales de progresoNivel. */
export const numeroNivel = (km: number) => (km >= 500 ? 4 : km >= 150 ? 3 : km >= 30 ? 2 : 1)

const DISTANCIAS_TARJETA: [string, number][] = [
  ['5K', 5],
  ['10K', 10],
  ['21K', 21.0975],
]

/**
 * Carrera duena de cada récord (mismo calculo que records(): tiempo estimado a esa distancia).
 * Devuelve id de carrera -> la distancia mas larga de la que tiene el récord.
 */
export function carrerasConRecord(c: CarreraGuardada[]): Map<string, string> {
  const res = new Map<string, string>()
  for (const [etiqueta, km] of DISTANCIAS_TARJETA) {
    let mejor: CarreraGuardada | null = null
    for (const x of c)
      if (x.distanciaKm >= km && x.segundos > 0)
        if (!mejor || x.segundos / x.distanciaKm < mejor.segundos / mejor.distanciaKm) mejor = x
    if (mejor) res.set(mejor.id, etiqueta)
  }
  return res
}
