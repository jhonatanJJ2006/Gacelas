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

  it('el inicio muestra Loja ahora con el SOS y la accion rapida lleva al siguiente caso', async () => {
    renderRuta('/admin?demo')
    const ahora = await screen.findByRole('region', { name: 'Loja ahora' })
    expect(await within(ahora).findAllByTestId('marca-corredor')).toHaveLength(17)
    expect(within(ahora).getAllByTestId('marca-incidente')).toHaveLength(9)
    await waitFor(() => expect(within(ahora).getAllByTestId('marca-sos')).toHaveLength(1))
    await waitFor(() => expect(screen.getByTestId('cifras-ahora')).toHaveTextContent('17corriendo'))
    // El SOS activo sale en el mapa y en la tarjeta que lleva a SOS y en vivo.
    expect(await screen.findByTestId('alerta-sos')).toHaveTextContent('Andrea Montaño')
    expect(screen.getByTestId('alerta-sos').getAttribute('href')).toBe('/admin/en-vivo?sos=s1&demo')
    const atender = await screen.findByTestId('atender-siguiente')
    await waitFor(() => expect(atender).toBeEnabled())
    fireEvent.click(atender)
    expect(await screen.findByTestId('detalle-caso')).toBeInTheDocument()
  })

  it('el inicio saluda y reune lo que espera: casos, pagos y la cola de moderacion', async () => {
    renderRuta('/admin?demo')
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/^Hola, /)
    await waitFor(() =>
      expect(screen.getByTestId('esperan')).toHaveTextContent(/\d+ cosas? esperan? por ti hoy/)
    )
    const casos = screen.getByRole('article', { name: 'Casos por revisar' })
    await waitFor(() => expect(casos).toHaveTextContent(/\d+ casos?/))
    expect(screen.getByRole('article', { name: 'Pagos en revisión' })).toBeInTheDocument()
    const filas = await screen.findAllByTestId('caso-resumen')
    expect(filas.length).toBeGreaterThan(0)
    expect(filas.length).toBeLessThanOrEqual(3)
    expect(screen.getByRole('region', { name: 'Próximos eventos' })).toBeInTheDocument()
  })

  it('tu semana cambia entre km, carreras y nuevos con las pestanas', async () => {
    renderRuta('/admin?demo')
    const semana = await screen.findByRole('region', { name: 'Tu semana' })
    const barras = await within(semana).findByTestId('barras-semana')
    expect(barras.getAttribute('aria-label')).toMatch(/^Km por día en los últimos 14 días/)
    fireEvent.click(within(semana).getByRole('tab', { name: 'Carreras' }))
    expect(within(semana).getByRole('tab', { name: 'Carreras' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(within(semana).getByTestId('barras-semana').getAttribute('aria-label')).toMatch(
      /^Carreras por día/
    )
  })

  it('el enlace viejo /admin/mapa abre SOS y en vivo y la ficha de un SOS', async () => {
    renderRuta('/admin/mapa?demo')
    const [fila] = await screen.findAllByTestId('fila-sos')
    expect(fila).toHaveTextContent('Activa')
    fireEvent.click(fila)
    expect(await screen.findByTestId('detalle-sos')).toHaveTextContent('Activa')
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
    expect(screen.getByTestId('rutas-lista')).toBeInTheDocument()
    renderRuta('/admin/eventos?demo')
    expect((await screen.findAllByText('Trail Podocarpus')).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: 'Crear evento' }).length).toBeGreaterThan(0)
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

  it('ajustes reune interruptores y terminos, sin seccion de notificaciones', async () => {
    renderRuta('/admin/ajustes?demo')
    expect(await screen.findByTestId('version-terminos')).toHaveTextContent('2026-10-25')
    expect(screen.getByRole('switch', { name: 'registro_abierto' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Nueva versión mínima')).not.toBeInTheDocument()
    expect(screen.queryByTestId('push-no-disponible')).not.toBeInTheDocument()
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

  it('el inicio enlaza cada caso, cifra y tarjeta conservando ?demo', async () => {
    const cola = await fuenteDemo().reportes()
    renderRuta('/admin?demo')
    const [caso] = await screen.findAllByTestId('caso-resumen')
    const enlace = within(caso).getByRole('link')
    expect(enlace.getAttribute('href')).toMatch(/^\/admin\/moderacion\?caso=.+&demo$/)
    expect(cola.some((r) => enlace.getAttribute('href')!.includes(r.id))).toBe(true)
    const hrefs = within(await screen.findByTestId('cifras-ahora'))
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual([
      '/admin/en-vivo?capa=corredores&demo',
      '/admin/en-vivo?capa=incidentes&demo',
      '/admin/en-vivo?capa=sos&demo',
    ])
    const pagos = screen.getByRole('article', { name: 'Pagos en revisión' })
    expect(within(pagos).getByRole('link').getAttribute('href')).toBe(
      '/admin/eventos?vista=pagos&demo'
    )
    expect(screen.getByRole('link', { name: 'Tu semana' }).getAttribute('href')).toBe(
      '/admin/estadisticas?rango=7&demo'
    )
    for (const e of screen.queryAllByTestId('evento-resumen'))
      expect(e.getAttribute('href')).toMatch(/^\/admin\/eventos\?evento=.+&demo$/)
  })

  it('SOS y en vivo abre el detalle de un SOS y resalta capas del mapa', async () => {
    renderRuta('/admin/en-vivo?demo')
    const [fila] = await screen.findAllByTestId('fila-sos')
    fireEvent.click(fila)
    expect(await screen.findByTestId('detalle-sos')).toHaveTextContent('SOS de Andrea Montaño')
    fireEvent.click(
      within(screen.getByTestId('escenario-cifras')).getByRole('button', { name: /Incidentes/ })
    )
    expect(screen.getByTestId('capa-mapa')).toHaveTextContent('incidentes de corredores')
  })

  it('SOS y en vivo enlaza el perfil de quien pidio ayuda y lleva el SOS al mapa', async () => {
    renderRuta('/admin/en-vivo?sos=s1&demo')
    const detalle = await screen.findByTestId('detalle-sos')
    await waitFor(() => expect(detalle).toHaveTextContent('Andrea Montaño'))
    expect(within(detalle).getByTestId('sos-ver-perfil').getAttribute('href')).toBe(
      '/admin/usuarios?usuario=u0&demo'
    )
    fireEvent.click(within(detalle).getByRole('button', { name: 'Ver en el mapa' }))
    expect(screen.getByTestId('capa-mapa')).toHaveTextContent('alertas SOS en 24 h')
  })

  it('SOS y en vivo en el telefono abre el SOS a pantalla completa y vuelve a la lista', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      renderRuta('/admin/en-vivo?demo')
      const [fila] = await screen.findAllByTestId('fila-sos')
      expect(screen.queryByTestId('detalle-sos')).not.toBeInTheDocument()
      fireEvent.click(fila)
      const sos = await screen.findByRole('dialog', { name: 'SOS de Andrea Montaño' })
      expect(sos).toHaveAttribute('data-testid', 'detalle-sos')
      expect(within(sos).getByRole('link', { name: 'Ver perfil' })).toBeInTheDocument()
      fireEvent.click(within(sos).getByRole('button', { name: 'Volver a la lista' }))
      await waitFor(() => expect(screen.queryByTestId('detalle-sos')).not.toBeInTheDocument())
    } finally {
      vi.unstubAllGlobals()
    }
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

  it('moderacion en el telefono abre el caso a pantalla completa y vuelve a la cola', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      renderRuta('/admin/moderacion?demo')
      const tarjeta = (await screen.findByText('Richard Carapaz')).closest('button')!
      expect(screen.queryByTestId('detalle-caso')).not.toBeInTheDocument()
      fireEvent.click(tarjeta)
      const caso = await screen.findByRole('dialog', { name: 'Richard Carapaz' })
      expect(caso).toHaveAttribute('data-testid', 'detalle-caso')
      expect(within(caso).getByLabelText('Nota de moderación')).toBeInTheDocument()
      fireEvent.click(within(caso).getByRole('button', { name: 'Volver a la cola' }))
      await waitFor(() => expect(screen.queryByTestId('detalle-caso')).not.toBeInTheDocument())
    } finally {
      vi.unstubAllGlobals()
    }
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

  it('usuarios en el telefono abre el perfil a pantalla completa y vuelve a la lista', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      const kevin = (await fuenteDemo().usuarios()).find((u) => u.full_name === 'Kevin Jaramillo')!
      renderRuta('/admin/usuarios?demo')
      const fila = await screen.findByTestId(`fila-usuario-${kevin.id}`)
      expect(screen.queryByTestId('ficha-usuario')).not.toBeInTheDocument()
      fireEvent.click(fila)
      const perfil = await screen.findByRole('dialog', { name: 'Kevin Jaramillo' })
      expect(perfil).toHaveAttribute('data-testid', 'ficha-usuario')
      expect(within(perfil).getByRole('button', { name: 'Suspender' })).toBeInTheDocument()
      fireEvent.click(within(perfil).getByRole('button', { name: 'Volver a la lista' }))
      await waitFor(() => expect(screen.queryByTestId('ficha-usuario')).not.toBeInTheDocument())
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('usuarios muestra el rol de la cuenta en el control segmentado', async () => {
    const daniela = (await fuenteDemo().usuarios()).find((u) => u.full_name === 'Daniela Cueva')!
    renderRuta(`/admin/usuarios?usuario=${daniela.id}&demo`)
    const ficha = await screen.findByTestId('ficha-usuario')
    await waitFor(() => expect(ficha).toHaveTextContent('Daniela Cueva'))
    const rol = within(ficha).getByRole('radiogroup', { name: 'Rol del usuario' })
    expect(within(rol).getByRole('radio', { checked: true })).toHaveTextContent('Moderador')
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

  it('rutas muestra en la ficha la seguridad, la valoracion y el perfil de elevacion', async () => {
    renderRuta('/admin/rutas?demo')
    const ficha = await screen.findByTestId('ficha-ruta')
    expect(await within(ficha).findByText('Seguridad buena')).toBeInTheDocument()
    expect(await within(ficha).findByTestId('perfil-elevacion')).toBeInTheDocument()
    expect(within(ficha).getAllByText(/reseñas?/).length).toBeGreaterThan(0)
    expect(within(ficha).getByTestId('editar-ruta')).toBeInTheDocument()
    expect(
      within(ficha).getByRole('button', { name: 'Eliminar Parque Recreacional Jipiro' })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Comunitarias/ }))
    const lista = screen.getByTestId('rutas-lista')
    expect(within(lista).getByText('Mirador Las Pavas')).toBeInTheDocument()
    expect(within(lista).queryByText('Subida al Villonaco')).not.toBeInTheDocument()
  })

  it('rutas en el telefono abre la ruta a pantalla completa y vuelve a la lista', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      renderRuta('/admin/rutas?demo')
      const lista = await screen.findByTestId('rutas-lista')
      expect(screen.queryByTestId('ficha-ruta')).not.toBeInTheDocument()
      fireEvent.click(within(lista).getByText('Subida al Villonaco'))
      const ruta = await screen.findByRole('dialog', { name: 'Subida al Villonaco' })
      expect(ruta).toHaveAttribute('data-testid', 'ficha-ruta')
      expect(within(ruta).getByTestId('archivar-ruta')).toBeInTheDocument()
      fireEvent.click(within(ruta).getByRole('button', { name: 'Volver a la lista' }))
      await waitFor(() => expect(screen.queryByTestId('ficha-ruta')).not.toBeInTheDocument())
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('clubes muestra en la ficha los dias de entrenamiento, los miembros con su rol y los eventos', async () => {
    renderRuta('/admin/clubes?demo')
    const ficha = await screen.findByTestId('ficha-club')
    expect(within(ficha).getByText('Club Gacelas Loja')).toBeInTheDocument()
    expect(await within(ficha).findByText('Todos los niveles')).toBeInTheDocument()
    expect(within(ficha).getByRole('list', { name: /Días de entrenamiento/ })).toBeInTheDocument()
    expect(within(ficha).getByText('Fundador')).toBeInTheDocument()
    expect(within(ficha).getByText('instagram.com/runcityloja')).toHaveAttribute(
      'href',
      'https://instagram.com/runcityloja'
    )
    expect(within(ficha).getByTestId('editar-club')).toBeInTheDocument()
    expect(
      within(ficha).getByRole('button', { name: 'Eliminar Club Gacelas Loja' })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Archivados/ }))
    expect(await screen.findByText('No hay clubes aquí')).toBeInTheDocument()
  })

  it('clubes en el telefono abre el club a pantalla completa y vuelve a la lista', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      renderRuta('/admin/clubes?demo')
      const lista = await screen.findByTestId('clubes-lista')
      expect(screen.queryByTestId('ficha-club')).not.toBeInTheDocument()
      fireEvent.click(within(lista).getByText('Trail Podocarpus'))
      const club = await screen.findByRole('dialog', { name: 'Trail Podocarpus' })
      expect(club).toHaveAttribute('data-testid', 'ficha-club')
      expect(within(club).getByTestId('archivar-club')).toHaveTextContent('Archivar')
      fireEvent.click(within(club).getByRole('button', { name: 'Volver a la lista' }))
      await waitFor(() => expect(screen.queryByTestId('ficha-club')).not.toBeInTheDocument())
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('estadisticas muestra las cifras, los reportes por estado y los proximos eventos con enlaces', async () => {
    renderRuta('/admin/estadisticas?demo')
    const pantalla = await screen.findByTestId('estadisticas')
    expect(
      within(pantalla)
        .getByRole('link', { name: /^Usuarios.*nuevos/ })
        .getAttribute('href')
    ).toMatch(/^\/admin\/usuarios/)
    expect(within(pantalla).getByRole('button', { name: /Kilómetros/ })).toHaveTextContent(
      '15.044,4'
    )
    const estados = screen.getByTestId('reportes-por-estado')
    expect(within(estados).getByRole('link', { name: 'Pendiente 4' }).getAttribute('href')).toMatch(
      /^\/admin\/moderacion\?estado=pendiente/
    )
    const eventos = await screen.findByTestId('eventos-proximos')
    expect(eventos).toHaveTextContent('Media Maratón de Loja')
    expect(within(eventos).getAllByRole('link')[0].getAttribute('href')).toMatch(
      /^\/admin\/eventos\?evento=.+&demo$/
    )
    fireEvent.click(
      within(screen.getByTestId('rango-estadisticas')).getByRole('button', { name: '30 días' })
    )
    await waitFor(() =>
      expect(
        within(screen.getByTestId('rango-estadisticas')).getByRole('button', { name: '30 días' })
      ).toHaveAttribute('aria-pressed', 'true')
    )
  })

  it('estadisticas en el telefono deja exportar al final de la pantalla', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      renderRuta('/admin/estadisticas?demo')
      const pantalla = await screen.findByTestId('pantalla-estadisticas')
      await screen.findByTestId('estadisticas')
      const csv = screen.getByTestId('estadisticas-csv')
      expect(csv).toBeEnabled()
      expect(pantalla.lastElementChild).toContainElement(csv)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('?tab= abre la pestana de eventos o clubes con su ficha preseleccionada', async () => {
    renderRuta('/admin/rutas?tab=eventos&demo')
    expect(await screen.findByTestId('ficha-evento')).toBeInTheDocument()
    expect(screen.getByTestId('nav-eventos')).toHaveAttribute('aria-current', 'page')
    renderRuta('/admin/rutas?tab=clubes&demo')
    expect(await screen.findByTestId('ficha-club')).toHaveTextContent(/Club Gacelas Loja/i)
  })

  it('cada dominio tiene su seccion en el riel y en movil la barra lleva a todas con "Más"', async () => {
    renderRuta('/admin?demo')
    const ids = [
      'resumen',
      'en-vivo',
      'moderacion',
      'usuarios',
      'rutas',
      'eventos',
      'clubes',
      'estadisticas',
      'ajustes',
    ]
    for (const id of ids) expect(await screen.findByTestId('nav-' + id)).toBeInTheDocument()
    const barra = screen.getByTestId('nav-secciones')
    expect(within(barra).getByTestId('navm-resumen')).toHaveAttribute('aria-current', 'page')
    expect(within(barra).getByTestId('navm-en-vivo')).toBeInTheDocument()
    expect(within(barra).getByTestId('navm-moderacion')).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/Moderación, \d+ pendientes/)
    )
    expect(screen.queryByTestId('hoja-mas')).toBeNull()
    fireEvent.click(within(barra).getByTestId('navm-mas'))
    const hoja = await screen.findByRole('dialog', { name: 'Todas las secciones' })
    expect(within(hoja).getAllByRole('link')).toHaveLength(9)
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByTestId('hoja-mas')).toBeNull())
  })

  it('los enlaces viejos de rachas y comunidad abren sus sub-pestanas de Usuarios', async () => {
    renderRuta('/admin/rachas?demo')
    expect(await screen.findByTestId('subnav-rachas')).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByTestId('rachas-riesgo')).toHaveTextContent('Kevin Jaramillo')
    renderRuta('/admin/comunidad?demo')
    await waitFor(() =>
      expect(screen.getAllByTestId('subnav-publicaciones').at(-1)).toHaveAttribute(
        'aria-selected',
        'true'
      )
    )
    expect((await screen.findAllByTestId('publicacion')).length).toBeGreaterThan(0)
  })

  it('?tab= en otra seccion lleva a su ruta propia y clubes muestra portadas', async () => {
    renderRuta('/admin/eventos?tab=clubes&demo')
    const ficha = await screen.findByTestId('ficha-club')
    await waitFor(() => expect(ficha.querySelector('img')).not.toBeNull())
  })

  it('el flyer con portada muestra un skeleton y luego la foto; si falla vuelve al fondo de neon', async () => {
    renderRuta('/admin/eventos?demo')
    const skeleton = await screen.findByTestId('flyer-skeleton')
    const flyer = skeleton.closest('[data-testid="tarjeta-evento"]') as HTMLElement
    expect(flyer).toHaveAttribute('data-portada', 'cargando')
    const img = flyer.querySelector('img.adm-flyer-img') as HTMLImageElement
    fireEvent.load(img)
    await waitFor(() => expect(flyer).toHaveAttribute('data-portada', 'listo'))
    expect(screen.queryByTestId('flyer-skeleton')).toBeNull()
    expect(img).toHaveAttribute('data-listo', 'true')
  })

  it('si la portada del flyer no carga queda el fondo de neon sin imagen', async () => {
    renderRuta('/admin/eventos?demo')
    const skeleton = await screen.findByTestId('flyer-skeleton')
    const flyer = skeleton.closest('[data-testid="tarjeta-evento"]') as HTMLElement
    fireEvent.error(flyer.querySelector('img.adm-flyer-img') as HTMLImageElement)
    await waitFor(() => expect(flyer).toHaveAttribute('data-portada', 'error'))
    expect(flyer).toHaveClass('sin-foto')
    expect(flyer.querySelector('img')).toBeNull()
  })

  it('los eventos sin portada muestran el neon desde el primer momento, sin skeleton', async () => {
    renderRuta('/admin/eventos?demo')
    const tarjetas = await screen.findAllByTestId('tarjeta-evento')
    const sin = tarjetas.filter((x) => x.getAttribute('data-portada') === 'sin')
    expect(sin.length).toBeGreaterThan(0)
    sin.forEach((x) => {
      expect(x).toHaveClass('sin-foto')
      expect(x.querySelector('[data-testid="flyer-skeleton"]')).toBeNull()
    })
  })

  it('las imagenes del feed llevan skeleton hasta cargar y el pie ya no repite "Ver detalle"', async () => {
    renderRuta('/admin/usuarios?vista=publicaciones&demo')
    await screen.findAllByTestId('publicacion')
    const sk = await screen.findAllByTestId('skeleton-imagen')
    expect(sk.length).toBeGreaterThan(0)
    const img = sk[0].parentElement!.querySelector('img') as HTMLImageElement
    fireEvent.load(img)
    await waitFor(() => expect(img).toHaveAttribute('data-listo', 'true'))
    expect(screen.queryAllByRole('button', { name: 'Ver detalle' })).toHaveLength(0)
  })

  it('rachas destaca quien se corta hoy y publicaciones abre el menu de cada post', async () => {
    renderRuta('/admin/usuarios?vista=rachas&demo')
    const kpis = await screen.findByTestId('rachas-kpis')
    await waitFor(() => expect(kpis).toHaveTextContent('Se cortan hoy2'))
    const ranking = screen.getByTestId('rachas-ranking')
    expect(within(ranking).getAllByRole('button').length).toBeGreaterThan(2)
    renderRuta('/admin/usuarios?vista=publicaciones&demo')
    const posts = await screen.findAllByTestId('publicacion')
    const resumen = screen.getByRole('complementary', { name: 'Resumen del feed' })
    await waitFor(() => expect(resumen).toHaveTextContent('Publicaciones' + posts.length))
    const opciones = within(posts[0]).getByRole('button', { name: 'Opciones de la publicación' })
    fireEvent.click(opciones)
    expect(opciones).toHaveAttribute('aria-expanded', 'true')
    const menu = within(posts[0]).getByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: 'Eliminar publicación' })).toBeInTheDocument()
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Eliminar publicación' }))
    expect(await screen.findByText('¿Eliminar la publicación?')).toBeInTheDocument()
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

  it('ajustes cambia un interruptor tocando su tarjeta y edita una respuesta rapida', async () => {
    renderRuta('/admin/ajustes?demo')
    const interruptor = await screen.findByRole('switch', { name: 'registro_abierto' })
    await waitFor(() => expect(interruptor).toHaveAttribute('aria-checked', 'true'))
    fireEvent.click(screen.getByTestId('fila-ajuste-registro_abierto'))
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'registro_abierto' })).toHaveAttribute(
        'aria-checked',
        'false'
      )
    )
    expect(screen.getByTestId('fila-ajuste-registro_abierto')).toHaveTextContent('Desactivado')
    expect(screen.getByTestId('version-terminos')).toHaveTextContent(
      'Igual que esta versión de la app'
    )
    const respuestas = await screen.findByTestId('respuestas-rapidas')
    await waitFor(() => expect(respuestas).toHaveTextContent('Contenido retirado'))
    fireEvent.click(within(respuestas).getAllByRole('button', { name: 'Editar' })[0])
    const titulo = screen.getByLabelText('Título de la respuesta') as HTMLInputElement
    expect(titulo.value).toBe('Contenido retirado')
    fireEvent.change(titulo, { target: { value: 'Retirado por normas' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar respuesta' }))
    await waitFor(() => expect(respuestas).toHaveTextContent('Retirado por normas'))
    expect(screen.queryByTestId('editor-respuesta')).not.toBeInTheDocument()
  })

  it('ajustes enlaza a cada integrante del equipo', async () => {
    renderRuta('/admin/ajustes?demo')
    const equipo = await screen.findByTestId('equipo')
    for (const a of within(equipo).getAllByRole('link'))
      expect(a.getAttribute('href')).toMatch(/^\/admin\/usuarios\?usuario=.+&demo$/)
  })
})
