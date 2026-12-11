import type { CarreraGuardada } from '../../../../shared/kernel/tipos'

export interface FilaComparativa {
  clave: 'distancia' | 'ritmo' | 'desnivel'
  /** Valor de esta carrera y promedio de las demas (km, s/km, m). */
  valor: number
  promedio: number
  /** Diferencia relativa en %; positiva cuando esta carrera fue mejor (en ritmo, mas rapida). */
  mejora: number
}

const ritmoDe = (c: Pick<CarreraGuardada, 'segundos' | 'distanciaKm'>) =>
  c.distanciaKm > 0.01 ? c.segundos / c.distanciaKm : null

/**
 * Compara una carrera con el promedio de las ultimas [n] otras carreras: distancia, ritmo y
 * desnivel. Devuelve null si no hay con que comparar.
 */
export function compararConPromedio(
  c: CarreraGuardada,
  todas: CarreraGuardada[],
  n = 10
): FilaComparativa[] | null {
  const otras = todas
    .filter((x) => x.id !== c.id && x.distanciaKm > 0.01)
    .sort((a, b) => b.inicioMs - a.inicioMs)
    .slice(0, n)
  if (otras.length === 0) return null
  const prom = (f: (x: CarreraGuardada) => number) =>
    otras.reduce((s, x) => s + f(x), 0) / otras.length
  const rel = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : 0)
  const filas: FilaComparativa[] = []
  const pd = prom((x) => x.distanciaKm)
  filas.push({
    clave: 'distancia',
    valor: c.distanciaKm,
    promedio: pd,
    mejora: rel(c.distanciaKm, pd),
  })
  const r = ritmoDe(c)
  if (r != null) {
    const pr = prom((x) => ritmoDe(x) ?? 0)
    // En ritmo, menos segundos por km es mejor.
    filas.push({ clave: 'ritmo', valor: r, promedio: pr, mejora: -rel(r, pr) })
  }
  const pe = prom((x) => x.desnivelM)
  filas.push({ clave: 'desnivel', valor: c.desnivelM, promedio: pe, mejora: rel(c.desnivelM, pe) })
  return filas
}
