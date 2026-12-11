import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CuentaRegresiva,
  PASO_CUENTA_MS,
  textoCuenta,
  YA_MS,
} from '../contexts/actividad/ui/CuentaRegresiva'

describe('CuentaRegresiva', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('texto de cada paso: numeros y YA al final', () => {
    expect(textoCuenta(3)).toBe('3')
    expect(textoCuenta(1)).toBe('1')
    expect(textoCuenta(0)).toBe('¡YA!')
  })

  it('baja 3, 2, 1, YA y luego termina una sola vez', () => {
    const terminar = vi.fn()
    render(<CuentaRegresiva total={3} onTerminar={terminar} />)
    expect(screen.getByTestId('cuenta-regresiva')).toHaveTextContent('3')
    act(() => void vi.advanceTimersByTime(PASO_CUENTA_MS))
    expect(screen.getByTestId('cuenta-regresiva')).toHaveTextContent('2')
    act(() => void vi.advanceTimersByTime(PASO_CUENTA_MS))
    expect(screen.getByTestId('cuenta-regresiva')).toHaveTextContent('1')
    act(() => void vi.advanceTimersByTime(PASO_CUENTA_MS))
    expect(screen.getByTestId('cuenta-regresiva')).toHaveTextContent('¡YA!')
    expect(terminar).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(YA_MS))
    expect(terminar).toHaveBeenCalledTimes(1)
  })

  it('se dibuja sobre el body con rol timer y deja empezar antes', async () => {
    vi.useRealTimers()
    const terminar = vi.fn()
    const { container } = render(<CuentaRegresiva total={5} onTerminar={terminar} />)
    expect(container.querySelector('[role="timer"]')).toBeNull()
    expect(screen.getByRole('timer', { name: 'Cuenta regresiva' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Empezar ya' }))
    expect(terminar).toHaveBeenCalledTimes(1)
  })
})
