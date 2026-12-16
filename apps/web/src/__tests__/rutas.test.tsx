import { act, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { descartarCarrera, tracker } from '../contexts/actividad/application/carreraStore'
import { useActividad } from '../contexts/actividad/application/estado'
import { instalarGpsFalso, prepararApp, renderRuta } from '../test/utils'

describe('rutas', () => {
  beforeEach(() => prepararApp())
  afterEach(() => descartarCarrera())

  it('pestañas, busqueda y guardar rutas', async () => {
    renderRuta('/rutas')
    expect(
      await within(await screen.findByTestId('lista-rutas')).findByText('Parque Jipiro')
    ).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(4)
    await userEvent.click(screen.getByRole('tab', { name: 'Mis Rutas' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Campus UTPL - San Cayetano')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Guardadas (0)' }))
    expect(screen.getByTestId('rutas-vacio')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'Explorar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Río Zamora' }))
    expect(screen.getByRole('tab', { name: 'Guardadas (1)' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('gacelas:rutas-guardadas')!)).toEqual(['2'])
    await userEvent.click(screen.getByRole('tab', { name: 'Guardadas (1)' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Quitar Río Zamora de guardadas' }))
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    await userEvent.click(screen.getByRole('tab', { name: 'Explorar' }))
    await userEvent.type(screen.getByLabelText('Buscar rutas'), 'villonaco')
    expect(screen.getAllByRole('article')).toHaveLength(1)
  })

  it('Explorar abre con la portada y secciones, y buscar las oculta', async () => {
    renderRuta('/rutas')
    const portada = await screen.findByTestId('portada-hoy')
    expect(screen.getByTestId('explorar-rutas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Todas las rutas' })).toBeInTheDocument()
    // Sin fotos, las tarjetas usan el mapa de la ruta como portada.
    expect(within(portada).getByTestId('portada-mapa')).toBeInTheDocument()
    await userEvent.click(portada)
    expect(await screen.findByTestId('panel-ruta-elegida')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.type(screen.getByLabelText('Buscar rutas'), 'jipiro')
    expect(screen.queryByTestId('explorar-rutas')).not.toBeInTheDocument()
  })

  it('las tarjetas usan la foto de la ruta como portada', async () => {
    const { useRutas } = await import('../contexts/rutas/application/estado')
    renderRuta('/rutas')
    const lista = await screen.findByTestId('lista-rutas')
    act(() =>
      useRutas.setState((s) => ({
        rutas: s.rutas.map((r) =>
          r.nombre === 'Parque Jipiro'
            ? { ...r, fotos: ['https://ejemplo.test/a.jpg', 'https://ejemplo.test/b.jpg'] }
            : r
        ),
      }))
    )
    const tarjeta = within(lista).getByText('Parque Jipiro').closest('article')!
    expect(within(tarjeta).getByTestId('portada-foto')).toBeInTheDocument()
    expect(within(tarjeta).getByText('2 fotos')).toBeInTheDocument()
    await userEvent.click(within(tarjeta).getByRole('link', { name: 'Abrir Parque Jipiro' }))
    const galeria = await screen.findByTestId('galeria-ruta')
    expect(within(galeria).getAllByRole('img', { name: /Foto \d de Parque Jipiro/ })).toHaveLength(
      2
    )
    expect(within(galeria).getByText('1 / 2 fotos')).toBeInTheDocument()
  })

  it('muestra millas si las unidades son imperiales', async () => {
    prepararApp({ ajustes: { unidadesMetricas: false } })
    renderRuta('/rutas')
    const lista = await screen.findByTestId('lista-rutas')
    const tarjeta = (await within(lista).findByText('Parque Jipiro')).closest('article')!
    expect(within(tarjeta).getByText(/1,1 mi/)).toBeInTheDocument()
  })

  it('abrir una ruta la preselecciona en el buscador y navega', async () => {
    const gps = instalarGpsFalso()
    renderRuta('/rutas')
    await userEvent.click(await screen.findByRole('link', { name: 'Abrir Cerro Villonaco' }))
    // El clic abre el modal de la ruta; desde ahi se va al detalle completo.
    const modal = await screen.findByRole('dialog', { name: 'Cerro Villonaco' })
    expect(modal).toHaveTextContent('Correr esta ruta')
    await userEvent.click(screen.getByRole('link', { name: /Ver detalle, reseñas y seguridad/ }))
    await screen.findByTestId('correr-ruta', {}, { timeout: 4000 })
    await userEvent.click(screen.getByTestId('correr-ruta'))
    const opcion = await screen.findByRole('button', { name: /Cerro Villonaco/, pressed: true })
    expect(opcion).toBeInTheDocument()
    expect(screen.getByText('Ruta seleccionada')).toBeInTheDocument()
    await userEvent.type(screen.getByPlaceholderText('¿A dónde quieres correr?'), 'zzzz')
    expect(screen.getByRole('button', { name: /comenzar navegación/i })).toBeEnabled()
    await userEvent.clear(screen.getByPlaceholderText('¿A dónde quieres correr?'))
    await userEvent.click(
      screen.getByRole('button', { name: /Ruta Universitaria Directa/, pressed: false })
    )
    await userEvent.click(screen.getByRole('button', { name: /comenzar navegación/i }))
    // Primero lleva al inicio de la ruta, sin grabar.
    expect(
      await screen.findByRole('heading', { name: 'Ir al inicio de la ruta' })
    ).toBeInTheDocument()
    expect(screen.getByText('Ruta Universitaria Directa')).toBeInTheDocument()
    expect(gps.geo.watchPosition).toHaveBeenCalled()
    expect(tracker.estado.fase).toBe('inactiva')
    // A unos 880 m al sur del inicio: indica la distancia y hacia donde caminar.
    act(() => gps.emitir(-3.9826, -79.2017, 1000))
    expect(screen.getByTestId('distancia-inicio')).toHaveTextContent('880 m')
    expect(screen.getByText('Camina hacia el norte hasta el inicio')).toBeInTheDocument()
    // Al llegar al inicio la carrera empieza sola y guia hasta el primer giro.
    act(() => gps.emitir(-3.9746, -79.2017, 2000))
    expect(await screen.findByText('Gira a la izquierda')).toBeInTheDocument()
    expect(screen.getByTestId('giro-metros')).toHaveTextContent('1,6 km')
    expect(tracker.estado.fase).toBe('corriendo')
    await userEvent.click(screen.getByRole('button', { name: 'Carrera' }))
    expect(screen.getByRole('button', { name: 'Carrera' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: /ver cronómetro/i }))
    expect(await screen.findByText('Cronómetro Profesional')).toBeInTheDocument()
  })

  it('cerrar la navegacion sin tiempo vuelve a rutas', async () => {
    instalarGpsFalso()
    renderRuta('/rutas/navegacion')
    await userEvent.click(await screen.findByRole('button', { name: 'Terminar navegación' }))
    expect(await screen.findByRole('heading', { name: 'Rutas', level: 1 })).toBeInTheDocument()
  })

  it('cerrar la navegacion con tiempo lleva al resumen', async () => {
    instalarGpsFalso()
    let ahora = 1000
    const reloj = vi.spyOn(performance, 'now').mockImplementation(() => ahora)
    renderRuta('/rutas/navegacion')
    await screen.findByRole('button', { name: 'Terminar navegación' })
    act(() => {
      ahora = 6000
      tracker.actualizarTiempo()
    })
    reloj.mockRestore()
    await userEvent.click(screen.getByRole('button', { name: 'Terminar navegación' }))
    expect(await screen.findByText('Carrera completada')).toBeInTheDocument()
    expect(useActividad.getState().carreras).toHaveLength(0)
  })
})
