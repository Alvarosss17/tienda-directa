import type { APIRoute } from 'astro';

export const prerender = false;

const ADMIN_PASSWORD = import.meta.env.ADMIN_PASSWORD;
const IS_PRODUCTION = import.meta.env.PROD === 'true' || import.meta.env.NODE_ENV === 'production';
const SESSION_SECRET = import.meta.env.SESSION_SECRET || import.meta.env.CSRF_SECRET || (!IS_PRODUCTION ? 'dev-secret-change-in-production' : undefined);
const SESSION_COOKIE = 'admin_session';
const SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutes

function signPayload(payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = crypto.subtle.importKey(
    'raw',
    encoder.encode(SESSION_SECRET || 'dev-secret-change-in-production'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return new Promise((resolve, reject) => {
    crypto.subtle.sign('HMAC', key, encoder.encode(payload)).then((sig) => {
      const sigHex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
      resolve(`${payload}.${sigHex}`);
    }).catch(reject);
  });
}

export const POST: APIRoute = async ({ request }) => {
  if (!ADMIN_PASSWORD) {
    return new Response(JSON.stringify({ error: 'Admin not configured' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  try {
    const { password } = await request.json() as { password?: string };
    if (!password || password !== ADMIN_PASSWORD) {
      return new Response(JSON.stringify({ error: 'Credenciales inválidas' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
    }

    const expiry = Date.now() + SESSION_TTL_MS;
    const payload = `admin:${expiry}`;
    const signed = await signPayload(payload);

    const cookie = `${SESSION_COOKIE}=${signed}; Path=/; SameSite=Strict; Secure; HttpOnly; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;

    return new Response(
      JSON.stringify({ success: true, message: 'Sesión iniciada' }),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie } }
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Error interno' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
};

export const DELETE: APIRoute = async () => {
  const cookie = `${SESSION_COOKIE}=; Path=/; SameSite=Strict; Secure; HttpOnly; Max-Age=0`;
  return new Response(JSON.stringify({ success: true }), { status: 200, headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie } });
};

export const GET: APIRoute = async () => {
  return new Response(JSON.stringify({ error: 'Use POST to login' }), { status: 405, headers: { 'Content-Type': 'application/json' } });
};
