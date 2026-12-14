import {
  createProfileVerificationToken,
  verifyPassword,
  verifyProfileVerificationToken,
  type ProfileVerificationTarget,
} from '../lib/crypto';
import { syncQueuePlayerIdentifierOnProfileLink } from '../lib/deliveryQueue';
import { errorResponse, jsonResponse, readJsonBody } from '../lib/http';
import { enforceRateLimit } from '../lib/rateLimit';
import {
  validateEmail,
  validatePlatform,
  validateRequiredExternalPlayerId,
  validateUsername,
} from '../lib/validation';
import type { SessionContext } from '../types';
import { requireAuth } from './auth';

function getReauthSecret(env: Env): string | null {
  const s = env.SESSION_SECRET?.trim();
  return s && s.length >= 16 ? s : null;
}

export async function handleGetProfile(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  return jsonResponse({
    user: auth.session.user,
    profile: auth.session.profile,
  });
}

export async function handleUpdateProfile(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'profile:write', limit: 20, windowSeconds: 300 },
    auth.session.user.id
  );
  if (!rate.allowed) return rate.response;

  const parsed = await readJsonBody<{
    displayName?: unknown;
    externalPlatform?: unknown;
    externalPlayerId?: unknown;
    email?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  if (parsed.data.externalPlayerId !== undefined || parsed.data.email !== undefined) {
    return errorResponse(
      403,
      'CREDENTIAL_VERIFICATION_REQUIRED',
      'Changing your email or in-game account ID requires completing extra verification steps.'
    );
  }

  const current = auth.session.profile;
  let nextDisplayName = current.displayName;
  if (parsed.data.displayName !== undefined) {
    const nameCheck = validateUsername(parsed.data.displayName);
    if (!nameCheck.ok) return errorResponse(400, 'INVALID_DISPLAY_NAME', nameCheck.error);
    nextDisplayName = nameCheck.data;
  }

  let nextExternalPlatform = current.externalPlatform ?? auth.session.user.platform;
  let nextUserPlatform = auth.session.user.platform;
  if (parsed.data.externalPlatform !== undefined) {
    if (parsed.data.externalPlatform === null || parsed.data.externalPlatform === '') {
      nextExternalPlatform = auth.session.user.platform;
    } else {
      const platCheck = validatePlatform(parsed.data.externalPlatform);
      if (!platCheck.ok) return errorResponse(400, 'INVALID_PLATFORM', platCheck.error);
      nextExternalPlatform = platCheck.data;
      nextUserPlatform = platCheck.data;
    }
  }

  const nowIso = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET platform = ?1, updated_at = ?2 WHERE id = ?3`).bind(
      nextUserPlatform,
      nowIso,
      auth.session.user.id
    ),
    env.DB.prepare(
      `INSERT INTO player_profiles (user_id, display_name, external_player_id, external_platform, linked_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(user_id) DO UPDATE SET
         display_name = excluded.display_name,
         external_platform = excluded.external_platform,
         updated_at = excluded.updated_at`
    ).bind(
      auth.session.user.id,
      nextDisplayName,
      current.externalPlayerId,
      nextExternalPlatform,
      current.linkedAt,
      nowIso
    ),
  ]);

  return jsonResponse({
    user: {
      ...auth.session.user,
      platform: nextUserPlatform,
    },
    profile: {
      userId: auth.session.user.id,
      displayName: nextDisplayName,
      externalPlayerId: current.externalPlayerId,
      externalPlatform: nextExternalPlatform,
      linkedAt: current.linkedAt,
      updatedAt: nowIso,
    },
  });
}

export async function handleVerifyProfilePassword(
  request: Request,
  env: Env
): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'profile:verify', limit: 8, windowSeconds: 300 },
    auth.session.user.id
  );
  if (!rate.allowed) return rate.response;

  const parsed = await readJsonBody<{
    currentPassword?: unknown;
    target?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const target = parsed.data.target;
  if (target !== 'email' && target !== 'playerId') {
    return errorResponse(400, 'INVALID_TARGET', 'Verification target must be email or playerId.');
  }

  if (typeof parsed.data.currentPassword !== 'string' || parsed.data.currentPassword.length < 1) {
    return errorResponse(400, 'PASSWORD_REQUIRED', 'Current password is required to continue.');
  }

  const secret = getReauthSecret(env);
  if (!secret) {
    return errorResponse(500, 'SERVER_MISCONFIGURED', 'Verification signing secret is unavailable.');
  }

  const userRow = await env.DB.prepare(
    `SELECT password_hash, password_salt, password_iterations FROM users WHERE id = ?1 LIMIT 1`
  )
    .bind(auth.session.user.id)
    .first<{ password_hash: string; password_salt: string; password_iterations: number }>();

  if (!userRow) {
    return errorResponse(401, 'UNAUTHENTICATED', 'Account session is no longer valid.');
  }

  const valid = await verifyPassword(
    parsed.data.currentPassword,
    userRow.password_salt,
    userRow.password_iterations,
    userRow.password_hash
  );
  if (!valid) {
    return errorResponse(401, 'INVALID_PASSWORD', 'Current password is incorrect.');
  }

  const { token, expiresAt } = await createProfileVerificationToken(secret, {
    userId: auth.session.user.id,
    sessionId: auth.session.sessionId,
    target,
  });

  return jsonResponse({
    verified: true,
    target,
    verificationToken: token,
    expiresAt,
  });
}

async function parseVerifiedCredentialStep<T extends Record<string, unknown>>(
  request: Request,
  env: Env,
  target: ProfileVerificationTarget
): Promise<
  | { ok: true; session: SessionContext; data: T }
  | { ok: false; response: Response }
> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth;

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: `profile:credential:${target}`, limit: 10, windowSeconds: 300 },
    auth.session.user.id
  );
  if (!rate.allowed) return { ok: false, response: rate.response };

  const parsed = await readJsonBody<T>(request);
  if (!parsed.ok) return parsed;

  const secret = getReauthSecret(env);
  if (!secret) {
    return {
      ok: false,
      response: errorResponse(
        500,
        'SERVER_MISCONFIGURED',
        'Verification signing secret is unavailable.'
      ),
    };
  }

  const token = parsed.data.verificationToken;
  if (typeof token !== 'string') {
    return {
      ok: false,
      response: errorResponse(
        403,
        'INVALID_VERIFICATION_TOKEN',
        'Password verification step is required before updating this credential.'
      ),
    };
  }

  const tokenValid = await verifyProfileVerificationToken(secret, token, {
    userId: auth.session.user.id,
    sessionId: auth.session.sessionId,
    target,
  });
  if (!tokenValid) {
    return {
      ok: false,
      response: errorResponse(
        403,
        'INVALID_VERIFICATION_TOKEN',
        'Verification expired or invalid. Please verify your password again.'
      ),
    };
  }

  if (parsed.data.confirmed !== true) {
    return {
      ok: false,
      response: errorResponse(
        400,
        'CONFIRMATION_REQUIRED',
        'Final confirmation check is required before saving this change.'
      ),
    };
  }

  return { ok: true, session: auth.session, data: parsed.data };
}

export async function handleChangeProfileEmail(
  request: Request,
  env: Env
): Promise<Response> {
  const step = await parseVerifiedCredentialStep<{
    verificationToken?: unknown;
    newEmail?: unknown;
    confirmEmail?: unknown;
    confirmed?: unknown;
  }>(request, env, 'email');
  if (!step.ok) return step.response;

  const newEmailCheck = validateEmail(step.data.newEmail);
  if (!newEmailCheck.ok) return errorResponse(400, 'INVALID_EMAIL', newEmailCheck.error);

  const confirmCheck = validateEmail(step.data.confirmEmail);
  if (!confirmCheck.ok || confirmCheck.data !== newEmailCheck.data) {
    return errorResponse(400, 'EMAIL_MISMATCH', 'New email and confirmation email must match.');
  }

  if (newEmailCheck.data === step.session.user.email.toLowerCase()) {
    return errorResponse(400, 'NO_CHANGE', 'New email must differ from your current email.');
  }

  const conflict = await env.DB.prepare(
    `SELECT id FROM users WHERE lower(email) = ?1 AND id != ?2 LIMIT 1`
  )
    .bind(newEmailCheck.data, step.session.user.id)
    .first<{ id: string }>();

  if (conflict) {
    return errorResponse(
      409,
      'EMAIL_TAKEN',
      'That email address is already registered to another Citizen account.'
    );
  }

  const nowIso = new Date().toISOString();
  await env.DB.prepare(`UPDATE users SET email = ?1, updated_at = ?2 WHERE id = ?3`)
    .bind(newEmailCheck.data, nowIso, step.session.user.id)
    .run();

  return jsonResponse({
    ok: true,
    user: {
      ...step.session.user,
      email: newEmailCheck.data,
    },
    profile: step.session.profile,
  });
}

export async function handleChangeProfilePlayerId(
  request: Request,
  env: Env
): Promise<Response> {
  const step = await parseVerifiedCredentialStep<{
    verificationToken?: unknown;
    newExternalPlayerId?: unknown;
    confirmExternalPlayerId?: unknown;
    confirmed?: unknown;
  }>(request, env, 'playerId');
  if (!step.ok) return step.response;

  const newIdCheck = validateRequiredExternalPlayerId(step.data.newExternalPlayerId);
  if (!newIdCheck.ok) {
    return errorResponse(400, 'INVALID_EXTERNAL_PLAYER_ID', newIdCheck.error);
  }

  const confirmIdCheck = validateRequiredExternalPlayerId(step.data.confirmExternalPlayerId);
  if (!confirmIdCheck.ok || confirmIdCheck.data !== newIdCheck.data) {
    return errorResponse(
      400,
      'PLAYER_ID_MISMATCH',
      'New in-game account ID and confirmation ID must match.'
    );
  }

  if (newIdCheck.data === step.session.profile.externalPlayerId) {
    return errorResponse(
      400,
      'NO_CHANGE',
      'New in-game account ID must differ from your current ID.'
    );
  }

  const conflict = await env.DB.prepare(
    `SELECT user_id FROM player_profiles WHERE external_player_id = ?1 AND user_id != ?2 LIMIT 1`
  )
    .bind(newIdCheck.data, step.session.user.id)
    .first<{ user_id: string }>();

  if (conflict) {
    return errorResponse(
      409,
      'EXTERNAL_PLAYER_ID_TAKEN',
      'That in-game account ID is already linked to another Citizen account.'
    );
  }

  const nowIso = new Date().toISOString();
  const nextPlatform = step.session.profile.externalPlatform ?? step.session.user.platform;

  await env.DB.prepare(
    `INSERT INTO player_profiles (user_id, display_name, external_player_id, external_platform, linked_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?5)
     ON CONFLICT(user_id) DO UPDATE SET
       external_player_id = excluded.external_player_id,
       linked_at = excluded.linked_at,
       updated_at = excluded.updated_at`
  )
    .bind(
      step.session.user.id,
      step.session.profile.displayName,
      newIdCheck.data,
      nextPlatform,
      nowIso
    )
    .run();

  await syncQueuePlayerIdentifierOnProfileLink(env.DB, step.session.user.id, newIdCheck.data);

  return jsonResponse({
    ok: true,
    user: step.session.user,
    profile: {
      ...step.session.profile,
      externalPlayerId: newIdCheck.data,
      externalPlatform: nextPlatform,
      linkedAt: nowIso,
      updatedAt: nowIso,
    },
  });
}
