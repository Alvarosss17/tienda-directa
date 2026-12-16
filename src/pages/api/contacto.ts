import type { APIRoute } from 'astro';
import { sendContactNotificationEmail } from '../../lib/email';
import { checkRateLimit, getClientIp, RATE_LIMITS } from '../../lib/rate-limit';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`ip:${ip}`, RATE_LIMITS.contact);
  if (!rl.allowed) {
    return new Response(JSON.stringify({ error: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter || 3600) },
    });
  }

  try {
    const formData = await request.formData();
    const data = {
      nombre: formData.get('nombre')?.toString().trim() || '',
      email: formData.get('email')?.toString().trim() || '',
      asunto: formData.get('asunto')?.toString() || '',
      mensaje: formData.get('mensaje')?.toString().trim() || '',
    };

    if (!data.nombre || !data.email || !data.asunto || !data.mensaje) {
      return new Response(JSON.stringify({ error: 'Todos los campos son obligatorios' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      return new Response(JSON.stringify({ error: 'Email inválido' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    console.log('📧 Nuevo contacto:', data);

    sendContactNotificationEmail(data).catch(err => console.error('Email send failed:', err));

    return new Response(JSON.stringify({ success: true, message: 'Mensaje enviado correctamente' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Error interno del servidor' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};