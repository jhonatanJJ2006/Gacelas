import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { prepararApp, renderRuta } from '../test/utils'

describe('login de administracion', () => {
  beforeEach(() => prepararApp({ sesion: null }))

  it('muestra el dorsal sobre el mapa y no inventa cifras', async () => {
    renderRuta('/admin')
    expect(await screen.findByTestId('login-admin')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Panel de administración' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /el pulso/i })).toHaveTextContent('de la ciudad')
    expect(screen.getByText('Dorsal de acceso')).toBeInTheDocument()
    expect(screen.queryByText('2.4k')).not.toBeInTheDocument()
    expect(screen.queryByText(/^Corredores$/)).not.toBeInTheDocument()
    expect(screen.getByTestId('mapa-pulso-fallback')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByTestId('login-admin')).toHaveAttribute('data-mapa', 'respaldo')
    )
    expect(screen.getByRole('link', { name: 'Volver a la app' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveAttribute(
      'href',
      '/recuperar-contrasena'
    )
    expect(screen.getByTestId('boton-google')).toHaveTextContent('Continuar con Google')
  })

  it('el ojo muestra la contraseña y un acceso invalido deja el error', async () => {
    renderRuta('/admin')
    const clave = await screen.findByLabelText('Contraseña')
    expect(clave).toHaveAttribute('type', 'password')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(clave).toHaveAttribute('type', 'text')
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'nadie@loja.ec' },
    })
    fireEvent.change(clave, { target: { value: 'no-es-la-clave' } })
    fireEvent.click(screen.getByRole('button', { name: /Entrar al panel/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos')
  })
})
