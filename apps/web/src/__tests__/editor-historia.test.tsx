import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  aLocal,
  capaTexto,
  contenidoSticker,
  textoRitmo,
  textoTiempo,
  transformar,
} from '../shared/lib/historia'
import { EditorHistoria } from '../shared/ui/EditorHistoria'
import type { DatosCompartir } from '../shared/lib/compartir'

const datos: DatosCompartir = {
  titulo: 'Carrera matutina',
  puntos: [],
  distanciaKm: 5.234,
  segundos: 1625,
  ritmoSegKm: 310,
  desnivelM: 42,
  tipo: 'carrera',
  enlace: 'https://gacelas.vercel.app/x',
}

describe('editor de historias: modelo', () => {
  it('formatea los datos de los stickers', () => {
    expect(contenidoSticker('distancia', datos).valor).toBe('5,23 km')
    expect(textoRitmo(310)).toBe('5:10 /km')
    expect(textoTiempo(1625)).toBe('27:05')
    expect(textoTiempo(3725)).toBe('1:02:05')
  })
  it('transforma con limites de escala y lleva puntos a coordenadas locales', () => {
    const c = capaTexto('Hola')
    const t = transformar(c, { factor: 100, dx: 0.1, giro: Math.PI / 2 })
    expect(t.escala).toBe(5)
    expect(t.x).toBeCloseTo(0.6)
    expect(transformar(c, { factor: 0.01 }).escala).toBe(0.3)
    const l = aLocal({ ...c, giro: Math.PI / 2, escala: 2 }, c.x * 1080 + 100, c.y * 1920)
    expect(l.x).toBeCloseTo(0)
    expect(l.y).toBeCloseTo(-50)
  })
})

describe('editor de historias: pantalla', () => {
  it('ofrece fondo, filtros, texto, stickers y un boton claro para compartir', async () => {
    render(<EditorHistoria datos={datos} />)
    expect(screen.getByLabelText('Lienzo de la historia')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Filtros' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Noir' }))
    expect(screen.getByRole('button', { name: 'Noir' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: '+ Texto' }))
    const texto = screen.getByLabelText('Texto de la capa')
    await userEvent.clear(texto)
    await userEvent.type(texto, 'A correr')
    expect(texto).toHaveValue('A correr')
    await userEvent.click(screen.getByRole('button', { name: 'Neón' }))
    expect(screen.getByRole('button', { name: 'Neón' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Quitar capa' }))
    expect(screen.queryByLabelText('Texto')).toBeNull()
    expect(screen.getByRole('button', { name: /Compartir historia/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descargar historia' })).toBeInTheDocument()
  })
})
