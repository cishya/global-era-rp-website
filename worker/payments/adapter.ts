import { verifyWebhookSignature } from '../lib/crypto';
import type { OrderStatus, PaymentStatus } from '../types';

export type SupportedWebhookEventType =
  | 'payment.succeeded'
  | 'payment.failed'
  | 'payment.canceled';

export interface CheckoutSessionRequest {
  orderId: string;
  userId: string;
  attemptNumber: number;
  amountCents: number;
  currencyCode: string;
  idempotencyKey: string;
  items: { name: string; unitPriceCents: number; quantity: number }[];
  returnUrl: string;
  cancelUrl: string;
}

export interface CheckoutSessionResult {
  mode: 'unconfigured' | 'sandbox';
  provider: string;
  providerSessionId: string | null;
  nextStatus: Extract<OrderStatus, 'awaiting_provider' | 'pending_payment'>;
  nextPaymentStatus: Extract<PaymentStatus, 'unconfigured' | 'pending'>;
  checkoutUrl: string | null;
  message: string;
}

export interface VerifiedWebhookEvent {
  providerEventId: string;
  provider: string;
  eventType: SupportedWebhookEventType;
  orderId: string;
  providerCheckoutId?: string;
  failureReason?: string;
}

export interface PaymentRuntimeInfo {
  configuredProvider: string;
  livePaymentsEnabled: boolean;
  sandboxEnabled: boolean;
  requiresProviderSelection: boolean;
  supportedModes: string[];
}

export interface PaymentProviderAdapter {
  readonly providerId: string;
  readonly isSimulated: boolean;
  createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResult>;
  verifyWebhook(
    request: Request,
    rawBody: string,
    env: Env
  ): Promise<VerifiedWebhookEvent | null>;
}

export class UnconfiguredPaymentProvider implements PaymentProviderAdapter {
  readonly providerId = 'unconfigured';
  readonly isSimulated = true;

  async createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResult> {
    return {
      mode: 'unconfigured',
      provider: this.providerId,
      providerSessionId: null,
      nextStatus: 'awaiting_provider',
      nextPaymentStatus: 'unconfigured',
      checkoutUrl: null,
      message: `Order ${req.orderId} saved as unpaid preview. Live payment processing is disabled until a payment provider is selected and configured.`,
    };
  }

  async verifyWebhook(): Promise<VerifiedWebhookEvent | null> {
    // Reject webhooks when no provider is configured.
    return null;
  }
}

export class SandboxPaymentProvider implements PaymentProviderAdapter {
  readonly providerId = 'sandbox';
  readonly isSimulated = true;

  async createCheckoutSession(req: CheckoutSessionRequest): Promise<CheckoutSessionResult> {
    const providerSessionId = `sb_sess_${crypto.randomUUID()}`;
    return {
      mode: 'sandbox',
      provider: this.providerId,
      providerSessionId,
      nextStatus: 'pending_payment',
      nextPaymentStatus: 'pending',
      checkoutUrl: req.returnUrl,
      message:
        'Sandbox checkout session initialized. Final order status awaits authenticated server webhook confirmation.',
    };
  }

  async verifyWebhook(
    request: Request,
    rawBody: string,
    env: Env
  ): Promise<VerifiedWebhookEvent | null> {
    if (env.SANDBOX_MODE !== 'true' || env.LIVE_PAYMENTS_ENABLED === 'true') {
      return null;
    }

    const secret = env.PAYMENT_WEBHOOK_SECRET?.trim();
    if (!secret) return null;

    const sigHeader = request.headers.get('X-GE-Signature');
    const validSig = await verifyWebhookSignature(secret, sigHeader, rawBody, 300);
    if (!validSig) return null;

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return null;
    }

    if (!payload || typeof payload !== 'object') return null;
    const obj = payload as Record<string, unknown>;
    const eventId = obj.eventId;
    const eventType = obj.eventType;
    const orderId = obj.orderId;
    const providerCheckoutId = obj.providerCheckoutId;
    const failureReason = obj.failureReason;

    if (
      typeof eventId !== 'string' ||
      eventId.trim().length < 4 ||
      eventId.trim().length > 128
    ) {
      return null;
    }
    if (typeof orderId !== 'string' || orderId.trim().length < 4) {
      return null;
    }
    if (
      eventType !== 'payment.succeeded' &&
      eventType !== 'payment.failed' &&
      eventType !== 'payment.canceled'
    ) {
      return null;
    }

    return {
      providerEventId: eventId.trim(),
      provider: this.providerId,
      eventType,
      orderId: orderId.trim(),
      providerCheckoutId:
        typeof providerCheckoutId === 'string' ? providerCheckoutId.trim() : undefined,
      failureReason:
        typeof failureReason === 'string'
          ? failureReason.trim().slice(0, 200)
          : undefined,
    };
  }
}

export function resolvePaymentRuntime(env: Env): PaymentRuntimeInfo {
  const configuredProvider = (env.PAYMENT_PROVIDER || 'unconfigured').trim().toLowerCase();
  const sandboxEnabled = env.SANDBOX_MODE === 'true';
  // Live payments remain disabled until a real provider adapter is explicitly integrated & verified.
  const livePaymentsEnabled = false;

  return {
    configuredProvider:
      sandboxEnabled && configuredProvider === 'sandbox' ? 'sandbox' : 'unconfigured',
    livePaymentsEnabled,
    sandboxEnabled,
    requiresProviderSelection: true,
    supportedModes: sandboxEnabled ? ['unconfigured', 'sandbox'] : ['unconfigured'],
  };
}

export function resolvePaymentAdapter(
  env: Env,
  explicitProvider?: string
): PaymentProviderAdapter {
  const target = (explicitProvider || env.PAYMENT_PROVIDER || 'unconfigured')
    .trim()
    .toLowerCase();

  if (
    target === 'sandbox' &&
    env.SANDBOX_MODE === 'true' &&
    env.LIVE_PAYMENTS_ENABLED !== 'true'
  ) {
    return new SandboxPaymentProvider();
  }

  return new UnconfiguredPaymentProvider();
}
