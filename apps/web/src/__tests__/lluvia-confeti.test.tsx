import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { avanzar, crearPiezas, LluviaConfeti } from '../shared/ui/LluviaConfeti'

describe('lluvia de confeti', () => {
  it('crea piezas reproducibles que salen de las esquinas hacia el centro y de arriba', () => {
    const a = crearPiezas(400, 800, 30, 3)
    expect(a).toEqual(crearPiezas(400, 800, 30, 3))
    const izq = a.filter((_, i) => i % 3 === 0)
    const der = a.filter((_, i) => i % 3 === 1)
    expect(izq.every((p) => p.vx > 0 && p.vy < 0)).toBe(true)
    expect(der.every((p) => p.vx < 0 && p.vy < 0)).toBe(true)
  })
  it('la gravedad termina bajando las piezas', () => {
    const p = crearPiezas(400, 800, 3, 1)[0]!
    for (let i = 0; i < 200; i++) avanzar(p, 1)
    expect(p.vy).toBeGreaterThan(0)
  })
  it('se monta como lienzo que no intercepta toques y no se muestra inactivo', () => {
    const { rerender } = render(<LluviaConfeti clave="x" />)
    expect(screen.getByTestId('lluvia-confeti').className).toContain('pointer-events-none')
    rerender(<LluviaConfeti activo={false} />)
    expect(screen.queryByTestId('lluvia-confeti')).toBeNull()
  })
})
