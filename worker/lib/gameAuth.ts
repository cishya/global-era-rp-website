import { hmacSha256Hex, sha256Hex, timingSafeEqualStrings } from './crypto';
import { errorResponse } from './http';
import { enforceRateLimit } from './rateLimit';

export const GAME_S2S_MAX_SKEW_SECONDS = 300;
const MIN_SECRET_LENGTH = 24;

export interface GameServerAuthContext {
  serverId: string;
  keyId: string | null;
  matchedSecretSlot: 'primary' | 'next';
  nonce: string;
  timestampSec: number;
}

export async function buildGameS2SCanonicalString(params: {
  timestamp: string;
  nonce: string;
  serverId: string;
  method: string;
  pathWithQuery: string;
  rawBody: string;
}): Promise<string> {
  const bodyHash = await sha256Hex(params.rawBody);
  return [
    params.timestamp,
    params.nonce,
    params.serverId,
    params.method.toUpperCase(),
    params.pathWithQuery,
    bodyHash,
  ].join('\n');
}

export async function signGameS2SRequest(params: {
  secret: string;
  serverId: string;
  method: string;
  pathWithQuery: string;
  rawBody?: string;
  timestampSec?: number;
  nonce?: string;
  keyId?: string;
}): Promise<Record<string, string>> {
  const timestamp = String(params.timestampSec ?? Math.floor(Date.now() / 1000));
  const nonce = params.nonce ?? `n_${crypto.randomUUID().replace(/-/g, '')}`;
  const canonical = await buildGameS2SCanonicalString({
    timestamp,
    nonce,
    serverId: params.serverId,
    method: params.method,
    pathWithQuery: params.pathWithQuery,
    rawBody: params.rawBody ?? '',
  });
  const mac = await hmacSha256Hex(params.secret, canonical);
  return {
    'X-GE-Server-Id': params.serverId,
    'X-GE-Timestamp': timestamp,
    'X-GE-Nonce': nonce,
    'X-GE-Signature': `v1=${mac}`,
    ...(params.keyId ? { 'X-GE-Key-Id': params.keyId } : {}),
  };
}

function extractV1HexSignature(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  const match = /^v1=([0-9a-f]{64})$/i.exec(trimmed);
  return match ? match[1].toLowerCase() : null;
}

export function isGameIntegrationEnabled(env: Env): boolean {
  return env.GAME_INTEGRATION_ENABLED?.trim() === 'true';
}

