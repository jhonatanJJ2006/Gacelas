import { act, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { descartarCarrera, tracker } from '../contexts/actividad/application/carreraStore'
import { useIdentidad } from '../contexts/identidad/application/estado'
import { instalarGpsFalso, prepararApp, renderRuta } from '../test/utils'

const osciladores: { frecuencia: number }[] = []
class AudioContextFalso {
  state = 'running'
  currentTime = 0
  destination = {}
  resume = vi.fn()
  createOscillator() {
    const o = {
      frequency: { value: 0 },
      type: '',
      connect: (n: unknown) => n,
      start: () => osciladores.push({ frecuencia: o.frequency.value }),
      stop: vi.fn(),
    }
    return o
  }
  createGain() {
    return {
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: (n: unknown) => n,
    }
  }
}

describe('cronometro', () => {
  beforeEach(() => {
    prepararApp()
    instalarGpsFalso()
    osciladores.length = 0
    Object.defineProperty(window, 'AudioContext', { value: AudioContextFalso, configurable: true })
    Object.defineProperty(navigator, 'vibrate', { value: vi.fn(), configurable: true })
  })
  afterEach(() => {
    descartarCarrera()
    vi.useRealTimers()
  })

  it('inicia la carrera, marca vueltas comparadas y termina en el resumen', async () => {
    renderRuta('/correr/cronometro')
    expect(await screen.findByText('Listo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vuelta' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar' }))
    expect(screen.getByText('Tiempo total')).toBeInTheDocument()
    expect(screen.getByText(/Km 1 ·/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Vuelta' }))
    expect(screen.getByText('Vuelta 1')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Vuelta' }))
    expect(screen.getByText('Vuelta 2')).toBeInTheDocument()
    expect(screen.getByText(/Vuelta 3 ·/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(screen.getByText('En pausa')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Terminar' }))
    expect(await screen.findByText('Carrera completada')).toBeInTheDocument()
  })

  it('ritmo compara con el objetivo guardado y se puede ajustar', async () => {
    renderRuta('/correr/cronometro')
    await userEvent.click(await screen.findByRole('tab', { name: 'Ritmo' }))
    expect(screen.getByTestId('lectura-ritmo')).toHaveTextContent('Empieza a correr')
    expect(screen.getByTestId('objetivo-ritmo')).toHaveTextContent('5:30')
    await userEvent.click(screen.getByRole('button', { name: 'Objetivo más rápido' }))
    expect(screen.getByTestId('objetivo-ritmo')).toHaveTextContent('5:25')
    expect(useIdentidad.getState().ajustes.ritmoObjetivoSeg).toBe(325)
    await userEvent.click(screen.getByRole('button', { name: 'Objetivo más lento' }))
    await userEvent.click(screen.getByRole('button', { name: 'Objetivo más lento' }))
    expect(screen.getByTestId('objetivo-ritmo')).toHaveTextContent('5:35')
  })

  it('intervalos: edita, guarda, cambia de fase con aviso, salta y pausa', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderRuta('/correr/cronometro')
    await user.click(await screen.findByRole('tab', { name: 'Intervalos' }))
    expect(screen.getByTestId('panel-intervalos')).toBeInTheDocument()
    expect(screen.getByTestId('resumen-entreno')).toHaveTextContent('6 × 1:00 fuerte + 0:30 suave')
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    await user.click(screen.getByRole('button', { name: 'Menos Trabajo' }))
    await user.click(screen.getByRole('button', { name: 'Menos Rondas' }))
    await user.click(screen.getByRole('switch', { name: 'Vibración' }))
    expect(useIdentidad.getState().ajustes.intervalos).toMatchObject({
      trabajoSeg: 50,
      rondas: 5,
      vibracion: false,
    })
    expect(JSON.parse(localStorage.getItem('gacelas:ajustes')!).intervalos.trabajoSeg).toBe(50)
    for (let i = 0; i < 4; i++)
      await user.click(screen.getByRole('button', { name: 'Menos Trabajo' }))
    for (let i = 0; i < 2; i++)
      await user.click(screen.getByRole('button', { name: 'Menos Descanso' }))
    for (let i = 0; i < 2; i++)
      await user.click(screen.getByRole('button', { name: 'Menos Rondas' }))
    // Trabajo 10 s, descanso 10 s, 3 rondas
    await user.click(screen.getByRole('button', { name: 'Iniciar intervalos' }))
    expect(screen.getByRole('heading', { name: 'Trabajo' })).toBeInTheDocument()
    expect(screen.getByText('Luego: descanso 0:10 trotando')).toBeInTheDocument()
    const antes = osciladores.length
    await act(async () => {
      vi.advanceTimersByTime(11_000)
    })
    expect(screen.getByRole('heading', { name: 'Descanso' })).toBeInTheDocument()
    expect(osciladores.length).toBeGreaterThan(antes)
    await user.click(screen.getByRole('button', { name: 'Saltar tramo' }))
    expect(screen.getByText(/Ronda 2 de 3/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pausar intervalos' }))
    expect(screen.getByText('En pausa')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Terminar intervalos' }))
    expect(screen.getByRole('button', { name: 'Iniciar intervalos' })).toBeInTheDocument()
  })

  it('metronomo suena al BPM elegido y guarda el BPM', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderRuta('/correr/cronometro')
    await user.click(await screen.findByRole('tab', { name: 'Ritmo' }))
    expect(screen.getByTestId('bpm')).toHaveTextContent('168')
    await user.click(screen.getByRole('button', { name: '180' }))
    expect(screen.getByTestId('bpm')).toHaveTextContent('180')
    expect(useIdentidad.getState().ajustes.metronomoBpm).toBe(180)
    await user.click(screen.getByRole('button', { name: 'Más pasos' }))
    expect(screen.getByTestId('bpm')).toHaveTextContent('182')
    await user.click(screen.getByRole('switch', { name: 'Metrónomo' }))
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(osciladores.length).toBeGreaterThanOrEqual(3)
    expect(osciladores[0].frecuencia).toBe(1320)
    await user.click(screen.getByRole('switch', { name: 'Metrónomo' }))
    const n = osciladores.length
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(osciladores.length).toBe(n)
  })

  it('las vueltas muestran los parciales reales', async () => {
    tracker.iniciar()
    tracker.vuelta()
    renderRuta('/correr/cronometro')
    expect(await screen.findByText('Vuelta 1')).toBeInTheDocument()
  })
})
