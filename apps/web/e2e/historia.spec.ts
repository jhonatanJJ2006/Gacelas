import { expect } from '@playwright/test'
import { test, registrarse } from './ayuda'

test('compartir una ruta abre el editor de historias y permite agregar texto', async ({ page }) => {
  await registrarse(page)
  await page.goto('/rutas/1')
  await page.getByTestId('compartir-ruta').click()
  const editor = page.getByTestId('editor-historia')
  await expect(editor).toBeVisible()
  await editor.getByRole('button', { name: '+ Texto' }).click()
  await editor.getByLabel('Texto de la capa').fill('Domingo de fondo')
  await editor.getByRole('button', { name: 'Neón' }).click()
  await editor.getByRole('button', { name: 'Vívido' }).click()
  await expect(editor.getByRole('button', { name: /Compartir historia/ })).toBeVisible()
})
