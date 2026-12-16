import { describe, expect, it } from 'vitest'
import {
  agruparPorSemana,
  bloqueFecha,
  DIA_MS,
  lunesDe,
  partesFalta,
  rangoSemana,
  ritmoMedio,
  textoEmpieza,
} from '../contexts/eventos/infrastructure/eventos'
import type { Evento } from '../mocks/data'

/* Reglas del rediseno de Eventos (mismos casos que EventosSemanaTest en Android). */
const ms = (a: number, m: number, d: number, h = 6) => new Date(a, m - 1, d, h).getTime()
const ev = (id: string, inicioMs?: number) => ({ id, inicioMs }) as Evento

describe('eventos por semana', () => {
  it('cuenta regresiva', () => {
    const ahora = ms(2026, 12, 16, 10)
    expect(partesFalta(ahora + 2 * DIA_MS + 7 * 3_600_000 + 30 * 60_000, ahora)).toEqual({
      dias: 2,
      horas: 7,
      minutos: 30,
    })
    expect(partesFalta(ahora - 1000, ahora)).toEqual({ dias: 0, horas: 0, minutos: 0 })
    expect(textoEmpieza(ahora + 2 * DIA_MS + 7 * 3_600_000, ahora)).toBe('Empieza en 2 d 7 h')
    expect(textoEmpieza(ahora + 3 * 3_600_000, ahora)).toBe('Empieza en 3 h')
    expect(textoEmpieza(ahora + 10_000, ahora)).toBe('Empieza en 1 min')
    expect(textoEmpieza(ahora, ahora)).toBe('Ya empezó')
  })

  it('rango de la semana y bloque de fecha', () => {
    expect(rangoSemana(lunesDe(ms(2026, 12, 16)))).toBe('lun 14 – dom 20')
    expect(rangoSemana(lunesDe(ms(2026, 12, 30)))).toBe('lun 28 dic – dom 3 ene')
    expect(bloqueFecha(ms(2026, 12, 19))).toEqual({ dia: 'SÁB', numero: 19 })
  })

  it('agrupa relativo a hoy', () => {
    const g = agruparPorSemana(
      [
        ev('a', ms(2026, 12, 19)),
        ev('b', ms(2026, 12, 21)),
        ev('c', ms(2026, 12, 20)),
        ev('d', ms(2027, 1, 5)),
        ev('e', ms(2026, 12, 9)),
        ev('f'),
      ],
      ms(2026, 12, 16, 10),
    )
    expect(g.map((x) => x.nombre)).toEqual([
      'Esta semana',
      'Próxima semana',
      'Semana del 4 de enero',
      'Semana pasada',
      'Sin fecha',
    ])
    expect(g[0]!.eventos.map((x) => x.id)).toEqual(['a', 'c'])
    expect(g[0]!.rango).toBe('lun 14 – dom 20')
    expect(g.at(-1)!.rango).toBeNull()
  })

  it('ritmo medio solo con distancia', () => {
    expect(
      ritmoMedio([
        { segundos: 1500, distanciaKm: 5 },
        { segundos: 600, distanciaKm: 0 },
      ]),
    ).toBe(300)
    expect(ritmoMedio([{ segundos: 200, distanciaKm: 0.5 }])).toBeNull()
    expect(ritmoMedio([])).toBeNull()
  })
})
