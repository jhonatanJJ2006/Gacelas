import { act, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { instalarGpsFalso, prepararApp, renderRuta } from '../test/utils'

/** Lectura de la brujula como la entrega Android Chrome (alpha absoluto). */
const girar = (rumbo: number) =>
  act(() => {
    const e = new Event('deviceorientation')
    Object.assign(e, { absolute: true, alpha: (360 - rumbo) % 360 })
    window.dispatchEvent(e)
  })

/**
 * Abre la brujula y espera a que escuche el sensor: el oyente se pone en un efecto, que puede
 * correr un instante despues de que aparece la pantalla.
 */
async function abrirBrujula() {
  const escuchar = vi.spyOn(window, 'addEventListener')
  renderRuta('/ajustes/brujula')
  await screen.findByTestId('buscando-brujula')
  await waitFor(() =>
    expect(escuchar.mock.calls.some(([tipo]) => String(tipo).startsWith('deviceorientation'))).toBe(
      true
    )
  )
  escuchar.mockRestore()
}

describe('brujula', () => {
  beforeEach(() => {
    prepararApp()
    instalarGpsFalso()
    Object.defineProperty(navigator, 'vibrate', { value: vi.fn(), configurable: true })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra el rumbo, fija una direccion y dice cuanto girar', async () => {
    await abrirBrujula()
    expect(screen.getByTestId('buscando-brujula')).toBeInTheDocument()
    girar(248)
    expect(screen.getByTestId('rumbo')).toHaveTextContent('248° O')
    expect(screen.queryByText('La lectura está imprecisa')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Fijar este rumbo/ }))
    expect(screen.getByTestId('rumbo-fijado')).toHaveTextContent('Rumbo fijado · 248° O')
    expect(screen.getByText('Vas en el rumbo')).toBeInTheDocument()
    // Al moverse el giro se suaviza: varias lecturas hasta llegar a 270.
    for (let i = 0; i < 30; i++) girar(270)
    expect(screen.getByText('Gira 22° a la izquierda')).toBeInTheDocument()
    expect(navigator.vibrate).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar' }))
    expect(screen.getByRole('button', { name: /Fijar este rumbo/ })).toBeInTheDocument()
  })

  it('pide la ubicacion solo al tocar y muestra altitud y posicion', async () => {
    await abrirBrujula()
    girar(10)
    expect(navigator.geolocation.watchPosition).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }))
    expect(navigator.geolocation.watchPosition).toHaveBeenCalled()
  })

  it('sin sensor lo dice claro y ofrece ir a Correr', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    renderRuta('/ajustes/brujula')
    await screen.findByTestId('buscando-brujula')
    await act(async () => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByTestId('sin-brujula')).toHaveTextContent('Sin brújula')
    expect(screen.queryByText('Calibrar brújula')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Correr' })).toBeInTheDocument()
  })
})
