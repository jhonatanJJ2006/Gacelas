import { describe, expect, it, beforeEach } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { prepararApp, renderRuta } from '../test/utils'
import { fuenteDemo, errorPortada, mensajeError } from '../contexts/admin/ui/fuente'
import {
  aLocal,
  deLocal,
  sinErrores,
  validarClub,
  validarEvento,
  validarPerfil,
  validarRuta,
} from '../contexts/admin/ui/crud'

describe('CRUD del panel: validacion', () => {
  it('evento: titulo, lugar y fecha para publicar, distancia y cupo', () => {
    expect(validarEvento({ title: 'ab' }).title).toBeTruthy()
    const pub = validarEvento({ title: 'Nocturna', published: true })
    expect(pub.location).toBeTruthy()
    expect(pub.starts_at).toBeTruthy()
    expect(validarEvento({ title: 'Nocturna', distance_km: 600 }).distance_km).toBeTruthy()
    expect(validarEvento({ title: 'Nocturna', max_participants: 0 }).max_participants).toBeTruthy()
    expect(
      sinErrores(
        validarEvento({
          title: 'Nocturna',
          published: true,
          location: 'Jipiro',
          starts_at: new Date().toISOString(),
          distance_km: 5,
          max_participants: 100,
        })
      )
    ).toBe(true)
  })

  it('evento pagado: cuenta para transferir en campos separados', () => {
    const base = { title: 'Nocturna', es_pagado: true, precio: 12 }
    expect(sinErrores(validarEvento(base))).toBe(true)
    const mal = validarEvento({
      ...base,
      pago_numero_cuenta: 'abc',
      pago_identificacion: '123',
    })
    expect(mal.pago_numero_cuenta).toBeTruthy()
    expect(mal.pago_identificacion).toBeTruthy()
    expect(
      sinErrores(
        validarEvento({
          ...base,
          pago_banco: 'Banco de Loja',
          pago_tipo_cuenta: 'ahorros',
          pago_numero_cuenta: '2900 123 456',
          pago_titular: 'Runcity',
          pago_identificacion: '1190012345001',
        })
      )
    ).toBe(true)
    // En un evento gratis la cuenta no se valida: se borra al guardar.
    expect(
      sinErrores(validarEvento({ title: 'Nocturna', es_pagado: false, pago_identificacion: '1' }))
    ).toBe(true)
  })

  it('ruta, club y perfil siguen las restricciones de la base', () => {
    expect(
      validarRuta({ name: 'Jipiro', distance_km: 0, difficulty: 'Fácil' }).distance_km
    ).toBeTruthy()
    expect(
      validarRuta({ name: 'Jipiro', distance_km: 3, difficulty: 'Moderada' }).difficulty
    ).toBeTruthy()
    expect(
      sinErrores(
        validarRuta({ name: 'Jipiro', distance_km: 3.2, difficulty: 'Moderado', elevation_m: 10 })
      )
    ).toBe(true)
    expect(validarClub({ name: 'x'.repeat(61) }).name).toBeTruthy()
    expect(sinErrores(validarClub({ name: 'Club Norte', city: 'Loja' }))).toBe(true)
    expect(validarPerfil({ username: 'Con Espacio' }).username).toBeTruthy()
    expect(sinErrores(validarPerfil({ username: 'andre.mont', full_name: 'Andrea' }))).toBe(true)
  })

  it('fechas locales del formulario y portada', () => {
    const iso = new Date(2026, 11, 20, 7, 30).toISOString()
    expect(aLocal(iso)).toBe('2026-12-20T07:30')
    expect(deLocal('2026-12-20T07:30')).toBe(iso)
    expect(deLocal('')).toBeNull()
    expect(errorPortada({ type: 'image/gif', size: 10 })).toMatch(/JPG/)
    expect(errorPortada({ type: 'image/png', size: 4 * 1024 * 1024 })).toMatch(/3 MB/)
    expect(errorPortada({ type: 'image/webp', size: 1000 })).toBeNull()
    expect(mensajeError({ message: 'x', code: '23505' })).toMatch(/Ya existe/)
    expect(
      mensajeError({ message: 'Could not find admin_editar_perfil', code: 'PGRST202' })
    ).toMatch(/057/)
  })
})

