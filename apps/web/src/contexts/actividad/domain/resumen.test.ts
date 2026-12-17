import { describe, expect, it } from 'vitest'
import type { Parcial } from '../../../shared/kernel/tipos'
import type { PuntoGps } from '../../../shared/lib/geo'
import { contraMedia, elevacion, kilometros, marcasKm, puntosDelKm, subidaMasDura } from './resumen'

// Recta hacia el norte: 0,0001 grados de latitud son unos 11,1 m.
const PASO_M = 11.119
const recta = (metros: number, altura: (m: number) => number): PuntoGps[] =>
  Array.from({ length: Math.round(metros / PASO_M) + 1 }, (_, i) => ({
    lat: -4 + i * 0.0001,
    lng: -79.2,
    tiempoMs: i * 3000,
    precisionM: 5,
    altitudM: altura(i * PASO_M),
  }))

const parcial = (numero: number, segundos: number, distanciaKm = 1): Parcial => ({
  numero,
  distanciaKm,
  segundos,
  manual: false,
})

describe('resumen de la carrera', () => {
  // Km 1 llano, km 2 sube 30 m, km 3 baja 20 m.
  const altura = (m: number) =>
    m < 1000 ? 2100 : m < 2000 ? 2100 + (m - 1000) * 0.03 : 2130 - (m - 2000) * 0.02
  const puntos = recta(3000, altura)
  const parciales = [parcial(1, 330), parcial(2, 360), parcial(3, 310)]

  it('cada km trae su ritmo, su desnivel y el mejor', () => {
    const kms = kilometros(parciales, puntos)
    expect(kms.map((k) => k.ritmoSegKm)).toEqual([330, 360, 310])
    expect(kms[0].subidaM).toBe(0)
    expect(kms[1].subidaM).toBeGreaterThanOrEqual(28)
    expect(kms[2].bajadaM).toBeGreaterThanOrEqual(18)
    expect(kms.find((k) => k.mejor)?.numero).toBe(3)
    expect(kms[2].lentitud).toBe(0)
    expect(kms[1].lentitud).toBe(1)
  })

  it('el tramo final corto no gana el mejor km', () => {
    const kms = kilometros([...parciales, parcial(4, 60, 0.24)], puntos)
    expect(kms.find((k) => k.mejor)?.numero).toBe(3)
  })

  it('las vueltas manuales no son kilometros', () => {
    expect(kilometros([{ ...parcial(1, 300), manual: true }], puntos)).toEqual([])
  })

  it('el ruido del GPS no suma desnivel', () => {
    const ruido = recta(1000, (m) => 2100 + (Math.round(m / PASO_M) % 2 ? 1.5 : 0))
    expect(elevacion(ruido)).toMatchObject({ subidaM: 0, bajadaM: 0 })
  })

  it('elevacion total, maxima y minima', () => {
    const e = elevacion(puntos)!
    expect(e.subidaM).toBeGreaterThanOrEqual(28)
    expect(e.bajadaM).toBeGreaterThanOrEqual(18)
    expect(e.maxM).toBe(2130)
    expect(e.minM).toBe(2100)
    expect(elevacion([puntos[0]])).toBeNull()
  })

  it('la subida mas dura es el km 2', () => {
    expect(subidaMasDura(kilometros(parciales, puntos))?.numero).toBe(2)
    expect(
      subidaMasDura(
        kilometros(
          parciales,
          recta(3000, () => 2100)
        )
      )
    ).toBeNull()
  })

  it('marca donde termina cada km completo', () => {
    const marcas = marcasKm(puntos)
    expect(marcas.map((m) => m.km)).toEqual([1, 2, 3].slice(0, marcas.length))
    expect(marcas.length).toBeGreaterThanOrEqual(2)
    expect(marcas[0].lat).toBeCloseTo(-4 + 1000 / PASO_M / 10000, 4)
  })

  it('los puntos de un km van de su inicio a su fin', () => {
    const kms = kilometros(parciales, puntos)
    const km2 = puntosDelKm(puntos, kms, 2)
    expect(km2.length).toBeGreaterThan(80)
    expect(km2[0].lat).toBeGreaterThan(puntos[80].lat)
    expect(puntosDelKm(puntos, kms, 9)).toEqual([])
  })

  it('contra la media', () => {
    expect(contraMedia(320, 331)).toBe(-11)
  })
})
