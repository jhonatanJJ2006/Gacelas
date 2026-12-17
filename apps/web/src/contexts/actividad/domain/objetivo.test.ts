import { describe, expect, it } from 'vitest'
import {
  cambiarObjetivo,
  estadoObjetivo,
  objetivoActivo,
  objetivoDe,
  objetivoPredeterminado,
  progresoObjetivo,
  textoObjetivo,
} from './objetivo'

describe('objetivo de carrera', () => {
  it('lee lo guardado en prefs y cae en libre si no lo reconoce', () => {
    expect(objetivoDe('distancia', 6000)).toEqual({ tipo: 'distancia', valor: 6000 })
    expect(objetivoDe('otro', 10)).toEqual({ tipo: 'libre', valor: 10 })
    expect(objetivoDe(undefined, undefined)).toEqual({ tipo: 'libre', valor: 0 })
    expect(objetivoActivo(objetivoDe('libre', 5000))).toBe(false)
    expect(objetivoActivo(objetivoDe('tiempo', 1800))).toBe(true)
  })

  it('usa los valores de la maqueta al elegir un tipo', () => {
    expect(objetivoPredeterminado('distancia', null).valor).toBe(6000)
    expect(objetivoPredeterminado('tiempo', null).valor).toBe(1800)
    expect(objetivoPredeterminado('ritmo', null).valor).toBe(330)
    expect(objetivoPredeterminado('ritmo', 400).valor).toBe(390)
    expect(objetivoPredeterminado('ritmo', 150).valor).toBe(180)
  })

  it('sube y baja por pasos sin salirse del rango', () => {
    const d = { tipo: 'distancia' as const, valor: 1000 }
    expect(cambiarObjetivo(d, -1).valor).toBe(1000)
    expect(cambiarObjetivo(d, 1).valor).toBe(2000)
    expect(cambiarObjetivo({ tipo: 'tiempo', valor: 1800 }, 1).valor).toBe(2100)
    expect(cambiarObjetivo({ tipo: 'ritmo', valor: 900 }, 1).valor).toBe(900)
  })

  it('escribe el valor corto en km o millas', () => {
    expect(textoObjetivo({ tipo: 'distancia', valor: 6000 }, true)).toBe('6 km')
    expect(textoObjetivo({ tipo: 'distancia', valor: 6000 }, false)).toBe('3,7 mi')
    expect(textoObjetivo({ tipo: 'tiempo', valor: 1800 }, true)).toBe('30 min')
    expect(textoObjetivo({ tipo: 'ritmo', valor: 330 }, true)).toBe('5:30')
    expect(textoObjetivo({ tipo: 'libre', valor: 0 }, true)).toBe('Sin meta')
  })

  it('cuenta lo que falta en la carrera', () => {
    const dist = { tipo: 'distancia' as const, valor: 6000 }
    expect(progresoObjetivo(dist, { segundos: 600, distanciaKm: 3 })).toBe(0.5)
    expect(estadoObjetivo(dist, { segundos: 600, distanciaKm: 2.34 }, true)).toBe('Faltan 3,66 km')
    expect(estadoObjetivo(dist, { segundos: 600, distanciaKm: 6.1 }, true)).toBe(
      'Objetivo cumplido'
    )
    const tiempo = { tipo: 'tiempo' as const, valor: 1800 }
    expect(estadoObjetivo(tiempo, { segundos: 1050, distanciaKm: 3 }, true)).toBe('Faltan 12:30')
    expect(
      progresoObjetivo({ tipo: 'ritmo', valor: 330 }, { segundos: 600, distanciaKm: 2 })
    ).toBeNull()
  })

  it('compara el ritmo con el objetivo', () => {
    const ritmo = { tipo: 'ritmo' as const, valor: 330 }
    expect(estadoObjetivo(ritmo, { segundos: 0, distanciaKm: 0 }, true)).toBe('Aún sin ritmo')
    expect(estadoObjetivo(ritmo, { segundos: 762, distanciaKm: 2 }, true)).toBe(
      'Vas 6:21, 0:51 más lento'
    )
    expect(estadoObjetivo(ritmo, { segundos: 600, distanciaKm: 2 }, true)).toBe(
      'Vas 5:00, en ritmo'
    )
  })
})
