import { test, expect } from '@playwright/test'
import { seedCart, clearCart, TEST_PRODUCT } from '../fixtures/cart'

test.describe('Checkout Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Seed cart with test product
    await page.goto('/')
    await seedCart(page, [TEST_PRODUCT])
  })

  test('should display checkout form with cart items', async ({ page }) => {
    await page.goto('/checkout')

    // Check that cart items are displayed (use heading role to avoid CartButton)
    await expect(page.getByRole('heading', { name: TEST_PRODUCT.nombre })).toBeVisible()

    // Check form fields
    await expect(page.locator('#nombre')).toBeVisible()
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#telefono')).toBeVisible()
    await expect(page.locator('#region')).toBeVisible()
    await expect(page.locator('#direccion')).toBeVisible()

    // Check payment methods
    await expect(page.locator('input[value="webpay"]')).toBeVisible()
    await expect(page.locator('input[value="mach"]')).toBeVisible()
    await expect(page.locator('input[value="transferencia"]')).toBeVisible()

    // Check terms checkbox
    await expect(page.locator('#terminos')).toBeVisible()
  })

  test('should disable submit button when form is incomplete', async ({ page }) => {
    await page.goto('/checkout')

    // Wait for page to fully load and button to be attached
    await page.waitForSelector('#btn-place-order', { state: 'attached', timeout: 25000 })

    // Give extra time for mobile rendering
    await page.waitForTimeout(1000)

    const submitBtn = page.locator('#btn-place-order')
    await expect(submitBtn).toBeDisabled({ timeout: 20000 })
  })

  test('should enable submit button when all required fields are filled', async ({ page }) => {
    await page.goto('/checkout')

    // Fill required fields
    await page.fill('#nombre', 'Juan Pérez')
    await page.fill('#email', 'juan@example.com')
    await page.fill('#telefono', '+56 9 1234 5678')
    await page.selectOption('#region', 'metropolitana')
    await page.fill('#direccion', 'Av. Providencia 1234, Depto 56')
    await page.check('#terminos')

    // Submit button should be enabled
    const submitBtn = page.locator('#btn-place-order')
    await expect(submitBtn).toBeEnabled()
  })

  test('should populate cities when region is selected', async ({ page }) => {
    await page.goto('/checkout')

    // Select a region
    await page.selectOption('#region', 'metropolitana')

    // Check that city select appears and has options
    await expect(page.locator('#ciudad-container')).toBeVisible()
    await expect(page.locator('#ciudad')).toBeVisible()

    // Select a city
    await page.selectOption('#ciudad', 'santiago')

    // Verify selection
    await expect(page.locator('#ciudad')).toHaveValue('santiago')
  })

  test('should allow selecting different payment methods', async ({ page }) => {
    await page.goto('/checkout')

    // Wait for form to be ready
    await page.waitForLoadState('networkidle')

    // Default should be Webpay
    await expect(page.locator('input[value="webpay"]')).toBeChecked({ timeout: 10000 })

    // Select MACH - use force to bypass hidden input
    await page.locator('input[value="mach"]').check({ force: true })
    await expect(page.locator('input[value="mach"]')).toBeChecked()
    await expect(page.locator('input[value="webpay"]')).not.toBeChecked()

    // Select transferencia - use force
    await page.locator('input[value="transferencia"]').check({ force: true })
    await expect(page.locator('input[value="transferencia"]')).toBeChecked()
  })

  test('should show order summary with correct totals', async ({ page }) => {
    await seedCart(page, [{ ...TEST_PRODUCT, cantidad: 2 }]) // $30,000
    await page.goto('/checkout')

    // Scope to checkout-summary to avoid duplicates
    const summary = page.locator('#checkout-summary')

    // Check summary - use .first() since $30.000 appears in both subtotal and total
    await expect(summary.getByText('Subtotal')).toBeVisible({ timeout: 10000 })
    await expect(summary.getByText('$30.000').first()).toBeVisible({ timeout: 10000 })

    // Should show free shipping (>= $30,000)
    await expect(summary.getByText('Gratis')).toBeVisible({ timeout: 10000 })

    // Check total — "Total" is a span (class heading-5), not a heading element
    await expect(summary.getByText('Total', { exact: true })).toBeVisible({ timeout: 10000 })
  })

  test('should allow updating quantities from checkout', async ({ page }) => {
    await seedCart(page, [{ ...TEST_PRODUCT, cantidad: 1 }])
    await page.goto('/checkout')

    // Click increase button
    const increaseBtn = page.locator(`[data-action="increment"][data-id="${TEST_PRODUCT.id}"]`)
    await increaseBtn.click()

    // Verify quantity increased in checkout-items
    const checkoutItems = page.locator('#checkout-items')
    await expect(checkoutItems.locator(`[data-id="${TEST_PRODUCT.id}"] + span`)).toContainText('2', { timeout: 5000 })

    // Verify summary updated - use .first() to avoid duplicate match
    await expect(page.locator('#checkout-summary').getByText('$30.000').first()).toBeVisible()
  })

  test('should allow removing items from checkout', async ({ page }) => {
    await seedCart(page, [TEST_PRODUCT])
    await page.goto('/checkout')

    // Wait for checkout to render
    await page.waitForSelector('#checkout-items', { state: 'visible', timeout: 20000 })

    // Click remove button — dispatchEvent bypasses pointer interception by the
    // price column on mobile and works with the delegated click listener
    const removeBtn = page.locator(`[data-action="remove"][data-id="${TEST_PRODUCT.id}"]`)
    await removeBtn.dispatchEvent('click')

    // Verify cart is now empty - check for catalog link in checkout-items
    const checkoutItems = page.locator('#checkout-items')
    await expect(checkoutItems.getByRole('link', { name: 'Ver catálogo' })).toBeVisible({ timeout: 15000 })

    // Submit button should be disabled
    const submitBtn = page.locator('#btn-place-order')
    await expect(submitBtn).toBeDisabled({ timeout: 15000 })
  })

  test('should show error when cart is empty on checkout page', async ({ page }) => {
    await clearCart(page)
    await page.goto('/checkout')

    // Wait for page to load and render
    await page.waitForLoadState('networkidle')

    // Should show empty cart message - check for the catalog link instead
    await expect(page.getByRole('link', { name: 'Ver catálogo' })).toBeVisible({ timeout: 10000 })

    // Submit button should be disabled
    const submitBtn = page.locator('#btn-place-order')
    await expect(submitBtn).toBeDisabled({ timeout: 5000 })
  })
})