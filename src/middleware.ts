import type { APIMiddleware } from 'astro';

const ADMIN_PATHS = ['/admin', '/admin/', '/api/admin'];
const ADMIN_PASSWORD = import.meta.env.ADMIN_PASSWORD;
const IS_PRODUCTION = import.meta.env.PROD === 'true' || import.meta.env.NODE_ENV === 'production';
const CSRF_SECRET = import.meta.env.CSRF_SECRET || (!IS_PRODUCTION ? 'dev-secret-change-in-production' : undefined);
const CSRF_COOKIE = 'csrf_token';

// Rate limiting de intentos fallidos de auth admin (por IP)
const ADMIN_FAIL_WINDOW_MS = 15 * 60 * 1000; // 15 min
const ADMIN_FAIL_MAX = 5;
const adminFailMap = new Map<string, { count: number; resetAt: number }>();

function checkAdminFailLimit(ip: string): boolean {
  const now = Date.now();
  const entry = adminFailMap.get(ip);
  if (!entry || now > entry.resetAt) {
    adminFailMap.set(ip, { count: 1, resetAt: now + ADMIN_FAIL_WINDOW_MS });
    return true;
  }
  if (entry.count >= ADMIN_FAIL_MAX) return false;
  entry.count++;
  return true;
}

function recordAdminFail(ip: string): void {
  const now = Date.now();
  const entry = adminFailMap.get(ip);
  if (!entry || now > entry.resetAt) {
    adminFailMap.set(ip, { count: 1, resetAt: now + ADMIN_FAIL_WINDOW_MS });
  } else {
    entry.count++;
  }
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}

function makeNonce(): string {
  const buf = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
}

function getCsrfSecret(): string {
  if (!CSRF_SECRET) {
    return 'dev-secret-change-in-production';
  }
  return CSRF_SECRET;
}

function checkAdminAuth(request: Request): boolean {
  if (!ADMIN_PASSWORD) return false;

  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Basic ')) return false;

  const credentials = atob(authHeader.slice(6));
  const [, password] = credentials.split(':');
  return password === ADMIN_PASSWORD;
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

export const onRequest: APIMiddleware = async (context, next) => {
  const { request, url } = context;
  const nonce = makeNonce();

  // Protect admin routes
  if (ADMIN_PATHS.some(path => url.pathname.startsWith(path))) {
    const ip = getClientIp(request);
    if (!checkAdminFailLimit(ip)) {
      return new Response('Demasiados intentos. Intenta de nuevo más tarde.', {
        status: 429,
        headers: { 'Content-Type': 'text/plain', 'Retry-After': '900' },
      });
    }
    if (!checkAdminAuth(request)) {
      recordAdminFail(ip);
      return new Response('Unauthorized', {
        status: 401,
        headers: {
          'WWW-Authenticate': 'Basic realm="Admin Area"',
          'Content-Type': 'text/plain',
        },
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
    response.headers.append('Set-Cookie', `${CSRF_COOKIE}=${fullToken}; Path=/; SameSite=Strict; Secure`);
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' https://www.googletagmanager.com/",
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

  return response;
};
