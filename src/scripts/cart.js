const STORAGE_KEY = 'tienda3d_cart';

let savePromise = null;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(cart) {
  const promise = Promise.resolve().then(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    window.dispatchEvent(new Event('cart:updated'));
  });
  savePromise = promise;
  return promise;
}

export function getCart() {
  return load();
}

export function addToCart({ slug, nombre, precio, imagen, cantidad = 1 }) {
  // Chain onto any in-flight save to avoid race conditions
  const chain = savePromise ? savePromise.then(() => {}) : Promise.resolve();

  return chain.then(() => {
    const cart = load();
    const existing = cart.find(i => i.id === slug);
    if (existing) {
      existing.cantidad += cantidad;
    } else {
      cart.push({ id: slug, nombre, precio, imagen, cantidad });
    }
    return save(cart);
  });
}

export function updateQuantity(id, cantidad) {
  const chain = savePromise ? savePromise.then(() => {}) : Promise.resolve();

  return chain.then(() => {
    const cart = load();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    if (cantidad <= 0) {
      return removeFromCart(id);
    }
    item.cantidad = Math.min(99, cantidad);
    return save(cart);
  });
}

export function removeFromCart(id) {
  const chain = savePromise ? savePromise.then(() => {}) : Promise.resolve();

  return chain.then(() => {
    const cart = load().filter(i => i.id !== id);
    return save(cart);
  });
}

// Exponer para uso global desde otros scripts inline
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.getCart = getCart;