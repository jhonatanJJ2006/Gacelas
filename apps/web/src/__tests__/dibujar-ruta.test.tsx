import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { fijarEstado } from '../app/estado'
import { instalarGpsFalso, prepararApp, renderRuta } from '../test/utils'

describe('Dibujar ruta', () => {
  beforeEach(() => {
    prepararApp()
    fijarEstado({ rutasSociales: true })
    instalarGpsFalso()
  })

  it('empieza donde estás, deshace y pide dos puntos antes de seguir', async () => {
    renderRuta('/rutas/crear')
    expect(await screen.findByText('¿Dónde empieza?')).toBeInTheDocument()
    expect(screen.getByTestId('paso-dibujo')).toHaveTextContent('Paso 1 de 2')
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()

    await userEvent.click(screen.getByTestId('empezar-aqui'))
    expect(screen.getByTestId('aviso-dibujo')).toHaveTextContent('1 punto')
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeEnabled()

    await userEvent.click(screen.getByTestId('siguiente-dibujo'))
    expect(screen.getByRole('alert')).toHaveTextContent('al menos dos veces')

    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getByTestId('aviso-dibujo')).toHaveTextContent('Toca el mapa donde empieza')
    await userEvent.click(screen.getByRole('button', { name: 'Rehacer' }))
    expect(screen.getByTestId('aviso-dibujo')).toHaveTextContent('1 punto')
  })
})
