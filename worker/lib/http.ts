export const SESSION_COOKIE_NAME = 'ge_rp_sid';
const DEFAULT_MAX_JSON_BYTES = 64 * 1024;

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: HeadersInit = {}
): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'no-store');
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  extraHeaders: HeadersInit = {}
): Response {
  return jsonResponse({ error: message, code }, status, extraHeaders);
}

export async function readBoundedText(
  request: Request,
  maxBytes = DEFAULT_MAX_JSON_BYTES
): Promise<{ ok: true; text: string } | { ok: false; response: Response }> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength && Number(contentLength) > maxBytes) {
    return {
      ok: false,
      response: errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request payload exceeds size limit.'),
    };
  }

  if (!request.body) {
    return { ok: true, text: '' };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return {
        ok: false,
        response: errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request payload exceeds size limit.'),
      };
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder().decode(merged) };
}

export async function readJsonBody<T>(
  request: Request,
  maxBytes = DEFAULT_MAX_JSON_BYTES
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  const bounded = await readBoundedText(request, maxBytes);
  if (!bounded.ok) return bounded;
  if (!bounded.text.trim()) {
    return {
      ok: false,
      response: errorResponse(400, 'EMPTY_BODY', 'Request JSON body is required.'),
    };
  }

  try {
    return { ok: true, data: JSON.parse(bounded.text) as T };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'INVALID_JSON', 'Malformed JSON body.'),
    };
  }
}

export function getCookie(request: Request, cookieName: string): string | null {
  const raw = request.headers.get('Cookie');
  if (!raw) return null;

  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === cookieName) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function isHttpsRequest(request: Request): boolean {
  const url = new URL(request.url);
  if (url.protocol === 'https:') return true;
  const forwarded = request.headers.get('X-Forwarded-Proto')?.split(',')[0]?.trim().toLowerCase();
  return forwarded === 'https';
}

export function resolveAllowedOrigins(env: Env, requestUrl: URL): Set<string> {
  const allowed = new Set<string>([requestUrl.origin]);
  const rawList = String(env.ALLOWED_ORIGINS ?? '').trim();
  if (!rawList) return allowed;

  for (const item of rawList.split(',')) {
    const clean = item.trim();
    if (!clean) continue;
    try {
      allowed.add(new URL(clean).origin);
    } catch {
      // Ignore malformed origin config values cleanly
    }
  }
  return allowed;
}

export function enforceCorsAndOrigin(request: Request, env: Env): Response | null {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const originHeader = request.headers.get('Origin')?.trim() || '';
  const isNonBrowserProtocol =
    url.pathname.startsWith('/api/webhooks/') || url.pathname.startsWith('/api/game/');

  if (isNonBrowserProtocol && method !== 'OPTIONS') {
    return null;
  }

  const allowedOrigins = resolveAllowedOrigins(env, url);

  if (method === 'OPTIONS') {
    if (!originHeader || !allowedOrigins.has(originHeader)) {
      return errorResponse(403, 'CORS_ORIGIN_DENIED', 'Origin is not permitted for CORS preflight.');
    }
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': originHeader,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      },
    });
  }

  if (
    originHeader &&
    (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') &&
    !allowedOrigins.has(originHeader)
  ) {
    return errorResponse(
      403,
      'CORS_ORIGIN_DENIED',
      'Cross-origin state-changing request rejected.'
    );
  }

  return null;
}

export function applySecurityAndCorsHeaders(
  response: Response,
  request: Request,
  env: Env,
  requestId?: string
): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (requestId) {
    headers.set('X-Request-Id', requestId);
  }
  if (isHttpsRequest(request)) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  const url = new URL(request.url);
  const originHeader = request.headers.get('Origin')?.trim() || '';
  const isBrowserApi =
    url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/api/webhooks/') &&
    !url.pathname.startsWith('/api/game/');

  if (isBrowserApi && originHeader) {
    const allowed = resolveAllowedOrigins(env, url);
    if (allowed.has(originHeader)) {
      headers.set('Access-Control-Allow-Origin', originHeader);
      headers.set('Access-Control-Allow-Credentials', 'true');
      headers.append('Vary', 'Origin');
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function buildSessionCookie(
  request: Request,
  token: string,
  maxAgeSec: number
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
  ];
  if (isHttpsRequest(request)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
