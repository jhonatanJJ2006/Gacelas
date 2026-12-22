import { render, screen, waitFor } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { trazoDeOpcion } from '../shared/lib/mapas'
import { MapaGoogle } from '../shared/ui/MapaGoogle'
import { PERFIL_PRUEBA, prepararApp, renderRuta } from '../test/utils'

vi.mock('@vis.gl/react-google-maps', () => ({
  APIProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Map: ({ children }: { children: React.ReactNode }) => <div data-testid="gmap">{children}</div>,
  useMap: () => null,
}))

describe('Continuar con Google', () => {
  beforeEach(() => prepararApp({ sesion: null }))

  it('sin servidor explica que no esta disponible', async () => {
    renderRuta('/inicio-sesion')
    await userEvent.click(await screen.findByRole('button', { name: /continuar con google/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/servidor/)
  })

  it('aparece tambien en bienvenida y registro', async () => {
    renderRuta('/registro')
    expect(await screen.findByRole('button', { name: /continuar con google/i })).toBeInTheDocument()
  })
})

describe('nueva contrasena', () => {
  it('valida y guarda la nueva contrasena', async () => {
    prepararApp({ sesion: PERFIL_PRUEBA })
    renderRuta('/nueva-contrasena')
    await userEvent.type(await screen.findByLabelText('Contraseña nueva'), 'corta')
    await userEvent.click(screen.getByRole('button', { name: /guardar y entrar/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/8 caracteres/)
    await userEvent.clear(screen.getByLabelText('Contraseña nueva'))
    await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'gacela456')
    expect(screen.getByText('Al menos 8 caracteres')).toHaveTextContent(/cumple/)
    await userEvent.type(screen.getByLabelText('Repítela'), 'gacela457')
    await userEvent.click(screen.getByRole('button', { name: /guardar y entrar/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/no coinciden/)
    await userEvent.clear(screen.getByLabelText('Repítela'))
    await userEvent.type(screen.getByLabelText('Repítela'), 'gacela456')
    expect(screen.getByText('Coinciden')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /guardar y entrar/i }))
    await waitFor(() => expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument())
  })
})

describe('MapaGoogle', () => {
  it('sin clave muestra el mapa dibujado', () => {
    render(<MapaGoogle puntos={[]} alternativa={<span>dibujado</span>} />)
    expect(screen.getByText('dibujado')).toBeInTheDocument()
  })

  it('con clave usa Google Maps', () => {
    vi.stubEnv('MODE', 'production')
    vi.stubEnv('VITE_GOOGLE_MAPS_API_KEY', 'clave-de-prueba')
    render(<MapaGoogle puntos={trazoDeOpcion('ruta-1')} alternativa={<span>dibujado</span>} />)
    expect(screen.getByTestId('gmap')).toBeInTheDocument()
    vi.unstubAllEnvs()
  })

  it('trazos de rutas de ejemplo', () => {
    expect(trazoDeOpcion('primary').length).toBeGreaterThan(1)
    expect(trazoDeOpcion(null)).toEqual([])
    expect(trazoDeOpcion('zzz')).toEqual([])
  })
})
