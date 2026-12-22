import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clubes, type Club } from '../contexts/eventos/api'
import { FormularioClub } from '../contexts/eventos/ui/FormularioClub'
import { prepararApp } from '../test/utils'

const ver = (ruta: string) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/comunidad/clubes/nuevo" element={<FormularioClub />} />
        <Route path="/comunidad/clubes/:id" element={<p>Detalle del club</p>} />
      </Routes>
    </MemoryRouter>
  )

describe('formulario de club', () => {
  beforeEach(() => {
    prepararApp()
    vi.spyOn(clubes, 'disponible').mockReturnValue(true)
    vi.spyOn(clubes, 'listar').mockResolvedValue({
      todos: [{ id: 'x', tipo: 'grupo', nombre: 'Trail Villonaco' } as Club],
      mios: new Set(),
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('un grupo se crea en tres pasos con toques', async () => {
    const crear = vi.spyOn(clubes, 'crear').mockResolvedValue({ id: 'g9' } as Club)
    ver('/comunidad/clubes/nuevo?tipo=grupo')
    expect(screen.getByTestId('paso-club')).toHaveTextContent('Paso 1 de 3')
    await userEvent.type(screen.getByLabelText('Nombre'), 'trail villonaco')
    expect(screen.getByTestId('vista-previa-club')).toHaveTextContent('trail villonaco')
    await userEvent.click(screen.getByTestId('siguiente-club'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un grupo')

    await userEvent.clear(screen.getByLabelText('Nombre'))
    await userEvent.type(screen.getByLabelText('Nombre'), 'Gacelas del Valle')
    await userEvent.click(screen.getByTestId('siguiente-club'))
    expect(screen.getByTestId('paso-club')).toHaveTextContent('Paso 2 de 3')
    await userEvent.click(screen.getByRole('button', { name: 'Mié' }))
    await userEvent.click(screen.getByRole('button', { name: '06:30' }))
    await userEvent.click(screen.getByRole('button', { name: 'Libre' }))
    expect(screen.getByTestId('ritmo-club')).toHaveTextContent('5:30')
    await userEvent.click(screen.getByRole('button', { name: 'Ritmo más rápido' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Intermedio' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Poner cupo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Más cupo' }))
    expect(screen.getByTestId('cupo-club')).toHaveTextContent('25')
    await userEvent.click(screen.getByTestId('siguiente-club'))

    expect(screen.getByTestId('paso-club')).toHaveTextContent('Paso 3 de 3')
    await userEvent.click(screen.getByRole('radio', { name: /Con solicitud/ }))
    await userEvent.click(screen.getByTestId('guardar-club'))
    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({
        tipo: 'grupo',
        nombre: 'Gacelas del Valle',
        dias: [3],
        hora: '06:30',
        ritmoSegKm: 315,
        nivel: 'intermedio',
        cupo: 25,
        conAprobacion: true,
      })
    )
    expect(await screen.findByText('Detalle del club')).toBeInTheDocument()
  })

  it('una comunidad tiene dos pasos', async () => {
    ver('/comunidad/clubes/nuevo?tipo=comunidad')
    expect(screen.getByRole('heading', { name: 'Registrar comunidad' })).toBeInTheDocument()
    expect(screen.getByTestId('paso-club')).toHaveTextContent('Paso 1 de 2')
    await userEvent.type(screen.getByLabelText('Nombre'), 'Runners Loja')
    await userEvent.click(screen.getByTestId('siguiente-club'))
    expect(screen.getByRole('heading', { name: 'Imagen y privacidad' })).toBeInTheDocument()
    expect(screen.getByTestId('guardar-club')).toHaveTextContent('Crear comunidad')
  })
})
