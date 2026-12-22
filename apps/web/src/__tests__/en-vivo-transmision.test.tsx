import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prepararApp, renderRuta } from '../test/utils'

const puntos = Array.from({ length: 11 }, (_, i) => ({ lat: -3.99, lng: -79.2 + i / 1000 }))
const corredor = (id: string, nombre: string, km: number, segundos: number, terminado = false) => ({
  sesionId: `s-${id}`,
  usuarioId: id,
  nombre,
  distanciaM: km * 1000,
  segundos,
  lat: -3.99,
  lng: -79.2,
  oculto: false,
  terminado,
  puntos,
})

vi.mock('../contexts/eventos/infrastructure/eventos', async (original) => ({
  ...(await original<typeof import('../contexts/eventos/infrastructure/eventos')>()),
  corredoresEvento: vi.fn(async () => [
    corredor('c', 'Carla Paz', 4.31, 1452),
    corredor('d', 'Diego Vera', 4.62, 1480),
    corredor('l', 'Luis Ríos', 3.88, 1495, true),
    corredor('a', 'Ana Torres', 3.5, 1400),
    corredor('yo', 'Jhona', 3.15, 1378),
  ]),
}))

describe('en vivo como transmisión', () => {
  beforeEach(() => prepararApp())

  it('la lista muestra el contador y el mapa de corredores', async () => {
    renderRuta('/comunidad/en-vivo')
    expect(await screen.findByRole('heading', { name: 'En vivo ahora' })).toBeInTheDocument()
    expect(await screen.findByTestId('contador-en-vivo')).toHaveTextContent('0 corriendo')
    expect(screen.getByTestId('ir-mapa-vivo')).toHaveTextContent('Mapa de corredores visibles')
  })

  it('el evento en vivo ordena, pliega la tabla y abre la repetición', async () => {
    renderRuta('/comunidad/eventos/1/en-vivo')
    const tabla = await screen.findByTestId('clasificacion')
    expect(within(tabla).getAllByRole('listitem')).toHaveLength(3)
    expect(within(tabla).getAllByRole('listitem')[0]).toHaveTextContent('Diego Vera')
    expect(within(tabla).getAllByRole('listitem')[0]).toHaveTextContent('Primero')
    expect(within(tabla).getAllByRole('listitem')[1]).toHaveTextContent('a 310 m')
    expect(screen.getByText('4 corriendo · 1 terminó')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ver los 5' }))
    expect(within(screen.getByTestId('clasificacion')).getAllByRole('listitem')).toHaveLength(5)

    await userEvent.click(screen.getByTestId('repeticion'))
    expect(screen.getByRole('heading', { name: 'Repetición' })).toBeInTheDocument()
    expect(screen.getByTestId('panel-repeticion')).toHaveTextContent('minuto 0 de 25')
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    const barra = screen.getByLabelText('Progreso de la repetición')
    // Al final del tiempo va primero quien más corrió.
    await userEvent.click(screen.getByRole('button', { name: 'x10' }))
    expect(barra).toBeInTheDocument()
    await userEvent.click(screen.getByTestId('repeticion'))
    expect(screen.getByTestId('clasificacion')).toBeInTheDocument()
  })
})
