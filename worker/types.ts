export type PlatformChoice = 'Mobile' | 'PC' | 'Mobile / PC';
export type UserRole = 'player' | 'admin';
export type StaffRole =
  | 'owner'
  | 'admin'
  | 'catalog_manager'
  | 'support_agent'
  | 'content_editor';
export type AdminPermission =
  | 'admin:read'
  | 'products:write'
  | 'orders:read'
  | 'orders:fulfill'
  | 'content:write'
  | 'staff:manage'
  | 'audit:read';

export type DeliveryStatus = 'pending' | 'queued' | 'delivered' | 'hold' | 'canceled';

export const STAFF_ROLE_PERMISSIONS: Record<StaffRole, AdminPermission[]> = {
  owner: [
    'admin:read',
    'products:write',
    'orders:read',
    'orders:fulfill',
    'content:write',
    'staff:manage',
    'audit:read',
  ],
  admin: [
    'admin:read',
    'products:write',
    'orders:read',
    'orders:fulfill',
    'content:write',
    'audit:read',
  ],
  catalog_manager: ['admin:read', 'products:write'],
  support_agent: ['admin:read', 'orders:read', 'orders:fulfill'],
  content_editor: ['admin:read', 'content:write'],
};

export function resolvePermissionsForRole(role: StaffRole | null): AdminPermission[] {
  if (!role) return [];
  return STAFF_ROLE_PERMISSIONS[role] ?? [];
}

export interface SafeUser {
  id: string;
  username: string;
  email: string;
  platform: PlatformChoice;
  role: UserRole;
  staffRole: StaffRole | null;
  permissions: AdminPermission[];
  mfaEnabled: boolean;
  mfaVerified: boolean;
  createdAt: string;
}

export interface PlayerProfile {
  userId: string;
  displayName: string;
  externalPlayerId: string | null;
  externalPlatform: PlatformChoice | null;
  linkedAt: string | null;
  updatedAt: string;
}

export interface SessionContext {
  sessionId: string;
  user: SafeUser;
  profile: PlayerProfile;
  mfaVerified: boolean;
}

export interface ProductRow {
  id: string;
  slug: string;
  category: 'currency' | 'vip' | 'items' | 'digital';
  name: string;
  short_description: string;
  full_description: string;
  sample_price_cents: number;
  currency_code: string;
  is_placeholder: number;
  ge_coins_included: number | null;
  badge_label: string | null;
  image_url: string;
  image_alt: string;
  includes_json: string;
  delivery_method: string;
  platforms: string;
  featured: number;
  is_active: number;
  sort_order: number;
  created_at?: string;
  updated_at: string;
}

export type OrderStatus =
  | 'awaiting_provider'
  | 'pending_payment'
  | 'paid'
  | 'failed'
  | 'canceled';

export type PaymentStatus =
  | 'unconfigured'
  | 'pending'
  | 'paid'
  | 'failed'
  | 'canceled'
  | 'refunded';

export interface OrderRow {
  id: string;
  user_id: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_provider: string;
  subtotal_cents: number;
  total_ge_coins: number;
  currency_code: string;
  target_handle: string;
  external_player_id_snapshot: string | null;
  idempotency_key: string;
  provider_checkout_id: string | null;
  failure_reason: string | null;
  is_demo: number;
  delivery_status: DeliveryStatus;
  delivery_note: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  canceled_at: string | null;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  product_slug_snapshot: string;
  product_name_snapshot: string;
  unit_price_cents: number;
  ge_coins_snapshot: number;
  quantity: number;
  line_total_cents: number;
}

export interface PaymentAttemptRow {
  id: string;
  order_id: string;
  provider: string;
  attempt_number: number;
  idempotency_key: string;
  provider_session_id: string | null;
  status: 'created' | 'pending' | 'succeeded' | 'failed' | 'canceled' | 'unconfigured';
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export type GameDeliveryStatus =
  | 'pending'
  | 'claimed'
  | 'deferred'
  | 'failed'
  | 'delivered'
  | 'hold'
  | 'canceled';

export type DeliveryFailReason =
  | 'player_offline'
  | 'player_not_linked'
  | 'temporary_outage'
  | 'engine_error'
  | 'permanent_rejection';

export interface DeliveryQueueRow {
  id: string;
  order_id: string;
  order_item_id: string;
  user_id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  quantity: number;
  ge_coins_total: number;
  target_handle: string;
  player_identifier: string | null;
  is_sandbox: number;
  delivery_status: GameDeliveryStatus;
  attempt_count: number;
  max_attempts: number;
  claimed_by_server: string | null;
  claim_token: string | null;
  claimed_at: string | null;
  lease_expires_at: string | null;
  next_retry_at: string | null;
  last_error_code: string | null;
  last_error_message: string | null;
  acknowledgment_key: string | null;
  game_tx_id: string | null;
  delivered_by_server: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryLogRow {
  id: string;
  delivery_id: string;
  order_id: string;
  event_type:
    | 'enqueued'
    | 'claimed'
    | 'deferred'
    | 'failed'
    | 'delivered'
    | 'requeued'
    | 'held'
    | 'canceled';
  server_id: string | null;
  attempt_number: number;
  claim_token: string | null;
  error_code: string | null;
  error_message: string | null;
  details_json: string;
  created_at: string;
}
