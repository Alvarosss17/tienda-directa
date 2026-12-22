import { test, expect } from '@playwright/test'
import { seedCart, getCart, clearCart, TEST_PRODUCT, TEST_PRODUCT_2 } from '../fixtures/cart'

test.describe('Cart Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Clear cart before each test
    await page.goto('/')
    await clearCart(page)
  })

  test('should show empty cart message when no items', async ({ page }) => {
    await page.goto('/carrito')

    await expect(page.locator('h1')).toContainText('Tu carrito')
    // Use heading role to be specific (avoids matching CartButton in header)
    await expect(page.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeVisible()
    // Use specific button text to avoid matching header/catalog nav links
    await expect(page.getByRole('link', { name: 'Ver catálogo' })).toBeVisible()
  })

  test('should display cart items correctly', async ({ page }) => {
    // Seed cart with test products
    await seedCart(page, [TEST_PRODUCT, TEST_PRODUCT_2])

    await page.goto('/carrito')

    // Wait for cart to render
    await page.waitForLoadState('networkidle')

    // Check that both items are displayed in cart-items container
    const cartItems = page.locator('#cart-items')
    await expect(cartItems.getByRole('heading', { name: TEST_PRODUCT.nombre })).toBeVisible()
    await expect(cartItems.getByRole('heading', { name: TEST_PRODUCT_2.nombre })).toBeVisible()

    // Check summary in cart-summary container
    const summary = page.locator('#cart-summary')
    await expect(summary.getByText('Subtotal', { exact: false })).toBeVisible()
    // "Total" is a span (class heading-5), not a heading element
    await expect(summary.getByText('Total', { exact: true })).toBeVisible()
  })

  test('should increase item quantity', async ({ page }) => {
    await seedCart(page, [TEST_PRODUCT])
    await page.goto('/carrito')

    // Click increase button
    const increaseBtn = page.locator(`[data-action="increase"][data-id="${TEST_PRODUCT.id}"]`)
    await increaseBtn.click()

    // Verify quantity increased
    await expect(page.locator(`[data-id="${TEST_PRODUCT.id}"] + span`)).toContainText('2')

    // Verify cart updated
    const cart = await getCart(page)
    expect(cart[0].cantidad).toBe(2)
  })

  test('should decrease item quantity', async ({ page }) => {
    await seedCart(page, [{ ...TEST_PRODUCT, cantidad: 3 }])
    await page.goto('/carrito')

    // Click decrease button
    const decreaseBtn = page.locator(`[data-action="decrease"][data-id="${TEST_PRODUCT.id}"]`)
    await decreaseBtn.click()

    // Verify quantity decreased
    await expect(page.locator(`[data-id="${TEST_PRODUCT.id}"] + span`)).toContainText('2')

    // Verify cart updated
    const cart = await getCart(page)
    expect(cart[0].cantidad).toBe(2)
  })

  test('should remove item when quantity reaches zero', async ({ page }) => {
    await seedCart(page, [{ ...TEST_PRODUCT, cantidad: 1 }])
    await page.goto('/carrito')

    // Click decrease button (should remove item)
    const decreaseBtn = page.locator(`[data-action="decrease"][data-id="${TEST_PRODUCT.id}"]`)
    await decreaseBtn.click()

    // Verify item is removed (use heading role to avoid CartButton in header)
    await expect(page.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeVisible()

    // Verify cart is empty
    const cart = await getCart(page)
    expect(cart).toHaveLength(0)
  })

  test('should remove item with remove button', async ({ page }) => {
    await seedCart(page, [TEST_PRODUCT, TEST_PRODUCT_2])
    await page.goto('/carrito')

    // Wait for cart to render
    await page.waitForSelector('#cart-items', { timeout: 15000 })

    // Click remove button — dispatchEvent bypasses pointer interception by the
    // price column on mobile and works with the delegated click listener
    const removeBtn = page.locator(`[data-action="remove"][data-id="${TEST_PRODUCT.id}"]`)
    await removeBtn.dispatchEvent('click')

    // Verify item is removed but second remains (use heading role to avoid CartButton)
    await expect(page.getByRole('heading', { name: TEST_PRODUCT.nombre })).not.toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('heading', { name: TEST_PRODUCT_2.nombre })).toBeVisible({ timeout: 5000 })

    // Verify cart updated
    const cart = await getCart(page)
    expect(cart).toHaveLength(1)
    expect(cart[0].id).toBe(TEST_PRODUCT_2.id)
  })

  test('should calculate totals correctly with free shipping threshold', async ({ page }) => {
    // Add items under threshold ($30,000)
    await seedCart(page, [{ ...TEST_PRODUCT, cantidad: 1 }]) // $15,000
    await page.goto('/carrito')

    // Scope to cart-summary to avoid CartButton in header
    const summary = page.locator('#cart-summary')
    await expect(summary.getByText('Envío', { exact: true })).toBeVisible()
    await expect(summary.getByText('$3.900')).toBeVisible()

    // Add more items to exceed threshold
    await seedCart(page, [{ ...TEST_PRODUCT, cantidad: 2 }]) // $30,000
    await page.goto('/carrito')

    // Should show free shipping
    await expect(page.locator('#cart-summary').getByText('Gratis')).toBeVisible()
  })

  test('should navigate to checkout from cart', async ({ page }) => {
    await seedCart(page, [TEST_PRODUCT])
    await page.goto('/carrito')

    // Click checkout button
    const checkoutBtn = page.locator('#btn-go-checkout')
    await expect(checkoutBtn).toBeVisible()
    await checkoutBtn.click()

    // Verify navigation to checkout (wait for URL change)
    await page.waitForURL('**/checkout')
    await expect(page).toHaveURL(/checkout/)
  })

  test('should persist cart across page navigation', async ({ page }) => {
    await seedCart(page, [TEST_PRODUCT])

    // Navigate away and back
    await page.goto('/')
    await page.goto('/carrito')

    // Verify cart still has the item (use heading role to avoid CartButton)
    await expect(page.getByRole('heading', { name: TEST_PRODUCT.nombre })).toBeVisible()

    const cart = await getCart(page)
    expect(cart).toHaveLength(1)
    expect(cart[0].id).toBe(TEST_PRODUCT.id)
  })
})