export async function requireGameServerAuth(
  request: Request,
  env: Env,
  rawBody: string,
  rateScope = 'game:s2s'
): Promise<{ ok: true; auth: GameServerAuthContext } | { ok: false; response: Response }> {
  if (!isGameIntegrationEnabled(env)) {
    return {
      ok: false,
      response: errorResponse(
        503,
        'GAME_INTEGRATION_DISABLED',
        'Game server fulfillment integration is disabled until configured and tested with Bort Studios developers.'
      ),
    };
  }

  const primarySecret = env.GAME_SERVER_HMAC_SECRET?.trim() || '';
  const nextSecret = env.GAME_SERVER_HMAC_SECRET_NEXT?.trim() || '';
  const hasPrimary = primarySecret.length >= MIN_SECRET_LENGTH;
  const hasNext = nextSecret.length >= MIN_SECRET_LENGTH;

  if (!hasPrimary && !hasNext) {
    return {
      ok: false,
      response: errorResponse(
        503,
        'GAME_CREDENTIALS_NOT_CONFIGURED',
        'Game server HMAC credentials are not configured on the website backend.'
      ),
    };
  }

  const serverId = request.headers.get('X-GE-Server-Id')?.trim() || '';
  if (!/^[A-Za-z0-9._:-]{2,64}$/.test(serverId)) {
    return {
      ok: false,
      response: errorResponse(
        401,
        'INVALID_SERVER_ID',
        'Missing or invalid X-GE-Server-Id header.'
      ),
    };
  }

  const tsRaw = request.headers.get('X-GE-Timestamp')?.trim() || '';
  if (!/^\d{9,12}$/.test(tsRaw)) {
    return {
      ok: false,
      response: errorResponse(
        401,
        'INVALID_TIMESTAMP',
        'Missing or invalid X-GE-Timestamp Unix seconds header.'
      ),
    };
  }
  const timestampSec = Number(tsRaw);
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(timestampSec) ||
    Math.abs(nowSec - timestampSec) > GAME_S2S_MAX_SKEW_SECONDS
  ) {
    return {
      ok: false,
      response: errorResponse(
        401,
        'EXPIRED_TIMESTAMP',
        'Request timestamp is outside the allowed clock-skew window.'
      ),
    };
  }

  const nonce = request.headers.get('X-GE-Nonce')?.trim() || '';
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(nonce)) {
    return {
      ok: false,
      response: errorResponse(
        401,
        'INVALID_NONCE',
        'Missing or invalid X-GE-Nonce header (16-128 URL-safe characters required).'
      ),
    };
  }

  const providedSig = extractV1HexSignature(request.headers.get('X-GE-Signature'));
  if (!providedSig) {
    return {
      ok: false,
      response: errorResponse(
        401,
        'INVALID_SIGNATURE',
        'Missing or malformed X-GE-Signature header (expected v1=<64-hex-chars>).'
      ),
    };
  }

  const url = new URL(request.url);
  const canonical = await buildGameS2SCanonicalString({
    timestamp: tsRaw,
    nonce,
    serverId,
    method: request.method.toUpperCase(),
    pathWithQuery: `${url.pathname}${url.search}`,
    rawBody,
  });

  let matchedSecretSlot: 'primary' | 'next' | null = null;
  if (hasPrimary) {
    const expectedPrimary = await hmacSha256Hex(primarySecret, canonical);
    if (await timingSafeEqualStrings(providedSig, expectedPrimary)) {
      matchedSecretSlot = 'primary';
    }
  }
  if (!matchedSecretSlot && hasNext) {
    const expectedNext = await hmacSha256Hex(nextSecret, canonical);
    if (await timingSafeEqualStrings(providedSig, expectedNext)) {
      matchedSecretSlot = 'next';
    }
  }

  if (!matchedSecretSlot) {
    return {
      ok: false,
      response: errorResponse(401, 'INVALID_SIGNATURE', 'HMAC signature verification failed.'),
    };
  }

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: rateScope, limit: 240, windowSeconds: 60 },
    serverId
  );
  if (!rate.allowed) return { ok: false, response: rate.response };

  const nowIso = new Date().toISOString();
  const nonceKey = `${serverId}:${nonce}`;
  const expiresAt = nowSec + GAME_S2S_MAX_SKEW_SECONDS + 60;

  const replayInsert = await env.DB.prepare(
    `INSERT OR IGNORE INTO game_s2s_replays (nonce_key, server_id, expires_at, created_at)
     VALUES (?1, ?2, ?3, ?4)`
  )
    .bind(nonceKey, serverId, expiresAt, nowIso)
    .run();

  if ((replayInsert.meta?.changes ?? 0) === 0) {
    return {
      ok: false,
      response: errorResponse(
        401,
        'REPLAY_DETECTED',
        'Duplicate S2S nonce rejected. Every request must use a fresh unique X-GE-Nonce and signature.'
      ),
    };
  }

  // Opportunistic cleanup of expired replay keys
  await env.DB.prepare(`DELETE FROM game_s2s_replays WHERE expires_at < ?1`)
    .bind(nowSec)
    .run();

  const rawKeyId = request.headers.get('X-GE-Key-Id')?.trim();
  const keyId = rawKeyId ? rawKeyId.slice(0, 64) : null;

  return {
    ok: true,
    auth: {
      serverId,
      keyId,
      matchedSecretSlot,
      nonce,
      timestampSec,
    },
  };
}
