import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { initWebpayTransaction, getWebpayFormUrl } from '../../lib/payment/webpay';
import { initMachPayment, getMachPaymentUrl } from '../../lib/payment/mach';
import { sendOrderConfirmationEmail } from '../../lib/email';
import { saveOrder } from '../../lib/orders';
import type { CartItem } from '../../lib/cart-calc';

const SHIPPING_FREE_THRESHOLD = 30000;
const SHIPPING_COST = 3900;
const VALID_REGIONS = ['metropolitana', 'valparaiso', 'biobio', 'araucania', 'los-rios', 'los-lagos', 'otra'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+56\s?9\s?\d{8}$/;

const BASE_URL = import.meta.env.PUBLIC_SITE_URL || 'http://localhost:4321';

function redactPII(cliente: any) {
  return {
    nombre: '[redacted]',
    email: '[redacted]',
    telefono: '[redacted]',
    region: '[redacted]',
    direccion: '[redacted]',
    comentarios: cliente.comentarios ? '[redacted]' : undefined,
    marketing: cliente.marketing,
  };
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();

    const { items, cliente, pago } = body as {
      items: Array<{ id: string; nombre: string; precio: number; cantidad: number; imagen?: string }>;
      cliente: { nombre: string; email: string; telefono: string; region: string; direccion: string; comentarios?: string; marketing?: boolean };
      pago: 'webpay' | 'mach' | 'transferencia';
    };

    // Server-side validation
    if (!items?.length) {
      return new Response(JSON.stringify({ success: false, error: 'Carrito vacío' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (!cliente?.nombre?.trim()) return new Response(JSON.stringify({ success: false, error: 'Nombre requerido' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!EMAIL_REGEX.test(cliente?.email || '')) return new Response(JSON.stringify({ success: false, error: 'Email inválido' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!PHONE_REGEX.test(cliente?.telefono || '')) return new Response(JSON.stringify({ success: false, error: 'Teléfono inválido (formato +56 9 XXXX XXXX)' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!VALID_REGIONS.includes(cliente?.region)) return new Response(JSON.stringify({ success: false, error: 'Región inválida' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!cliente?.direccion?.trim()) return new Response(JSON.stringify({ success: false, error: 'Dirección requerida' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!['webpay', 'mach', 'transferencia'].includes(pago)) return new Response(JSON.stringify({ success: false, error: 'Método de pago inválido' }), { status: 400, headers: { 'Content-Type': 'application/json' } });

    // Fetch real prices from catalog
    const productos = await getCollection('productos');
    const priceMap = new Map(productos.map(p => [p.id, p.data.precio]));

    let subtotal = 0;
    for (const item of items) {
      const serverPrice = priceMap.get(item.id);
      if (serverPrice === undefined) {
        return new Response(JSON.stringify({ success: false, error: `Producto no encontrado: ${item.id}` }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      if (item.precio !== serverPrice) {
        return new Response(JSON.stringify({ success: false, error: 'Precio inválido. Recarga la página e inténtalo de nuevo.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      if (item.cantidad < 1 || item.cantidad > 99) {
        return new Response(JSON.stringify({ success: false, error: 'Cantidad inválida' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      subtotal += serverPrice * item.cantidad;
    }

    const shipping = subtotal >= SHIPPING_FREE_THRESHOLD ? 0 : SHIPPING_COST;
    const total = subtotal + shipping;

    const ordenId = 'ORD-' + Date.now().toString(36).toUpperCase() + '-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(4, '0');
    const fecha = new Date().toISOString();

    const order = {
      ordenId,
      fecha,
      items: items.map(i => ({ id: i.id, nombre: i.nombre, precio: i.precio, cantidad: i.cantidad, imagen: i.imagen })),
      cliente,
      pago,
      subtotal,
      shipping,
      total,
      estado: 'pendiente' as const,
    };

    console.log('Nuevo pedido:', {
      ordenId,
      items: items.map(i => ({ id: i.id, cantidad: i.cantidad })),
      cliente: redactPII(cliente),
      pago,
      subtotal,
      shipping,
      total,
      fecha,
    });

    // Save order to storage
    saveOrder(order).catch(err => console.error('Order save failed:', err));

    // Send confirmation email (async, don't block response)
    const cartItems: CartItem[] = items.map(i => ({ id: i.id, nombre: i.nombre, precio: i.precio, cantidad: i.cantidad, imagen: i.imagen }));
    sendOrderConfirmationEmail({
      ordenId,
      email: cliente.email,
      nombre: cliente.nombre,
      items: cartItems,
      subtotal,
      shipping,
      total,
      pago,
    }).catch(err => console.error('Email send failed:', err));

    const returnUrl = `${BASE_URL}/gracias?orden=${ordenId}&email=${encodeURIComponent(cliente.email)}&pago=${pago}`;
    const finalUrl = `${BASE_URL}/checkout`;

    if (pago === 'webpay') {
      try {
        const { token, url } = await initWebpayTransaction({
          amount: total,
          buyOrder: ordenId,
          sessionId: crypto.randomUUID(),
          returnUrl,
          finalUrl,
        });
        return new Response(JSON.stringify({
          success: true,
          ordenId,
          redirectUrl: url,
          token,
          message: 'Redirigiendo a Webpay...',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      } catch (err) {
        console.error('Webpay init error:', err);
        return new Response(JSON.stringify({
          success: false,
          error: 'Error al iniciar pago Webpay. Intenta con otro método.',
        }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      }
    }

    if (pago === 'mach') {
      try {
        const { token, url } = await initMachPayment({
          amount: total,
          orderId: ordenId,
          returnUrl,
          finalUrl,
          email: cliente.email,
          phone: cliente.telefono,
          documentNumber: cliente.telefono.replace(/\D/g, '').slice(-8),
        });
        return new Response(JSON.stringify({
          success: true,
          ordenId,
          redirectUrl: url,
          token,
          message: 'Redirigiendo a MACH...',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      } catch (err) {
        console.error('MACH init error:', err);
        return new Response(JSON.stringify({
          success: false,
          error: 'Error al iniciar pago MACH. Intenta con otro método.',
        }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      ordenId,
      redirectUrl: null,
      message: 'Pedido confirmado. Te enviaremos los datos de transferencia por email.',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Error procesando pedido:', error);
    return new Response(JSON.stringify({ success: false, error: 'Error interno del servidor' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};