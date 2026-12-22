import { describe, expect, it } from 'vitest'
import type { CorredorEvento } from '../../eventos/api'
import {
  filasVisibles,
  hace,
  repeticionPorTiempo,
  resumenEvento,
  ritmoSesion,
  textoDistanciaAlPrimero,
} from './transmision'

const corredor = (
  id: string,
  distanciaM: number,
  segundos: number,
  terminado = false
): CorredorEvento => ({
  sesionId: `s-${id}`,
  usuarioId: id,
  nombre: id,
  distanciaM,
  segundos,
  lat: 0,
  lng: 0,
  oculto: false,
  terminado,
  puntos: Array.from({ length: 11 }, (_, i) => ({ lat: 0, lng: i / 1000 })),
})

describe('transmisión en vivo', () => {
  it('dice cuándo se actualizó y a qué ritmo va', () => {
    expect(hace(10_000, 22_000)).toBe('hace 12 s')
    expect(hace(0, 180_000)).toBe('hace 3 min')
    expect(hace(0, 7_300_000)).toBe('hace 2 h')
    expect(hace(null, 1)).toBe('')
    expect(ritmoSesion(3.05, 1068)).toBe(350)
    expect(ritmoSesion(0, 30)).toBeNull()
    expect(textoDistanciaAlPrimero(310)).toBe('a 310 m')
    expect(textoDistanciaAlPrimero(1470)).toBe('a 1,47 km')
  })

  it('pliega la clasificación en los tres primeros y tu fila', () => {
    const tabla = ['a', 'b', 'c', 'd', 'yo'].map((id, i) =>
      corredor(id, 5000 - i * 100, 1500, i === 1)
    )
    expect(filasVisibles(tabla, 'yo', false).map((f) => f.puesto)).toEqual([1, 2, 3, 5])
    expect(filasVisibles(tabla, 'b', false).map((f) => f.puesto)).toEqual([1, 2, 3])
    expect(filasVisibles(tabla, null, true)).toHaveLength(5)
    expect(resumenEvento(tabla)).toEqual({ corriendo: 4, terminaron: 1 })
  })

  it('la repetición avanza por tiempo y sabe quién iba primero', () => {
    // Ana corre 5 km en 25 min; Beto 6 km en 40 min: a los 20 min Ana va adelante, al final Beto.
    const tabla = [corredor('Ana', 5000, 1500), corredor('Beto', 6000, 2400)]
    const medio = repeticionPorTiempo(tabla, 0.5)
    expect(medio.total).toBe(2400)
    expect(medio.segundo).toBe(1200)
    expect(medio.lider).toBe('Ana')
    expect(medio.posiciones.find((p) => p.usuarioId === 'Ana')?.distanciaM).toBe(4000)
    expect(repeticionPorTiempo(tabla, 1).lider).toBe('Beto')
    expect(repeticionPorTiempo(tabla, 0).lider).toBeNull()
    expect(repeticionPorTiempo([], 0.5)).toMatchObject({ total: 0, lider: null })
  })
})
