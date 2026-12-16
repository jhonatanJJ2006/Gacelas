import { describe, expect, it } from 'vitest'
import type { Ruta } from '../mocks/data'
import {
  logroCarrera,
  rutaDeCarrera,
  salieronHoy,
  tramosPorRitmo,
} from '../contexts/comunidad/domain/comunidadSemana'
import { posicionSemanal, type FilaRanking } from '../contexts/comunidad/domain/ranking'
import type { PuntoGps } from '../shared/lib/geo'

const ruta = (id: string, lat: number, km: number, oficial = false): Ruta => ({
  id,
  nombre: id,
  distanciaKm: km,
  dificultad: 'Fácil' as Ruta['dificultad'],
  elevacionM: 0,
  descripcion: '',
  autorId: 'x',
  oficial,
  puntos: [
    { lat, lng: -79.2 },
    { lat: lat + 0.01, lng: -79.2 },
  ],
})

describe('rutaDeCarrera', () => {
  const salida = [{ lat: -4.0, lng: -79.2 }]
  it('reconoce la ruta por la salida (300 m) y una distancia parecida', () => {
    expect(rutaDeCarrera(salida, 5.2, [ruta('cerca', -4.001, 5)])?.id).toBe('cerca')
    expect(rutaDeCarrera(salida, 5.2, [ruta('lejos', -4.01, 5)])).toBeNull()
    expect(rutaDeCarrera(salida, 9, [ruta('corta', -4.0, 5)])).toBeNull()
  })
  it('prefiere la ruta oficial', () => {
    const r = rutaDeCarrera(salida, 5, [
      ruta('comunidad', -4.0, 5),
      ruta('oficial', -4.0, 5.4, true),
    ])
    expect(r?.id).toBe('oficial')
  })
  it('sin puntos no hay ruta', () => {
    expect(rutaDeCarrera([], 5, [ruta('a', -4, 5)])).toBeNull()
  })
})

describe('posicionSemanal', () => {
  const filas: FilaRanking[] = [
    { nombre: 'Andrea Ruiz', km: 52.3, propio: false },
    { nombre: 'Caro Vega', km: 17.3, propio: false },
    { nombre: 'Yo', km: 14.2, propio: true },
  ]
  it('da tu puesto y cuanto te falta para pasar al de delante', () => {
    const p = posicionSemanal(filas)!
    expect(p.puesto).toBe(3)
    expect(p.siguiente?.nombre).toBe('Caro Vega')
    expect(p.siguiente?.faltaKm).toBeCloseTo(3.2, 5)
  })
  it('primero no tiene a nadie delante', () => {
    expect(posicionSemanal([{ nombre: 'Yo', km: 3, propio: true }])?.siguiente).toBeNull()
  })
})

describe('tramosPorRitmo', () => {
  const punto = (i: number, s: number): PuntoGps => ({
    lat: -4 + i * 0.0001,
    lng: -79.2,
    tiempoMs: s * 1000,
    precisionM: 5,
    altitudM: 2100,
  })
  it('marca rapido el tramo que se corre en menos tiempo', () => {
    // 10 m por punto: primero a 10 s por punto (lento) y luego a 3 s (rapido).
    const puntos = Array.from({ length: 21 }, (_, i) =>
      punto(i, i <= 10 ? i * 10 : 100 + (i - 10) * 3)
    )
    const t = tramosPorRitmo(puntos, 20)!
    expect(t[0].t).toBeLessThan(t[t.length - 1].t)
  })
  it('sin tiempos devuelve null', () => {
    const puntos = [punto(0, 0), punto(1, 0), punto(2, 0)]
    expect(tramosPorRitmo(puntos)).toBeNull()
  })
})

describe('logros y salidas de hoy', () => {
  it('logroCarrera', () => {
    expect(logroCarrera(21.2)).toBe('Media maratón')
    expect(logroCarrera(8, 350)).toBe('Montaña +350 m')
    expect(logroCarrera(5)).toBeNull()
  })
  it('salieronHoy cuenta personas distintas de hoy y en vivo', () => {
    const ahora = new Date(2026, 11, 16, 18).getTime()
    const hoy = new Date(2026, 11, 16, 7).getTime()
    const ayer = new Date(2026, 11, 15, 7).getTime()
    expect(
      salieronHoy(
        [
          { autor: 'Ana', inicioMs: hoy },
          { autor: 'Ana', inicioMs: hoy + 1 },
          { autor: 'Luis', inicioMs: ayer },
        ],
        [{ nombre: 'Mateo' }],
        ahora
      )
    ).toBe(2)
  })
})
