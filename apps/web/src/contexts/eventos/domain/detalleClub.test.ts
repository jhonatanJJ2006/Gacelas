import { describe, expect, it } from 'vitest'
import {
  haceCuanto,
  iniciales,
  kmSemanaClub,
  proximaSalida,
  textoCorrenAqui,
  textoMiRol,
} from './detalleClub'

// Martes 22 de diciembre de 2026, 07:00 (hora local).
const MARTES = new Date(2026, 11, 22, 7, 0).getTime()

describe('detalle de club', () => {
  it('calcula la próxima salida con los días y la hora del grupo', () => {
    // Martes 06:00 ya pasó: la siguiente es el sábado 26.
    expect(proximaSalida([2, 6], '06:00', MARTES)).toMatchObject({ dia: 'SÁB', numero: 26 })
    // Martes 18:30 todavía no: es hoy.
    expect(proximaSalida([2], '18:30', MARTES)).toMatchObject({ dia: 'MAR', numero: 22 })
    // Solo martes y ya pasó: el próximo martes.
    expect(proximaSalida([2], '06:00', MARTES)).toMatchObject({ dia: 'MAR', numero: 29 })
    // Sin hora cuenta hoy.
    expect(proximaSalida([2], null, MARTES)).toMatchObject({ numero: 22 })
    expect(proximaSalida([], '06:00', MARTES)).toBeNull()
    expect(proximaSalida([7], '06:00', MARTES)).toMatchObject({ dia: 'DOM', numero: 27 })
  })

  it('arma las iniciales, quiénes corren y los km', () => {
    expect(iniciales('Diego Vera Paz')).toBe('DV')
    expect(iniciales('ana')).toBe('A')
    expect(iniciales('  ')).toBe('?')
    expect(textoCorrenAqui(['Ana Torres', 'Luis Ríos', 'Carla'], 48)).toBe(
      'Ana, Luis y 46 más corren aquí'
    )
    expect(textoCorrenAqui(['Ana Torres', 'Luis'], 2)).toBe('Ana y Luis corren aquí')
    expect(textoCorrenAqui(['Ana Torres'], 1)).toBe('Ana corre aquí')
    expect(textoCorrenAqui([], 0)).toBe('')
    expect(kmSemanaClub([{ km: 41.2 }, { km: 48.64 }, { km: 33 }])).toBe(122.8)
  })

  it('nombra el rol y el tiempo de cada publicación', () => {
    expect(textoMiRol('owner', 'grupo')).toBe('Eres fundador')
    expect(textoMiRol('member', 'comunidad')).toBe('Eres parte')
    expect(haceCuanto(MARTES - 2 * 3600_000, MARTES)).toBe('hace 2 h')
    expect(haceCuanto(MARTES - 30 * 3600_000, MARTES)).toBe('ayer')
    expect(haceCuanto(MARTES - 5 * 60_000, MARTES)).toBe('hace 5 min')
  })
})
