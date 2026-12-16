import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PuntoGps } from '../../../shared/lib/geo'
import { elevacion, kilometros } from '../domain/resumen'
import {
  colorKm,
  DetalleKm,
  ElegirSensacion,
  PerfilAltura,
  TablaParciales,
  TrazadoResumen,
} from './ResumenPiezas'

const puntos: PuntoGps[] = Array.from({ length: 271 }, (_, i) => ({
  lat: -4 + i * 0.0001,
  lng: -79.2,
  tiempoMs: i * 3000,
  precisionM: 5,
  // Llano el km 1, sube el km 2 y baja el km 3.
  altitudM: i < 90 ? 2100 : i < 180 ? 2100 + (i - 90) * 0.35 : 2131 - (i - 180) * 0.2,
}))
const parciales = [
  { numero: 1, distanciaKm: 1, segundos: 330, manual: false },
  { numero: 2, distanciaKm: 1, segundos: 365, manual: false },
  { numero: 3, distanciaKm: 1, segundos: 312, manual: false },
]
const kms = kilometros(parciales, puntos)

describe('piezas del resumen', () => {
  it('la tabla marca el mejor km y avisa el km tocado', async () => {
    const elegir = vi.fn()
    render(<TablaParciales kms={kms} kmElegido={null} onElegir={elegir} metricas />)
    expect(screen.getByTestId('parcial-km-3')).toHaveTextContent('Mejor')
    expect(screen.getByTestId('parcial-km-2')).toHaveTextContent('+')
    await userEvent.click(screen.getByTestId('parcial-km-2'))
    expect(elegir).toHaveBeenCalledWith(2)
  })

  it('tocar el km elegido lo suelta', async () => {
    const elegir = vi.fn()
    render(<TablaParciales kms={kms} kmElegido={2} onElegir={elegir} metricas />)
    expect(screen.getByTestId('parcial-km-2')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByTestId('parcial-km-2'))
    expect(elegir).toHaveBeenCalledWith(null)
  })

  it('el perfil muestra subida, bajada y la subida mas dura', () => {
    render(
      <PerfilAltura
        puntos={puntos}
        kms={kms}
        resumen={elevacion(puntos)!}
        kmElegido={2}
        onElegir={() => undefined}
      />
    )
    expect(screen.getByTestId('resumen-elevacion')).toHaveTextContent('Subida')
    expect(screen.getByTestId('subida-mas-dura')).toHaveTextContent('La subida más dura')
  })

  it('el detalle compara el km con la media', () => {
    render(<DetalleKm km={kms[2]} mediaSegKm={335} metricas />)
    expect(screen.getByTestId('detalle-km')).toHaveTextContent('23 s más rápido que tu media')
  })

  it('la sensacion se elige y se suelta', async () => {
    const cambiar = vi.fn()
    const { rerender } = render(<ElegirSensacion valor={null} onCambiar={cambiar} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Genial' }))
    expect(cambiar).toHaveBeenCalledWith(5)
    rerender(<ElegirSensacion valor={5} onCambiar={cambiar} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Genial' }))
    expect(cambiar).toHaveBeenLastCalledWith(null)
  })

  it('el trazado sin mapa dibuja las marcas de km', () => {
    render(<TrazadoResumen puntos={puntos} kms={kms} kmElegido={1} />)
    expect(screen.getByTestId('trazado-resumen')).toHaveTextContent('1')
  })

  it('el color va de menta (rapido) a violeta (lento)', () => {
    expect(colorKm(0)).toBe('rgb(104 219 169)')
    expect(colorKm(1)).toBe('rgb(192 132 252)')
  })
})
