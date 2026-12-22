import { describe, expect, it } from 'vitest'
import {
  ajustarCupo,
  ajustarDistancia,
  borradorVacio,
  diasProximos,
  errorPaso,
  inicioBorrador,
} from './crearEvento'

describe('crear evento en pasos', () => {
  it('ofrece los próximos siete días empezando hoy', () => {
    const lunes = new Date(2026, 11, 21, 10, 0).getTime()
    const dias = diasProximos(lunes)
    expect(dias).toHaveLength(7)
    expect(dias[0]).toEqual({ fecha: '2026-12-21', dia: 'LUN', numero: 21 })
    expect(dias[5]).toEqual({ fecha: '2026-12-26', dia: 'SÁB', numero: 26 })
    expect(diasProximos(new Date(2026, 11, 30).getTime(), 3).map((d) => d.fecha)).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ])
  })

  it('cada paso pide solo lo suyo', () => {
    const b = borradorVacio()
    expect(errorPaso(1, b)).toMatch(/título/)
    expect(errorPaso(1, { ...b, titulo: 'Fondo' })).toBe('Elige el día')
    expect(errorPaso(1, { ...b, titulo: 'Fondo', fecha: '2026-12-27' })).toBe('Elige la hora')
    const p1 = { ...b, titulo: 'Fondo', fecha: '2026-12-27', hora: '06:30' }
    expect(errorPaso(1, p1)).toBeNull()
    expect(errorPaso(2, p1)).toMatch(/punto de encuentro/)
    expect(errorPaso(2, { ...p1, ubicacion: 'Jipiro' })).toBeNull()
    expect(errorPaso(3, { ...p1, ubicacion: 'Jipiro' })).toBeNull()
  })

  it('los botones de distancia y cupo no se salen de sus límites', () => {
    expect(ajustarDistancia(5, 1)).toBe(6)
    expect(ajustarDistancia(1, -1)).toBe(1)
    expect(ajustarDistancia(100, 1)).toBe(100)
    expect(ajustarCupo(30, 5)).toBe(35)
    expect(ajustarCupo(3, -5)).toBe(1)
  })

  it('arma el inicio con día y hora locales', () => {
    const b = { ...borradorVacio(), fecha: '2026-12-27', hora: '06:30' }
    expect(inicioBorrador(b)).toBe(new Date(2026, 11, 27, 6, 30).getTime())
    expect(inicioBorrador(borradorVacio())).toBeNull()
  })
})
