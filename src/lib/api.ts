export type PlatformChoice = 'Mobile' | 'PC' | 'Mobile / PC';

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

export interface ApiCitizenUser {
  id: string;
  username: string;
  email: string;
  platform: PlatformChoice;
  role: 'player' | 'admin';
  staffRole: StaffRole | null;
  permissions: AdminPermission[];
  mfaEnabled: boolean;
  mfaVerified: boolean;
  createdAt?: string;
}

export interface ApiPlayerProfile {
  userId: string;
  displayName: string;
  externalPlayerId: string | null;
  externalPlatform: PlatformChoice | null;
  linkedAt: string | null;
  updatedAt: string;
}

export interface ApiPaymentRuntime {
  configuredProvider: string;
  livePaymentsEnabled: boolean;
  sandboxEnabled: boolean;
  requiresProviderSelection: boolean;
  supportedModes: string[];
}

export interface ApiOrderItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  unitPriceCents: number;
  unitPriceUsd: number;
  geCoinsPerUnit: number;
  quantity: number;
  lineTotalCents: number;
  lineTotalUsd: number;
}

export interface ApiPaymentAttempt {
  id: string;
  provider: string;
  attemptNumber: number;
  providerSessionId: string | null;
  status: 'created' | 'pending' | 'succeeded' | 'failed' | 'canceled' | 'unconfigured';
  errorMessage: string | null;
  createdAt: string;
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

export interface ApiOrder {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentProvider: string;
  subtotalCents: number;
  subtotalUsd: number;
  totalGeCoins: number;
  currencyCode: string;
  targetHandle: string;
  externalPlayerIdSnapshot: string | null;
  providerCheckoutId: string | null;
  failureReason: string | null;
  isDemo: boolean;
  deliveryStatus: DeliveryStatus;
  deliveryNote: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  canceledAt: string | null;
  items: ApiOrderItem[];
  attempts?: ApiPaymentAttempt[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`;
    const code = typeof data.code === 'string' ? data.code : 'REQUEST_ERROR';
    throw new ApiError(res.status, code, message);
  }
  return data as T;
}

export async function apiFetchMe(): Promise<{
  authenticated: boolean;
  user: ApiCitizenUser | null;
  profile: ApiPlayerProfile | null;
}> {
  return apiRequest('/api/auth/me', { method: 'GET' });
}

export async function apiRegister(payload: {
  username: string;
  email: string;
  externalPlayerId: string;
  password: string;
  platform: PlatformChoice;
}): Promise<{ user: ApiCitizenUser; profile: ApiPlayerProfile }> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiLogin(payload: {
  email: string;
  password: string;
}): Promise<{ user: ApiCitizenUser; profile: ApiPlayerProfile }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiLogout(): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST' });
}

export async function apiUpdateProfile(payload: {
  displayName?: string;
  externalPlatform?: PlatformChoice | null;
}): Promise<{ user: ApiCitizenUser; profile: ApiPlayerProfile }> {
  return apiRequest('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function apiVerifyProfilePassword(payload: {
  currentPassword: string;
  target: 'email' | 'playerId';
}): Promise<{
  verified: boolean;
  target: 'email' | 'playerId';
  verificationToken: string;
  expiresAt: string;
}> {
  return apiRequest('/api/profile/verify-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiChangeProfileEmail(payload: {
  verificationToken: string;
  newEmail: string;
  confirmEmail: string;
  confirmed: boolean;
}): Promise<{ ok: boolean; user: ApiCitizenUser; profile: ApiPlayerProfile }> {
  return apiRequest('/api/profile/email', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiChangeProfilePlayerId(payload: {
  verificationToken: string;
  newExternalPlayerId: string;
  confirmExternalPlayerId: string;
  confirmed: boolean;
}): Promise<{ ok: boolean; user: ApiCitizenUser; profile: ApiPlayerProfile }> {
  return apiRequest('/api/profile/player-id', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiCreateCheckout(payload: {
  items: { productId: string; quantity: number }[];
  targetHandle: string;
  idempotencyKey: string;
}): Promise<{
  order: ApiOrder;
  deduplicated: boolean;
  paymentRuntime: ApiPaymentRuntime;
}> {
  return apiRequest('/api/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiListOrders(): Promise<{
  orders: ApiOrder[];
  paymentRuntime: ApiPaymentRuntime;
}> {
  return apiRequest('/api/orders', { method: 'GET' });
}

export async function apiGetOrder(orderId: string): Promise<{
  order: ApiOrder;
  paymentRuntime: ApiPaymentRuntime;
}> {
  return apiRequest(`/api/orders/${encodeURIComponent(orderId)}`, { method: 'GET' });
}

export async function apiRetryOrder(
  orderId: string,
  idempotencyKey: string
): Promise<{
  order: ApiOrder;
  deduplicated: boolean;
  paymentRuntime: ApiPaymentRuntime;
}> {
  return apiRequest(`/api/orders/${encodeURIComponent(orderId)}/retry`, {
    method: 'POST',
    body: JSON.stringify({ idempotencyKey }),
  });
}

export async function apiCancelOrder(orderId: string): Promise<{
  order: ApiOrder;
  paymentRuntime: ApiPaymentRuntime;
}> {
  return apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
  });
}

export async function apiSimulateSandboxWebhook(
  orderId: string,
  outcome: 'succeeded' | 'failed' | 'canceled',
  failureReason?: string
): Promise<{
  simulated: boolean;
  duplicate: boolean;
  order: ApiOrder;
  paymentRuntime: ApiPaymentRuntime;
}> {
  return apiRequest(`/api/sandbox/orders/${encodeURIComponent(orderId)}/simulate`, {
    method: 'POST',
    body: JSON.stringify({ outcome, failureReason }),
  });
}

/* ============================================================================
 * Public CMS Content & Protected Admin APIs
 * ============================================================================ */

export interface PublicAnnouncement {
  id: string;
  title: string;
  message: string;
  badgeLabel: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  severity: 'info' | 'beta' | 'maintenance';
  updatedAt: string;
}

export interface PublicDevBlogOverride {
  id: string;
  tag: string | null;
  title: string | null;
  caption: string | null;
}

export interface PublicSiteContent {
  announcements: PublicAnnouncement[];
  overrides: Record<string, string>;
  devBlogOverrides?: Record<string, PublicDevBlogOverride>;
}

export async function apiFetchPublicSiteContent(): Promise<PublicSiteContent> {
  return apiRequest('/api/site/content', { method: 'GET' });
}

export interface AdminMfaStatus {
  mfaEnabled: boolean;
  mfaVerified: boolean;
  pendingSetup: boolean;
  remainingRecoveryCodes: number;
  verifiedAt: string | null;
}

export async function apiAdminMfaStatus(): Promise<AdminMfaStatus> {
  return apiRequest('/api/admin/mfa/status', { method: 'GET' });
}

export async function apiAdminMfaSetup(): Promise<{
  secret: string;
  otpauthUri: string;
  recoveryCodes: string[];
}> {
  return apiRequest('/api/admin/mfa/setup', { method: 'POST' });
}

export async function apiAdminMfaEnable(code: string): Promise<{
  mfaEnabled: boolean;
  mfaVerified: boolean;
}> {
  return apiRequest('/api/admin/mfa/enable', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function apiAdminMfaVerify(code: string): Promise<{ mfaVerified: boolean }> {
  return apiRequest('/api/admin/mfa/verify', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function apiAdminMfaDisable(code: string): Promise<{ mfaEnabled: boolean }> {
  return apiRequest('/api/admin/mfa/disable', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export interface AdminOverviewData {
  stats: {
    totalProducts: number;
    activeProducts: number;
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    failedOrders: number;
    deliveredOrders: number;
    paidSalesCents: number;
    grossPipelineCents: number;
    registeredCitizens: number;
    activeStaff: number;
    publishedAnnouncements: number;
  };
  recentOrders: {
    id: string;
    target_handle: string;
    subtotal_cents: number;
    payment_status: PaymentStatus;
    delivery_status: DeliveryStatus;
    payment_provider: string;
    created_at: string;
    username: string | null;
  }[];
  recentAuditLogs: {
    id: string;
    actor_username: string;
    actor_role: string;
    action: string;
    target_type: string;
    target_id: string;
    summary: string;
    created_at: string;
  }[];
}

export async function apiAdminOverview(): Promise<AdminOverviewData> {
  return apiRequest('/api/admin/overview', { method: 'GET' });
}

export interface AdminProductItem {
  id: string;
  slug: string;
  category: 'currency' | 'vip' | 'items' | 'digital';
  name: string;
  shortDescription: string;
  fullDescription: string;
  samplePriceCents: number;
  samplePriceUsd: number;
  geCoinsIncluded?: number;
  badgeLabel?: string;
  image: string;
  imageAlt: string;
  includes: string[];
  deliveryMethod: string;
  platforms: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export async function apiAdminListProducts(): Promise<{ products: AdminProductItem[] }> {
  return apiRequest('/api/admin/products', { method: 'GET' });
}

export async function apiAdminCreateProduct(payload: {
  slug: string;
  category: string;
  name: string;
  shortDescription: string;
  fullDescription?: string;
  samplePriceCents: number;
  geCoinsIncluded?: number | null;
  badgeLabel?: string;
  imageUrl: string;
  includes?: string[];
  featured?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<{ product: AdminProductItem }> {
  return apiRequest('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminUpdateProduct(
  productId: string,
  payload: Record<string, unknown>
): Promise<{ product: AdminProductItem }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminDisableProduct(productId: string): Promise<void> {
  await apiRequest(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
}

export interface AdminOrderEntry {
  id: string;
  buyerUsername: string;
  buyerEmail: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentProvider: string;
  deliveryStatus: DeliveryStatus;
  deliveryNote: string | null;
  deliveredAt: string | null;
  subtotalCents: number;
  totalGeCoins: number;
  targetHandle: string;
  externalPlayerIdSnapshot: string | null;
  providerCheckoutId?: string | null;
  failureReason?: string | null;
  isDemo?: boolean;
  createdAt: string;
  updatedAt?: string;
  paidAt: string | null;
  canceledAt?: string | null;
  items: {
    id: string;
    productName: string;
    quantity: number;
    lineTotalCents: number;
  }[];
}

export async function apiAdminListOrders(paymentStatus = 'all'): Promise<{
  orders: AdminOrderEntry[];
}> {
  return apiRequest(
    `/api/admin/orders?paymentStatus=${encodeURIComponent(paymentStatus)}`,
    { method: 'GET' }
  );
}

export async function apiAdminUpdateOrderDelivery(
  orderId: string,
  payload: { deliveryStatus: DeliveryStatus; deliveryNote?: string }
): Promise<void> {
  await apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export interface AdminAnnouncement extends PublicAnnouncement {
  isPublished: boolean;
}

export interface AdminCmsOverride {
  key: string;
  section: string;
  label: string;
  valueText: string;
  isEnabled: boolean;
  updatedAt: string;
}

export interface AdminDevBlogOverride extends PublicDevBlogOverride {
  isEnabled: boolean;
  updatedAt: string;
}

export async function apiAdminGetContent(): Promise<{
  announcements: AdminAnnouncement[];
  overrides: AdminCmsOverride[];
  devBlogOverrides: AdminDevBlogOverride[];
}> {
  return apiRequest('/api/admin/content', { method: 'GET' });
}

export async function apiAdminSaveDevBlogOverride(
  itemId: string,
  payload: {
    tag?: string | null;
    title?: string | null;
    caption?: string | null;
    isEnabled: boolean;
  }
): Promise<{ devBlogOverride: AdminDevBlogOverride }> {
  return apiRequest(`/api/admin/content/devblog/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminRevertDevBlogOverride(itemId: string): Promise<void> {
  await apiRequest(`/api/admin/content/devblog/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

export async function apiAdminSaveAnnouncement(
  payload: {
    title: string;
    message: string;
    badgeLabel?: string;
    ctaLabel?: string;
    ctaHref?: string;
    severity?: string;
    isPublished: boolean;
  },
  id?: string
): Promise<{ announcement: AdminAnnouncement }> {
  const path = id
    ? `/api/admin/content/announcements/${encodeURIComponent(id)}`
    : '/api/admin/content/announcements';
  return apiRequest(path, {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminDeleteAnnouncement(id: string): Promise<void> {
  await apiRequest(`/api/admin/content/announcements/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function apiAdminUpdateCmsOverride(
  key: string,
  payload: { valueText: string; isEnabled: boolean }
): Promise<{ override: AdminCmsOverride }> {
  return apiRequest(`/api/admin/content/overrides/${encodeURIComponent(key)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export interface AdminStaffMember {
  userId: string;
  username: string;
  email: string;
  staffRole: StaffRole;
  isActive: boolean;
  mfaEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function apiAdminListStaff(): Promise<{ staff: AdminStaffMember[] }> {
  return apiRequest('/api/admin/staff', { method: 'GET' });
}

export async function apiAdminAssignStaff(
  email: string,
  staffRole: StaffRole
): Promise<{ staffMember: AdminStaffMember }> {
  return apiRequest('/api/admin/staff', {
    method: 'POST',
    body: JSON.stringify({ email, staffRole }),
  });
}

export async function apiAdminRevokeStaff(userId: string): Promise<void> {
  await apiRequest(`/api/admin/staff/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

export interface AdminAuditLogItem {
  id: string;
  actorUserId: string;
  actorUsername: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

export async function apiAdminAuditLogs(): Promise<{ logs: AdminAuditLogItem[] }> {
  return apiRequest('/api/admin/audit-logs', { method: 'GET' });
}
