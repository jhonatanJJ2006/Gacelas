import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  alturaBanda,
  CuentaRegresiva,
  LINEAS_VELOCIDAD,
  PASO_CUENTA_MS,
  textoCuenta,
  YA_MS,
} from '../contexts/actividad/ui/CuentaRegresiva'
import { sonarSilbato, sonarTic, vibrarCuenta } from '../contexts/actividad/ui/sonidoCuenta'

vi.mock('../contexts/actividad/ui/sonidoCuenta', () => ({
  sonarTic: vi.fn(),
  sonarSilbato: vi.fn(),
  vibrarCuenta: vi.fn(),
}))

describe('CuentaRegresiva', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.mocked(sonarTic).mockClear()
    vi.mocked(sonarSilbato).mockClear()
    vi.mocked(vibrarCuenta).mockClear()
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

  it('tic y vibracion corta por numero; silbato y vibracion larga en el YA', () => {
    render(<CuentaRegresiva total={3} onTerminar={vi.fn()} />)
    expect(sonarTic).toHaveBeenCalledTimes(1)
    act(() => void vi.advanceTimersByTime(PASO_CUENTA_MS * 2))
    expect(sonarTic).toHaveBeenCalledTimes(3)
    expect(sonarSilbato).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(PASO_CUENTA_MS))
    expect(sonarSilbato).toHaveBeenCalledTimes(1)
    expect(vi.mocked(vibrarCuenta).mock.calls.map((c) => c[0])).toEqual([false, false, false, true])
  })

  it('en el YA la pantalla cambia y "Ver carrera" arranca sin repetir', () => {
    const terminar = vi.fn()
    render(<CuentaRegresiva total={3} onTerminar={terminar} />)
    expect(screen.getByRole('timer')).toHaveAttribute('data-ya', 'false')
    act(() => void vi.advanceTimersByTime(PASO_CUENTA_MS * 3))
    expect(screen.getByRole('timer')).toHaveAttribute('data-ya', 'true')
    act(() => screen.getByRole('button', { name: 'Ver carrera' }).click())
    expect(terminar).toHaveBeenCalledTimes(1)
    act(() => void vi.advanceTimersByTime(YA_MS))
    expect(terminar).toHaveBeenCalledTimes(1)
  })

  it('la banda sube con cada numero y las lineas de velocidad son estables', () => {
    expect(alturaBanda(3, 3)).toBe(58)
    expect(alturaBanda(3, 2)).toBe(50)
    expect(alturaBanda(3, 1)).toBe(42)
    expect(alturaBanda(10, 10)).toBe(58)
    expect(alturaBanda(10, 1)).toBe(42)
    expect(alturaBanda(1, 1)).toBe(50)
    expect(LINEAS_VELOCIDAD).toHaveLength(9)
    for (const l of LINEAS_VELOCIDAD) {
      expect(l.y).toBeGreaterThanOrEqual(32)
      expect(l.y).toBeLessThanOrEqual(68)
      expect(l.largo).toBeGreaterThan(0)
    }
  })
  it('nace en un circulo desde el boton Empezar y las barras se llenan con cada segundo', () => {
    render(<CuentaRegresiva total={3} origen={{ x: 200, y: 700 }} onTerminar={vi.fn()} />)
    const capa = screen.getByRole('timer')
    expect(capa).toHaveAttribute('data-origen', 'boton')
    expect(capa.style.getPropertyValue('--cr-x')).toBe('200px')
    expect(capa.style.getPropertyValue('--cr-y')).toBe('700px')
    const relleno = screen.getByTestId('barras-cuenta').querySelectorAll('.animate-cr-barra')
    expect(relleno).toHaveLength(3)
    expect((relleno[2] as HTMLElement).style.animationDelay).toBe(`${PASO_CUENTA_MS * 2}ms`)
  })

  it('sin origen la cuenta aparece con un fundido', () => {
    render(<CuentaRegresiva total={3} onTerminar={vi.fn()} />)
    expect(screen.getByRole('timer')).toHaveAttribute('data-origen', 'centro')
  })
})
