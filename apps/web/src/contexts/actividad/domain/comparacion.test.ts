import { describe, expect, it } from 'vitest'
import type { PuntoGps } from '../../../shared/lib/geo'
import {
  candidatas,
  distanciaParecida,
  filtroInicial,
  kmAKm,
  mismaRuta,
  tramoClave,
  tramos,
  ventaja,
  type CarreraComparable,
} from './comparacion'

const punto = (lat: number, lng: number): PuntoGps => ({
  lat,
  lng,
  tiempoMs: 0,
  precisionM: 5,
  altitudM: null,
})

// Salida en el parque y llegada unos 550 m al este.
const SALIDA = punto(-3.99, -79.2)
const LLEGADA = punto(-3.99, -79.195)

function carrera(
  id: string,
  km: number,
  parciales: number[],
  extra: Partial<CarreraComparable & { inicioMs: number }> = {}
): CarreraComparable & { inicioMs: number } {
  const { segundos: resto = 0, ...otros } = extra
  return {
    id,
    inicioMs: 0,
    distanciaKm: km,
    segundos: parciales.reduce((s, x) => s + x, 0) + resto,
    parciales: parciales.map((s, i) => ({
      numero: i + 1,
      distanciaKm: 1,
      segundos: s,
      manual: false,
    })),
    puntos: [SALIDA, LLEGADA],
    ...otros,
  }
}

describe('comparar carreras', () => {
  it('misma ruta: misma salida, misma llegada y casi la misma distancia', () => {
    const a = carrera('a', 5.24, [341, 333])
    expect(mismaRuta(a, carrera('b', 5.3, [350]))).toBe(true)
    expect(mismaRuta(a, carrera('b', 6.2, [350]))).toBe(false)
    expect(mismaRuta(a, carrera('b', 5.24, [350], { puntos: [punto(-4.1, -79.2), LLEGADA] }))).toBe(
      false
    )
    expect(mismaRuta(a, carrera('b', 5.24, [350], { puntos: [] }))).toBe(false)
  })

  it('distancia parecida tolera un 15 %', () => {
    const a = carrera('a', 10, [])
    expect(distanciaParecida(a, carrera('b', 8.6, []))).toBe(true)
    expect(distanciaParecida(a, carrera('b', 8.4, []))).toBe(false)
  })

  it('abre en misma ruta si hay alguna y deja fuera la propia carrera', () => {
    const a = carrera('a', 5, [300], { inicioMs: 3 })
    const ruta = carrera('r', 5.1, [310], { inicioMs: 1 })
    const lejos = carrera('l', 5, [310], { inicioMs: 2, puntos: [punto(-4.2, -79.3), LLEGADA] })
    const todas = [a, ruta, lejos]
    expect(filtroInicial(a, todas)).toBe('ruta')
    expect(candidatas(a, todas, 'ruta').map((c) => c.id)).toEqual(['r'])
    expect(candidatas(a, todas, 'todas').map((c) => c.id)).toEqual(['l', 'r'])
    expect(filtroInicial(lejos, [lejos, carrera('x', 20, [])])).toBe('todas')
  })

  it('los tramos suman el pedazo final que sobra', () => {
    const c = carrera('a', 5.24, [341, 333, 312, 339, 330], { segundos: 77 })
    const t = tramos(c)
    expect(t).toHaveLength(6)
    expect(t[5]!.distanciaKm).toBeCloseTo(0.24)
    expect(t[5]!.segundos).toBe(77)
    expect(tramos(carrera('v', 5, []))).toEqual([])
  })

  it('km a km da la diferencia de ritmo y el km donde mas gano', () => {
    const a = carrera('a', 3, [341, 312, 330])
    const b = carrera('b', 3, [352, 333, 330])
    const filas = kmAKm(a, b)
    expect(filas.map((f) => f.diferencia)).toEqual([-11, -21, 0])
    expect(tramoClave(filas)?.numero).toBe(2)
  })

  it('la ventaja acumulada arranca en cero y termina en la diferencia de tiempo', () => {
    const a = carrera('a', 3, [341, 312, 330])
    const b = carrera('b', 3, [352, 333, 330])
    const serie = ventaja(a, b)
    expect(serie.map((p) => p.km)).toEqual([0, 1, 2, 3])
    expect(serie.map((p) => p.segundos)).toEqual([0, 11, 32, 32])
  })

  it('sin parciales no hay ventaja ni km a km', () => {
    const a = carrera('a', 3, [])
    expect(ventaja(a, carrera('b', 3, [300]))).toEqual([])
    expect(kmAKm(a, carrera('b', 3, [300]))).toEqual([])
  })
})
