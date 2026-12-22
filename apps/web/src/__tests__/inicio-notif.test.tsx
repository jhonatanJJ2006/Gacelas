import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAvisos } from '../contexts/avisos/application/estado'
import { carreraPrueba, prepararApp, renderRuta } from '../test/utils'

describe('inicio', () => {
  it('resumen semanal con carreras reales', async () => {
    prepararApp({ carreras: [carreraPrueba({ distanciaKm: 7.5, inicioMs: Date.now() })] })
    renderRuta('/inicio')
    expect(await screen.findByTestId('km-semana')).toHaveTextContent('7,5')
    expect(screen.getByTestId('chip-racha')).toHaveTextContent('1 día')
    await userEvent.click(screen.getByRole('link', { name: /empezar a correr/i }))
    // Inicio y Correr se cargan en diferido; con cobertura en CI la carga tarda mas.
    expect(
      await screen.findByText('¿Listo para correr?', undefined, { timeout: 10_000 })
    ).toBeInTheDocument()
  }, 20_000)

  it('sin carreras invita a la primera', async () => {
    prepararApp()
    renderRuta('/inicio')
    expect(await screen.findByTestId('km-semana')).toHaveTextContent('0,0')
  })
})

describe('notificaciones', () => {
  beforeEach(() => prepararApp())

  it('filtra, marca leidas y abre el destino', async () => {
    renderRuta('/notificaciones')
    const total = (await screen.findAllByTestId('notificacion')).length
    expect(total).toBeGreaterThan(1)
    await userEvent.click(screen.getByRole('tab', { name: 'En vivo' }))
    expect(screen.getAllByTestId('notificacion')).toHaveLength(1)
    await userEvent.click(screen.getByRole('tab', { name: 'Todas' }))
    await userEvent.click(screen.getByRole('button', { name: /marcar todas/i }))
    expect(useAvisos.getState().notificaciones.every((n) => n.leida)).toBe(true)
    await userEvent.click(screen.getByRole('tab', { name: 'Sin leer' }))
    expect(screen.getByText('Estás al día')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Todas' }))
    await userEvent.click(screen.getAllByTestId('notificacion')[0])
    expect(await screen.findByRole('heading', { name: 'En vivo ahora' })).toBeInTheDocument()
  })

  it('respeta los ajustes desactivados', async () => {
    prepararApp({ ajustes: { notifEnVivo: false } })
    renderRuta('/notificaciones')
    expect(await screen.findAllByTestId('notificacion')).toHaveLength(4)
    await userEvent.click(screen.getByRole('tab', { name: 'En vivo' }))
    expect(screen.getByText('Nadie corriendo ahora')).toBeInTheDocument()
  })
})

describe('bandeja de avisos', () => {
  beforeEach(() => prepararApp())

  it('junta aplausos, agrupa por dia y ofrece seguir de vuelta', async () => {
    const ahora = Date.now()
    useAvisos.setState({
      notificaciones: [
        {
          id: 'a1',
          tipo: 'like',
          usuario: 'Diego Vera',
          mensaje: 'aplaudió tu carrera de 6,4 km',
          tiempo: 'hace 1 h',
          leida: false,
          enlace: '/comunidad',
          creadoMs: ahora,
        },
        {
          id: 'a2',
          tipo: 'like',
          usuario: 'Ana Torres',
          mensaje: 'aplaudió tu carrera de 6,4 km',
          tiempo: 'hace 1 h',
          leida: false,
          enlace: '/comunidad',
          creadoMs: ahora,
        },
        {
          id: 'f1',
          tipo: 'follow',
          usuario: 'Pablo Mora',
          mensaje: 'empezó a seguirte',
          tiempo: 'hace 2 h',
          leida: false,
          actorId: 'u-pablo',
          creadoMs: ahora,
        },
      ],
    })
    renderRuta('/notificaciones')
    expect(await screen.findAllByTestId('notificacion')).toHaveLength(2)
    expect(screen.getByText('Hoy')).toBeInTheDocument()
    expect(screen.getByText('Diego y Ana')).toBeInTheDocument()
    expect(screen.getByText(/aplaudieron tu carrera/)).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Sin leer' })).toHaveTextContent('Sin leer · 3')
    await userEvent.click(screen.getByRole('button', { name: 'Seguir a Pablo Mora' }))
    expect(useAvisos.getState().notificaciones.find((n) => n.id === 'f1')?.leida).toBe(true)
    await userEvent.click(screen.getByRole('tab', { name: 'Social' }))
    expect(screen.getAllByTestId('notificacion')).toHaveLength(2)
    await userEvent.click(screen.getByRole('tab', { name: 'Eventos' }))
    expect(screen.getByText('Sin avisos de eventos')).toBeInTheDocument()
  })
})
