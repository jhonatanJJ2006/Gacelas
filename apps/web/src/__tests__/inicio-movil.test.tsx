import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { horasWidgetClima } from '../app/inicio/InicioMovil'
import { rangoSemana } from '../app/inicio/DetallesInicio'
import type { ClimaActual } from '../contexts/clima/api'
import { inicioSemana, ritmoPorSemana } from '../shared/kernel/estadisticas'
import { carreraPrueba, prepararApp, renderRuta } from '../test/utils'

const SEMANA = 7 * 86_400_000

describe('inicio movil (igual a Android)', () => {
  it('muestra escena, resumen, accesos y widgets', async () => {
    prepararApp({ carreras: [carreraPrueba({ distanciaKm: 7.5, inicioMs: Date.now() })] })
    renderRuta('/inicio')
    const movil = await screen.findByTestId('inicio-movil')
    expect(within(movil).getByTestId('inicio-buscar')).toHaveTextContent('¿Por dónde corres hoy?')
    expect(within(movil).getByTestId('inicio-saludo')).toHaveTextContent('Hola, Jhona')
    expect(within(movil).getByTestId('chip-semana')).toHaveTextContent('7,5')
    expect(within(movil).getByTestId('widget-semana')).toHaveTextContent('Esta semana')
    expect(within(movil).getByTestId('widget-semana')).toHaveAttribute('href', '/inicio/semana')
    expect(within(movil).getByTestId('widget-pasos')).toHaveAttribute('href', '/inicio/pasos')
    expect(within(movil).getByTestId('inicio-accesos')).toHaveTextContent(
      /Rutas.*Eventos.*Clubes.*Correr/
    )
    expect(within(movil).getByTestId('widget-racha')).toHaveTextContent('Hoy ya sumaste')
    expect(within(movil).getByTestId('widget-seguridad')).toBeInTheDocument()
    expect(within(movil).getByTestId('widget-eventos')).toBeInTheDocument()
  })

  it('la tarjeta de pasos no inventa cifras', async () => {
    prepararApp()
    renderRuta('/inicio')
    const pasos = await screen.findByTestId('widget-pasos')
    expect(pasos).toHaveTextContent('Pasos de hoy')
    expect(pasos.textContent).not.toMatch(/\d/)
  })

  it('la semana abre su detalle con un dia por fila', async () => {
    prepararApp({ carreras: [carreraPrueba({ id: 'hoy', distanciaKm: 5, inicioMs: Date.now() })] })
    renderRuta('/inicio/semana')
    expect(await screen.findByTestId('pagina-semana')).toHaveTextContent('Esta semana')
    expect(screen.getByTestId('semana-resumen')).toHaveTextContent('5,0')
    const hoy = (new Date().getDay() + 6) % 7
    expect(screen.getByTestId(`dia-${hoy}`)).toHaveAttribute('href', '/perfil/carrera/hoy')
    expect(screen.getByTestId('semana-siguiente')).toBeDisabled()
    await userEvent.click(screen.getByTestId('semana-anterior'))
    expect(screen.getByRole('heading', { name: 'Semana anterior' })).toBeInTheDocument()
    expect(screen.getByTestId('semana-resumen')).toHaveTextContent('0,0')
  })

  it('pasos explica que se cuentan en el telefono', async () => {
    prepararApp()
    renderRuta('/inicio/pasos')
    expect(await screen.findByTestId('pasos-solo-android')).toHaveTextContent(
      'Tus pasos se cuentan en el teléfono'
    )
  })
})

describe('reglas del inicio movil', () => {
  it('ritmoPorSemana: 8 semanas de la mas antigua a la actual', () => {
    const ahora = Date.now()
    const lunes = inicioSemana(ahora)
    const r = ritmoPorSemana(
      [
        carreraPrueba({ inicioMs: lunes + 3_600_000, distanciaKm: 5, segundos: 1500 }),
        carreraPrueba({ inicioMs: lunes - SEMANA + 3_600_000, distanciaKm: 4, segundos: 1600 }),
        carreraPrueba({ inicioMs: lunes + 7_200_000, distanciaKm: 0.1, segundos: 900 }),
      ],
      ahora
    )
    expect(r).toHaveLength(8)
    expect(r[7]).toBe(300)
    expect(r[6]).toBe(400)
    expect(r.slice(0, 6).every((v) => v === null)).toBe(true)
  })

  it('mejor hora del clima: sin lluvia y lo mas cerca de 13 grados', () => {
    const ahora = Date.UTC(2026, 11, 15, 12)
    const hora = (h: number, temperatura: number, codigoWmo: number) => ({
      ms: ahora + h * 3_600_000,
      temperatura,
      lluviaPct: 0,
      codigoWmo,
    })
    const clima = {
      temperatura: 15,
      descripcion: 'Nublado',
      lugar: 'Loja',
      horas: [
        hora(0, 16, 3),
        hora(1, 13, 61),
        hora(2, 14, 2),
        hora(3, 18, 1),
        hora(4, 11, 3),
        hora(5, 13, 3),
      ],
    } as unknown as ClimaActual
    const { horas, mejor } = horasWidgetClima(clima, ahora)
    expect(horas).toHaveLength(5)
    expect(mejor?.temperatura).toBe(14)
  })

  it('rangoSemana como Android', () => {
    expect(rangoSemana(new Date(2026, 11, 14).getTime())).toBe('14 - 20 dic')
  })
})
