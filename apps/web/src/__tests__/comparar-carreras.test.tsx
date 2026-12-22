import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { PuntoGps } from '../shared/lib/geo'
import { carreraPrueba, prepararApp, renderRuta } from '../test/utils'

const p = (lat: number, lng: number): PuntoGps => ({
  lat,
  lng,
  tiempoMs: 0,
  precisionM: 5,
  altitudM: null,
})
const PARQUE = [p(-3.99, -79.2), p(-3.985, -79.198), p(-3.99, -79.195)]
const km = (segundos: number[]) =>
  segundos.map((s, i) => ({ numero: i + 1, distanciaKm: 1, segundos: s, manual: false }))
const DIA = 86_400_000

describe('comparar carreras', () => {
  beforeEach(() =>
    prepararApp({
      carreras: [
        carreraPrueba({
          id: 'hoy',
          titulo: 'Carrera de la tarde',
          inicioMs: Date.now(),
          distanciaKm: 3,
          segundos: 983,
          parciales: km([341, 312, 330]),
          puntos: PARQUE,
          sensacion: 4,
        }),
        carreraPrueba({
          id: 'antes',
          titulo: 'Vuelta al parque',
          inicioMs: Date.now() - 10 * DIA,
          distanciaKm: 3,
          segundos: 1015,
          parciales: km([352, 333, 330]),
          puntos: PARQUE,
          sensacion: 3,
        }),
        carreraPrueba({
          id: 'otra',
          titulo: 'Fondo largo',
          inicioMs: Date.now() - 20 * DIA,
          distanciaKm: 12,
          segundos: 4200,
          puntos: [p(-4.1, -79.3), p(-4.12, -79.31)],
        }),
      ],
    })
  )

  it('propone la de la misma ruta y la compara frente a frente', async () => {
    renderRuta('/perfil/comparar')
    expect(await screen.findByTestId('carrera-base')).toHaveTextContent('Carrera de la tarde')
    expect(screen.getByTestId('filtro-ruta')).toHaveAttribute('aria-pressed', 'true')
    const lista = screen.getByTestId('lista-candidatas')
    expect(within(lista).getAllByRole('button')).toHaveLength(1)
    expect(screen.getByTestId('elegir-carrera-antes')).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByTestId('comparar-boton'))
    expect(screen.getByTestId('cmp-veredicto')).toHaveTextContent('32 S MÁS RÁPIDA')
    expect(screen.getByTestId('cmp-tiempo')).toHaveTextContent('16:23')
    expect(screen.getByTestId('cmp-tiempo')).toHaveTextContent('16:55')
    expect(screen.getByTestId('cmp-clave')).toHaveTextContent('km 2')
    expect(screen.getByTestId('cmp-km-2')).toHaveTextContent('−21 s')
    expect(screen.getByTestId('cmp-ventaja')).toHaveTextContent('+32 s')
    expect(screen.getByTestId('cmp-sensacion')).toHaveTextContent('Hoy te sentiste mejor')
  })

  it('todas incluye otras distancias y el veredicto pasa a ritmo', async () => {
    renderRuta('/perfil/comparar')
    await userEvent.click(await screen.findByTestId('filtro-todas'))
    await userEvent.click(screen.getByTestId('elegir-carrera-otra'))
    await userEvent.click(screen.getByTestId('comparar-boton'))
    expect(screen.getByTestId('cmp-veredicto')).toHaveTextContent('S/KM MÁS RÁPIDA')
    expect(screen.queryByTestId('cmp-km')).not.toBeInTheDocument()
  })

  it('con una sola carrera pide guardar otra', async () => {
    prepararApp({ carreras: [carreraPrueba()] })
    renderRuta('/perfil/comparar')
    expect(
      await screen.findByText('Guarda al menos dos carreras para compararlas.')
    ).toBeInTheDocument()
  })
})
