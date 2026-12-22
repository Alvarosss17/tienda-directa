const STORAGE_KEY = 'tienda3d_cart';

function validateItem(item) {
  if (typeof item.id !== 'string' || !item.id.trim()) throw new Error('Invalid id');
  if (typeof item.precio !== 'number' || item.precio < 0 || !Number.isFinite(item.precio)) throw new Error('Invalid precio');
  if (typeof item.cantidad !== 'number' || item.cantidad < 1 || item.cantidad > 99 || !Number.isInteger(item.cantidad)) throw new Error('Invalid cantidad');
}

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const cart = raw ? JSON.parse(raw) : [];
    return cart.filter(item => {
      try { validateItem(item); return true; } catch { return false; }
    });
  } catch { return []; }
}

function saveCart(cart) {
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

function addToCart(item) {
  validateItem({ id: item.id, precio: item.precio, cantidad: item.cantidad ?? 1 });
  const cart = loadCart();
  const existing = cart.find(i => i.id === item.id);
  if (existing) existing.cantidad = Math.min(99, existing.cantidad + (item.cantidad ?? 1));
  else cart.push({ ...item, cantidad: item.cantidad ?? 1 });
  saveCart(cart);
}

function updateQuantity(id, cantidad) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Invalid id');
  if (typeof cantidad !== 'number' || cantidad < 0 || cantidad > 99 || !Number.isInteger(cantidad)) throw new Error('Invalid cantidad');
  const cart = loadCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  if (cantidad <= 0) { removeFromCart(id); return; }
  item.cantidad = Math.min(99, cantidad);
  saveCart(cart);
}

function removeFromCart(id) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Invalid id');
  const cart = loadCart().filter(i => i.id !== id);
  saveCart(cart);
}

function getCart() { return loadCart(); }

function formatPrice(price) { return '$' + price.toLocaleString('es-CL'); }

function calcTotals(cart) {
  const subtotal = cart.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const shipping = subtotal >= 30000 ? 0 : (subtotal > 0 ? 3900 : 0);
  const total = subtotal + shipping;
  const itemCount = cart.reduce((sum, item) => sum + item.cantidad, 0);
  return { subtotal, shipping, total, itemCount };
}

