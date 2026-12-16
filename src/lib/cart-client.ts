const STORAGE_KEY = 'tienda3d_cart';

/** Validate cart item input */
function validateItem(item: { id: string; precio: number; cantidad: number }) {
  if (typeof item.id !== 'string' || !item.id.trim()) {
    throw new Error('Invalid id: must be non-empty string');
  }
  if (typeof item.precio !== 'number' || item.precio < 0 || !Number.isFinite(item.precio)) {
    throw new Error('Invalid precio: must be non-negative finite number');
  }
  if (typeof item.cantidad !== 'number' || item.cantidad < 1 || item.cantidad > 99 || !Number.isInteger(item.cantidad)) {
    throw new Error('Invalid cantidad: must be integer 1-99');
  }
}

/** Load cart from localStorage */
export function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const cart: unknown[] = raw ? JSON.parse(raw) : [];
    // Validate loaded data
    return cart.filter((item: unknown): item is CartItem => {
      try {
        validateItem(item as { id: string; precio: number; cantidad: number });
        return true;
      } catch {
        return false;
      }
    });
  } catch {
    return [];
  }
}

/** Save cart to localStorage with retry for race conditions */
export function saveCart(cart: CartItem[]): void {
  let retries = 3;
  while (retries > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      window.dispatchEvent(new Event('cart:updated'));
      return;
    } catch {
      retries--;
      if (retries === 0) {
        console.error('Failed to save cart after retries');
        window.dispatchEvent(new CustomEvent('cart:error', { detail: { message: 'No se pudo guardar el carrito' } }));
      }
    }
  }
}

export interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  imagen?: string;
  cantidad: number;
}

// Extend Window for global cart functions
declare global {
  interface Window {
    addToCart: typeof addToCart;
    updateQuantity: typeof updateQuantity;
    removeFromCart: typeof removeFromCart;
    getCart: typeof getCart;
    formatPrice: typeof formatPrice;
    calcTotals: typeof calcTotals;
  }
}

export function addToCart(item: Omit<CartItem, 'cantidad'> & { cantidad?: number }): void {
  validateItem({ id: item.id, precio: item.precio, cantidad: item.cantidad ?? 1 });
  const cart = loadCart();
  const existing = cart.find(i => i.id === item.id);
  if (existing) {
    existing.cantidad = Math.min(99, existing.cantidad + (item.cantidad ?? 1));
  } else {
    cart.push({ ...item, cantidad: item.cantidad ?? 1 } as CartItem);
  }
  saveCart(cart);
}

export function updateQuantity(id: string, cantidad: number): void {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Invalid id');
  if (typeof cantidad !== 'number' || cantidad < 0 || cantidad > 99 || !Number.isInteger(cantidad)) {
    throw new Error('Invalid cantidad: must be integer 0-99');
  }
  const cart = loadCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  if (cantidad <= 0) {
    removeFromCart(id);
    return;
  }
  item.cantidad = Math.min(99, cantidad);
  saveCart(cart);
}

export function removeFromCart(id: string): void {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Invalid id');
  const cart = loadCart().filter(i => i.id !== id);
  saveCart(cart);
}

export function getCart(): CartItem[] {
  return loadCart();
}

export function formatPrice(price: number): string {
  return '$' + price.toLocaleString('es-CL');
}

export function calcTotals(cart: CartItem[]) {
  const subtotal = cart.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const shipping = subtotal >= 30000 ? 0 : (subtotal > 0 ? 3900 : 0);
  const total = subtotal + shipping;
  const itemCount = cart.reduce((sum, item) => sum + item.cantidad, 0);
  return { subtotal, shipping, total, itemCount };
}

// Expose globals for backward compatibility with existing inline scripts
if (typeof window !== 'undefined') {
  window.addToCart = window.addToCart || addToCart;
  window.updateQuantity = window.updateQuantity || updateQuantity;
  window.removeFromCart = window.removeFromCart || removeFromCart;
  window.getCart = window.getCart || getCart;
  window.formatPrice = window.formatPrice || formatPrice;
  window.calcTotals = window.calcTotals || calcTotals;
}