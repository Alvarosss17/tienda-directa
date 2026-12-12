import type { APIMiddleware } from 'astro';

export const onRequest: APIMiddleware = async (context, next) => {
  const response = await next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com/",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com/",
      "img-src 'self' data: https:",
      "font-src 'self' https://fonts.gstatic.com/",
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );

  return response;
};
