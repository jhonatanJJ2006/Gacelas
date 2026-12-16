import type { PublicacionRemota } from '../../../shared/kernel/comunidad'
import { inicioSemana } from '../../../shared/kernel/semana'
import type { CarreraGuardada } from '../../../shared/kernel/tipos'

export interface FilaRanking {
  nombre: string
  km: number
  propio: boolean
}

/** Ranking de km de esta semana entre tus carreras y las publicas que puedes ver. */
export function rankingSemanal(
  propias: CarreraGuardada[],
  nombre: string,
  remotas: PublicacionRemota[],
  ahora: number,
  limite = 5
): FilaRanking[] {
  const desde = inicioSemana(ahora)
  const mapa = new Map<string, FilaRanking>()
  const sumar = (clave: string, n: string, km: number, propio: boolean) => {
    const f = mapa.get(clave) ?? { nombre: n, km: 0, propio }
    f.km += km
    mapa.set(clave, f)
  }
  propias
    .filter((c) => c.inicioMs >= desde)
    .forEach((c) => sumar('yo', nombre, c.distanciaKm, true))
  remotas
    .filter((r) => r.inicioMs >= desde)
    .forEach((r) => sumar(r.autorId, r.autor, r.distanciaKm, false))
  if (!mapa.has('yo')) mapa.set('yo', { nombre, km: 0, propio: true })
  return [...mapa.values()].sort((a, b) => b.km - a.km).slice(0, limite)
}

/** La misma semana, solo con las carreras de los miembros activos del club. */
export function rankingClub(
  propias: CarreraGuardada[],
  nombre: string,
  miId: string | null,
  remotas: PublicacionRemota[],
  miembros: { usuarioId: string }[],
  ahora: number
): FilaRanking[] {
  const ids = new Set(miembros.map((m) => m.usuarioId))
  const soy = miId != null && ids.has(miId)
  return rankingSemanal(
    soy ? propias : [],
    nombre,
    remotas.filter((r) => ids.has(r.autorId) && r.autorId !== miId),
    ahora
  ).filter((f) => soy || !f.propio)
}

export interface PosicionSemanal {
  /** Puesto (1 = primero). */
  puesto: number
  km: number
  /** A quien tienes delante y cuantos km te faltan para pasarle; null si vas primero. */
  siguiente: { nombre: string; faltaKm: number } | null
}

/** Tu puesto en la tabla completa de la semana (sin recortar a 5). */
export function posicionSemanal(filas: FilaRanking[]): PosicionSemanal | null {
  const i = filas.findIndex((f) => f.propio)
  if (i < 0) return null
  const yo = filas[i]
  const delante = i > 0 ? filas[i - 1] : null
  return {
    puesto: i + 1,
    km: yo.km,
    siguiente: delante
      ? { nombre: delante.nombre, faltaKm: Math.max(0, delante.km - yo.km) + 0.1 }
      : null,
  }
}
