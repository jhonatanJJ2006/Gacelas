import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import {
  codigoDesdeTexto,
  codigoLocal,
  partirTexto,
  urlSeguir,
} from '../contexts/comunidad/domain/qr'
import { matrizQR, trazoQR } from '../contexts/comunidad/ui/qr/matrizQR'
import { TarjetaQR } from '../contexts/comunidad/ui/qr/TarjetaQR'
import { SeguirQR } from '../contexts/comunidad/ui/qr/SeguirQR'

describe('QR del corredor: dominio', () => {
  it('arma el enlace y lee el codigo de un enlace o del codigo solo', () => {
    const url = urlSeguir('https://gacelas.vercel.app/', 'ab12cd34ef')
    expect(url).toBe('https://gacelas.vercel.app/seguir/ab12cd34ef')
    expect(codigoDesdeTexto(url)).toBe('ab12cd34ef')
    expect(codigoDesdeTexto('  ab12cd34ef ')).toBe('ab12cd34ef')
    expect(codigoDesdeTexto('https://otro.com/x?y=1 2')).toBeNull()
  })
  it('el codigo local es estable y de 10 caracteres', () => {
    expect(codigoLocal('jhona')).toBe(codigoLocal('jhona'))
    expect(codigoLocal('jhona')).toHaveLength(10)
    expect(codigoLocal('jhona')).not.toBe(codigoLocal('maria'))
  })
  it('parte la frase sin cortar palabras', () => {
    expect(partirTexto('cada kilometro cuenta mucho', 12)).toEqual([
      'cada',
      'kilometro',
      'cuenta mucho',
    ])
  })
  it('genera una matriz QR cuadrada y su trazado', () => {
    const m = matrizQR('https://gacelas.vercel.app/seguir/ab12cd34ef')
    expect(m.length).toBeGreaterThan(20)
    expect(m.every((f) => f.length === m.length)).toBe(true)
    expect(trazoQR(m)).toMatch(/^M\d+ \d+h\d+v1h-\d+z/)
  })
})

describe('QR del corredor: pantallas', () => {
  it('la tarjeta muestra QR, nombre, usuario y frase', () => {
    render(
      <TarjetaQR
        datos={{
          nombre: 'Jhona',
          username: 'jhona',
          frase: 'A correr',
          url: 'https://x.ec/seguir/abcd1234',
        }}
      />
    )
    expect(screen.getByTestId('codigo-qr')).toBeInTheDocument()
    expect(screen.getByText('Jhona')).toBeInTheDocument()
    expect(screen.getByText('@jhona')).toBeInTheDocument()
    expect(screen.getByTestId('frase-tarjeta')).toHaveTextContent('A correr')
  })
  it('/seguir/:codigo muestra al corredor y permite seguirlo', async () => {
    render(
      <MemoryRouter initialEntries={['/seguir/demo123456']}>
        <Routes>
          <Route path="/seguir/:codigo" element={<SeguirQR />} />
        </Routes>
      </MemoryRouter>
    )
    const boton = await screen.findByRole('button', { name: 'Seguir a María López' })
    await userEvent.click(boton)
    await waitFor(() =>
      expect(screen.getByTestId('siguiendo-qr')).toHaveTextContent('Ahora sigues a María López')
    )
  })
  it('un codigo inexistente avisa', async () => {
    render(
      <MemoryRouter initialEntries={['/seguir/nada000000']}>
        <Routes>
          <Route path="/seguir/:codigo" element={<SeguirQR />} />
        </Routes>
      </MemoryRouter>
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('ya no existe')
  })
})
