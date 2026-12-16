import { Redis } from '@upstash/redis';

/**
 * Rate limiter using Upstash Redis for distributed rate limiting.
 * Works across multiple instances and persists across deployments.
 * Requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN env vars.
 */
export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  prefix?: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfter?: number;
}

const DEFAULT_PREFIX = 'ratelimit';

// Lazy initialization to handle missing env vars in development
let redis: Redis | null = null;

function getRedis(): Redis {
  if (!redis) {
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

    if (!url || !token) {
      throw new Error('Redis credentials not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL/KV_REST_API_TOKEN for Vercel KV compatibility)');
    }

    redis = new Redis({ url, token });
  }
  return redis;
}

export async function checkRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const prefix = config.prefix || DEFAULT_PREFIX;
  const fullKey = `${prefix}:${key}`;
  const now = Date.now();
  const windowSec = Math.ceil(config.windowMs / 1000);
  const resetAt = now + config.windowMs;

  console.log('[RATE_LIMIT] Checking', key, 'config', config);

  try {
    const client = getRedis();

    // Use a sliding window with sorted set for precise rate limiting
    // Remove expired entries (older than window start)
    const windowStart = now - config.windowMs;
    await client.zremrangebyscore(fullKey, 0, windowStart);

    // Count current requests in window
    const count = await client.zcard(fullKey);

    if (count >= config.maxRequests) {
      // Get oldest entry to calculate retry-after
      const oldest = await client.zrange(fullKey, 0, 0, { withScores: true }) as Array<{ score: string }>;
      const oldestTime = oldest.length > 0 ? parseInt(oldest[0].score) : now;
      const retryAfter = Math.ceil((oldestTime + config.windowMs - now) / 1000);

      return {
        allowed: false,
        remaining: 0,
        resetAt: oldestTime + config.windowMs,
        retryAfter,
      };
    }

    // Add current request with timestamp as score
    await client.zadd(fullKey, { score: now, member: `${now}:${crypto.randomUUID()}` });
    await client.expire(fullKey, windowSec + 1);

    return {
      allowed: true,
      remaining: config.maxRequests - count - 1,
      resetAt,
    };
  } catch (error) {
    // Fail open on Redis errors (don't block legitimate requests if Redis is down)
    console.error('Rate limit Redis error:', error);
    return {
      allowed: true,
      remaining: config.maxRequests,
      resetAt,
    };
  }
}

/**
 * Simple fixed-window rate limit (less precise but faster)
 * Use for high-traffic endpoints where precision is less critical
 */
export async function checkRateLimitFixed(
  key: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const prefix = config.prefix || DEFAULT_PREFIX;
  const fullKey = `${prefix}:${key}`;
  const windowSec = Math.ceil(config.windowMs / 1000);
  const now = Date.now();
  const windowStart = Math.floor(now / config.windowMs) * config.windowMs;
  const resetAt = windowStart + config.windowMs;

  try {
    const client = getRedis();
    const count = await client.incr(fullKey);

    if (count === 1) {
      await client.expire(fullKey, windowSec);
    }

    if (count > config.maxRequests) {
      const ttl = await client.ttl(fullKey);
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter: ttl > 0 ? ttl : windowSec,
      };
    }

    return {
      allowed: true,
      remaining: config.maxRequests - count,
      resetAt,
    };
  } catch (error) {
    console.error('Rate limit Redis error:', error);
    return {
      allowed: true,
      remaining: config.maxRequests,
      resetAt,
    };
  }
}

/**
 * Get client IP from request headers
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp;
  return 'unknown';
}

/**
 * Rate limit configs for different endpoints
 */
export const RATE_LIMITS = {
  // Admin login: 5 attempts per 15 minutes per IP
  adminLogin: { maxRequests: 5, windowMs: 15 * 60 * 1000, prefix: 'admin-login' },

  // Order creation: 10 requests per minute per IP
  orderCreate: { maxRequests: 10, windowMs: 60 * 1000, prefix: 'order-create' },

  // Order query by email: 30 requests per minute per email
  orderQuery: { maxRequests: 30, windowMs: 60 * 1000, prefix: 'order-query' },

  // Newsletter signup: 5 requests per minute per IP
  newsletter: { maxRequests: 5, windowMs: 60 * 1000, prefix: 'newsletter' },

  // Contact form: 10 requests per hour per IP
  contact: { maxRequests: 10, windowMs: 60 * 60 * 1000, prefix: 'contact' },

  // Payment callbacks (webhooks): higher limit
  paymentCallback: { maxRequests: 100, windowMs: 60 * 1000, prefix: 'payment-cb' },
} as const;