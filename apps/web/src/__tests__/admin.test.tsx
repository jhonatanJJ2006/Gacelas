import { describe, expect, it, beforeEach, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { prepararApp, renderRuta } from '../test/utils'
import { fuenteDemo, fuenteDemoEn } from '../contexts/admin/ui/fuente'
import { decimal1 } from '../contexts/admin/ui/kit'
import { rutaAdmin } from '../contexts/admin/ui/enlaces'

describe('panel de administración', () => {
  beforeEach(() => prepararApp())

  it('sin servidor el panel queda restringido', async () => {
    renderRuta('/admin')
    expect(await screen.findByTestId('admin-sin-acceso', {}, { timeout: 8000 })).toBeInTheDocument()
  })

  it('la fuente de ejemplo resuelve reportes y publica eventos', async () => {
    const f = fuenteDemo()
    const [r] = await f.reportes()
    await f.moderar(r, 'ocultar_contenido', 'spam')
    expect((await f.metricas()).reportes_pendientes).toBe(4)
    expect(r.status).toBe('resuelto')
    expect(r.acciones.at(-1)).toMatchObject({ accion: 'ocultar_contenido', nota: 'spam' })
    await f.guardarEvento({ title: 'Nuevo', published: true })
    expect((await f.eventos())[0]).toMatchObject({ title: 'Nuevo', published: true })
    await f.publicarTerminos('2027-01-01')
    expect(await f.versionTerminos()).toBe('2027-01-01')
  })

  it('la cola ampliada incluye usuarios, comentarios y eventos con sus estados', async () => {
    const f = fuenteDemo()
    const cola = await f.reportes()
    expect(new Set(cola.map((r) => r.target_type))).toEqual(
      new Set(['post', 'usuario', 'comentario', 'evento', 'incidente'])
    )
    const r = cola.find((x) => x.target_type === 'usuario')!
    await f.moderar(r, 'en_revision', '')
    expect(r.status).toBe('en_revision')
    await f.moderar(r, 'descartado', 'no es suplantación')
    await f.moderar(r, 'reabierto', '')
    expect(r.status).toBe('pendiente')
    expect(r.acciones.map((a) => a.accion)).toEqual(['en_revision', 'descartado', 'reabierto'])
  })

  it('muestra la cola de moderación por tipo en modo demo', async () => {
    renderRuta('/admin/moderacion?demo')
    expect(await screen.findByText('Richard Carapaz')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Evento' }))
    expect(screen.queryByText('Richard Carapaz')).not.toBeInTheDocument()
    // La cola y el detalle del caso elegido muestran el mismo titulo.
    expect(screen.getAllByText('Reto nocturno vía a Cuenca').length).toBeGreaterThan(0)
  })

  it('el resumen muestra cifras reales de la fuente y la accion rapida lleva al siguiente caso', async () => {
    renderRuta('/admin?demo')
    const kpis = await screen.findByTestId('kpis')
    await waitFor(() => expect(kpis).toHaveTextContent('2.418'))
    expect(kpis).toHaveTextContent('52')
    expect(await screen.findAllByTestId('marca-corredor')).toHaveLength(17)
    expect(screen.getAllByTestId('marca-incidente')).toHaveLength(9)
    // SOS de las ultimas 24 h: la activa sale en el mapa con su posicion y en la lista.
    await waitFor(() => expect(screen.getByTestId('sos-chip')).toHaveTextContent('SOS activos: 1'))
    expect(screen.getAllByTestId('marca-sos')).toHaveLength(1)
    expect(screen.getByTestId('lista-sos')).toHaveTextContent('Andrea Montaño')
    const atender = await screen.findByTestId('atender-siguiente')
    await waitFor(() => expect(atender).toBeEnabled())
    fireEvent.click(atender)
    expect(await screen.findByTestId('detalle-caso')).toBeInTheDocument()
  })

  it('el resumen Espejo muestra el banner de casos, la cola y los kilometros por dia', async () => {
    renderRuta('/admin?demo')
    const banner = await screen.findByRole('region', { name: 'Casos por revisar' })
    await waitFor(() => expect(banner).toHaveTextContent(/Tienes \d+ casos?/))
    expect(banner).toHaveTextContent('por revisar hoy')
    expect(within(banner).getByTestId('kpis')).toHaveTextContent('Carreras 7 días')
    const casos = await screen.findAllByTestId('caso-resumen')
    expect(casos.length).toBeGreaterThan(0)
    expect(casos.length).toBeLessThanOrEqual(5)
    const km = screen.getByRole('region', { name: 'Kilómetros por día' })
    expect(await within(km).findByRole('img')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Importación ECU 911' })).toBeInTheDocument()
  })

  it('el mapa abre la ficha de un SOS', async () => {
    renderRuta('/admin/mapa?demo')
    const botones = await screen.findAllByRole('button', { name: /Andrea Montaño/ })
    const sos = botones.find((b) => /Activa/.test(b.textContent ?? ''))
    if (!sos) throw new Error('sin sos')
    fireEvent.click(sos)
    expect(await screen.findByTestId('panel-ficha')).toHaveTextContent('Activa')
  })

  it('los decimales del panel usan coma (es-EC), como el panel movil', () => {
    // ICU puede no agrupar los miles con 4 cifras: 6.120,4 o 6120,4.
    expect(decimal1(6120.44)).toMatch(/^6\.?120,4$/)
    expect(decimal1(10)).toBe('10,0')
  })

  it('asignarme el siguiente caso toma el pendiente mas antiguo (en revision)', async () => {
    renderRuta('/admin/moderacion?demo')
    const boton = await screen.findByTestId('asignarme-siguiente')
    await waitFor(() => expect(boton).toBeEnabled())
    fireEvent.click(boton)
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /En revisión 2/ })).toBeInTheDocument()
    )
  })

  it('usuarios filtra por suspendidos y muestra la ficha', async () => {
    renderRuta('/admin/usuarios?demo')
    expect((await screen.findAllByText('Andrea Montaño')).length).toBeGreaterThan(0)
    expect(screen.getByTestId('ficha-usuario')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Suspendidos' }))
    expect(screen.queryByText('Andrea Montaño')).not.toBeInTheDocument()
  })

  it('rutas y eventos lista rutas con su trazado y los eventos proximos', async () => {
    // Las fechas de ejemplo son relativas a hoy: siempre hay eventos proximos.
    renderRuta('/admin/rutas?demo')
    expect((await screen.findAllByText('Parque Recreacional Jipiro')).length).toBeGreaterThan(0)
    expect((await screen.findAllByText('Trail Podocarpus')).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Crear evento' })).toBeInTheDocument()
  })

  it('los datos de ejemplo usan fechas relativas a ahora', async () => {
    const ahora = Date.parse('2027-03-10T15:00:00Z')
    const f = fuenteDemoEn(ahora)
    const futuros = (await f.eventos()).filter(
      (e) => e.starts_at && Date.parse(e.starts_at) > ahora
    )
    expect(futuros.length).toBeGreaterThan(0)
    expect((await f.metricas()).eventos_proximos).toBe(futuros.filter((e) => e.published).length)
    const [sos] = await f.sos()
    expect(sos.activa).toBe(true)
    expect(ahora - Date.parse(sos.last_at!)).toBeLessThan(3_600_000)
    const accesos = await f.accesos()
    expect(accesos.every((a) => ahora - Date.parse(a.ultimo_acceso!) < 2 * 86_400_000)).toBe(true)
    const [carga] = await f.registroEcu()
    expect(carga.periodo).toBe('2027-02')
  })

  it('ajustes reune interruptores, terminos y notificaciones', async () => {
    renderRuta('/admin/ajustes?demo')
    expect(await screen.findByTestId('push-no-disponible')).toBeInTheDocument()
    expect(await screen.findByTestId('version-terminos')).toHaveTextContent('2026-10-25')
    expect(screen.getByRole('switch', { name: 'registro_abierto' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Nueva versión mínima')).not.toBeInTheDocument()
  })

  it('muestra estadísticas con gráficos y exportación en modo demo', async () => {
    renderRuta('/admin/estadisticas?demo')
    expect(await screen.findByTestId('estadisticas')).toBeInTheDocument()
    expect(screen.getByTestId('grafico-carreras')).toBeInTheDocument()
    expect(screen.getByTestId('rutas-top')).toHaveTextContent('Parque Recreacional Jipiro')
    expect(screen.getByTestId('estadisticas-pdf')).toBeEnabled()
  })

  it('usuarios muestra el ultimo acceso registrado', async () => {
    renderRuta('/admin/usuarios?demo')
    await waitFor(() =>
      expect(screen.getByTestId('ficha-ultimo-acceso')).toHaveTextContent(/Último acceso hace/)
    )
    expect(screen.queryByText(/no registra ese dato/)).not.toBeInTheDocument()
  })

  it('moderacion muestra prioridad y plazo, cambia la prioridad y usa respuestas rapidas', async () => {
    renderRuta('/admin/moderacion?demo')
    const detalle = await screen.findByTestId('detalle-caso')
    expect(detalle).toHaveTextContent(/Prioridad (alta|media|baja)/)
    fireEvent.click(await screen.findByTestId('prioridad-alta'))
    await waitFor(() => expect(detalle).toHaveTextContent('Prioridad alta'))
    const [respuesta] = await screen.findAllByTestId('respuesta-rapida')
    fireEvent.click(respuesta)
    expect((screen.getByLabelText('Nota de moderación') as HTMLInputElement).value).toMatch(
      /Revisamos tu reporte/
    )
  })

  it('estadisticas muestra el registro del ECU 911 y las versiones', async () => {
    renderRuta('/admin/estadisticas?demo')
    expect(await screen.findByTestId('registro-ecu')).toHaveTextContent('454.099 filas leídas')
    expect(await screen.findByTestId('versiones-publicadas')).toHaveTextContent('1.0.1')
    expect(await screen.findByTestId('versiones-uso')).toHaveTextContent('Android 1.0.2')
    expect(screen.queryByText(/fuente pendiente/)).not.toBeInTheDocument()
  })

  it('ajustes valida y guarda los plazos y crea respuestas rapidas', async () => {
    renderRuta('/admin/ajustes?demo')
    const alta = await screen.findByLabelText('Horas prioridad alta')
    await waitFor(() => expect((alta as HTMLInputElement).value).toBe('4'))
    fireEvent.change(alta, { target: { value: '100' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar plazos' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('plazo más corto')
    fireEvent.change(alta, { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar plazos' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Nueva respuesta' }))
    fireEvent.change(screen.getByLabelText('Título de la respuesta'), {
      target: { value: 'Duplicado' },
    })
    fireEvent.change(screen.getByLabelText('Texto de la respuesta'), {
      target: { value: 'Ya teníamos este caso abierto.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar respuesta' }))
    await waitFor(() =>
      expect(screen.getByTestId('respuestas-rapidas')).toHaveTextContent('Duplicado')
    )
  })
  it('los enlaces internos conservan ?demo, los parametros y el ancla', () => {
    expect(rutaAdmin('moderacion', { caso: 'r1' }, true)).toBe('/admin/moderacion?caso=r1&demo')
    expect(rutaAdmin('', {}, true)).toBe('/admin?demo')
    expect(rutaAdmin('estadisticas#ecu911', {}, true)).toBe('/admin/estadisticas?demo#ecu911')
    expect(rutaAdmin('usuarios', { usuario: 'u1', buscar: '' }, false)).toBe(
      '/admin/usuarios?usuario=u1'
    )
  })

  it('el resumen enlaza cada caso, cifra y tarjeta conservando ?demo', async () => {
    const cola = await fuenteDemo().reportes()
    renderRuta('/admin?demo')
    const [caso] = await screen.findAllByTestId('caso-resumen')
    const enlace = within(caso).getByRole('link')
    expect(enlace.getAttribute('href')).toMatch(/^\/admin\/moderacion\?caso=.+&demo$/)
    expect(cola.some((r) => enlace.getAttribute('href')!.includes(r.id))).toBe(true)
    const kpis = screen.getByTestId('kpis')
    const hrefs = within(kpis)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'))
    expect(hrefs).toContain('/admin/usuarios?demo')
    expect(hrefs).toContain('/admin/estadisticas?rango=7&demo')
    expect(hrefs).toContain('/admin/rutas?tab=eventos&demo')
    expect(hrefs).toContain('/admin/rutas?tab=clubes&demo')
    const ecu = screen.getByRole('region', { name: 'Importación ECU 911' })
    await waitFor(() =>
      expect(within(ecu).getByRole('link').getAttribute('href')).toBe(
        '/admin/estadisticas?demo#ecu911'
      )
    )
  })

  it('el resumen abre el detalle de un SOS y resalta capas del mapa', async () => {
    renderRuta('/admin?demo')
    const [fila] = await screen.findAllByTestId('fila-sos')
    fireEvent.click(fila)
    expect(await screen.findByTestId('detalle-sos')).toHaveTextContent('SOS de Andrea Montaño')
    fireEvent.click(screen.getByRole('button', { name: /Incidentes/ }))
    expect(screen.getByTestId('capa-mapa')).toHaveTextContent('incidentes de corredores')
  })

  it('moderacion abre el caso de ?caso= y enlaza la ficha del usuario reportado', async () => {
    const caso = (await fuenteDemo().reportes()).find((r) => r.resumen === 'Richard Carapaz')!
    renderRuta(`/admin/moderacion?caso=${caso.id}&demo`)
    const detalle = await screen.findByTestId('detalle-caso')
    await waitFor(() => expect(detalle).toHaveTextContent('Richard Carapaz'))
    expect(screen.getByTestId('enlace-usuario-reportado').getAttribute('href')).toBe(
      `/admin/usuarios?usuario=${caso.target_id}&demo`
    )
    expect(screen.getByTestId('ficha-caso')).toHaveTextContent('Reportes')
  })

  it('moderacion filtra por prioridad desde la URL y preselecciona el primer caso', async () => {
    renderRuta('/admin/moderacion?prioridad=alta&demo')
    const boton = await screen.findByTestId('filtro-prioridad-alta')
    await waitFor(() => expect(boton).toHaveAttribute('aria-pressed', 'true'))
    const detalle = await screen.findByTestId('detalle-caso')
    expect(detalle).toHaveTextContent('Prioridad alta')
  })

  it('usuarios abre la ficha de ?usuario= y filtra desde las cifras', async () => {
    const daniela = (await fuenteDemo().usuarios()).find((u) => u.full_name === 'Daniela Cueva')!
    renderRuta(`/admin/usuarios?usuario=${daniela.id}&demo`)
    const ficha = await screen.findByTestId('ficha-usuario')
    await waitFor(() => expect(ficha).toHaveTextContent('Daniela Cueva'))
    fireEvent.click(screen.getByTitle('Mostrar: suspendidos'))
    await waitFor(() => expect(screen.getByTestId('ficha-usuario')).toHaveTextContent('Mateo'))
    expect(screen.queryByText('Andrea Montaño')).not.toBeInTheDocument()
  })

  it('usuarios selecciona con clic en toda la fila', async () => {
    const kevin = (await fuenteDemo().usuarios()).find((u) => u.full_name === 'Kevin Jaramillo')!
    renderRuta('/admin/usuarios?demo')
    fireEvent.click(await screen.findByTestId(`fila-usuario-${kevin.id}`))
    await waitFor(() =>
      expect(screen.getByTestId('ficha-usuario')).toHaveTextContent('Kevin Jaramillo')
    )
  })

  it('rutas preselecciona la primera ruta y abre la de ?ruta=', async () => {
    renderRuta('/admin/rutas?demo')
    expect(await screen.findByTestId('ficha-ruta')).toHaveTextContent(/Parque Recreacional Jipiro/i)
    const villonaco = (await fuenteDemo().rutas()).find((r) => r.name === 'Subida al Villonaco')!
    renderRuta(`/admin/rutas?ruta=${villonaco.id}&demo`)
    await waitFor(() =>
      expect(
        screen.getAllByTestId('ficha-ruta').some((e) => /Subida al Villonaco/i.test(e.textContent!))
      ).toBe(true)
    )
  })

  it('?tab= abre la pestana de eventos o clubes con su ficha preseleccionada', async () => {
    renderRuta('/admin/rutas?tab=eventos&demo')
    expect(await screen.findByTestId('ficha-evento')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Eventos/ })).toHaveAttribute('aria-selected', 'true')
    renderRuta('/admin/rutas?tab=clubes&demo')
    expect(await screen.findByTestId('ficha-club')).toHaveTextContent(/Club Gacelas Loja/i)
  })

  it('estadisticas usa ?rango= y baja a #ecu911', async () => {
    const bajar = vi.fn()
    Element.prototype.scrollIntoView = bajar
    renderRuta('/admin/estadisticas?rango=7&demo#ecu911')
    const rango = await screen.findByTestId('rango-estadisticas')
    expect(within(rango).getByRole('button', { name: '7 días' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await waitFor(() => expect(bajar).toHaveBeenCalled())
    expect(document.getElementById('ecu911')).toHaveTextContent('Importaciones del ECU 911')
    const top = await screen.findByTestId('rutas-top')
    expect(within(top).getAllByRole('link')[0].getAttribute('href')).toMatch(
      /^\/admin\/rutas\?ruta=.+&demo$/
    )
  })

  it('ajustes enlaza a cada integrante del equipo', async () => {
    renderRuta('/admin/ajustes?demo')
    const equipo = await screen.findByTestId('equipo')
    for (const a of within(equipo).getAllByRole('link'))
      expect(a.getAttribute('href')).toMatch(/^\/admin\/usuarios\?usuario=.+&demo$/)
  })
})
