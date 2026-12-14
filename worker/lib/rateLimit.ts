import { errorResponse } from './http';

export interface RateLimitPolicy {
  scope: string;
  limit: number;
  windowSeconds: number;
}

export function getClientIdentifier(request: Request, suffix?: string): string {
  const cfIp = request.headers.get('CF-Connecting-IP')?.trim();
  const forwarded = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
  const testClient = request.headers.get('X-Test-Client-IP')?.trim();
  const ip = cfIp || forwarded || testClient || 'local-client';
  return suffix ? `${ip}:${suffix}` : ip;
}

export async function enforceRateLimit(
  db: D1Database,
  request: Request,
  policy: RateLimitPolicy,
  subjectSuffix?: string
): Promise<{ allowed: true; remaining: number } | { allowed: false; response: Response }> {
  const nowMs = Date.now();
  const nextResetMs = nowMs + policy.windowSeconds * 1000;
  const clientKey = getClientIdentifier(request, subjectSuffix);
  const bucketKey = `${policy.scope}:${clientKey}`;

  const row = await db
    .prepare(
      `INSERT INTO rate_limits (bucket_key, count, window_reset_ms)
       VALUES (?1, 1, ?2)
       ON CONFLICT(bucket_key) DO UPDATE SET
         count = CASE
           WHEN rate_limits.window_reset_ms <= ?3 THEN 1
           ELSE rate_limits.count + 1
         END,
         window_reset_ms = CASE
           WHEN rate_limits.window_reset_ms <= ?3 THEN ?2
           ELSE rate_limits.window_reset_ms
         END
       RETURNING count, window_reset_ms`
    )
    .bind(bucketKey, nextResetMs, nowMs)
    .first<{ count: number; window_reset_ms: number }>();

  const count = row?.count ?? 1;
  const resetMs = row?.window_reset_ms ?? nextResetMs;

  if (count > policy.limit) {
    const retryAfterSec = Math.max(1, Math.ceil((resetMs - nowMs) / 1000));
    return {
      allowed: false,
      response: errorResponse(
        429,
        'RATE_LIMITED',
        'Too many requests. Please wait and try again shortly.',
        {
          'Retry-After': String(retryAfterSec),
          'X-RateLimit-Limit': String(policy.limit),
          'X-RateLimit-Remaining': '0',
        }
      ),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, policy.limit - count),
  };
}