// --- Dropdown del carrito en el header (solo si existe el botón) ---
document.addEventListener('DOMContentLoaded', () => {
  const cartButton = document.getElementById('cart-button');
  if (!cartButton) return;

  const cartDropdown = document.getElementById('header-cart-dropdown');
  const cartClose = document.getElementById('header-cart-close');
  const cartItems = document.getElementById('header-cart-items');
  const cartEmpty = document.getElementById('header-cart-empty');
  const cartFooter = document.getElementById('header-cart-footer');
  const cartSubtotal = document.getElementById('header-cart-subtotal');
  const cartShipping = document.getElementById('header-cart-shipping');
  const cartTotal = document.getElementById('header-cart-total');
  const cartError = document.getElementById('header-cart-error');
  const cartLoading = document.getElementById('header-cart-loading');

  // Obtener el badge dinámicamente en cada render (no capturar referencia estática)
  function getCartCountEl() { return document.getElementById('header-cart-count'); }

  let isOpen = false;

  function toggleCart() {
    isOpen = !isOpen;
    if (cartDropdown) {
      cartDropdown.style.opacity = isOpen ? '1' : '0';
      cartDropdown.style.visibility = isOpen ? 'visible' : 'hidden';
      cartDropdown.style.transform = isOpen ? 'translateY(0)' : 'translateY(8px)';
    }
    const btn = cartButton.querySelector('button');
    if (btn) btn.setAttribute('aria-expanded', isOpen.toString());
  }

  cartButton.querySelector('button')?.addEventListener('click', toggleCart);
  cartClose?.addEventListener('click', toggleCart);
  document.addEventListener('click', (e) => {
    if (isOpen && !cartButton.contains(e.target)) toggleCart();
  });

  function createItemElement(item) {
    const div = document.createElement('div');
    div.className = 'flex gap-3 p-3 bg-surface rounded-xl';
    div.dataset.cartId = item.id;
    const img = document.createElement('img');
    img.src = item.imagen || '/favicon.svg';
    img.alt = item.nombre;
    img.className = 'w-16 h-16 object-cover rounded-lg flex-shrink-0';
    img.loading = 'lazy';
    div.appendChild(img);
    const content = document.createElement('div');
    content.className = 'flex-1 min-w-0';
    const h4 = document.createElement('h4');
    h4.className = 'heading-6 truncate';
    h4.textContent = item.nombre;
    content.appendChild(h4);
    const priceP = document.createElement('p');
    priceP.className = 'caption-2 text-ink-muted';
    priceP.textContent = `${formatPrice(item.precio)} c/u`;
    content.appendChild(priceP);
    const controls = document.createElement('div');
    controls.className = 'flex items-center gap-2 mt-2';
    const decBtn = document.createElement('button');
    decBtn.className = 'btn btn--outline btn--sm px-2 py-1 button-sm';
    decBtn.dataset.action = 'decrement';
    decBtn.setAttribute('aria-label', 'Disminuir');
    decBtn.textContent = '−';
    controls.appendChild(decBtn);
    const qtySpan = document.createElement('span');
    qtySpan.className = 'heading-6 text-ink w-8 text-center';
    qtySpan.textContent = item.cantidad.toString();
    controls.appendChild(qtySpan);
    const incBtn = document.createElement('button');
    incBtn.className = 'btn btn--outline btn--sm px-2 py-1 button-sm';
    incBtn.dataset.action = 'increment';
    incBtn.setAttribute('aria-label', 'Aumentar');
    incBtn.textContent = '+';
    controls.appendChild(incBtn);
    const remBtn = document.createElement('button');
    remBtn.className = 'btn btn--outline btn--sm ml-auto text-ink-muted hover:text-red-500 button-sm';
    remBtn.dataset.action = 'remove';
    remBtn.setAttribute('aria-label', 'Eliminar');
    remBtn.innerHTML = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>';
    controls.appendChild(remBtn);
    content.appendChild(controls);
    div.appendChild(content);
    return div;
  }

  function showLoading(show) {
    if (cartLoading) cartLoading.style.display = show ? 'block' : 'none';
  }

  function showError(msg) {
    if (cartError) {
      cartError.textContent = msg;
      cartError.style.display = msg ? 'block' : 'none';
    }
  }

  // Sincroniza el badge del header con el carrito real
  function updateBadge() {
    const cart = loadCart() || [];
    const { itemCount } = calcTotals(cart);
    const cartCount = getCartCountEl();
    if (cartCount) {
      cartCount.textContent = itemCount > 99 ? '99+' : itemCount.toString();
      cartCount.classList.toggle('hidden', itemCount === 0);
    }
  }

  function renderCart() {
    showLoading(true);
    showError(null);
    try {
      const cart = loadCart() || [];
      const { subtotal, shipping, total, itemCount } = calcTotals(cart);
      updateBadge();
      if (cart.length === 0) {
        if (cartEmpty) cartEmpty.style.display = 'block';
        if (cartFooter) cartFooter.classList.add('hidden');
        return;
      }
      if (cartEmpty) cartEmpty.style.display = 'none';
      if (cartFooter) cartFooter.classList.remove('hidden');
      if (cartSubtotal) cartSubtotal.textContent = formatPrice(subtotal);
      if (cartShipping) cartShipping.textContent = shipping === 0 ? 'Gratis' : formatPrice(shipping);
      if (cartTotal) cartTotal.textContent = formatPrice(total);
      if (cartItems) {
        cartItems.innerHTML = '';
        cart.forEach(item => cartItems.appendChild(createItemElement(item)));
        attachItemListeners();
      }
    } catch (e) {
      showError('Error al cargar el carrito');
    } finally {
      showLoading(false);
    }
  }

  function attachItemListeners() {
    if (!cartItems) return;
    cartItems.querySelectorAll('[data-action="increment"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('[data-cart-id]')?.dataset.cartId;
        if (id) { const cart = loadCart(); const item = cart.find(i => i.id === id); updateQuantity(id, (item?.cantidad || 1) + 1); }
        renderCart();
      });
    });
    cartItems.querySelectorAll('[data-action="decrement"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('[data-cart-id]')?.dataset.cartId;
        if (id) { const cart = loadCart(); const item = cart.find(i => i.id === id); if (item && item.cantidad > 1) updateQuantity(id, item.cantidad - 1); else if (item && item.cantidad === 1) removeFromCart(id); }
        renderCart();
      });
    });
    cartItems.querySelectorAll('[data-action="remove"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.closest('[data-cart-id]')?.dataset.cartId;
        if (id) { removeFromCart(id); }
        renderCart();
      });
    });
  }

  window.addEventListener('cart:updated', renderCart);
  window.addEventListener('cart:error', (e) => showError(e.detail?.message || 'Error en el carrito'));
  window.addEventListener('storage', (e) => { if (e.key === 'tienda3d_cart') renderCart(); });
  renderCart();
});

// Exponer globales para que cart.astro y checkout.astro los usen
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.getCart = getCart;
window.formatPrice = formatPrice;
window.calcTotals = calcTotals;
