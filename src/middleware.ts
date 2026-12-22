import type { MiddlewareHandler } from 'astro';

const ADMIN_PATHS = ['/admin', '/admin/', '/api/admin'];
const IS_PRODUCTION = import.meta.env.PROD === true || import.meta.env.NODE_ENV === 'production';
const CSRF_SECRET = import.meta.env.CSRF_SECRET || (!IS_PRODUCTION ? 'dev-secret-change-in-production' : undefined);
const CSRF_COOKIE = 'csrf_token';
const SESSION_SECRET = import.meta.env.SESSION_SECRET || import.meta.env.CSRF_SECRET || (!IS_PRODUCTION ? 'dev-secret-change-in-production' : undefined);
const SESSION_COOKIE = 'admin_session';
const SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutes

function makeNonce(): string {
  const buf = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
}

// Rate limiting de intentos fallidos de login admin (por IP) - usando Vercel KV
import { checkRateLimit, RATE_LIMITS } from './lib/rate-limit';

async function checkAdminFailLimit(ip: string): Promise<boolean> {
  const result = await checkRateLimit(`ip:${ip}`, RATE_LIMITS.adminLogin);
  return result.allowed;
}

async function recordAdminFail(ip: string): Promise<void> {
  // The checkRateLimit already increments the counter
  // This function is kept for compatibility but is now a no-op
}

async function validateAdminSession(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`));
  if (!match) return false;

  const [payload, sig] = match[1].split('.');
  if (!payload || !sig) return false;

  const [role, expiryStr] = payload.split(':');
  if (role !== 'admin' || !expiryStr) return false;

  const expiry = parseInt(expiryStr, 10);
  if (Date.now() > expiry) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedSig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const expectedHex = Array.from(new Uint8Array(expectedSig)).map(b => b.toString(16).padStart(2, '0')).join('');
  return sig === expectedHex;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}

function getCsrfSecret(): string {
  if (!CSRF_SECRET) {
    return 'dev-secret-change-in-production';
  }
  return CSRF_SECRET;
}

async function getCsrfToken(request: Request): Promise<string> {
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.match(new RegExp(`${CSRF_COOKIE}=([^;]+)`));
  if (match) return match[1];

  // Generate new token
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getCsrfSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const token = crypto.randomUUID();
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(token));
  const sigHex = Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
  return `${token}.${sigHex}`;
}

async function validateCsrfToken(request: Request, token: string): Promise<boolean> {
  const [uuid, sig] = token.split('.');
  if (!uuid || !sig) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getCsrfSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedSig = await crypto.subtle.sign('HMAC', key, encoder.encode(uuid));
  const expectedHex = Array.from(new Uint8Array(expectedSig)).map(b => b.toString(16).padStart(2, '0')).join('');
  return sig === expectedHex;
}

export const onRequest: MiddlewareHandler = async (context, next) => {
  const { request, url } = context;

  // Generate CSP nonce BEFORE page renders so nonce={cspNonce} works in layouts/components
  const nonce = makeNonce();
  context.locals.cspNonce = nonce;

  // Protect admin routes (except login endpoint)
  if (ADMIN_PATHS.some(path => url.pathname.startsWith(path)) && !url.pathname.startsWith('/api/admin/login')) {
    const ip = getClientIp(request);
    if (!await checkAdminFailLimit(ip)) {
      const rl = await checkRateLimit(`ip:${ip}`, RATE_LIMITS.adminLogin);
      return new Response('Demasiados intentos. Intenta de nuevo más tarde.', {
        status: 429,
        headers: { 'Content-Type': 'text/plain', 'Retry-After': String(rl.retryAfter || 900) },
      });
    }
    if (!await validateAdminSession(request)) {
      await checkRateLimit(`ip:${ip}`, RATE_LIMITS.adminLogin); // increment counter on failed attempt
      return new Response('Unauthorized', {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // CSRF protection for state-changing methods
  const method = request.method.toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    // Skip CSRF for webhooks/payment callbacks (they come from external providers)
    const isPaymentCallback = url.pathname.startsWith('/api/pago/');
    const isCron = url.pathname.startsWith('/api/cron/');
    const isNewsletter = url.pathname === '/api/newsletter';
    if (!isPaymentCallback && !isCron && !isNewsletter) {
      const cookieHeader = request.headers.get('Cookie') || '';
      const submittedToken = cookieHeader.match(new RegExp(`${CSRF_COOKIE}=([^;]+)`))?.[1];

      // Also check header for SPA submissions
      const headerToken = request.headers.get('X-CSRF-Token');

      const tokenToValidate = headerToken || submittedToken;
      if (!tokenToValidate || !await validateCsrfToken(request, tokenToValidate)) {
        return new Response(JSON.stringify({ error: 'CSRF token invalid' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }
  }

  const response = await next();

  response.headers.set('X-CSP-Nonce', nonce);

  // Set CSRF cookie if not present
  const cookieHeader = request.headers.get('Cookie') || '';
  if (!cookieHeader.includes(`${CSRF_COOKIE}=`)) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(getCsrfSecret()),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const token = crypto.randomUUID();
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(token));
    const sigHex = Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
    const fullToken = `${token}.${sigHex}`;
    response.headers.append('Set-Cookie', `${CSRF_COOKIE}=${fullToken}; Path=/; SameSite=Strict; Secure; HttpOnly`);
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}' https://www.googletagmanager.com/`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com/",
      "img-src 'self' data: https:",
      "font-src 'self' https://fonts.gstatic.com/ data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );

  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  response.headers.set(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=(), payment=(), usb=()'
  );
  response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');

  return response;
};
