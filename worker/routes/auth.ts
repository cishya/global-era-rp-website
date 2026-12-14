import {
  generateOpaqueToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '../lib/crypto';
import {
  buildSessionCookie,
  errorResponse,
  getCookie,
  jsonResponse,
  readJsonBody,
  SESSION_COOKIE_NAME,
} from '../lib/http';
import { enforceRateLimit } from '../lib/rateLimit';
import {
  validateEmail,
  validatePassword,
  validatePlatform,
  validateRequiredExternalPlayerId,
  validateUsername,
} from '../lib/validation';
import {
  resolvePermissionsForRole,
  type AdminPermission,
  type PlatformChoice,
  type PlayerProfile,
  type SafeUser,
  type SessionContext,
  type StaffRole,
  type UserRole,
} from '../types';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function isBootstrapOwnerEmail(email: string, env: Env): boolean {
  const raw = String(env.ADMIN_BOOTSTRAP_EMAILS ?? '').trim();
  if (!raw) return false;
  return raw
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

async function ensureBootstrapStaffAssignment(
  db: D1Database,
  userId: string,
  email: string,
  env: Env
): Promise<void> {
  if (!isBootstrapOwnerEmail(email, env)) return;
  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `INSERT OR IGNORE INTO staff_assignments (user_id, staff_role, is_active, assigned_by, created_at, updated_at)
       VALUES (?1, 'owner', 1, ?1, ?2, ?2)`
    )
    .bind(userId, nowIso)
    .run();
}

interface SessionRow {
  session_id: string;
  user_id: string;
  username: string;
  email: string;
  platform: PlatformChoice;
  role: UserRole;
  created_at: string;
  display_name: string | null;
  external_player_id: string | null;
  external_platform: PlatformChoice | null;
  linked_at: string | null;
  profile_updated_at: string | null;
  staff_role: StaffRole | null;
  staff_active: number | null;
  mfa_enabled: number | null;
  mfa_verified_at: number | null;
}

function mapSessionRow(row: SessionRow): SessionContext {
  const activeStaffRole = row.staff_active === 1 ? row.staff_role : null;
  const permissions: AdminPermission[] = resolvePermissionsForRole(activeStaffRole);
  const mfaEnabled = row.mfa_enabled === 1;
  const mfaVerified = mfaEnabled ? row.mfa_verified_at !== null : true;

  const user: SafeUser = {
    id: row.user_id,
    username: row.username,
    email: row.email,
    platform: row.platform,
    role: activeStaffRole ? 'admin' : row.role,
    staffRole: activeStaffRole,
    permissions,
    mfaEnabled,
    mfaVerified,
    createdAt: row.created_at,
  };
  const profile: PlayerProfile = {
    userId: row.user_id,
    displayName: row.display_name ?? row.username,
    externalPlayerId: row.external_player_id,
    externalPlatform: row.external_platform,
    linkedAt: row.linked_at,
    updatedAt: row.profile_updated_at ?? row.created_at,
  };
  return { sessionId: row.session_id, user, profile, mfaVerified };
}

export async function getSessionContext(
  request: Request,
  env: Env
): Promise<SessionContext | null> {
  const rawToken = getCookie(request, SESSION_COOKIE_NAME);
  if (!rawToken || rawToken.length < 16) return null;

  const tokenHash = await hashSessionToken(rawToken, env.SESSION_SECRET);
  const nowSec = Math.floor(Date.now() / 1000);

  const row = await env.DB.prepare(
    `SELECT
       s.id AS session_id,
       s.mfa_verified_at,
       u.id AS user_id,
       u.username,
       u.email,
       u.platform,
       u.role,
       u.created_at,
       p.display_name,
       p.external_player_id,
       p.external_platform,
       p.linked_at,
       p.updated_at AS profile_updated_at,
       sa.staff_role,
       sa.is_active AS staff_active,
       um.is_enabled AS mfa_enabled
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     LEFT JOIN player_profiles p ON p.user_id = u.id
     LEFT JOIN staff_assignments sa ON sa.user_id = u.id
     LEFT JOIN user_mfa um ON um.user_id = u.id
     WHERE s.token_hash = ?1 AND s.expires_at > ?2
     LIMIT 1`
  )
    .bind(tokenHash, nowSec)
    .first<SessionRow>();

  return row ? mapSessionRow(row) : null;
}

export async function requireAuth(
  request: Request,
  env: Env
): Promise<{ ok: true; session: SessionContext } | { ok: false; response: Response }> {
  const session = await getSessionContext(request, env);
  if (!session) {
    return {
      ok: false,
      response: errorResponse(
        401,
        'UNAUTHENTICATED',
        'Sign in to your Citizen account to continue.'
      ),
    };
  }
  return { ok: true, session };
}

export async function handleRegister(request: Request, env: Env): Promise<Response> {
  const rate = await enforceRateLimit(env.DB, request, {
    scope: 'auth:register',
    limit: 10,
    windowSeconds: 300,
  });
  if (!rate.allowed) return rate.response;

  const parsed = await readJsonBody<{
    username?: unknown;
    email?: unknown;
    password?: unknown;
    platform?: unknown;
    externalPlayerId?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const usernameCheck = validateUsername(parsed.data.username);
  if (!usernameCheck.ok) return errorResponse(400, 'INVALID_USERNAME', usernameCheck.error);

  const emailCheck = validateEmail(parsed.data.email);
  if (!emailCheck.ok) return errorResponse(400, 'INVALID_EMAIL', emailCheck.error);

  const rawPlayerId = parsed.data.externalPlayerId;
  if (rawPlayerId === undefined || rawPlayerId === null || (typeof rawPlayerId === 'string' && rawPlayerId.trim() === '')) {
    return errorResponse(400, 'EXTERNAL_PLAYER_ID_REQUIRED', 'In-game account ID is required.');
  }
  const extIdCheck = validateRequiredExternalPlayerId(rawPlayerId);
  if (!extIdCheck.ok) {
    return errorResponse(400, 'INVALID_EXTERNAL_PLAYER_ID', extIdCheck.error);
  }

  const passwordCheck = validatePassword(parsed.data.password, 8);
  if (!passwordCheck.ok) return errorResponse(400, 'INVALID_PASSWORD', passwordCheck.error);

  const platformCheck = validatePlatform(parsed.data.platform);
  if (!platformCheck.ok) return errorResponse(400, 'INVALID_PLATFORM', platformCheck.error);

  const [existingUser, existingPlayerId] = await Promise.all([
    env.DB.prepare(
      `SELECT id FROM users WHERE lower(email) = ?1 OR lower(username) = ?2 LIMIT 1`
    )
      .bind(emailCheck.data, usernameCheck.data.toLowerCase())
      .first<{ id: string }>(),
    env.DB.prepare(
      `SELECT user_id FROM player_profiles WHERE external_player_id = ?1 LIMIT 1`
    )
      .bind(extIdCheck.data)
      .first<{ user_id: string }>(),
  ]);

  if (existingUser) {
    return errorResponse(
      409,
      'ACCOUNT_EXISTS',
      'An account with this email or username already exists.'
    );
  }

  if (existingPlayerId) {
    return errorResponse(
      409,
      'EXTERNAL_PLAYER_ID_TAKEN',
      'That in-game account ID is already linked to another Citizen account.'
    );
  }

  const userId = `usr_${crypto.randomUUID()}`;
  const sessionId = `ses_${crypto.randomUUID()}`;
  const rawToken = generateOpaqueToken(32);
  const tokenHash = await hashSessionToken(rawToken, env.SESSION_SECRET);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nowIso = new Date().toISOString();
  const { hashHex, saltHex, iterations } = await hashPassword(passwordCheck.data);

  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO users (id, username, email, password_hash, password_salt, password_iterations, platform, role, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'player', ?8, ?8)`
      ).bind(
        userId,
        usernameCheck.data,
        emailCheck.data,
        hashHex,
        saltHex,
        iterations,
        platformCheck.data,
        nowIso
      ),
      env.DB.prepare(
        `INSERT INTO player_profiles (user_id, display_name, external_player_id, external_platform, linked_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?5)`
      ).bind(userId, usernameCheck.data, extIdCheck.data, platformCheck.data, nowIso),
      env.DB.prepare(
        `INSERT INTO sessions (id, token_hash, user_id, expires_at, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)`
      ).bind(sessionId, tokenHash, userId, expiresAt, nowIso),
    ]);
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('external_player_id')) {
      return errorResponse(
        409,
        'EXTERNAL_PLAYER_ID_TAKEN',
        'That in-game account ID is already linked to another Citizen account.'
      );
    }
    if (msg.includes('unique')) {
      return errorResponse(
        409,
        'ACCOUNT_EXISTS',
        'An account with this email or username already exists.'
      );
    }
    throw err;
  }

  await ensureBootstrapStaffAssignment(env.DB, userId, emailCheck.data, env);
  const bootstrapOwner = isBootstrapOwnerEmail(emailCheck.data, env);
  const assignedStaffRole: StaffRole | null = bootstrapOwner ? 'owner' : null;

  const user: SafeUser = {
    id: userId,
    username: usernameCheck.data,
    email: emailCheck.data,
    platform: platformCheck.data,
    role: assignedStaffRole ? 'admin' : 'player',
    staffRole: assignedStaffRole,
    permissions: resolvePermissionsForRole(assignedStaffRole),
    mfaEnabled: false,
    mfaVerified: true,
    createdAt: nowIso,
  };
  const profile: PlayerProfile = {
    userId,
    displayName: usernameCheck.data,
    externalPlayerId: extIdCheck.data,
    externalPlatform: platformCheck.data,
    linkedAt: nowIso,
    updatedAt: nowIso,
  };

  return jsonResponse(
    { authenticated: true, user, profile },
    201,
    { 'Set-Cookie': buildSessionCookie(request, rawToken, SESSION_TTL_SECONDS) }
  );
}

export async function handleLogin(request: Request, env: Env): Promise<Response> {
  const parsed = await readJsonBody<{
    email?: unknown;
    password?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const emailCheck = validateEmail(parsed.data.email);
  if (!emailCheck.ok) return errorResponse(400, 'INVALID_EMAIL', emailCheck.error);

  const passwordCheck = validatePassword(parsed.data.password, 6);
  if (!passwordCheck.ok) return errorResponse(400, 'INVALID_PASSWORD', passwordCheck.error);

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'auth:login', limit: 8, windowSeconds: 300 },
    emailCheck.data
  );
  if (!rate.allowed) return rate.response;

  interface LoginRow {
    id: string;
    username: string;
    email: string;
    password_hash: string;
    password_salt: string;
    password_iterations: number;
    platform: PlatformChoice;
    role: UserRole;
    created_at: string;
    display_name: string | null;
    external_player_id: string | null;
    external_platform: PlatformChoice | null;
    linked_at: string | null;
    profile_updated_at: string | null;
  }

  const row = await env.DB.prepare(
    `SELECT
       u.id,
       u.username,
       u.email,
       u.password_hash,
       u.password_salt,
       u.password_iterations,
       u.platform,
       u.role,
       u.created_at,
       p.display_name,
       p.external_player_id,
       p.external_platform,
       p.linked_at,
       p.updated_at AS profile_updated_at,
       sa.staff_role,
       sa.is_active AS staff_active,
       um.is_enabled AS mfa_enabled
     FROM users u
     LEFT JOIN player_profiles p ON p.user_id = u.id
     LEFT JOIN staff_assignments sa ON sa.user_id = u.id
     LEFT JOIN user_mfa um ON um.user_id = u.id
     WHERE lower(u.email) = ?1
     LIMIT 1`
  )
    .bind(emailCheck.data)
    .first<LoginRow & {
      staff_role: StaffRole | null;
      staff_active: number | null;
      mfa_enabled: number | null;
    }>();

  if (!row) {
    // Perform equal PBKDF2 verification cost against dummy salt/hash to avoid email timing leaks
    await verifyPassword(
      passwordCheck.data,
      '00112233445566778899aabbccddeeff',
      100000,
      '0000000000000000000000000000000000000000000000000000000000000000'
    );
    return errorResponse(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const passwordValid = await verifyPassword(
    passwordCheck.data,
    row.password_salt,
    row.password_iterations,
    row.password_hash
  );
  if (!passwordValid) {
    return errorResponse(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  await ensureBootstrapStaffAssignment(env.DB, row.id, row.email, env);
  const refreshedStaff =
    row.staff_active === 1
      ? row.staff_role
      : isBootstrapOwnerEmail(row.email, env)
      ? 'owner'
      : null;

  const sessionId = `ses_${crypto.randomUUID()}`;
  const rawToken = generateOpaqueToken(32);
  const tokenHash = await hashSessionToken(rawToken, env.SESSION_SECRET);
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = nowSec + SESSION_TTL_SECONDS;
  const nowIso = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?1 AND expires_at <= ?2`).bind(
      row.id,
      nowSec
    ),
    env.DB.prepare(
      `INSERT INTO sessions (id, token_hash, user_id, expires_at, mfa_verified_at, created_at)
       VALUES (?1, ?2, ?3, ?4, NULL, ?5)`
    ).bind(sessionId, tokenHash, row.id, expiresAt, nowIso),
  ]);

  const context = mapSessionRow({
    session_id: sessionId,
    user_id: row.id,
    username: row.username,
    email: row.email,
    platform: row.platform,
    role: row.role,
    created_at: row.created_at,
    display_name: row.display_name,
    external_player_id: row.external_player_id,
    external_platform: row.external_platform,
    linked_at: row.linked_at,
    profile_updated_at: row.profile_updated_at,
    staff_role: refreshedStaff,
    staff_active: refreshedStaff ? 1 : null,
    mfa_enabled: row.mfa_enabled,
    mfa_verified_at: null,
  });

  return jsonResponse(
    {
      authenticated: true,
      user: context.user,
      profile: context.profile,
    },
    200,
    { 'Set-Cookie': buildSessionCookie(request, rawToken, SESSION_TTL_SECONDS) }
  );
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const rawToken = getCookie(request, SESSION_COOKIE_NAME);
  if (rawToken) {
    const tokenHash = await hashSessionToken(rawToken, env.SESSION_SECRET);
    await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?1`).bind(tokenHash).run();
  }

  return jsonResponse(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': buildSessionCookie(request, '', 0) }
  );
}

export async function handleMe(request: Request, env: Env): Promise<Response> {
  const session = await getSessionContext(request, env);
  if (!session) {
    return jsonResponse({ authenticated: false, user: null, profile: null }, 200);
  }
  return jsonResponse({
    authenticated: true,
    user: session.user,
    profile: session.profile,
  });
}
