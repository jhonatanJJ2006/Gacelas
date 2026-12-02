import { describe, expect, it } from 'vitest'
import { DURACION_S, KM_ROTULO, TOTAL_M, gradiente, trazoEn, vistaEn } from './rutaLoja'

function paradas(g: (string | number | (string | number)[])[]) {
  const nums: number[] = []
  for (let i = 3; i < g.length; i += 2) nums.push(Number(g[i]))
  return nums
}

describe('ruta de Loja del login', () => {
  it('mide unos 5.8 km de La Tebaida a Jipiro', () => {
    expect(TOTAL_M / 1000).toBeGreaterThan(5.6)
    expect(TOTAL_M / 1000).toBeLessThan(6)
    expect(KM_ROTULO).toBe('5.8')
  })

  it('dibuja, mantiene y desvanece en un bucle de 8 s', () => {
    expect(trazoEn(0, false).p).toBe(0)
    expect(trazoEn(DURACION_S * 0.5, false).p).toBeGreaterThan(0)
    expect(trazoEn(5.9, false)).toMatchObject({ p: 1, fade: 1 })
    expect(trazoEn(6.5, false).fade).toBe(1)
    expect(trazoEn(7.5, false).fade).toBeLessThan(1)
    expect(trazoEn(0.25, false).p).toBeCloseTo(trazoEn(8.25, false).p)
  })

  it('con movimiento reducido muestra el trazo completo y quieto', () => {
    const quieto = trazoEn(1.2, true)
    expect(quieto).toMatchObject({ p: 1, fade: 1, d: TOTAL_M })
    const vista = vistaEn(3, false, true)
    expect(vista.zoom).toBe(13.8)
    expect(vista.bearing).toBe(15)
    expect(vistaEn(3, false, false).zoom).not.toBe(vista.zoom)
  })

  it('el degradado de la estela tiene paradas en orden', () => {
    for (const p of [0, 0.1, 0.5, 0.9, 1]) {
      const nums = paradas(gradiente(p, 1))
      expect(nums.length).toBeGreaterThanOrEqual(2)
      for (let i = 1; i < nums.length; i++) expect(nums[i]).toBeGreaterThan(nums[i - 1])
      expect(nums[0]).toBe(0)
      expect(nums[nums.length - 1]).toBeLessThanOrEqual(1)
    }
  })
})
