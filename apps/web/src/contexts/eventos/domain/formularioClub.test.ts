import { describe, expect, it } from 'vitest'
import { borradorVacio } from './clubes'
import {
  ajustarCupoClub,
  ajustarRitmoClub,
  errorPasoClub,
  pasosClub,
  ritmoCorto,
} from './formularioClub'

describe('formulario de club', () => {
  it('los grupos tienen tres pasos y las comunidades dos', () => {
    expect(pasosClub('grupo')).toEqual(['quienes', 'entrenamientos', 'imagen'])
    expect(pasosClub('comunidad')).toEqual(['quienes', 'imagen'])
  })

  it('el ritmo va de 15 en 15 s y el cupo de 5 en 5, dentro de sus límites', () => {
    expect(ritmoCorto(ajustarRitmoClub(330, 15))).toBe('5:45')
    expect(ajustarRitmoClub(150, -15)).toBe(150)
    expect(ajustarRitmoClub(895, 15)).toBe(900)
    expect(ritmoCorto(360)).toBe('6:00')
    expect(ajustarCupoClub(20, -5)).toBe(15)
    expect(ajustarCupoClub(3, -5)).toBe(2)
    expect(ajustarCupoClub(998, 5)).toBe(1000)
  })

  it('cada paso revisa solo lo que ya se llenó', () => {
    const b = { ...borradorVacio('grupo'), nombre: 'Trail Villonaco', hora: '25:00' }
    expect(errorPasoClub('quienes', { ...b, nombre: 'ab' })).toBe(
      'El nombre debe tener al menos 3 letras'
    )
    expect(
      errorPasoClub('quienes', { ...b, nombre: 'trail  villonaco' }, [
        { id: 'x', tipo: 'grupo', nombre: 'Trail Villonaco' },
      ])
    ).toBe('Ya existe un grupo con ese nombre')
    // La hora mala no frena el primer paso, pero sí el de entrenamientos.
    expect(errorPasoClub('quienes', b)).toBeNull()
    expect(errorPasoClub('entrenamientos', b)).toBe('La hora no es válida')
    expect(errorPasoClub('imagen', { ...b, hora: '06:00', contacto: 'x'.repeat(201) })).toBe(
      'El contacto es demasiado largo'
    )
  })
})
