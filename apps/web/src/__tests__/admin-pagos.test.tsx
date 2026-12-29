import { describe, expect, it, beforeEach } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { prepararApp, renderRuta } from '../test/utils'
import { construirAvisos } from '../contexts/admin/ui/avisosAdmin'
import { errorEnlace, validarClub, validarEvento, validarPerfil } from '../contexts/admin/ui/crud'
import { esPdf, fuenteDemo } from '../contexts/admin/ui/fuente'
import { dinero } from '../contexts/admin/ui/Pagos'

const AHORA = Date.parse('2026-12-12T12:00:00Z')
const hace = (min: number) => new Date(AHORA - min * 60_000).toISOString()

describe('Avisos del panel', () => {
  it('reune SOS activos, reportes pendientes, comprobantes y corredores nuevos, por fecha', () => {
    const lista = construirAvisos(
      {
        sos: [
          { id: 's1', nombre: 'Ana', activa: true, started_at: hace(5) },
          { id: 's2', nombre: 'Leo', activa: false, started_at: hace(1) },
        ],
        casos: [
          { id: 'r1', reason: 'acoso', resumen: 'post', status: 'pendiente', created_at: hace(30) },
          { id: 'r2', reason: 'spam', resumen: 'x', status: 'resuelto', created_at: hace(2) },
        ],
        comprobantes: [{ id: 'p1', nombre: 'Eva', evento: 'Nocturna', created_at: hace(10) }],
        usuarios: [
          { id: 'u1', username: 'nuevo', full_name: null, created_at: hace(60) },
          { id: 'u2', username: 'viejo', full_name: null, created_at: hace(60 * 24 * 30) },
        ],
      },
      AHORA
    )
    expect(lista.map((a) => a.id)).toEqual(['sos-s1', 'comprobante-p1', 'caso-r1', 'usuario-u1'])
    expect(lista[1]).toMatchObject({
      destino: 'eventos',
      params: { vista: 'pagos', comprobante: 'p1' },
    })
  })
})

describe('Campana de notificaciones', () => {
  beforeEach(() => {
    prepararApp()
    localStorage.removeItem('runcity.admin.avisos.leidos')
  })

  it('abre el desplegable, marca como leidas y muestra todas en un panel', async () => {
    renderRuta('/admin?demo')
    const campana = await screen.findByTestId('campana-admin')
    expect(await screen.findByTestId('campana-sin-leer')).toBeInTheDocument()
    fireEvent.click(campana)
    const menu = await screen.findByTestId('menu-notificaciones')
    expect(within(menu).getByText('Notificaciones')).toBeInTheDocument()
    expect(await within(menu).findByText('SOS activo')).toBeInTheDocument()
    fireEvent.click(within(menu).getByTestId('marcar-leidas'))
    await waitFor(() => expect(screen.queryByTestId('campana-sin-leer')).toBeNull())
    expect(
      JSON.parse(localStorage.getItem('runcity.admin.avisos.leidos') ?? '[]').length
    ).toBeGreaterThan(0)
    fireEvent.click(within(menu).getByTestId('ver-todas'))
    expect(await screen.findByTestId('todas-notificaciones')).toBeInTheDocument()
    expect(screen.queryByTestId('menu-notificaciones')).toBeNull()
  })

  it('se cierra con Escape y no hay seccion de notificaciones en Ajustes', async () => {
    renderRuta('/admin/ajustes?demo')
    fireEvent.click(await screen.findByTestId('campana-admin'))
    expect(await screen.findByTestId('menu-notificaciones')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByTestId('menu-notificaciones')).toBeNull())
    expect(screen.queryByText('Notificaciones push')).toBeNull()
  })
})

