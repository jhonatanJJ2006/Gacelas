import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Cifra } from '../contexts/admin/ui/tablero'

describe('tablero del panel', () => {
  it('con reducir movimiento la cifra muestra el valor final al instante', () => {
    render(<Cifra valor={2418} testId="cifra" />)
    expect(screen.getByTestId('cifra')).toHaveTextContent('2.418')
  })
})
