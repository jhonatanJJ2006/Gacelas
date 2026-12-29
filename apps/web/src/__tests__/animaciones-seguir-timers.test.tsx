import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { forzarMovimientoReducido } from '../shared/lib/movimiento'
import { CifraRodante } from '../shared/ui/CifraRodante'
import { EtiquetaSeguir } from '../shared/ui/EtiquetaSeguir'
import { MANTENER_MS, useMantener } from '../shared/ui/useMantener'

afterEach(() => {
  forzarMovimientoReducido(null)
  vi.useRealTimers()
})

describe('EtiquetaSeguir', () => {
  it('cambia el texto y el icono no entra en el nombre del boton', () => {
    const { rerender } = render(
      <button type="button">
        <EtiquetaSeguir sigo={false} />
      </button>
    )
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeInTheDocument()
    rerender(
      <button type="button">
        <EtiquetaSeguir sigo />
      </button>
    )
    expect(screen.getByRole('button', { name: 'Siguiendo' })).toBeInTheDocument()
  })
})

describe('CifraRodante', () => {
  it('el texto de la cifra es exactamente el valor, con o sin movimiento', () => {
    const { container, rerender } = render(
      <span data-testid="d">
        <CifraRodante texto="4,27" />
      </span>
    )
    expect(screen.getByTestId('d').textContent).toBe('4,27')
    rerender(
      <span data-testid="d">
        <CifraRodante texto="4,30" />
      </span>
    )
    expect(screen.getByTestId('d').textContent).toBe('4,30')
    expect(container.querySelectorAll('.rueda')).toHaveLength(3)
  })

  it('con reducir movimiento muestra el texto tal cual', () => {
    forzarMovimientoReducido(true)
    render(
      <span data-testid="d">
        <CifraRodante texto="12,05" />
      </span>
    )
    expect(screen.getByTestId('d').textContent).toBe('12,05')
    expect(document.querySelector('.rueda')).toBeNull()
  })
})

function BotonPrueba({ onClick, onYa }: { onClick: () => void; onYa: () => void }) {
  const mantener = useMantener(onYa)
  return (
    <button type="button" onClick={onClick} {...mantener.props}>
      <span ref={mantener.relleno} className="mantener-relleno" />
      Terminar
    </button>
  )
}

describe('useMantener', () => {
  it('un toque corto hace el clic de siempre', () => {
    vi.useFakeTimers()
    const onClick = vi.fn()
    const onYa = vi.fn()
    render(<BotonPrueba onClick={onClick} onYa={onYa} />)
    const b = screen.getByRole('button', { name: 'Terminar' })
    fireEvent.pointerDown(b, { button: 0 })
    act(() => vi.advanceTimersByTime(200))
    fireEvent.pointerUp(b)
    fireEvent.click(b)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onYa).not.toHaveBeenCalled()
  })

  it('mantener 1,2 s confirma y descarta el clic al soltar', () => {
    vi.useFakeTimers()
    const onClick = vi.fn()
    const onYa = vi.fn()
    render(<BotonPrueba onClick={onClick} onYa={onYa} />)
    const b = screen.getByRole('button', { name: 'Terminar' })
    fireEvent.pointerDown(b, { button: 0 })
    act(() => vi.advanceTimersByTime(MANTENER_MS))
    expect(onYa).toHaveBeenCalledTimes(1)
    fireEvent.pointerUp(b)
    fireEvent.click(b)
    expect(onClick).not.toHaveBeenCalled()
  })
})
