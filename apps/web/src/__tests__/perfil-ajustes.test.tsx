import { screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useActividad } from '../contexts/actividad/application/estado'
import { esAdminActual } from '../contexts/admin/infrastructure/fuentes'
import { useIdentidad } from '../contexts/identidad/application/estado'
import { carreraPrueba, prepararApp, renderRuta } from '../test/utils'

vi.mock('../contexts/admin/infrastructure/fuentes', async (original) => ({
  ...(await original<typeof import('../contexts/admin/infrastructure/fuentes')>()),
  esAdminActual: vi.fn(() => Promise.resolve(false)),
}))

describe('perfil', () => {
  beforeEach(() =>
    prepararApp({
      carreras: [
        carreraPrueba({ titulo: 'Fondo largo', distanciaKm: 10, publica: true }),
        carreraPrueba({ id: 'c2', titulo: 'Suave', distanciaKm: 3, publica: false }),
      ],
    })
  )

  it('muestra datos reales, estadisticas y borra carreras', async () => {
    renderRuta('/perfil')
    expect(await screen.findByText('Jhona Runner')).toBeInTheDocument()
    expect(screen.getByTestId('total-carreras')).toHaveTextContent('2')
    expect(
      within(screen.getByTestId('estadisticas-historicas')).getByText('13,0')
    ).toBeInTheDocument()
    expect(screen.getAllByTestId('carrera-guardada')).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar Suave' }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' })
    )
    expect(screen.queryByText('Suave')).not.toBeInTheDocument()
    expect(useActividad.getState().carreras).toHaveLength(1)
  })

  it('editar perfil valida y guarda', async () => {
    renderRuta('/perfil/editar')
    const nombre = await screen.findByLabelText('Nombre completo')
    await userEvent.clear(nombre)
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/nombre/i)
    await userEvent.type(nombre, 'Jhona Gacela')
    await userEvent.type(screen.getByLabelText('Sobre ti'), 'Corro en Loja')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Jhona Gacela')).toBeInTheDocument()
    expect(screen.getByText('Corro en Loja')).toBeInTheDocument()
    expect(
      JSON.parse(localStorage.getItem('gacelas:auth')!).cuentas['jhona@utpl.edu.ec'].perfil.nombre
    ).toBe('Jhona Gacela')
  })

  it('avatar guarda la configuracion', async () => {
    renderRuta('/perfil/avatar')
    await userEvent.click(await screen.findByRole('button', { name: 'Equipación Verde' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(useIdentidad.getState().ajustes.avatar.equipacion).toBe(1)
    expect(await screen.findByText('Jhona Runner')).toBeInTheDocument()
  })
})

describe('ajustes', () => {
  beforeEach(() => prepararApp())

  it('modo claro, unidades y cerrar sesion', async () => {
    renderRuta('/ajustes')
    await userEvent.click(await screen.findByRole('radio', { name: 'Claro' }))
    expect(document.documentElement).toHaveClass('tema-claro')
    await userEvent.click(screen.getByRole('button', { name: 'mi' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Autopausa' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cuenta regresiva' }))
    await userEvent.click(screen.getByRole('button', { name: 'Bajar ritmo objetivo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Bajar ritmo objetivo' }))
    expect(useIdentidad.getState().ajustes).toMatchObject({
      tema: 'claro',
      unidadesMetricas: false,
      autopausa: false,
      cuentaRegresivaSeg: 5,
      ritmoObjetivoSeg: 300,
    })
    expect(JSON.parse(localStorage.getItem('gacelas:ajustes')!).unidadesMetricas).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: /Acerca de/ }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Gacelas')
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' })
    )
    await userEvent.click(screen.getByRole('button', { name: /Cerrar sesión/ }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar sesión' })
    )
    expect(await screen.findByTestId('pantalla-bienvenida')).toBeInTheDocument()
    expect(useIdentidad.getState().sesion).toBeNull()
  })

  it('sin rol admin no aparece la entrada al panel de administracion', async () => {
    renderRuta('/ajustes')
    expect(await screen.findByRole('radio', { name: 'Claro' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Panel de administración/ })).not.toBeInTheDocument()
  })

  it('con rol admin Ajustes enlaza al panel de administracion', async () => {
    vi.mocked(esAdminActual).mockResolvedValueOnce(true)
    renderRuta('/ajustes')
    expect(await screen.findByRole('link', { name: /Panel de administración/ })).toHaveAttribute(
      'href',
      '/admin'
    )
  })

  it('avisos: los ajustes no se repiten en la bandeja y el engrane lleva a ellos', async () => {
    renderRuta('/notificaciones')
    await screen.findAllByTestId('notificacion')
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Elegir qué avisos recibir' }))
    expect(await screen.findByRole('switch', { name: /Me gusta/ })).toBeInTheDocument()
  })

  it('mapas offline en la web explica que la descarga es en Android y enlaza la app', async () => {
    renderRuta('/ajustes/mapas-offline')
    expect(await screen.findByText('Sin señal, en Android')).toBeInTheDocument()
    expect(screen.getByTestId('pasos-offline').querySelectorAll('li')).toHaveLength(3)
    expect(screen.getByTestId('descargar-app-android')).toHaveAttribute(
      'href',
      'https://github.com/jhonatanJJ2006/Gacelas/releases/latest'
    )
  })

  it('privacidad: radios sugeridos y actividades', async () => {
    renderRuta('/ajustes/privacidad')
    await userEvent.click(await screen.findByRole('button', { name: '1 km' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Ocultar datos biométricos' }))
    expect(useIdentidad.getState().ajustes).toMatchObject({
      radioHogarM: 1000,
      ocultarBiometricos: true,
    })
  })

  it('privacidad y notificaciones persisten', async () => {
    renderRuta('/ajustes/privacidad')
    await userEvent.click(await screen.findByRole('radio', { name: /Solo yo/ }))
    await userEvent.click(screen.getByRole('switch', { name: /Ubicación precisa/ }))
    await userEvent.click(screen.getByRole('switch', { name: /Ocultar ubicación de casa/ }))
    expect(screen.queryByTestId('radio-hogar-valor')).not.toBeInTheDocument()
    expect(useIdentidad.getState().ajustes).toMatchObject({
      visibilidad: 'privado',
      ubicacionPrecisa: false,
      ocultarHogar: false,
    })
    await userEvent.click(screen.getByRole('switch', { name: /Ocultar ubicación de casa/ }))
    expect(screen.getByTestId('radio-hogar-valor')).toHaveTextContent('m')
    expect(JSON.parse(localStorage.getItem('gacelas:ajustes')!).visibilidad).toBe('privado')
  })

  it('notificaciones desactivadas ocultan su tipo', async () => {
    renderRuta('/ajustes/notificaciones')
    await userEvent.click(await screen.findByRole('switch', { name: /Me gusta/ }))
    expect(useIdentidad.getState().ajustes.notifLikes).toBe(false)
    renderRuta('/notificaciones')
    expect(await screen.findAllByTestId('notificacion')).toHaveLength(4)
  })
})
