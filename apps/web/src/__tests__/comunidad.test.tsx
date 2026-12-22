import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEventos } from '../contexts/eventos/application/estado'
import { useIdentidad } from '../contexts/identidad/application/estado'
import { carreraPrueba, prepararApp, renderRuta } from '../test/utils'

describe('comunidad', () => {
  beforeEach(() =>
    prepararApp({
      carreras: [
        carreraPrueba({ titulo: 'Mi fondo', publica: true }),
        carreraPrueba({ id: 'c2', titulo: 'Secreta', publica: false }),
      ],
    })
  )

  it('feed con mis carreras publicas, likes, comentarios y ocultar', async () => {
    renderRuta('/comunidad')
    // El titulo sale en el mapa de la carrera y en el pie del post.
    expect(await screen.findAllByText(/Mi fondo/)).not.toHaveLength(0)
    expect(screen.queryByText(/Secreta/)).not.toBeInTheDocument()
    expect(screen.getAllByTestId('publicacion')).toHaveLength(3)

    const maria = screen.getByText('María López').closest('article')!
    await userEvent.click(within(maria).getByRole('button', { name: 'Me gusta' }))
    expect(within(maria).getByRole('button', { name: 'Quitar me gusta' })).toBeInTheDocument()
    expect(within(maria).getByText('24 me gusta')).toBeInTheDocument()
    expect(useIdentidad.getState().ajustes.likes).toEqual(['a-1'])

    await userEvent.click(within(maria).getByRole('button', { name: 'Comentar' }))
    const dialogo = screen.getByRole('dialog')
    expect(within(dialogo).getByRole('button', { name: 'Publicar' })).toBeDisabled()
    await userEvent.type(within(dialogo).getByLabelText('Comentario'), 'Gran ritmo')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Publicar' }))
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar' }))
    expect(within(maria).getByText('Gran ritmo')).toBeInTheDocument()
    expect(within(maria).getByText('Ver los 6 comentarios')).toBeInTheDocument()

    await userEvent.click(within(maria).getByRole('button', { name: 'Más opciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Ocultar publicación' }))
    expect(screen.queryByText('María López')).not.toBeInTheDocument()
    expect(useIdentidad.getState().ajustes.ocultas).toEqual(['a-1'])
  })

  it('filtro del feed y compartir', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderRuta('/comunidad')
    await userEvent.click(await screen.findByRole('button', { name: 'Filtrar publicaciones' }))
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Mías' }))
    expect(screen.getAllByTestId('publicacion')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Compartir' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Jhona Runner corrió 5,00 km'))
    expect(await screen.findByText('Enlace copiado')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar publicaciones' }))
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Comunidad' }))
    expect(screen.getAllByTestId('publicacion')).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar publicaciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eventos' }))
    expect(await screen.findByRole('tab', { name: 'Próximos' })).toBeInTheDocument()
  })

  it('eventos: pestañas, inscribirse y crear evento', async () => {
    renderRuta('/comunidad/eventos')
    expect(await screen.findAllByTestId('evento')).toHaveLength(3)
    await userEvent.click(screen.getByRole('tab', { name: 'Pasados' }))
    expect(screen.getByText('Fondo dominical Zamora')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Inscribirse' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Próximos' }))
    const trail = screen
      .getByRole('link', { name: 'Ver Trail Running Podocarpus' })
      .closest('article')!
    await userEvent.click(within(trail).getByRole('button', { name: 'Inscribirse' }))
    await userEvent.click(
      within(screen.getByRole('dialog', { name: 'Confirma tu lugar' })).getByRole('button', {
        name: 'Confirmar inscripción',
      })
    )
    const pase = await screen.findByRole('dialog', { name: '¡Estás dentro!' })
    expect(within(pase).getByTestId('pase-evento')).toHaveAttribute('data-estado', 'inscrito')
    await userEvent.click(within(pase).getByRole('button', { name: 'Cerrar' }))
    expect(within(trail).getByRole('button', { name: 'Inscrito' })).toBeInTheDocument()
    expect(within(trail).getByText(/^9(\/\d+)?$/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Mis eventos' }))
    expect(screen.getAllByTestId('evento')).toHaveLength(1)

    await userEvent.click(screen.getByRole('button', { name: 'Crear evento' }))
    const d = screen.getByRole('dialog', { name: 'Crear evento' })
    expect(within(d).getByTestId('paso-crear')).toHaveTextContent('Paso 1 de 3')
    await userEvent.click(within(d).getByTestId('crear-siguiente'))
    expect(within(d).getByRole('alert')).toHaveTextContent(/título/)
    await userEvent.type(within(d).getByLabelText('Título del evento'), 'Fondo UTPL')
    await userEvent.click(within(d).getAllByTestId('dia-evento')[1])
    await userEvent.click(within(d).getByRole('button', { name: '06:30' }))
    expect(within(d).getByTestId('vista-previa-evento')).toHaveTextContent('Fondo UTPL')
    await userEvent.click(within(d).getByTestId('crear-siguiente'))
    expect(within(d).getByTestId('paso-crear')).toHaveTextContent('Paso 2 de 3')
    await userEvent.click(within(d).getByTestId('crear-siguiente'))
    expect(within(d).getByRole('alert')).toHaveTextContent(/punto de encuentro/)
    await userEvent.type(within(d).getByLabelText('Punto de encuentro'), 'Campus UTPL')
    await userEvent.click(within(d).getByRole('button', { name: '10 km' }))
    expect(within(d).getByTestId('distancia-evento')).toHaveTextContent('10')
    await userEvent.click(within(d).getByRole('switch', { name: 'Poner cupo' }))
    await userEvent.click(within(d).getByRole('button', { name: 'Más cupo' }))
    expect(within(d).getByTestId('cupo-evento')).toHaveTextContent('35')
    await userEvent.click(within(d).getByTestId('crear-siguiente'))
    expect(within(d).getByText('Campus UTPL')).toBeInTheDocument()
    expect(within(d).getByText('35 personas, luego lista de espera')).toBeInTheDocument()
    await userEvent.click(within(d).getByTestId('crear-siguiente'))
    expect(await screen.findByText('Fondo UTPL')).toBeInTheDocument()
    expect(screen.getByText('Organizas tú')).toBeInTheDocument()
    const guardado = JSON.parse(localStorage.getItem('gacelas:eventos-creados')!)[0]
    expect(guardado.titulo).toBe('Fondo UTPL')
    expect(guardado.distanciaKm).toBe(10)
    expect(guardado.cupo).toBe(35)
  })

  it('detalle de evento: inscripcion, compartir y evento inexistente', async () => {
    Object.defineProperty(navigator, 'share', {
      value: vi.fn(() => Promise.resolve()),
      configurable: true,
    })
    renderRuta('/comunidad/eventos/1')
    expect(await screen.findByText('Carrera Parque Jipiro')).toBeInTheDocument()
    expect(screen.getByTestId('participantes')).toHaveTextContent('15')
    await userEvent.click(screen.getByRole('button', { name: /inscribirme al evento/i }))
    const hoja = screen.getByRole('dialog', { name: 'Confirma tu lugar' })
    expect(within(hoja).getByRole('link', { name: /cómo llegar/i })).toHaveAttribute(
      'href',
      expect.stringContaining('google.com/maps')
    )
    // Nada cambia hasta confirmar.
    expect(useEventos.getState().inscritos).toEqual([])
    await userEvent.click(within(hoja).getByRole('button', { name: 'Confirmar inscripción' }))
    const pase = await screen.findByRole('dialog', { name: '¡Estás dentro!' })
    expect(within(pase).getByText('#16')).toBeInTheDocument()
    expect(screen.getByTestId('participantes')).toHaveTextContent('16')
    expect(useEventos.getState().inscritos).toEqual(['1'])
    await userEvent.click(within(pase).getByRole('button', { name: 'Cerrar' }))
    await userEvent.click(screen.getByRole('button', { name: /cancelar inscripción/i }))
    expect(screen.getByTestId('participantes')).toHaveTextContent('15')
    await userEvent.click(screen.getByRole('button', { name: 'Compartir evento' }))
    expect(navigator.share).toHaveBeenCalled()
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
  })

  it('evento inexistente vuelve a la lista', async () => {
    renderRuta('/comunidad/eventos/999')
    expect(await screen.findByRole('tab', { name: 'Próximos' })).toBeInTheDocument()
  })
})
