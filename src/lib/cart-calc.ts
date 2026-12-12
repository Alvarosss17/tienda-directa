export const SHIPPING_FREE_THRESHOLD = 30000;
export const SHIPPING_COST = 3900;

export interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  cantidad: number;
  imagen?: string;
}

export interface CartTotals {
  subtotal: number;
  shipping: number;
  total: number;
  itemCount: number;
}

export function calcTotals(items: CartItem[]): CartTotals {
  const subtotal = items.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const shipping = subtotal >= SHIPPING_FREE_THRESHOLD ? 0 : (subtotal > 0 ? SHIPPING_COST : 0);
  const total = subtotal + shipping;
  const itemCount = items.reduce((sum, item) => sum + item.cantidad, 0);
  return { subtotal, shipping, total, itemCount };
}

export function formatPrice(price: number): string {
  return '$' + price.toLocaleString('es-CL');
}