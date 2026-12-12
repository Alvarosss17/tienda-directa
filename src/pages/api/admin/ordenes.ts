import type { APIRoute } from 'astro';
import { sql } from '@vercel/postgres';
import { initTable } from '../../../lib/orders';

export const prerender = false;

const VALID_ESTADOS = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'] as const;

export const PATCH: APIRoute = async ({ request }) => {
  await initTable();
  try {
    const body = await request.json();
    const { ordenId, estado } = body as { ordenId: string; estado: string };

    if (!ordenId || !estado) {
      return new Response(JSON.stringify({ error: 'ordenId y estado son requeridos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!VALID_ESTADOS.includes(estado as typeof VALID_ESTADOS[number])) {
      return new Response(JSON.stringify({ error: 'Estado inválido' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const result = await sql`
      UPDATE orders
      SET estado = ${estado}
      WHERE orden_id = ${ordenId}
    `;

    if (result.rowCount === 0) {
      return new Response(JSON.stringify({ error: 'Orden no encontrada' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true, ordenId, estado }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    return new Response(JSON.stringify({ error: 'Error interno del servidor' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};