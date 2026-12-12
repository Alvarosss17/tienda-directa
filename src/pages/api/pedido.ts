import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const prerender = false;
import { initWebpayTransaction, getWebpayFormUrl } from '../../lib/payment/webpay';
import { initMachPayment, getMachPaymentUrl } from '../../lib/payment/mach';
import { sendOrderConfirmationEmail } from '../../lib/email';
import { saveOrder, getOrdersByEmail, updateOrderStatus, updateOrderPayment } from '../../lib/orders';
import type { CartItem } from '../../lib/cart-calc';

const SHIPPING_FREE_THRESHOLD = 30000;
const SHIPPING_COST = 3900;
const VALID_REGIONS = ['arica-parinacota', 'tarapaca', 'antofagasta', 'atacama', 'coquimbo', 'valparaiso', 'metropolitana', 'ohiggins', 'maule', 'nuble', 'biobio', 'araucania', 'los-rios', 'los-lagos', 'aysen', 'magallanes'];

const CITIES_BY_REGION: Record<string, string[]> = {
  'arica-parinacota': ['arica', 'camarones', 'general-lagos', 'putre'],
  'tarapaca': ['iquique', 'alto-hospicio', 'camina', 'colchane', 'huara', 'pica', 'pozo-almonte'],
  'antofagasta': ['antofagasta', 'mejillones', 'sierra-gorda', 'taltal', 'calama', 'ollague', 'san-pedro-de-acatama', 'tocopilla', 'maria-elena'],
  'atacama': ['copiapo', 'caldera', 'tierra-amarilla', 'chanaral', 'diego-de-almagro', 'vallenar', 'freirina', 'huasco', 'alto-del-carmen'],
  'coquimbo': ['la-serena', 'coquimbo', 'ovalle', 'illapel', 'salamanca', 'los-vilos', 'andacollo', 'la-higuera', 'paiguano', 'vicuna', 'monte-patria', 'punitaqui', 'rio-hurtado', 'canela'],
  'valparaiso': ['valparaiso', 'vina-del-mar', 'concon', 'quilpue', 'villa-alemana', 'limache', 'olmue', 'san-antonio', 'algarrobo', 'cartagena', 'el-quisco', 'el-tabo', 'casablanca', 'santo-domingo', 'san-felipe', 'los-andes', 'la-calera', 'la-ligua', 'petorca', 'cabildo', 'papudo', 'zapallar', 'quillota', 'hijuelas', 'la-cruz', 'nogales', 'quintero', 'puchuncavi', 'rapa-nui', 'juan-fernandez'],
  'metropolitana': ['santiago', 'puente-alto', 'maipu', 'las-condes', 'providencia', 'nunoa', 'la-florida', 'penalolen', 'san-bernardo', 'pudahuel', 'renca', 'quinta-normal', 'cerro-navia', 'lo-prado', 'estacion-central', 'cerrillos', 'pedro-aguirre-cerda', 'san-miguel', 'la-cisterna', 'el-bosque', 'la-granja', 'macul', 'san-joaquin', 'la-reina', 'vitacura', 'lo-barnechea', 'huechuraba', 'conchali', 'recoleta', 'independencia', 'quilicura', 'colina', 'lampa', 'tiltil', 'san-jose-de-maipo', 'pirque', 'buin', 'calera-de-tango', 'talagante', 'penaflor', 'isla-de-maipo', 'maria-pinto', 'curacavi', 'alhue', 'melipilla', 'padre-hurtado'],
  'ohiggins': ['rancagua', 'machali', 'requinoa', 'graneros', 'codegua', 'coinco', 'coltauco', 'doniihue', 'malloa', 'mostazal', 'olivar', 'quinta-de-tilcoco', 'san-vicente-de-tagua-tagua', 'pichidegua', 'chimbarongo', 'san-fernando', 'nancagua', 'placilla', 'santa-cruz', 'lolol', 'palmilla', 'peralillo', 'pumanque', 'chepica'],
  'maule': ['talca', 'curico', 'linares', 'maule', 'san-clemente', 'pelarco', 'pencahue', 'rio-claro', 'san-rafael', 'curepto', 'constitucion', 'empedrado', 'retiro', 'parral', 'villa-alegre', 'longavi', 'colbung', 'san-javier'],
  'nuble': ['chillan', 'chillan-viejo', 'bulnes', 'cobquecura', 'coelemu', 'ninhue', 'porozal', 'quillon', 'quirihue', 'san-carlos', 'san-fabian', 'san-ignacio', 'treguaco', 'yungay', 'coihueco', 'el-carmen', 'pinto', 'san-nicolas'],
  'biobio': ['concepcion', 'talcahuano', 'los-angeles', 'san-pedro-de-la-paz', 'hualpen', 'chiguayante', 'tome', 'penco', 'florida', 'hualqui', 'coronel', 'lota', 'lebu', 'arauco', 'curanilahue', 'los-alamos', 'canete', 'contulmo', 'tirua', 'alto-biobio', 'antuco', 'quilleco', 'santa-barbara', 'quilaco', 'mulchen', 'nacimiento', 'negrete', 'san-rosendo', 'laja', 'yumbel', 'cabrero'],
  'araucania': ['temuco', 'padre-las-casas', 'villarrica', 'pucon', 'angol', 'collipulli', 'lautaro', 'nueva-imperial', 'carahue', 'saavedra', 'teodoro-schmidt', 'freire', 'pitrufquen', 'gorbea', 'loncoche', 'cunco', 'melipeuco', 'curarrehue', 'galvarino', 'perquenco'],
  'los-rios': ['valdivia', 'la-union', 'rio-bueno', 'paillaco', 'los-lagos', 'futrono', 'lago-ranco', 'mariquina', 'mafil', 'corral', 'panguipulli'],
  'los-lagos': ['puerto-montt', 'osorno', 'puerto-varas', 'castro', 'ancud', 'quellon', 'chonchi', 'dalcahue', 'puqueldon', 'curaco-de-velez', 'quinchao', 'calbuco', 'cochamo', 'maullin', 'fresia', 'frutillar', 'llanquihue', 'puerto-octay', 'purranque', 'rio-negro', 'san-juan-de-la-costa', 'san-pablo', 'hualaihue', 'palena', 'chaiten', 'futaleufu'],
  'aysen': ['coyhaique', 'puerto-aysen', 'cochrane', 'chile-chico', 'rio-ibanez', 'lago-verde', 'villa-ohiggins', 'tortel', 'guaitcas', 'cisnes'],
  'magallanes': ['punta-arenas', 'puerto-natales', 'porvenir', 'primavera', 'timaukel', 'san-gregorio', 'laguna-blanca', 'rio-verde', 'cabo-de-hornos', 'antartica'],
};
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+56\s?9\s?\d{8}$/;

