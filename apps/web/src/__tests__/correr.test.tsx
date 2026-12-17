import { act, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fijarEstado } from '../app/estado'
import { descartarCarrera, tracker } from '../contexts/actividad/application/carreraStore'
import { useActividad } from '../contexts/actividad/application/estado'
import { useIdentidad } from '../contexts/identidad/api'
import { siguienteCuenta } from '../contexts/actividad/ui/Correr'
import { instalarGpsFalso, prepararApp, renderRuta } from '../test/utils'

describe('grabar una carrera con GPS', () => {
  let gps: ReturnType<typeof instalarGpsFalso>
  beforeEach(() => {
    prepararApp()
    fijarEstado((s) => ({ ajustes: { ...s.ajustes, cuentaRegresivaSeg: 0 } }))
    gps = instalarGpsFalso()
    localStorage.setItem(
      'gacelas:consentimientos',
      JSON.stringify([{ tipo: 'gps_carrera', version: 'v', otorgado: true, fechaMs: 1 }])
    )
  })
  afterEach(() => descartarCarrera())

  it('pide el consentimiento de GPS antes de la primera carrera', async () => {
    localStorage.removeItem('gacelas:consentimientos')
    renderRuta('/correr')
    await userEvent.click(await screen.findByRole('button', { name: 'Comenzar carrera' }))
    expect(screen.getByText('Usar tu ubicación durante la carrera')).toBeInTheDocument()
    expect(gps.geo.watchPosition).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y empezar' }))
    expect(await screen.findByText('En curso')).toBeInTheDocument()
  })

  it('Correr muestra la señal del GPS y empieza la carrera', async () => {
    renderRuta('/correr')
    await waitFor(() =>
      expect(screen.getByTestId('estado-gps')).toHaveTextContent(/GPS listo · ± \d+ m/)
    )
    await userEvent.click(screen.getByRole('button', { name: 'Comenzar carrera' }))
    expect(await screen.findByText('En curso')).toBeInTheDocument()
    expect(gps.geo.watchPosition).toHaveBeenCalled()
  })

  it('cuenta regresiva de ajustes antes de arrancar el GPS', async () => {
    fijarEstado((s) => ({ ajustes: { ...s.ajustes, cuentaRegresivaSeg: 3 } }))
    renderRuta('/correr')
    await waitFor(() => expect(screen.getByTestId('estado-gps')).toHaveTextContent('GPS listo'))
    await userEvent.click(screen.getByRole('button', { name: 'Comenzar carrera' }))
    expect(screen.getByTestId('cuenta-regresiva')).toHaveTextContent('3')
    expect(gps.geo.watchPosition).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Empezar ya' }))
    expect(await screen.findByText('En curso')).toBeInTheDocument()
  })

  it('elige el modo, el objetivo y la cuenta antes de correr, y sigue el objetivo en carrera', async () => {
    renderRuta('/correr')
    await screen.findByTestId('listo-para-correr')
    await userEvent.click(screen.getByRole('radio', { name: /Libre/ }))
    expect(screen.getByTestId('panel-libre')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Comenzar carrera' })).toHaveTextContent('Empezar')

    await userEvent.click(screen.getByRole('radio', { name: /Objetivo/ }))
    expect(screen.getByTestId('objetivo-valor')).toHaveTextContent('6 km')
    await userEvent.click(screen.getByRole('button', { name: 'Más' }))
    expect(screen.getByTestId('objetivo-valor')).toHaveTextContent('7 km')
    expect(screen.getByRole('button', { name: 'Comenzar carrera' })).toHaveTextContent(
      'Empezar · 7 km'
    )
    await userEvent.click(screen.getByRole('radio', { name: 'Tiempo' }))
    expect(screen.getByTestId('objetivo-valor')).toHaveTextContent('30 min')
    await userEvent.click(screen.getByRole('button', { name: 'Menos' }))
    expect(screen.getByTestId('objetivo-valor')).toHaveTextContent('25 min')
    expect(useIdentidad.getState().ajustes.objetivoTipo).toBe('tiempo')
    expect(useIdentidad.getState().ajustes.objetivoValor).toBe(1500)

    // La cuenta va alternando entre sin cuenta, 3, 5 y 10 s.
    expect(siguienteCuenta(0)).toBe(3)
    expect(siguienteCuenta(10)).toBe(0)
    const antes = useIdentidad.getState().ajustes.cuentaRegresivaSeg
    await userEvent.click(screen.getByTestId('correr-cuenta'))
    expect(useIdentidad.getState().ajustes.cuentaRegresivaSeg).toBe(siguienteCuenta(antes))
    fijarEstado((s) => ({ ajustes: { ...s.ajustes, cuentaRegresivaSeg: 0 } }))

    await userEvent.click(screen.getByRole('button', { name: 'Comenzar carrera' }))
    await screen.findByText('En curso')
    expect(screen.getByTestId('objetivo-carrera')).toHaveTextContent('Faltan 25:00')
  })

  it('Correr avisa si el GPS falla', async () => {
    gps.geo.getCurrentPosition.mockImplementation(
      (_ok: unknown, mal: (e: GeolocationPositionError) => void) =>
        mal({ code: 1, PERMISSION_DENIED: 1, TIMEOUT: 3 } as GeolocationPositionError)
    )
    renderRuta('/correr')
    expect(await screen.findByText('GPS no disponible')).toBeInTheDocument()
    expect(screen.getAllByText(/denegado/).length).toBeGreaterThan(0)
    expect(screen.getByText('Permiso de ubicación denegado')).toBeInTheDocument()
  })

  it('distancia y ritmo salen de los puntos GPS; pausa, termina y guarda', async () => {
    renderRuta('/correr')
    await userEvent.click(await screen.findByRole('button', { name: 'Comenzar carrera' }))
    await screen.findByText('En curso')
    act(() => {
      for (let i = 0; i <= 20; i++) gps.emitir(-4 + i * 0.0001, -79.2, 1000 + i * 4000)
    })
    expect(screen.getByTestId('distancia')).toHaveTextContent('0,22')
    expect(screen.getByTestId('ritmo')).not.toHaveTextContent('--:--')
    expect(screen.getByTestId('trazado-ruta')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(screen.getByText('En pausa')).toBeInTheDocument()
    const pausa = screen.getByRole('dialog', { name: 'Carrera en pausa' })
    await userEvent.click(within(pausa).getByRole('button', { name: 'Reanudar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Terminar carrera' }))
    await userEvent.click(screen.getByRole('button', { name: 'Terminar y guardar' }))
    expect(await screen.findByText('Carrera completada')).toBeInTheDocument()
    expect(screen.getByTestId('resumen-distancia')).toHaveTextContent('0,22')
    expect(gps.activos()).toBe(0)

    await userEvent.type(screen.getByLabelText('Título de la carrera'), 'Fondo Jipiro')
    await userEvent.click(screen.getByRole('radio', { name: 'Bien' }))
    expect(screen.getByRole('radio', { name: 'Bien' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(screen.getByRole('button', { name: /guardar (carrera|y publicar)/i }))
    // Al guardar se vuelve a Inicio con el aviso; la carrera queda en el perfil.
    expect(await screen.findByText('Carrera guardada en tu perfil')).toBeInTheDocument()
    expect(useActividad.getState().carreras).toHaveLength(1)
    expect(useActividad.getState().carreras[0].publica).toBe(false)
    expect(useActividad.getState().carreras[0].sensacion).toBe(4)
    expect(JSON.parse(localStorage.getItem('gacelas:carreras')!)[0].titulo).toBe('Fondo Jipiro')
    expect(tracker.estado.fase).toBe('inactiva')
  })

  it('cerrar en curso pide confirmacion y descarta', async () => {
    renderRuta('/correr')
    await userEvent.click(await screen.findByRole('button', { name: 'Comenzar carrera' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Salir de la carrera' }))
    await userEvent.click(screen.getByRole('button', { name: 'Seguir corriendo' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Salir de la carrera' }))
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    await waitFor(() => expect(tracker.estado.fase).toBe('inactiva'))
    expect(useActividad.getState().carreras).toHaveLength(0)
  })

  it('resumen: descartar no guarda; sin carrera terminada vuelve a inicio', async () => {
    renderRuta('/correr')
    await userEvent.click(await screen.findByRole('button', { name: 'Comenzar carrera' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Terminar carrera' }))
    await userEvent.click(screen.getByRole('button', { name: 'Terminar y guardar' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Descartar' }))
    await waitFor(() => expect(tracker.estado.fase).toBe('inactiva'))
    expect(useActividad.getState().carreras).toHaveLength(0)
  })

  it('en curso sin carrera activa vuelve a Correr', async () => {
    renderRuta('/correr/en-curso')
    expect(await screen.findByText('¿Listo para correr?')).toBeInTheDocument()
  })
})

describe('logros', () => {
  it('reglas simples: primera carrera, 5 km y 10 km', async () => {
    const { logrosCumplidos } = await import('../contexts/logros/infrastructure/logros')
    const c = (km: number, d: number) =>
      ({
        id: `${d}`,
        inicioMs: new Date(2026, 0, d, 7).getTime(),
        distanciaKm: km,
        segundos: 7200,
      }) as never
    expect(logrosCumplidos([], Date.now())).toEqual([])
    expect(logrosCumplidos([c(3, 1)], Date.now())).toEqual(['primera_carrera'])
    expect(logrosCumplidos([c(3, 1), c(10.2, 2)], Date.now())).toEqual([
      'km_5',
      'km_10',
      'primera_carrera',
    ])
  })
})