describe('CRUD del panel: fuente de ejemplo', () => {
  it('rutas: crear, editar, archivar y rechazar nombres repetidos', async () => {
    const f = fuenteDemo()
    await f.guardarRuta({ name: 'Circuito Zamora', distance_km: 4, difficulty: 'Fácil' })
    const nueva = (await f.rutas()).find((r) => r.name === 'Circuito Zamora')!
    expect(nueva).toMatchObject({ is_public: true, is_official: false })
    await f.guardarRuta({ id: nueva.id, name: 'Circuito Zamora', is_public: false })
    expect((await f.rutas()).find((r) => r.id === nueva.id)?.is_public).toBe(false)
    await expect(f.guardarRuta({ name: 'circuito zamora' })).rejects.toThrow(/Ya existe/)
    await f.borrarRuta(nueva.id)
    expect((await f.rutas()).some((r) => r.id === nueva.id)).toBe(false)
  })

  it('clubes, eventos, perfiles y publicaciones', async () => {
    const f = fuenteDemo()
    await f.guardarClub({ name: 'Club Norte', city: 'Loja' })
    const club = (await f.clubes()).find((c) => c.name === 'Club Norte')!
    await f.archivarClub(club.id, true)
    expect((await f.clubes()).find((c) => c.id === club.id)?.hidden_at).toBeTruthy()
    await f.borrarClub(club.id)
    expect((await f.clubes()).some((c) => c.id === club.id)).toBe(false)

    await f.borrarEvento('e1')
    expect((await f.eventos()).some((e) => e.id === 'e1')).toBe(false)

    await f.editarPerfil('u1', {
      username: 'kevin.j',
      full_name: 'Kevin J',
      bio: 'Hola',
      location: 'Loja',
    })
    expect((await f.usuarios()).find((u) => u.id === 'u1')).toMatchObject({ username: 'kevin.j' })
    expect((await f.usuarioFicha('u1'))?.bio).toBe('Hola')
    await expect(
      f.editarPerfil('u1', { username: 'andre.mont', full_name: null, bio: null, location: null })
    ).rejects.toThrow(/en uso/)

    const [p] = await f.feed()
    await f.borrarPublicacion(p.id)
    expect((await f.feed()).some((x) => x.id === p.id)).toBe(false)
  })
})

describe('CRUD del panel: pantallas', () => {
  beforeEach(() => prepararApp())

  it('crear ruta valida el formulario y la agrega a la lista', async () => {
    renderRuta('/admin/rutas?demo')
    fireEvent.click(await screen.findByRole('button', { name: 'Crear ruta' }))
    const d = await screen.findByTestId('formulario-ruta')
    fireEvent.click(within(d).getByTestId('guardar-formulario'))
    expect(await within(d).findByText(/entre 3 y 80/)).toBeInTheDocument()
    fireEvent.change(within(d).getByLabelText('Nombre'), { target: { value: 'Circuito Zamora' } })
    fireEvent.change(within(d).getByLabelText('Distancia en km'), { target: { value: '4.5' } })
    fireEvent.click(within(d).getByTestId('guardar-formulario'))
    await waitFor(() => expect(screen.queryByTestId('formulario-ruta')).toBeNull())
    expect(await screen.findByText('Circuito Zamora')).toBeInTheDocument()
  })

  it('eliminar un evento pide confirmacion y se puede deshacer', async () => {
    renderRuta('/admin/eventos?demo&evento=e4')
    const ficha = await screen.findByTestId('ficha-evento')
    fireEvent.click(within(ficha).getByTestId('eliminar-evento'))
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))
    const aviso = await screen.findByTestId('aviso-deshacer')
    expect(aviso).toHaveTextContent('Media Maratón de Loja')
    fireEvent.click(within(aviso).getByRole('button', { name: 'Deshacer' }))
    await waitFor(() => expect(screen.queryByTestId('aviso-deshacer')).toBeNull())
    expect(
      within(screen.getByTestId('eventos-lista')).getAllByText(/Maratón de Loja/).length
    ).toBeGreaterThan(0)
  })

  it('crear club valida y lo agrega a la lista', async () => {
    renderRuta('/admin/clubes?demo')
    fireEvent.click(await screen.findByRole('button', { name: 'Crear club' }))
    const d = await screen.findByTestId('formulario-club')
    fireEvent.change(within(d).getByLabelText('Nombre'), { target: { value: 'Club Norte' } })
    fireEvent.click(within(d).getByTestId('guardar-formulario'))
    await waitFor(() => expect(screen.queryByTestId('formulario-club')).toBeNull())
    expect((await screen.findAllByText('Club Norte')).length).toBeGreaterThan(0)
  })
})
