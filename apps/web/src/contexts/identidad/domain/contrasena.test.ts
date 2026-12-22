import { describe, expect, it } from 'vitest'
import { nivelContrasena, reglasContrasena } from './contrasena'

describe('reglas de contraseña nueva', () => {
  it('marca cada regla mientras se escribe', () => {
    expect(reglasContrasena('').map((r) => r.cumple)).toEqual([false, false, false])
    expect(reglasContrasena('gacela123').map((r) => r.cumple)).toEqual([true, true, true])
    expect(reglasContrasena('andrea2026', 'andrea@correo.com')[2].cumple).toBe(false)
  })

  it('el nivel sube con largo y variedad', () => {
    expect(nivelContrasena('')).toBe(0)
    expect(nivelContrasena('corta1')).toBe(1)
    expect(nivelContrasena('gacela12')).toBe(2)
    expect(nivelContrasena('Gacela123x')).toBe(3)
    expect(nivelContrasena('Gacela-2026-Loja')).toBe(4)
  })
})