const BASE_URL = import.meta.env.PUBLIC_SITE_URL || 'http://localhost:4321';

// Rate limiting simple en memoria (por IP y por email)
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minuto
const RATE_LIMIT_MAX_REQUESTS = 10; // 10 requests por ventana
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function rateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count++;
  return true;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}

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

export const GET: APIRoute = async ({ url }) => {
  const email = url.searchParams.get('email');
  if (!email) {
    return new Response(JSON.stringify({ error: 'Email requerido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  // Rate limiting por email en consulta de órdenes
  if (!rateLimit(`email-query:${email.toLowerCase()}`)) {
    return new Response(JSON.stringify({ success: false, error: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
    });
  }
  const orders = await getOrdersByEmail(email);
  return new Response(JSON.stringify({ orders }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const POST: APIRoute = async ({ request }) => {
  // Rate limiting por IP
  const ip = getClientIp(request);
  if (!rateLimit(`ip:${ip}`)) {
    return new Response(JSON.stringify({ success: false, error: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
    });
  }

  try {
    const body = await request.json();

    const { items, cliente, pago } = body as {
      items: Array<{ id: string; nombre: string; precio: number; cantidad: number; imagen?: string }>;
      cliente: { nombre: string; email: string; telefono: string; region: string; direccion: string; comentarios?: string; marketing?: boolean };
      pago: 'webpay' | 'mach' | 'transferencia';
    };

    // Rate limiting por email (para evitar enumeración y spam)
    if (cliente?.email) {
      if (!rateLimit(`email:${cliente.email.toLowerCase()}`)) {
        return new Response(JSON.stringify({ success: false, error: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        });
      }
    }

    // Server-side validation
    if (!items?.length) {
      return new Response(JSON.stringify({ success: false, error: 'Carrito vacío' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (!cliente?.nombre?.trim()) return new Response(JSON.stringify({ success: false, error: 'Nombre requerido' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!EMAIL_REGEX.test(cliente?.email || '')) return new Response(JSON.stringify({ success: false, error: 'Email inválido' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!PHONE_REGEX.test(cliente?.telefono || '')) return new Response(JSON.stringify({ success: false, error: 'Teléfono inválido (formato +56 9 XXXX XXXX)' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!VALID_REGIONS.includes(cliente?.region)) return new Response(JSON.stringify({ success: false, error: 'Región inválida' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (!cliente?.ciudad?.trim()) return new Response(JSON.stringify({ success: false, error: 'Ciudad requerida' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    const ciudadKey = cliente.ciudad.trim().toLowerCase().replace(/\s+/g, '-').replace(/[áéíóúñ]/g, (c) => ({ á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ñ: 'n' }[c]));
    if (!CITIES_BY_REGION[cliente.region]?.includes(ciudadKey)) return new Response(JSON.stringify({ success: false, error: 'Ciudad inválida para la región seleccionada' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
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

    const ordenId = 'ORD-' + crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();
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

    // Idempotency key from cart + cliente + pago
    const idempotencyKey = await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode(JSON.stringify({ items, cliente, pago }))
    ).then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32));

    // Check for existing order with same idempotency key
    const existing = await getOrdersByEmail(cliente.email);
    const duplicate = existing.find(o => o.token === idempotencyKey);
    if (duplicate) {
      console.log('Duplicate order detected, returning existing:', duplicate.ordenId);
      return new Response(JSON.stringify({
        success: true,
        ordenId: duplicate.ordenId,
        redirectUrl: duplicate.pago === 'webpay' || duplicate.pago === 'mach' ? null : null,
        message: 'Pedido ya procesado',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    // Save order to DB BEFORE initiating payment
    await saveOrder(order);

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

    const returnUrl = `${BASE_URL}/gracias?orden=${ordenId}&email=${encodeURIComponent(cliente.email)}&pago=${pago}`;
    const finalUrl = `${BASE_URL}/checkout`;

    let paymentToken: string | undefined;
    let redirectUrl: string | null = null;

    if (pago === 'webpay') {
      try {
        const { token, url } = await initWebpayTransaction({
          amount: total,
          buyOrder: ordenId,
          sessionId: crypto.randomUUID(),
          returnUrl,
          finalUrl,
        });
        paymentToken = token;
        redirectUrl = url;
        await updateOrderPayment(ordenId, token, token);
      } catch (err) {
        console.error('Webpay init error:', err);
        await updateOrderStatus(ordenId, 'cancelado');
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
        paymentToken = token;
        redirectUrl = url;
        await updateOrderPayment(ordenId, token);
      } catch (err) {
        console.error('MACH init error:', err);
        await updateOrderStatus(ordenId, 'cancelado');
        return new Response(JSON.stringify({
          success: false,
          error: 'Error al iniciar pago MACH. Intenta con otro método.',
        }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      }
    }

    // Store idempotency key if we got a payment token
    if (paymentToken) {
      await updateOrderPayment(ordenId, paymentToken);
    }

    // Send confirmation email (async)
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

    if (redirectUrl) {
      return new Response(JSON.stringify({
        success: true,
        ordenId,
        redirectUrl,
        token: paymentToken,
        message: pago === 'webpay' ? 'Redirigiendo a Webpay...' : 'Redirigiendo a MACH...',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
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