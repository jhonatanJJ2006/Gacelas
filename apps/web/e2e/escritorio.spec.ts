import { expect, test, prepararGps, registrarse } from './ayuda'

const PANTALLAS = [
  '/inicio',
  '/correr',
  '/rutas',
  '/rutas/buscar',
  '/comunidad',
  '/comunidad/eventos',
  '/comunidad/eventos/1',
  '/perfil',
  '/perfil/editar',
  '/perfil/avatar',
  '/ajustes',
  '/ajustes/privacidad',
  '/ajustes/notificaciones',
  '/notificaciones',
  '/comunidad/corredores',
]

test.describe('Escritorio', () => {
  test('acceso en dos columnas y sin scroll', async ({ page }) => {
    for (const ruta of ['/bienvenida', '/inicio-sesion', '/registro']) {
      await page.goto(ruta)
      await page.waitForLoadState('networkidle')
      if (ruta === '/inicio-sesion')
        await expect(page.getByRole('img', { name: /Mapa de Loja/ }).first(), ruta).toBeVisible()
      const { sh, ih, sw, iw } = await page.evaluate(() => ({
        sh: document.documentElement.scrollHeight,
        ih: window.innerHeight,
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }))
      expect(sw, ruta).toBeLessThanOrEqual(iw)
      expect(sh, ruta).toBeLessThanOrEqual(ih + 1)
    }
  })

  test('barra lateral persistente y sin desborde horizontal', async ({ page, context }) => {
    await prepararGps(context)
    await registrarse(page)
    const lateral = page.getByTestId('nav-riel')
    for (const ruta of PANTALLAS) {
      await page.goto(ruta)
      await expect(lateral, ruta).toBeVisible()
      const sw = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(sw, ruta).toBeLessThanOrEqual(page.viewportSize()!.width)
      if (process.env.CAPTURAS) {
        await page.waitForTimeout(800)
        await page.screenshot({
          path: `${process.env.CAPTURAS}/${ruta.slice(1).replace(/\//g, '_')}.png`,
        })
      }
    }
    await page.goto('/inicio')
    await expect(page.getByTestId('panel-ranking')).toBeVisible()
    await expect(page.getByTestId('semana-atletica')).toBeVisible()
    await page.goto('/perfil')
    await expect(page.getByTestId('panel-records')).toBeVisible()
    await page.goto('/comunidad')
    await expect(page.getByTestId('panel-eventos')).toBeVisible()
    await page.getByRole('button', { name: 'Filtrar publicaciones' }).click()
    await page.getByRole('menuitem', { name: 'Buscar corredores' }).click()
    await expect(page).toHaveURL(/\/comunidad\/corredores$/)
    await page.goto('/inicio')
    await lateral.getByRole('link', { name: 'Rutas' }).click()
    await expect(page).toHaveURL(/\/rutas$/)
    await expect(lateral.getByRole('link', { name: 'Rutas' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    // La barra inferior movil no se muestra en escritorio.
    await expect(page.locator('nav.fixed.bottom-0')).toBeHidden()
  })

  test('riel colapsable: 96 px, se expande a 248 px y recuerda el estado', async ({
    page,
    context,
  }) => {
    await prepararGps(context)
    await registrarse(page)
    const riel = page.getByTestId('nav-riel')
    const ancho = async () => (await riel.boundingBox())!.width
    await expect(riel).toHaveAttribute('data-expandido', 'false')
    await expect.poll(ancho).toBe(96)
    // Secciones de la app de usuario, en su orden.
    const etiquetas = await riel
      .getByRole('link')
      .evaluateAll((l) => l.map((a) => a.getAttribute('aria-label')))
    expect(etiquetas).toEqual([
      'Inicio',
      'Correr',
      'Rutas',
      'Comunidad',
      'Clubes y grupos',
      'Eventos',
      'En vivo',
      'Corredores',
      expect.stringMatching(/^Notificaciones/),
      'Perfil',
      'Ajustes',
    ])
    // El globo de la etiqueta no es fijo: ni siquiera en la seccion activa se ve sin hover o foco.
    const globoInicio = page.getByTestId('nav-inicio').locator('.navc-globo')
    await expect(globoInicio).toHaveText('Inicio')
    await expect(globoInicio).toBeHidden()
    await page.getByTestId('nav-inicio').hover()
    await expect(globoInicio).toBeVisible()
    await page.mouse.move(600, 400)
    await expect(globoInicio).toBeHidden()
    await page.getByTestId('nav-correr').focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('nav-correr').locator('.navc-globo')).toBeVisible()
    // El contenido no queda debajo del riel.
    const izquierda = await page
      .getByTestId('panel-ranking')
      .evaluate((e) => e.getBoundingClientRect().left)
    expect(izquierda).toBeGreaterThanOrEqual(96)
    if (process.env.CAPTURAS)
      await page.screenshot({ path: `${process.env.CAPTURAS}/riel-colapsado.png` })
    await page.getByTestId('nav-alternar').click()
    await expect(riel).toHaveAttribute('data-expandido', 'true')
    await expect.poll(ancho).toBe(248)
    await expect(riel.locator('.navc-etq', { hasText: 'Clubes y grupos' })).toBeVisible()
    await expect(page.getByTestId('nav-buscar')).toBeVisible()
    if (process.env.CAPTURAS) {
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${process.env.CAPTURAS}/riel-expandido.png` })
    }
    await page.reload()
    await expect(riel).toHaveAttribute('data-expandido', 'true')
    await page.getByTestId('nav-alternar').click()
    await page.reload()
    await expect(riel).toHaveAttribute('data-expandido', 'false')
    // La busqueda global sigue abriendose desde el riel.
    await page.getByTestId('nav-buscar').click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })
})
