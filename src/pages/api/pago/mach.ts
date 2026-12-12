import type { APIRoute } from 'astro';
import { commitMachPayment } from '../../../lib/payment/mach';
import { updateOrderPayment, updateOrderStatus } from '../../../lib/orders';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const token = url.searchParams.get('token');
  const ordenId = url.searchParams.get('orden') || '';

  if (!token) {
    return new Response(
      `<html><body><h1>Error: Token faltante</h1><a href="/checkout">Volver al checkout</a></body></html>`,
      { status: 400, headers: { 'Content-Type': 'text/html' } }
    );
  }

  try {
    const result = await commitMachPayment(token);

    if (result.status === 'AUTHORIZED') {
      console.log('MACH authorized:', { ordenId, token, amount: result.amount, authCode: result.authorizationCode });
      await updateOrderPayment(ordenId, token);
      return new Response(
        `<html><body><h1>✅ Pago autorizado</h1><p>Tu pedido <strong>${ordenId}</strong> fue confirmado.</p><a href="/gracias?orden=${ordenId}&pago=mach&token=${token}">Ver confirmación</a></body></html>`,
        { status: 200, headers: { 'Content-Type': 'text/html' } }
      );
    } else {
      console.log('MACH failed:', { ordenId, token, status: result.status, responseCode: result.responseCode });
      await updateOrderStatus(ordenId, 'cancelado');
      return new Response(
        `<html><body><h1>❌ Pago rechazado</h1><p>El pago no fue autorizado.</p><a href="/checkout">Reintentar</a></body></html>`,
        { status: 200, headers: { 'Content-Type': 'text/html' } }
      );
    }
  } catch (err) {
    console.error('MACH commit error:', err);
    return new Response(
      `<html><body><h1>⚠️ Error procesando pago</h1><p>${err instanceof Error ? err.message : 'Error desconocido'}</p><a href="/checkout">Volver al checkout</a></body></html>`,
      { status: 500, headers: { 'Content-Type': 'text/html' } }
    );
  }
};

export const POST: APIRoute = async ({ request }) => {
  return GET(request as any);
};