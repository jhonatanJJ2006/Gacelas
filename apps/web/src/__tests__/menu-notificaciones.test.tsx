import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAvisos } from '../contexts/avisos/api'
import { destinoNotificacion } from '../contexts/avisos/domain/destino'
import { MenuNotificaciones } from '../contexts/avisos/ui/MenuNotificaciones'
import { BURBUJAS_CUENTA } from '../contexts/actividad/ui/CuentaRegresiva'

describe('MenuNotificaciones (desplegable)', () => {
  beforeEach(() => {
    useAvisos.setState({
      notificaciones: [
        {
          id: 'a',
          tipo: 'follow',
          usuario: 'Ana',
          mensaje: 'empezó a seguirte',
          tiempo: 'ahora',
          leida: false,
        },
        {
          id: 'b',
          tipo: 'pago',
          usuario: 'Jipiro 10K',
          mensaje: 'Tu pago fue aprobado',
          tiempo: 'ayer',
          leida: true,
          enlace: '/comunidad/eventos/1',
        },
      ],
    })
  })

  it('la campana abre y cierra el menu sin cambiar de pantalla', () => {
    render(
      <MemoryRouter>
        <MenuNotificaciones />
      </MemoryRouter>
    )
    expect(screen.queryByTestId('menu-notificaciones')).toBeNull()
    expect(screen.getByTestId('punto-notificaciones')).toHaveTextContent('1')
    fireEvent.click(screen.getByTestId('abrir-notificaciones'))
    expect(screen.getByTestId('menu-notificaciones')).toBeInTheDocument()
    expect(screen.getAllByTestId('notificacion-menu').length).toBeGreaterThanOrEqual(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByTestId('menu-notificaciones')).toBeNull()
  })

  it('el enlace de la notificacion manda sobre el tipo', () => {
    expect(
      destinoNotificacion({
        id: 'x',
        tipo: 'pago',
        usuario: '',
        mensaje: '',
        tiempo: '',
        leida: false,
        enlace: '/comunidad/eventos/7',
      })
    ).toBe('/comunidad/eventos/7')
    expect(
      destinoNotificacion({
        id: 'y',
        tipo: 'logro',
        usuario: '',
        mensaje: '',
        tiempo: '',
        leida: false,
      })
    ).toBe('/perfil')
  })

  it('las burbujas de la cuenta regresiva son estables entre renders', () => {
    expect(BURBUJAS_CUENTA.length).toBeGreaterThan(10)
    for (const b of BURBUJAS_CUENTA) {
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.x).toBeLessThanOrEqual(100)
    }
  })
})
