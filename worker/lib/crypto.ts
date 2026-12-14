const encoder = new TextEncoder();

export function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(view, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function generateOpaqueToken(byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(digest);
}

export async function timingSafeEqualStrings(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

export async function hashPassword(password: string): Promise<{
  hashHex: string;
  saltHex: string;
  iterations: number;
}> {
  const iterations = 100000;
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations,
    },
    keyMaterial,
    256
  );

  return {
    hashHex: toHex(bits),
    saltHex: toHex(salt),
    iterations,
  };
}

export async function verifyPassword(
  password: string,
  saltHex: string,
  iterations: number,
  expectedHashHex: string
): Promise<boolean> {
  const salt = fromHex(saltHex);
  const expectedBytes = fromHex(expectedHashHex);
  if (!salt || !expectedBytes) return false;

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations,
    },
    keyMaterial,
    256
  );

  const actualBytes = new Uint8Array(bits);
  if (actualBytes.byteLength !== expectedBytes.byteLength) return false;
  return crypto.subtle.timingSafeEqual(actualBytes, expectedBytes);
}

export async function hashSessionToken(token: string, sessionSecret?: string): Promise<string> {
  const secret = sessionSecret?.trim();
  if (secret) {
    return hmacSha256Hex(secret, `session:${token}`);
  }
  return sha256Hex(`session:${token}`);
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toHex(sig);
}

export async function signWebhookPayload(
  secret: string,
  timestampSec: number,
  rawBody: string
): Promise<string> {
  const mac = await hmacSha256Hex(secret, `${timestampSec}.${rawBody}`);
  return `t=${timestampSec},v1=${mac}`;
}

export async function verifyWebhookSignature(
  secret: string,
  headerValue: string | null,
  rawBody: string,
  maxSkewSeconds = 300,
  nowMs = Date.now()
): Promise<boolean> {
  if (!secret || !headerValue) return false;

  const parts = new Map<string, string>();
  for (const segment of headerValue.split(',')) {
    const idx = segment.indexOf('=');
    if (idx === -1) continue;
    parts.set(segment.slice(0, idx).trim(), segment.slice(idx + 1).trim());
  }

  const timestampRaw = parts.get('t');
  const signatureHex = parts.get('v1');
  if (!timestampRaw || !signatureHex) return false;

  const timestampSec = Number(timestampRaw);
  if (!Number.isFinite(timestampSec) || timestampSec <= 0) return false;

  const nowSec = Math.floor(nowMs / 1000);
  if (Math.abs(nowSec - timestampSec) > maxSkewSeconds) {
    return false;
  }

  const expectedHex = await hmacSha256Hex(secret, `${timestampRaw}.${rawBody}`);
  return timingSafeEqualStrings(signatureHex.toLowerCase(), expectedHex.toLowerCase());
}

export type ProfileVerificationTarget = 'email' | 'playerId';

export async function createProfileVerificationToken(
  secret: string,
  params: {
    userId: string;
    sessionId: string;
    target: ProfileVerificationTarget;
    ttlSeconds?: number;
  }
): Promise<{ token: string; expiresAt: string }> {
  const ttl = Math.max(60, Math.min(900, params.ttlSeconds ?? 600));
  const expSec = Math.floor(Date.now() / 1000) + ttl;
  const nonce = generateOpaqueToken(12);
  const message = `reauth:${params.userId}:${params.sessionId}:${params.target}:${expSec}:${nonce}`;
  const macHex = await hmacSha256Hex(secret, message);
  return {
    token: `${params.target}.${expSec}.${nonce}.${macHex}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

export async function verifyProfileVerificationToken(
  secret: string,
  token: string,
  expected: {
    userId: string;
    sessionId: string;
    target: ProfileVerificationTarget;
  }
): Promise<boolean> {
  if (!secret || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 4) return false;
  const [target, expRaw, nonce, macHex] = parts;
  if (target !== expected.target) return false;
  if (!/^\d+$/.test(expRaw) || !/^[0-9a-f]{24}$/i.test(nonce) || !/^[0-9a-f]{64}$/i.test(macHex)) {
    return false;
  }
  const expSec = Number(expRaw);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(expSec) || expSec <= nowSec) {
    return false;
  }
  const message = `reauth:${expected.userId}:${expected.sessionId}:${target}:${expSec}:${nonce}`;
  const expectedMac = await hmacSha256Hex(secret, message);
  return timingSafeEqualStrings(macHex.toLowerCase(), expectedMac.toLowerCase());
}
