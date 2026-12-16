import { describe, expect, it } from 'vitest'
import { calcular, caminoAlInicio, haciaDonde } from '../contexts/rutas/domain/guia'
import { FiltroGps } from '../shared/lib/filtroGps'

/** Ruta de Loja: baja al sur unos 1.6 km y gira a la izquierda. */
const ruta = [
  { lat: -3.9746, lng: -79.2017 },
  { lat: -3.988, lng: -79.2075 },
  { lat: -3.999, lng: -79.201 },
]

describe('guia de ruta', () => {
  it('anuncia el primer giro desde el inicio', () => {
    const g = calcular(ruta, ruta[0])!
    expect(g.texto).toBe('Gira a la izquierda')
    expect(Math.round(g.hastaGiroM / 100)).toBe(16)
    expect(g.llegada).toBe(false)
  })

  it('reconoce la llegada al final', () => {
    expect(calcular(ruta, ruta[2])!.llegada).toBe(true)
  })

  it('mide el desvio cuando el corredor se sale de la linea', () => {
    expect(calcular(ruta, { lat: -3.9746, lng: -79.195 })!.desvioM).toBeGreaterThan(50)
  })

  it('indica como llegar al inicio', () => {
    const c = caminoAlInicio(ruta, { lat: -3.9826, lng: -79.2017 })!
    expect(Math.round(c.distanciaM / 10) * 10).toBe(880)
    expect(haciaDonde(c.rumbo)).toBe('hacia el norte')
    expect(c.llegaste).toBe(false)
    expect(caminoAlInicio(ruta, { lat: -3.9747, lng: -79.2017 })!.llegaste).toBe(true)
  })
})

describe('FiltroGps', () => {
  it('suaviza una lectura ruidosa sin perder al corredor', () => {
    const f = new FiltroGps()
    f.procesar({ lat: -4, lng: -79.2, tiempoMs: 0, precisionM: 5 })
    // Una lectura mala un segundo despues apenas mueve el punto.
    const r = f.procesar({ lat: -4.001, lng: -79.2, tiempoMs: 1000, precisionM: 40 })
    expect(r.lat).toBeGreaterThan(-4.0002)
  })
})
