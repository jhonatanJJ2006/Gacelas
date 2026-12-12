import { expect } from '@playwright/test'
import { test, registrarse } from './ayuda'

test('Mi QR desde el perfil muestra el gafete y el enlace para seguir', async ({ page }) => {
  await registrarse(page)
  await page.goto('/perfil')
  await page.getByTestId('enlace-mi-qr').click()
  await expect(page).toHaveURL(/\/mi-qr$/)
  await expect(page.getByRole('heading', { name: 'Mi QR' })).toBeVisible()
  await expect(page.getByTestId('enlace-qr')).toContainText('/seguir/')
  await expect(page.getByTestId('gafete-3d').or(page.getByTestId('tarjeta-qr'))).toBeVisible()
  await page.getByLabel('Código o enlace').fill('no valido!!')
  await page.getByRole('button', { name: 'Abrir' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Runcity' })).toBeVisible()
})
