import type { APIRoute } from 'astro';
import { commitWebpayTransaction } from '../../../lib/payment/webpay';
import { updateOrderPayment, updateOrderStatus, getOrder } from '../../../lib/orders';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const token = url.searchParams.get('token_ws') || url.searchParams.get('TBK_TOKEN');
  const ordenId = url.searchParams.get('orden') || '';

  if (!token) {
    return new Response(
      `<html><body><h1>Error: Token faltante</h1><a href="/checkout">Volver al checkout</a></body></html>`,
      { status: 400, headers: { 'Content-Type': 'text/html' } }
    );
  }
  if (!ordenId) {
    return new Response(
      `<html><body><h1>Error: Orden faltante</h1><a href="/checkout">Volver al checkout</a></body></html>`,
      { status: 400, headers: { 'Content-Type': 'text/html' } }
    );
  }

  // Verificar que la orden existe y el token corresponde
  const order = await getOrder(ordenId);
  if (!order) {
    return new Response(
      `<html><body><h1>Error: Orden no encontrada</h1><a href="/checkout">Volver al checkout</a></body></html>`,
      { status: 404, headers: { 'Content-Type': 'text/html' } }
    );
  }
  if (order.token && order.token !== token) {
    return new Response(
      `<html><body><h1>Error: Token no coincide con la orden</h1><a href="/checkout">Volver al checkout</a></body></html>`,
      { status: 403, headers: { 'Content-Type': 'text/html' } }
    );
  }
  if (order.estado === 'pagado') {
    return new Response(
      `<html><body><h1>Orden ya pagada</h1><a href="/gracias?orden=${ordenId}&pago=webpay">Ver confirmación</a></body></html>`,
      { status: 200, headers: { 'Content-Type': 'text/html' } }
    );
  }

  try {
    const result = await commitWebpayTransaction(token);

    if (result.status === 'AUTHORIZED') {
      console.log('Webpay authorized:', { ordenId, token, amount: result.amount, authCode: result.authorizationCode });
      await updateOrderPayment(ordenId, token, token);
      return new Response(
        `<html><body><h1>✅ Pago autorizado</h1><p>Tu pedido <strong>${ordenId}</strong> fue confirmado.</p><a href="/gracias?orden=${ordenId}&pago=webpay&token=${token}&token_ws=${token}">Ver confirmación</a></body></html>`,
        { status: 200, headers: { 'Content-Type': 'text/html' } }
      );
    } else {
      console.log('Webpay failed:', { ordenId, token, status: result.status, responseCode: result.responseCode });
      await updateOrderStatus(ordenId, 'cancelado');
      return new Response(
        `<html><body><h1>❌ Pago rechazado</h1><p>El pago no fue autorizado (código: ${result.responseCode}).</p><a href="/checkout">Reintentar</a></body></html>`,
        { status: 200, headers: { 'Content-Type': 'text/html' } }
      );
    }
  } catch (err) {
    console.error('Webpay commit error:', err);
    return new Response(
      `<html><body><h1>⚠️ Error procesando pago</h1><p>${err instanceof Error ? err.message : 'Error desconocido'}</p><a href="/checkout">Volver al checkout</a></body></html>`,
      { status: 500, headers: { 'Content-Type': 'text/html' } }
    );
  }
};

export const POST: APIRoute = async ({ request }) => {
  return GET(request as any);
};