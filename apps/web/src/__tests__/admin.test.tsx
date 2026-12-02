import { describe, expect, it, beforeEach } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { prepararApp, renderRuta } from '../test/utils'
import { fuenteDemo, fuenteDemoEn } from '../contexts/admin/ui/fuente'
import { decimal1 } from '../contexts/admin/ui/kit'

describe('panel de administración', () => {
  beforeEach(() => prepararApp())

  it('sin servidor el panel queda restringido', async () => {
    renderRuta('/admin')
    expect(await screen.findByTestId('admin-sin-acceso')).toBeInTheDocument()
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

  it('el resumen abre la ficha de una ruta y de un SOS', async () => {
    renderRuta('/admin?demo')
    const botones = await screen.findAllByRole('button', { name: /Parque Recreacional Jipiro/ })
    const top = botones.find((b) => /recorridos/.test(b.textContent ?? ''))
    if (!top) throw new Error('sin ruta top')
    fireEvent.click(top)
    expect(await screen.findByTestId('panel-ficha')).toHaveTextContent('Jipiro')
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByTestId('panel-ficha')).not.toBeInTheDocument()
    const lista = screen.getByTestId('lista-sos')
    fireEvent.click(within(lista).getByRole('button', { name: /Andrea Montaño/ }))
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
    expect(await screen.findByText('Parque Recreacional Jipiro')).toBeInTheDocument()
    expect(await screen.findByText('Trail Podocarpus')).toBeInTheDocument()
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

  it('ajustes reune versiones, terminos y notificaciones', async () => {
    renderRuta('/admin/ajustes?demo')
    expect(await screen.findByTestId('push-no-disponible')).toBeInTheDocument()
    expect(await screen.findByTestId('version-terminos')).toHaveTextContent('2026-10-25')
    expect(screen.getByLabelText('Nueva versión mínima')).toBeInTheDocument()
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
})
