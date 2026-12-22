import { Page } from '@playwright/test'

/**
 * Helper to set up a cart with test items via localStorage
 */
export async function seedCart(page: Page, items: Array<{
  id: string
  nombre: string
  precio: number
  cantidad: number
  imagen?: string
}>) {
  await page.evaluate((cartItems) => {
    localStorage.setItem('tienda3d_cart', JSON.stringify(cartItems))
    window.dispatchEvent(new Event('cart:updated'))
  }, items)
}

/**
 * Helper to get current cart contents
 */
export async function getCart(page: Page) {
  return await page.evaluate(() => {
    const raw = localStorage.getItem('tienda3d_cart')
    return raw ? JSON.parse(raw) : []
  })
}

/**
 * Helper to clear the cart
 */
export async function clearCart(page: Page) {
  await page.evaluate(() => {
    localStorage.removeItem('tienda3d_cart')
    window.dispatchEvent(new Event('cart:updated'))
  })
}

/**
 * Test product data for cart testing
 */
export const TEST_PRODUCT = {
  id: 'miniatura-dragon',
  nombre: 'Miniatura Dragón Resina',
  precio: 15000,
  cantidad: 1,
  imagen: '/images/placeholders/miniature.svg',
}

export const TEST_PRODUCT_2 = {
  id: 'organizador-escritorio',
  nombre: 'Organizador Escritorio',
  precio: 8000,
  cantidad: 2,
  imagen: '/images/placeholders/organizer.svg',
}