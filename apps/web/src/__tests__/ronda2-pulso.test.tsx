import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { proximoHito, vistaRacha } from '../contexts/actividad/domain/vistaRacha'
import { RACHA_VACIA, type Racha } from '../shared/kernel/rachas'
import { Hoja } from '../shared/ui/Hoja'

const DIA = 86_400_000
// Miercoles 9 de diciembre de 2026, 10:00 local.
const AHORA = new Date(2026, 11, 9, 10, 0, 0).getTime()
const racha = (r: Partial<Racha>): Racha => ({ ...RACHA_VACIA, ...r })

function Prueba() {
  const [abierta, setAbierta] = useState(false)
  return (
    <>
      <button onClick={() => setAbierta(true)}>Abrir</button>
      <Hoja abierta={abierta} onCerrar={() => setAbierta(false)} titulo="Detalle">
        <button>Correr esta ruta</button>
        <button>Guardar</button>
      </Hoja>
    </>
  )
}

describe('Hoja', () => {
  it('abre como dialogo, enfoca adentro y cierra con Esc devolviendo el foco', async () => {
    render(<Prueba />)
    const abrir = screen.getByRole('button', { name: 'Abrir' })
    await userEvent.click(abrir)
    const d = screen.getByRole('dialog', { name: 'Detalle' })
    expect(d).toHaveAttribute('aria-modal', 'true')
    expect(d.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(abrir)
  })

  it('cierra al tocar fuera y con el boton Cerrar', async () => {
    render(<Prueba />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    fireEvent.mouseDown(screen.getByTestId('hoja-fondo'))
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('mantiene el foco dentro con Tab', async () => {
    render(<Prueba />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const d = screen.getByRole('dialog')
    for (let i = 0; i < 5; i++) {
      await userEvent.tab()
      expect(d.contains(document.activeElement)).toBe(true)
    }
  })
})

describe('vistaRacha', () => {
  it('proximo hito', () => {
    expect(proximoHito(0)).toEqual({ hito: 3, anterior: 0 })
    expect(proximoHito(5)).toEqual({ hito: 7, anterior: 3 })
    expect(proximoHito(7).hito).toBe(14)
  })

  it('encendida si corrio hoy, con los dias de la semana marcados', () => {
    const hoy = new Date(2026, 11, 9, 7).getTime()
    const v = vistaRacha(
      racha({ diaria: 3, ultimoDiaMs: new Date(2026, 11, 9).getTime() }),
      [hoy, hoy - DIA, hoy - 2 * DIA],
      AHORA
    )
    expect(v.fase).toBe('encendida')
    expect(v.semana.map((d) => d.corrio)).toEqual([true, true, true, false, false, false, false])
    expect(v.semana[2].hoy).toBe(true)
    expect(v.semana[3].futuro).toBe(true)
    expect(v.hito).toBe(7)
    expect(v.faltan).toBe(4)
  })

  it('en riesgo si la racha sigue pero hoy no corrio', () => {
    const ayer = new Date(2026, 11, 8).getTime()
    const v = vistaRacha(racha({ diaria: 2, ultimoDiaMs: ayer }), [ayer + 7 * 3_600_000], AHORA)
    expect(v.fase).toBe('riesgo')
    expect(v.mensaje).toContain('antes de medianoche')
  })

  it('apagada en 0 recuerda la mejor racha', () => {
    const v = vistaRacha(racha({ diaria: 0, mejorDiaria: 9 }), [], AHORA)
    expect(v.fase).toBe('apagada')
    expect(v.titulo).toBe('Enciende tu racha')
    expect(v.mensaje).toContain('9 días')
  })
})
