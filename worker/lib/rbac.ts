import { getClientIdentifier } from './rateLimit';
import { errorResponse } from './http';
import { requireAuth } from '../routes/auth';
import type { AdminPermission, SessionContext, StaffRole } from '../types';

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

export interface StaffAccessResult {
  ok: true;
  session: SessionContext;
  staffRole: StaffRole;
  permissions: AdminPermission[];
}

export async function requireStaffAccess(
  request: Request,
  env: Env,
  requiredPermission: AdminPermission,
  options?: { allowPendingMfa?: boolean }
): Promise<StaffAccessResult | { ok: false; response: Response }> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth;

  const { session } = auth;
  if (!session.user.staffRole) {
    return {
      ok: false,
      response: errorResponse(
        403,
        'STAFF_REQUIRED',
        'Forbidden: this endpoint requires active Bort Studios staff authorization.'
      ),
    };
  }

  if (
    session.user.mfaEnabled &&
    !session.mfaVerified &&
    !options?.allowPendingMfa
  ) {
    return {
      ok: false,
      response: errorResponse(
        403,
        'MFA_REQUIRED',
        'Multi-factor verification is required for this admin session.'
      ),
    };
  }

  const permissions = session.user.permissions;
  if (!permissions.includes(requiredPermission)) {
    return {
      ok: false,
      response: errorResponse(
        403,
        'INSUFFICIENT_PERMISSION',
        `Role '${session.user.staffRole}' lacks permission '${requiredPermission}'.`
      ),
    };
  }

  return {
    ok: true,
    session,
    staffRole: session.user.staffRole,
    permissions,
  };
}

export interface AuditEntryInput {
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(
  db: D1Database,
  request: Request,
  actor: { id: string; username: string; staffRole: string },
  entry: AuditEntryInput
): Promise<void> {
  const id = `aud_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
  const ip = getClientIdentifier(request);
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO admin_audit_logs (
        id, actor_user_id, actor_username, actor_role,
        action, target_type, target_id, summary, metadata_json, ip_address, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`
    )
    .bind(
      id,
      actor.id,
      actor.username,
      actor.staffRole,
      entry.action,
      entry.targetType,
      entry.targetId,
      entry.summary,
      JSON.stringify(entry.metadata ?? {}),
      ip,
      nowIso
    )
    .run();
}