describe('Eventos pagados y comprobantes', () => {
  beforeEach(() => prepararApp())

  it('valida precio, enlaces y frases', () => {
    expect(validarEvento({ title: 'Nocturna', es_pagado: true }).precio).toBeTruthy()
    expect(validarEvento({ title: 'Nocturna', es_pagado: true, precio: 0 }).precio).toBeTruthy()
    expect(validarEvento({ title: 'Nocturna', es_pagado: true, precio: 1.234 }).precio).toBeTruthy()
    expect(
      validarEvento({ title: 'Nocturna', es_pagado: true, precio: 12.5 }).precio
    ).toBeUndefined()
    expect(validarEvento({ title: 'Nocturna', es_pagado: false }).precio).toBeUndefined()
    expect(errorEnlace('instagram.com/club')).toBeTruthy()
    expect(errorEnlace('https://instagram.com/club')).toBeUndefined()
    expect(errorEnlace('')).toBeUndefined()
    expect(validarClub({ name: 'Club', frase: 'x'.repeat(121) }).frase).toBeTruthy()
    expect(validarClub({ name: 'Club', link_url: 'ftp://x.com' }).link_url).toBeTruthy()
    expect(validarPerfil({ username: 'ana', frase: 'x'.repeat(121) }).frase).toBeTruthy()
    expect(esPdf('u/e/recibo.PDF')).toBe(true)
    expect(esPdf('u/e/recibo.jpg')).toBe(false)
    expect(dinero(12, 'USD')).toMatch(/12,00/)
  })

  it('la fuente demo revisa comprobantes una sola vez', async () => {
    const f = fuenteDemo()
    const pend = await f.comprobantes('pendiente')
    expect(pend.length).toBe(2)
    expect(await f.revisarComprobante(pend[0].id, true)).toBe('going')
    await expect(f.revisarComprobante(pend[0].id, false, 'otro')).rejects.toThrow(/ya fue revisado/)
    expect((await f.comprobantes('aprobado')).length).toBe(2)
  })

  it('agrupa por evento, rechazar exige motivo y aprobar pasa al siguiente', async () => {
    renderRuta('/admin/eventos?vista=pagos&demo')
    expect(await screen.findByTestId('vista-pagos')).toBeInTheDocument()
    const grupo = await screen.findByTestId('grupo-e3')
    expect(within(grupo).getByText('2 por revisar')).toBeInTheDocument()
    expect(within(grupo).getAllByText('Coincide').length).toBeGreaterThan(0)
    fireEvent.click(within(grupo).getByTestId('pago-pg1'))
    const visor = await screen.findByTestId('visor-comprobante')
    expect(await within(visor).findByTestId('visor-imagen')).toBeInTheDocument()
    fireEvent.click(within(visor).getByTestId('rechazar-pago'))
    expect(await within(visor).findByText(/Elige o escribe el motivo/)).toBeInTheDocument()
    fireEvent.click(within(visor).getByRole('button', { name: 'No se lee la captura' }))
    expect(within(visor).getByTestId('vista-corredor')).toHaveTextContent(/Pago rechazado/)
    fireEvent.click(within(visor).getByTestId('rechazar-pago'))
    expect(await screen.findByTestId('aviso-pago')).toHaveTextContent(/rechazado. Se le notificó/)
    // El siguiente comprobante (PDF) abre un visor nuevo: se busca en la pantalla y no dentro
    // del visor anterior, que React Router 7 reemplaza en una transición.
    expect(await screen.findByTestId('visor-pdf')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'a' })
    expect(await screen.findByTestId('aviso-pago')).toHaveTextContent(/aprobado. Se le notificó/)
  })

  it('el formulario de evento pide precio al marcarlo como pagado', async () => {
    renderRuta('/admin/eventos?demo')
    fireEvent.click(await screen.findByRole('button', { name: 'Crear evento' }))
    const d = await screen.findByTestId('formulario-evento')
    fireEvent.change(within(d).getByLabelText('Título'), { target: { value: 'Carrera 10K' } })
    fireEvent.click(within(d).getByRole('radio', { name: 'Pagado' }))
    fireEvent.click(within(d).getByTestId('guardar-formulario'))
    expect(await within(d).findByText(/precio mayor que 0/)).toBeInTheDocument()
    fireEvent.change(within(d).getByLabelText('Precio en USD'), { target: { value: '15' } })
    fireEvent.click(within(d).getByTestId('guardar-formulario'))
    await waitFor(() => expect(screen.queryByTestId('formulario-evento')).toBeNull())
  })

  it('la galeria del club agrega enlace y quita imagenes', async () => {
    const f = fuenteDemo()
    const antes = await f.imagenesClub('c1')
    expect(antes.length).toBe(2)
    await f.guardarImagenClub({ ...antes[0], link_url: 'https://runcity.app/club' })
    expect((await f.imagenesClub('c1'))[0].link_url).toBe('https://runcity.app/club')
    await f.borrarImagenClub(antes[1].id)
    expect((await f.imagenesClub('c1')).length).toBe(1)
    await f.guardarClub({ id: 'c1', name: 'Club Gacelas Loja', frase: 'Nueva frase' })
    expect((await f.clubes()).find((c) => c.id === 'c1')?.frase).toBe('Nueva frase')
    await f.editarPerfil('u0', {
      username: 'jhona',
      full_name: null,
      bio: null,
      location: null,
      frase: 'Vamos',
    })
    expect((await f.usuarioFicha('u0'))?.frase).toBe('Vamos')
  })
})
