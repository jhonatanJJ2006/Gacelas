import { describe, expect, it } from 'vitest'
import {
  calcular,
  caminoAlInicio,
  debePedirCamino,
  ESPERA_CAMINO_MS,
  ESPERA_TRAS_FALLO_MS,
  haciaDonde,
  restoDelCamino,
  type CaminoCalles,
} from '../contexts/rutas/domain/guia'
import {
  buscarCaminoAPie,
  leerCamino,
  urlCaminoAPie,
} from '../contexts/rutas/infrastructure/caminoAPie'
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

/** Camino por calles desde 880 m al sur del inicio: este, norte y oeste (unos 1,5 km). */
const aqui = { lat: -3.9826, lng: -79.2017 }
const calles: CaminoCalles = {
  puntos: [aqui, { lat: -3.9826, lng: -79.199 }, { lat: -3.9746, lng: -79.199 }, ruta[0]],
  destino: ruta[0],
}

describe('camino al inicio por calles', () => {
  it('sin camino usa la linea recta', () => {
    const c = caminoAlInicio(ruta, aqui)!
    expect(c.porCalles).toBe(false)
    expect(c.linea).toEqual([aqui, ruta[0]])
  })

  it('con camino mide y dibuja lo que queda por las calles', () => {
    const c = caminoAlInicio(ruta, aqui, calles)!
    expect(c.porCalles).toBe(true)
    expect(Math.round(c.distanciaM / 100)).toBe(15)
    expect(haciaDonde(c.rumbo)).toBe('hacia el este')
    expect(c.linea[0]).toEqual(aqui)
    expect(c.linea.at(-1)).toEqual(ruta[0])
    expect(c.minutosCaminando).toBe(18)
  })

  it('a mitad de camino solo dibuja lo que falta', () => {
    const p = { lat: -3.979, lng: -79.199 }
    const resto = restoDelCamino(calles.puntos, p)
    expect(resto[0]).toEqual(p)
    expect(resto).toHaveLength(3)
    const c = caminoAlInicio(ruta, p, calles)!
    expect(haciaDonde(c.rumbo)).toBe('hacia el norte')
    expect(Math.round(c.distanciaM / 10) * 10).toBe(790)
  })

  it('si el corredor se aparta del camino vuelve a la recta y pide otro', () => {
    const lejos = { lat: -3.9826, lng: -79.205 }
    expect(caminoAlInicio(ruta, lejos, calles)!.porCalles).toBe(false)
    expect(debePedirCamino(calles, ruta[0], lejos, { ms: 0, fallo: false }, ESPERA_CAMINO_MS)).toBe(
      true
    )
  })

  it('el camino de otra ruta no sirve', () => {
    const otra = { ...calles, destino: ruta[2] }
    expect(caminoAlInicio(ruta, aqui, otra)!.porCalles).toBe(false)
  })

  it('pide pocas veces: espera entre pedidos y mas tras un fallo', () => {
    expect(debePedirCamino(null, ruta[0], aqui, null, 0)).toBe(true)
    expect(debePedirCamino(null, ruta[0], aqui, { ms: 0, fallo: true }, 30_000)).toBe(false)
    expect(debePedirCamino(null, ruta[0], aqui, { ms: 0, fallo: true }, ESPERA_TRAS_FALLO_MS)).toBe(
      true
    )
    // En el camino no se vuelve a pedir.
    expect(debePedirCamino(calles, ruta[0], aqui, { ms: 0, fallo: false }, 120_000)).toBe(false)
    // Junto al inicio basta la recta.
    expect(debePedirCamino(null, ruta[0], { lat: -3.9748, lng: -79.2017 }, null, 0)).toBe(false)
  })
})

describe('servicio de camino a pie', () => {
  it('arma la consulta con longitud y latitud', () => {
    expect(urlCaminoAPie(aqui, ruta[0])).toBe(
      'https://routing.openstreetmap.de/routed-foot/route/v1/foot/-79.201700,-3.982600;-79.201700,-3.974600?overview=full&geometries=geojson'
    )
  })

  it('lee la geometria y descarta respuestas sin camino', () => {
    expect(
      leerCamino({
        code: 'Ok',
        routes: [
          {
            geometry: {
              coordinates: [
                [-79.2, -3.98],
                [-79.21, -3.97],
              ],
            },
          },
        ],
      })
    ).toEqual([
      { lat: -3.98, lng: -79.2 },
      { lat: -3.97, lng: -79.21 },
    ])
    expect(leerCamino({ code: 'NoRoute', routes: [] })).toBeNull()
    expect(leerCamino({ code: 'Ok', routes: [{ geometry: { coordinates: [[1, 2]] } }] })).toBeNull()
    expect(leerCamino(null)).toBeNull()
  })

  it('sin red o con error devuelve null', async () => {
    const sinRed = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
    expect(await buscarCaminoAPie(aqui, ruta[0], sinRed)).toBeNull()
    const error = (() => Promise.resolve(new Response('', { status: 429 }))) as typeof fetch
    expect(await buscarCaminoAPie(aqui, ruta[0], error)).toBeNull()
  })
})
