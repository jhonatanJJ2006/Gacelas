import { describe, expect, it } from 'vitest'
import {
  agruparPorMes,
  carrerasConRecord,
  carrerasDeLaZona,
  numeroNivel,
  tendenciaPct,
  tramosRitmo,
} from '../contexts/identidad/ui/perfil/perfilVista'
import type { CarreraGuardada } from '../shared/kernel/tipos'
import type { PuntoGps } from '../shared/lib/geo'

const c = (id: string, km: number, seg: number, inicioMs = 86_400_000, puntos: PuntoGps[] = []) =>
  ({
    id,
    titulo: id,
    inicioMs,
    segundos: seg,
    distanciaKm: km,
    puntos,
  }) as unknown as CarreraGuardada

describe('perfilVista (mismas reglas que Android PerfilVistaTest)', () => {
  it('nivel por km acumulados', () => {
    expect([0, 30, 150, 800].map(numeroNivel)).toEqual([1, 2, 3, 4])
  })

  it('cada récord queda en la carrera con mejor ritmo a esa distancia', () => {
    const r = carrerasConRecord([
      c('lenta', 10, 3600),
      c('rapida', 5.2, 1400),
      c('larga', 21.2, 7000),
    ])
    expect(r.get('rapida')).toBe('5K')
    expect(r.get('larga')).toBe('21K')
    expect(r.has('lenta')).toBe(false)
  })

  it('los tramos separan lo rápido de lo lento', () => {
    const paso = 50 / 111_320
    let t = 0
    const puntos = Array.from({ length: 41 }, (_, i) => {
      if (i > 0) t += i <= 20 ? 12_000 : 24_000
      return { lat: -4 + i * paso, lng: -79.2, tiempoMs: t } as PuntoGps
    })
    const tramos = tramosRitmo(puntos)
    expect(tramos.length).toBeGreaterThanOrEqual(6)
    expect(tramos[0]!.lentitud).toBeLessThan(0.2)
    expect(tramos.at(-1)!.lentitud).toBeGreaterThan(0.8)
  })

  it('la portada solo junta las carreras de la zona de la última', () => {
    const loja = [
      { lat: -4, lng: -79.2, tiempoMs: 0 },
      { lat: -4.01, lng: -79.2, tiempoMs: 1000 },
    ] as PuntoGps[]
    const quito = [
      { lat: -0.2, lng: -78.5, tiempoMs: 0 },
      { lat: -0.21, lng: -78.5, tiempoMs: 1000 },
    ] as PuntoGps[]
    // El historial llega ordenado de la más nueva a la más vieja.
    const l = [
      c('sin', 3, 900, 4),
      c('c', 3, 900, 3, loja),
      c('b', 3, 900, 2, quito),
      c('a', 3, 900, 1, loja),
    ]
    expect(carrerasDeLaZona(l).map((x) => x.id)).toEqual(['c', 'a'])
  })

  it('tendencia y meses', () => {
    expect(tendenciaPct(12, 10)).toBe(20)
    expect(tendenciaPct(5, 0)).toBeNull()
    const ahora = Date.UTC(2026, 11, 16, 12)
    const grupos = agruparPorMes(
      [c('d', 5, 1500, Date.UTC(2026, 11, 10, 12)), c('n', 5, 1500, Date.UTC(2026, 10, 3, 12))],
      ahora
    )
    expect(grupos).toHaveLength(2)
  })
})
