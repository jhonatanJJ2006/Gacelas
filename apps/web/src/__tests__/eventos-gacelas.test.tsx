import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { validarEvento } from '../contexts/admin/ui/crud'
import { eventoDesdeFila } from '../contexts/eventos/api'
import { prepararApp, renderRuta } from '../test/utils'

describe('eventos de Gacelas primero', () => {
  beforeEach(() => prepararApp())

  it('los oficiales van en su carrusel y la comunidad debajo', async () => {
    renderRuta('/comunidad/eventos')
    const seccion = await screen.findByTestId('seccion-gacelas')
    expect(within(seccion).getByText(/De Gacelas Running Team/)).toBeInTheDocument()
    const oficiales = within(seccion).getAllByTestId('evento')
    expect(oficiales.map((a) => a.getAttribute('data-oficial'))).toEqual(['true', 'true'])
    expect(within(seccion).getByRole('link', { name: 'Ver Carrera Parque Jipiro' })).toBeVisible()
    expect(screen.getByText('De la comunidad')).toBeInTheDocument()
    expect(
      within(seccion).queryByRole('link', { name: 'Ver Trail Running Podocarpus' })
    ).not.toBeInTheDocument()
  })

  it('el filtro Gacelas deja solo los oficiales y muestra al equipo', async () => {
    renderRuta('/comunidad/eventos')
    await userEvent.click(await screen.findByTestId('filtro-gacelas'))
    const equipo = screen.getByTestId('tarjeta-equipo')
    expect(equipo).toHaveTextContent('@gacelasrunningteam')
    expect(equipo).toHaveTextContent('Organiza 2 eventos próximos')
    expect(within(equipo).getByRole('link', { name: /Instagram/ })).toHaveAttribute(
      'href',
      'https://www.instagram.com/gacelasrunningteam/'
    )
    expect(screen.getAllByTestId('sello-gacelas')).toHaveLength(2)
    expect(screen.queryByText('Trail Running Podocarpus')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Todos' }))
    expect(screen.queryByTestId('tarjeta-equipo')).not.toBeInTheDocument()
  })

  it('el detalle de un evento oficial dice que lo organiza Gacelas', async () => {
    renderRuta('/comunidad/eventos/1')
    expect(await screen.findByTestId('cinta-oficial')).toHaveTextContent(/Gacelas oficial/i)
    expect(screen.getByTestId('organiza-gacelas')).toHaveTextContent('Gacelas Running Team')
  })

  it('un evento de la comunidad no lleva la marca', async () => {
    renderRuta('/comunidad/eventos/2')
    expect(await screen.findByText('Trail Running Podocarpus')).toBeInTheDocument()
    expect(screen.queryByTestId('organiza-gacelas')).not.toBeInTheDocument()
  })

  it('lee la marca oficial y el enlace de la base', () => {
    const e = eventoDesdeFila({
      id: '9',
      title: 'Nocturna',
      is_official: true,
      source_url: 'https://www.instagram.com/p/abc/',
    })
    expect(e.oficial).toBe(true)
    expect(e.fuenteUrl).toBe('https://www.instagram.com/p/abc/')
    expect(eventoDesdeFila({ id: '8', title: 'x' }).oficial).toBe(false)
  })

  it('el admin solo acepta enlaces https para la publicacion', () => {
    const base = { title: 'Nocturna', is_official: true }
    expect(validarEvento({ ...base, source_url: 'http://x.com' }).source_url).toBeTruthy()
    expect(
      validarEvento({ ...base, source_url: 'https://www.instagram.com/p/abc/' }).source_url
    ).toBeUndefined()
  })
})
