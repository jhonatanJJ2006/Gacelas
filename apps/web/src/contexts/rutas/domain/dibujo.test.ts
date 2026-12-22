import { describe, expect, it } from 'vitest'
import {
  agregarPunto,
  borrar,
  cerrarVuelta,
  deshacer,
  dificultadSugerida,
  idaYVuelta,
  marcasKm,
  minutosARitmo,
  rehacer,
  reemplazar,
  trazoVacio,
} from './dibujo'
import { longitudKm } from './rutas'

const A = { lat: -3.99, lng: -79.2 }
const B = { lat: -3.99, lng: -79.19 }
const C = { lat: -3.98, lng: -79.19 }

describe('dibujar ruta', () => {
  it('cerrar la vuelta agrega la salida al final una sola vez', () => {
    expect(cerrarVuelta([A, B, C])).toEqual([A, B, C, A])
    expect(cerrarVuelta([A, B, C, A])).toEqual([A, B, C, A])
    expect(cerrarVuelta([A])).toEqual([A])
  })

  it('ida y vuelta regresa por el mismo camino y duplica la distancia', () => {
    const p = idaYVuelta([A, B, C])
    expect(p).toEqual([A, B, C, B, A])
    expect(longitudKm(p)).toBeCloseTo(longitudKm([A, B, C]) * 2, 5)
  })

  it('marca cada kilómetro entero del trazo', () => {
    // A-B mide unos 1,11 km y B-C otro tanto: hay dos kilómetros enteros.
    const m = marcasKm([A, B, C])
    expect(m).toHaveLength(2)
    expect(m[0].lat).toBeCloseTo(-3.99, 5)
    expect(m[0].lng).toBeGreaterThan(-79.2)
    expect(m[0].lng).toBeLessThan(-79.19)
    expect(marcasKm([A])).toEqual([])
  })

  it('sugiere la dificultad por distancia y subida', () => {
    expect(dificultadSugerida(5.2, 71)).toBe('Fácil')
    expect(dificultadSugerida(8, 120)).toBe('Moderado')
    expect(dificultadSugerida(9.4, 512)).toBe('Difícil')
    expect(dificultadSugerida(15, 50)).toBe('Difícil')
  })

  it('estima los minutos a tu ritmo o a 6:00 /km', () => {
    expect(minutosARitmo(5.24, 330)).toBe(29)
    expect(minutosARitmo(5, null)).toBe(30)
  })

  it('deshace y rehace cada cambio, también cerrar la vuelta y borrar', () => {
    let t = agregarPunto(agregarPunto(agregarPunto(trazoVacio(), A), B), C)
    t = reemplazar(t, cerrarVuelta(t.puntos))
    expect(t.puntos).toHaveLength(4)
    t = deshacer(t)
    expect(t.puntos).toEqual([A, B, C])
    t = rehacer(t)
    expect(t.puntos).toEqual([A, B, C, A])
    t = borrar(t)
    expect(t.puntos).toEqual([])
    t = deshacer(t)
    expect(t.puntos).toHaveLength(4)
    t = agregarPunto(deshacer(t), B)
    expect(rehacer(t)).toBe(t)
  })
})
