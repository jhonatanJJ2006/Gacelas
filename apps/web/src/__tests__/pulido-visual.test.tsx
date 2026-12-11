import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { compararConPromedio } from '../contexts/identidad/ui/perfil/comparativa'
import type { CarreraGuardada } from '../shared/kernel/tipos'
import { EstadoVacio, Portada } from '../shared/ui/Portada'
import { etiquetaVisible, saltoEtiquetas } from '../shared/ui/Visual'

const carrera = (id: string, km: number, seg: number, desnivel: number, dia: number) =>
  ({
    id,
    titulo: id,
    nota: '',
    publica: true,
    inicioMs: dia * 86_400_000,
    segundos: seg,
    distanciaKm: km,
    desnivelM: desnivel,
    parciales: [],
    puntos: [],
  }) as CarreraGuardada

describe('Portada', () => {
  it('sin foto muestra el fondo neon', () => {
    render(<Portada src={null} testId="p" />)
    expect(screen.getByTestId('p')).toHaveAttribute('data-estado', 'sin-foto')
    expect(screen.getByTestId('p').className).toContain('portada-neon')
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('con foto muestra esqueleto hasta que carga y luego la imagen', () => {
    render(<Portada src="https://ejemplo.com/flyer.webp" alt="Flyer" testId="p" />)
    const p = screen.getByTestId('p')
    expect(p).toHaveAttribute('data-estado', 'cargando')
    expect(p).toHaveAttribute('aria-busy', 'true')
    fireEvent.load(screen.getByAltText('Flyer'))
    expect(p).toHaveAttribute('data-estado', 'lista')
    expect(screen.getByAltText('Flyer').className).toContain('portada-img-lista')
  })

  it('si la imagen falla vuelve al fondo neon', () => {
    render(<Portada src="https://ejemplo.com/rota.webp" alt="Flyer" testId="p" />)
    fireEvent.error(screen.getByAltText('Flyer'))
    expect(screen.getByTestId('p')).toHaveAttribute('data-estado', 'sin-foto')
  })

  it('modo flyer agrega la copia difuminada de fondo', () => {
    const { container } = render(<Portada src="https://ejemplo.com/f.webp" ajuste="flyer" />)
    expect(container.querySelectorAll('img')).toHaveLength(2)
    expect(container.querySelector('.portada-img-fondo')).not.toBeNull()
  })
})

describe('EstadoVacio', () => {
  it('muestra titulo, texto y accion', () => {
    render(<EstadoVacio titulo="Nada aún" texto="Vuelve luego" accion={<button>Ir</button>} />)
    expect(screen.getByTestId('estado-vacio')).toHaveTextContent('Nada aún')
    expect(screen.getByText('Vuelve luego')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir' })).toBeInTheDocument()
  })
})

describe('compararConPromedio', () => {
  it('sin otras carreras no compara', () => {
    expect(
      compararConPromedio(carrera('a', 5, 1500, 30, 1), [carrera('a', 5, 1500, 30, 1)])
    ).toBeNull()
  })

  it('distancia y desnivel suben como mejora; en ritmo, mas rapido es mejor', () => {
    const c = carrera('a', 10, 3000, 100, 10)
    const otras = [carrera('b', 5, 1750, 50, 5), carrera('c', 5, 1750, 50, 4)]
    const f = compararConPromedio(c, [c, ...otras])!
    expect(f.map((x) => x.clave)).toEqual(['distancia', 'ritmo', 'desnivel'])
    expect(f[0]).toMatchObject({ valor: 10, promedio: 5, mejora: 100 })
    expect(f[1].valor).toBe(300)
    expect(f[1].promedio).toBe(350)
    expect(f[1].mejora).toBe(14)
    expect(f[2].mejora).toBe(100)
  })
})

describe('rotulos de barras', () => {
  it('con pocas barras se rotulan todas', () => {
    expect(saltoEtiquetas(7)).toBe(1)
    expect(etiquetaVisible(3, 1, 7, 6)).toBe(true)
  })

  it('con muchas barras se espacian, se ve la resaltada y no se pegan a ella', () => {
    const n = 12
    const salto = saltoEtiquetas(n)
    expect(salto).toBe(2)
    const visibles = Array.from({ length: n }, (_, i) => etiquetaVisible(i, salto, n, n - 1))
    expect(visibles[n - 1]).toBe(true)
    expect(visibles[n - 2]).toBe(false)
    expect(visibles.filter(Boolean).length).toBeLessThanOrEqual(8)
  })
})
