import { render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clubes, type Club, type MiembroClub } from '../contexts/eventos/api'
import { DetalleClub } from '../contexts/eventos/ui/DetalleClub'
import { prepararApp } from '../test/utils'

const club: Club = {
  id: 'g1',
  tipo: 'grupo',
  nombre: 'Gacelas del Valle',
  descripcion: 'Salimos desde Jipiro.',
  ubicacion: '',
  ciudad: 'Loja',
  conAprobacion: true,
  miembros: 3,
  ownerId: 'u1',
  comunidadId: null,
  logo: null,
  portada: null,
  contacto: '',
  lugarEncuentro: 'Parque Jipiro',
  punto: null,
  dias: [3, 6],
  hora: '06:30',
  nivel: 'intermedio',
  ritmoSegKm: 330,
  cupo: 60,
  oculto: false,
  frase: 'Nadie se queda atrás.',
}
const miembros: MiembroClub[] = [
  { usuarioId: 'u1', nombre: 'Diego Vera', rol: 'owner', estado: 'active' },
  { usuarioId: 'u2', nombre: 'Carla Paz', rol: 'member', estado: 'active' },
  { usuarioId: 'u3', nombre: 'Luis Ríos', rol: 'member', estado: 'active' },
  { usuarioId: 'u4', nombre: 'Pablo Mora', rol: 'member', estado: 'pending' },
]

function ver(uid: string | null) {
  vi.spyOn(clubes, 'detalle').mockResolvedValue(club)
  vi.spyOn(clubes, 'miembros').mockResolvedValue(miembros)
  vi.spyOn(clubes, 'posts').mockResolvedValue([
    {
      id: 'p1',
      usuarioId: 'u2',
      nombre: 'Carla Paz',
      texto: 'Mañana salimos 06:30',
      creadoMs: Date.now() - 7_200_000,
    },
  ])
  vi.spyOn(clubes, 'eventos').mockResolvedValue([])
  vi.spyOn(clubes, 'uid').mockResolvedValue(uid)
  vi.spyOn(clubes, 'imagenes').mockResolvedValue([])
  vi.spyOn(clubes, 'escucharPosts').mockReturnValue(() => {})
  return render(
    <MemoryRouter initialEntries={['/comunidad/clubes/g1']}>
      <Routes>
        <Route path="/comunidad/clubes/:id" element={<DetalleClub />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('detalle de club', () => {
  beforeEach(() => prepararApp())
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('antes de unirte: presentación, próxima salida y solicitar', async () => {
    const unirse = vi.spyOn(clubes, 'unirse').mockResolvedValue(undefined as never)
    ver('u9')
    expect(await screen.findByRole('heading', { name: 'Gacelas del Valle' })).toBeInTheDocument()
    expect(screen.getByTestId('miembros-club')).toHaveTextContent('3/60 miembros')
    expect(screen.getByTestId('datos-grupo')).toHaveTextContent('Mié y Sáb · 06:30')
    expect(screen.getByTestId('datos-grupo')).toHaveTextContent('5:30 min/km')
    expect(screen.getByTestId('proxima-salida')).toHaveTextContent('Próxima salida')
    expect(screen.getByText('Diego, Carla y 1 más corren aquí')).toBeInTheDocument()
    expect(screen.getByText(/un admin aprueba tu solicitud/)).toBeInTheDocument()
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    await userEvent.click(screen.getByTestId('accion-club'))
    expect(unirse).toHaveBeenCalledWith('g1')
  })

  it('el fundador ve pestañas, solicitudes arriba y los miembros', async () => {
    const aprobar = vi.spyOn(clubes, 'aprobar').mockResolvedValue(undefined as never)
    ver('u1')
    expect(await screen.findByRole('tablist', { name: 'Secciones del grupo' })).toBeInTheDocument()
    expect(screen.getByTestId('miembros-club').parentElement).toHaveTextContent('Eres fundador')
    const solicitudes = screen.getByTestId('solicitudes')
    expect(within(solicitudes).getByText('Pablo Mora')).toBeInTheDocument()
    await userEvent.click(within(solicitudes).getByRole('button', { name: 'Aprobar' }))
    expect(aprobar).toHaveBeenCalledWith('g1', 'u4')
    expect(screen.getByTestId('posts-club')).toHaveTextContent('hace 2 h')

    await userEvent.click(screen.getByRole('tab', { name: 'Miembros' }))
    const lista = screen.getByTestId('lista-miembros')
    expect(lista).toHaveTextContent('Diego Vera (tú)')
    expect(lista).toHaveTextContent('Fundador')
    expect(within(lista).getAllByRole('button', { name: 'Hacer admin' })).toHaveLength(2)

    await userEvent.click(screen.getByRole('tab', { name: 'Ranking' }))
    expect(screen.getByTestId('ranking-club')).toHaveTextContent('Esta semana')
  })
})
