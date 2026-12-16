import type { APIRoute } from 'astro';
import { sendNewsletterConfirmationEmail } from '../../lib/email';
import { saveSubscription, confirmSubscription } from '../../lib/newsletter';
import { checkRateLimit, getClientIp, RATE_LIMITS } from '../../lib/rate-limit';

export const prerender = false;

const BASE_URL = import.meta.env.PUBLIC_SITE_URL || 'http://localhost:4321';

function makeToken(): string {
  const buf = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
}

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`ip:${ip}`, RATE_LIMITS.newsletter);
  if (!rl.allowed) {
    return new Response(JSON.stringify({ error: 'Demasiadas solicitudes. Intenta de nuevo más tarde.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter || 60) },
    });
  }

  try {
    const formData = await request.formData();
    const email = formData.get('email')?.toString().trim() || '';

    if (!email) {
      return new Response(JSON.stringify({ error: 'Email obligatorio' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(JSON.stringify({ error: 'Email inválido' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const token = makeToken();
    await saveSubscription(email.toLowerCase(), token);

    const emailSent = await sendNewsletterConfirmationEmail({ email, token });
    if (!emailSent) {
      return new Response(JSON.stringify({ error: 'No se pudo enviar el correo de confirmación. Intenta de nuevo más tarde.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true, message: 'Revisa tu correo para confirmar la suscripción' }), {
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

export const GET: APIRoute = async ({ url }) => {
  const token = url.searchParams.get('token');
  if (!token) {
    return new Response(JSON.stringify({ error: 'Token faltante' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const confirmed = await confirmSubscription(token);
  if (!confirmed) {
    return new Response(JSON.stringify({ error: 'Token inválido o ya confirmado' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ success: true, message: 'Suscripción confirmada correctamente' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
