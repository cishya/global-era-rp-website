import type { PlatformChoice } from '../types';

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const ALLOWED_PLATFORMS = new Set<PlatformChoice>(['Mobile', 'PC', 'Mobile / PC']);

export function validateEmail(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Email is required.' };
  }
  const clean = raw.trim().toLowerCase();
  if (clean.length < 5 || clean.length > 254) {
    return { ok: false, error: 'Email must be between 5 and 254 characters.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  return { ok: true, data: clean };
}

export function validateUsername(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Username is required.' };
  }
  const clean = raw.trim();
  if (clean.length < 2 || clean.length > 32) {
    return { ok: false, error: 'Username must be between 2 and 32 characters.' };
  }
  if (!/^[A-Za-z0-9_.-]+$/.test(clean)) {
    return {
      ok: false,
      error: 'Username may only use letters, numbers, underscores, dots, and hyphens.',
    };
  }
  return { ok: true, data: clean };
}

export function validatePassword(
  raw: unknown,
  minLength = 8
): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Password is required.' };
  }
  if (raw.length < minLength || raw.length > 128) {
    return {
      ok: false,
      error: `Password must be between ${minLength} and 128 characters.`,
    };
  }
  return { ok: true, data: raw };
}

export function validatePlatform(
  raw: unknown,
  fallback: PlatformChoice = 'Mobile / PC'
): ValidationResult<PlatformChoice> {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, data: fallback };
  }
  if (typeof raw !== 'string' || !ALLOWED_PLATFORMS.has(raw as PlatformChoice)) {
    return { ok: false, error: 'Invalid platform selection.' };
  }
  return { ok: true, data: raw as PlatformChoice };
}

export function validateExternalPlayerId(
  raw: unknown
): ValidationResult<string | null> {
  if (raw === null || raw === undefined || raw === '') {
    return { ok: true, data: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'In-game account ID must be a string.' };
  }
  const clean = raw.trim();
  if (clean === '') return { ok: true, data: null };
  if (clean.length < 3 || clean.length > 64) {
    return {
      ok: false,
      error: 'In-game account ID must be between 3 and 64 characters.',
    };
  }
  if (!/^[A-Za-z0-9_.:#-]+$/.test(clean)) {
    return {
      ok: false,
      error: 'In-game account ID may only use letters, numbers, and _ . : # - characters.',
    };
  }
  return { ok: true, data: clean };
}

export function validateRequiredExternalPlayerId(
  raw: unknown
): ValidationResult<string> {
  const checked = validateExternalPlayerId(raw);
  if (!checked.ok) return checked;
  if (checked.data === null) {
    return { ok: false, error: 'In-game account ID is required.' };
  }
  return { ok: true, data: checked.data };
}

export function validateIdempotencyKey(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Idempotency key is required.' };
  }
  const clean = raw.trim();
  if (clean.length < 8 || clean.length > 128 || !/^[A-Za-z0-9_.:-]+$/.test(clean)) {
    return { ok: false, error: 'Invalid idempotency key format.' };
  }
  return { ok: true, data: clean };
}

export interface ValidatedCheckoutItem {
  productId: string;
  quantity: number;
}

export function validateCheckoutItems(
  raw: unknown
): ValidationResult<ValidatedCheckoutItem[]> {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) {
    return { ok: false, error: 'Checkout requires between 1 and 20 line items.' };
  }

  const merged = new Map<string, number>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: 'Invalid checkout item entry.' };
    }
    const { productId, quantity } = entry as Record<string, unknown>;
    if (
      typeof productId !== 'string' ||
      productId.trim().length < 2 ||
      productId.trim().length > 80 ||
      !/^[a-z0-9_-]+$/i.test(productId.trim())
    ) {
      return { ok: false, error: 'Invalid product identifier in cart.' };
    }
    if (
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    ) {
      return {
        ok: false,
        error: 'Each item quantity must be an integer between 1 and 10.',
      };
    }

    const cleanId = productId.trim();
    const totalQty = (merged.get(cleanId) ?? 0) + quantity;
    if (totalQty > 10) {
      return { ok: false, error: 'Total quantity per product cannot exceed 10.' };
    }
    merged.set(cleanId, totalQty);
  }

  return {
    ok: true,
    data: Array.from(merged.entries()).map(([productId, quantity]) => ({
      productId,
      quantity,
    })),
  };
}
