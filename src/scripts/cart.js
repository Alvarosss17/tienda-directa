const STORAGE_KEY = 'tienda3d_cart';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(cart) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    window.dispatchEvent(new Event('cart:updated'));
  } catch {
    // localStorage no disponible (modo privado, cuota excedida):
    // el carrito funciona en sesión pero no persiste entre recargas.
  }
}

export function getCart() {
  return load();
}

export function addToCart({ slug, nombre, precio, imagen, cantidad = 1 }) {
  const cart = load();
  const existing = cart.find(i => i.id === slug);
  if (existing) {
    existing.cantidad += cantidad;
  } else {
    cart.push({ id: slug, nombre, precio, imagen, cantidad });
  }
  save(cart);
}

export function updateQuantity(id, cantidad) {
  const cart = load();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  if (cantidad <= 0) {
    removeFromCart(id);
    return;
  }
  item.cantidad = Math.min(99, cantidad);
  save(cart);
}

export function removeFromCart(id) {
  const cart = load().filter(i => i.id !== id);
  save(cart);
}

// Exponer para uso global desde otros scripts inline
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.getCart = getCart;
