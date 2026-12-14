import { fromHex, sha256Hex, timingSafeEqualStrings, toHex } from './crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(input: string): Uint8Array | null {
  const cleaned = input.toUpperCase().replace(/[\s=-]/g, '');
  if (!cleaned) return null;

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
}

export function generateBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base32Encode(bytes);
}

export async function generateTotpCode(
  secretBase32: string,
  timeStepOffset = 0,
  nowMs = Date.now(),
  periodSec = 30
): Promise<string | null> {
  const secretBytes = base32Decode(secretBase32);
  if (!secretBytes || secretBytes.byteLength === 0) return null;

  const counter = Math.floor(nowMs / 1000 / periodSec) + timeStepOffset;
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const key = await crypto.subtle.importKey(
    'raw',
    secretBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBuf));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 1_000_000;
  return String(otp).padStart(6, '0');
}

export async function verifyTotpCode(
  secretBase32: string,
  candidate: string,
  windowSteps = 1,
  nowMs = Date.now()
): Promise<boolean> {
  const clean = candidate.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return false;

  for (let offset = -windowSteps; offset <= windowSteps; offset += 1) {
    const expected = await generateTotpCode(secretBase32, offset, nowMs);
    if (expected && (await timingSafeEqualStrings(clean, expected))) {
      return true;
    }
  }
  return false;
}

export function buildOtpAuthUri(
  accountEmail: string,
  secretBase32: string,
  issuer = 'Global Era RP'
): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountEmail)}`;
  return `otpauth://totp/${label}?secret=${encodeURIComponent(
    secretBase32
  )}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

async function deriveAesKey(masterSecret: string): Promise<CryptoKey> {
  const secretSource = masterSecret?.trim();
  if (!secretSource) {
    throw new Error('SESSION_SECRET is required to encrypt/decrypt MFA secrets.');
  }
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`mfa:${secretSource}`));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function encryptTotpSecret(
  secretBase32: string,
  masterSecret: string
): Promise<string> {
  const key = await deriveAesKey(masterSecret);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(secretBase32)
  );
  return `${toHex(iv)}:${toHex(encrypted)}`;
}

export async function decryptTotpSecret(
  payload: string,
  masterSecret: string
): Promise<string | null> {
  const idx = payload.indexOf(':');
  if (idx === -1) return null;
  const iv = fromHex(payload.slice(0, idx));
  const cipher = fromHex(payload.slice(idx + 1));
  if (!iv || !cipher) return null;

  try {
    const key = await deriveAesKey(masterSecret);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipher as BufferSource
    );
    return decoder.decode(plain);
  } catch {
    return null;
  }
}

export function generateRecoveryCodes(count = 6): string[] {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    let raw = '';
    for (let j = 0; j < 8; j += 1) {
      raw += chars[bytes[j] % chars.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}

export async function hashRecoveryCode(code: string): Promise<string> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return sha256Hex(`recovery:${normalized}`);
}
