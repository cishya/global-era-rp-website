import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { generateTotpCode } from '../worker/lib/totp';

function extractCookieHeader(response: Response): string {
  const raw = response.headers.get('Set-Cookie');
  if (!raw) throw new Error('Expected Set-Cookie header');
  return raw.split(';')[0];
}

async function registerUser(username: string, email: string, password = 'StrongPass123!') {
  const res = await exports.default.fetch('http://localhost/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Test-Client-IP': '198.51.100.55',
    },
    body: JSON.stringify({
      username,
      email,
      externalPlayerId: `GERP-ADM-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      password,
      platform: 'Mobile / PC',
    }),
  });
  const body = (await res.json()) as Record<string, any>;
  return { res, body, cookie: res.ok ? extractCookieHeader(res) : '' };
}

async function loginUser(email: string, password = 'StrongPass123!') {
  const res = await exports.default.fetch('http://localhost/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Test-Client-IP': '198.51.100.56',
    },
    body: JSON.stringify({ email, password }),
  });
  const body = (await res.json()) as Record<string, any>;
  return { res, body, cookie: res.ok ? extractCookieHeader(res) : '' };
}

describe('Global Era RP Admin Security, RBAC Permissions, MFA, CMS & Audit Trail', () => {
  it('blocks unauthenticated visitors and ordinary players from every admin route', async () => {
    // 1. Unauthenticated access must fail with 401
    for (const path of [
      '/api/admin/overview',
      '/api/admin/products',
      '/api/admin/orders',
      '/api/admin/content',
      '/api/admin/staff',
      '/api/admin/audit-logs',
    ]) {
      const res = await exports.default.fetch(`http://localhost${path}`);
      expect(res.status).toBe(401);
    }

    // 2. Ordinary player must receive 403 STAFF_REQUIRED across all admin routes
    const player = await registerUser(
      'OrdinaryCitizen',
      `citizen_std_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    expect(player.res.status).toBe(201);
    expect(player.body.user.staffRole).toBeNull();
    expect(player.body.user.permissions).toEqual([]);

    for (const [method, path, body] of [
      ['GET', '/api/admin/overview'],
      ['GET', '/api/admin/products'],
      ['POST', '/api/admin/products', JSON.stringify({ name: 'HackItem' })],
      ['GET', '/api/admin/orders'],
      ['GET', '/api/admin/content'],
      ['GET', '/api/admin/staff'],
      ['POST', '/api/admin/staff', JSON.stringify({ email: player.body.user.email, staffRole: 'owner' })],
      ['GET', '/api/admin/audit-logs'],
      ['POST', '/api/admin/mfa/setup'],
    ] as [string, string, string?][]) {
      const res = await exports.default.fetch(`http://localhost${path}`, {
        method,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          Cookie: player.cookie,
        },
        body,
      });
      expect(res.status).toBe(403);
    }
  });

  it('enforces granular staff RBAC roles and prevents unauthorized staff from escalating privileges', async () => {
    // Register configured bootstrap owner
    const owner = await registerUser('StudioOwner', 'owner@globalerarp.test');
    expect(owner.res.status).toBe(201);
    expect(owner.body.user.staffRole).toBe('owner');
    expect(owner.body.user.permissions).toContain('staff:manage');

    // Register role test accounts as ordinary users first
    const catUser = await registerUser(
      'CatMgr',
      `cat_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    const supportUser = await registerUser(
      'SupportRep',
      `sup_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    const editorUser = await registerUser(
      'NewsEditor',
      `edt_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    const adminNoRbac = await registerUser(
      'OpsAdmin',
      `ops_${crypto.randomUUID().slice(0, 8)}@example.com`
    );

    // Owner assigns roles
    for (const [email, staffRole] of [
      [catUser.body.user.email, 'catalog_manager'],
      [supportUser.body.user.email, 'support_agent'],
      [editorUser.body.user.email, 'content_editor'],
      [adminNoRbac.body.user.email, 'admin'],
    ]) {
      const assignRes = await exports.default.fetch('http://localhost/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({ email, staffRole }),
      });
      expect(assignRes.status).toBe(200);
    }

    // 1. catalog_manager: CAN manage products, CANNOT view orders, publish content, or alter staff
    const createProd = await exports.default.fetch('http://localhost/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: catUser.cookie },
      body: JSON.stringify({
        slug: `rbactest-crate-${crypto.randomUUID().slice(0, 6)}`,
        category: 'digital',
        name: 'RBAC Test Crate (Sample)',
        shortDescription: 'Created by catalog_manager in RBAC test.',
        samplePriceCents: 1499,
        imageUrl: '/images/shop/ge-digital-pack.webp',
        sortOrder: 95,
      }),
    });
    expect(createProd.status).toBe(201);
    const createdProdId = ((await createProd.json()) as any).product.id;

    expect(
      (
        await exports.default.fetch('http://localhost/api/admin/orders', {
          headers: { Cookie: catUser.cookie },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await exports.default.fetch('http://localhost/api/admin/content/announcements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: catUser.cookie },
          body: JSON.stringify({ title: 'Blocked', message: 'No permission' }),
        })
      ).status
    ).toBe(403);
    expect(
      (
        await exports.default.fetch('http://localhost/api/admin/staff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: catUser.cookie },
          body: JSON.stringify({ email: catUser.body.user.email, staffRole: 'owner' }),
        })
      ).status
    ).toBe(403);

    // Disable created product cleanly via DELETE soft-archive
    const disableProd = await exports.default.fetch(
      `http://localhost/api/admin/products/${createdProdId}`,
      { method: 'DELETE', headers: { Cookie: catUser.cookie } }
    );
    expect(disableProd.status).toBe(200);

    // 2. support_agent: CAN inspect/fulfill orders, CANNOT modify products/content/staff
    const buyerOrder = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: catUser.cookie },
      body: JSON.stringify({
        items: [{ productId: 'ge-coins-starter', quantity: 1 }],
        targetHandle: '@CatMgr',
        idempotencyKey: `rbac_ord_${crypto.randomUUID()}`,
      }),
    });
    const orderId = ((await buyerOrder.json()) as any).order.id;

    const listOrdersRes = await exports.default.fetch('http://localhost/api/admin/orders', {
      headers: { Cookie: supportUser.cookie },
    });
    expect(listOrdersRes.status).toBe(200);

    const unpaidFulfillRes = await exports.default.fetch(
      `http://localhost/api/admin/orders/${orderId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: supportUser.cookie },
        body: JSON.stringify({ deliveryStatus: 'delivered', deliveryNote: 'Blocked before payment' }),
      }
    );
    expect(unpaidFulfillRes.status).toBe(409);
    expect(((await unpaidFulfillRes.json()) as any).code).toBe('CANNOT_DELIVER_UNPAID');

    const simPaidRes = await exports.default.fetch(
      `http://localhost/api/sandbox/orders/${orderId}/simulate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: catUser.cookie },
        body: JSON.stringify({ outcome: 'succeeded' }),
      }
    );
    expect(simPaidRes.status).toBe(200);

    const fulfillRes = await exports.default.fetch(
      `http://localhost/api/admin/orders/${orderId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: supportUser.cookie },
        body: JSON.stringify({ deliveryStatus: 'delivered', deliveryNote: 'Verified handoff' }),
      }
    );
    expect(fulfillRes.status).toBe(200);

    expect(
      (
        await exports.default.fetch('http://localhost/api/admin/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: supportUser.cookie },
          body: JSON.stringify({ slug: 'nope', name: 'NopeItem' }),
        })
      ).status
    ).toBe(403);

    // 3. content_editor: CAN publish announcements & overrides, CANNOT touch orders or staff
    const annRes = await exports.default.fetch(
      'http://localhost/api/admin/content/announcements',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: editorUser.cookie },
        body: JSON.stringify({
          title: 'Closed Beta Briefing',
          message: 'Wave 01 readiness update from Bort Studios.',
          badgeLabel: 'BETA NEWS',
          ctaLabel: 'Open Beta',
          ctaHref: '#beta',
          severity: 'beta',
          isPublished: true,
        }),
      }
    );
    expect(annRes.status).toBe(200);

    const publicContentRes = await exports.default.fetch('http://localhost/api/site/content');
    const publicContent = (await publicContentRes.json()) as any;
    expect(publicContent.announcements.some((a: any) => a.title === 'Closed Beta Briefing')).toBe(
      true
    );

    expect(
      (
        await exports.default.fetch('http://localhost/api/admin/orders', {
          headers: { Cookie: editorUser.cookie },
        })
      ).status
    ).toBe(403);

    // 4. Even 'admin' role (non-owner) is strictly blocked from changing staff permissions
    expect(
      (
        await exports.default.fetch('http://localhost/api/admin/staff', {
          headers: { Cookie: adminNoRbac.cookie },
        })
      ).status
    ).toBe(403);
    expect(
      (
        await exports.default.fetch('http://localhost/api/admin/staff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: adminNoRbac.cookie },
          body: JSON.stringify({ email: adminNoRbac.body.user.email, staffRole: 'owner' }),
        })
      ).status
    ).toBe(403);

    // 5. Owner cannot revoke the last active owner
    const revokeLastOwner = await exports.default.fetch(
      `http://localhost/api/admin/staff/${owner.body.user.id}`,
      { method: 'DELETE', headers: { Cookie: owner.cookie } }
    );
    expect(revokeLastOwner.status).toBe(409);

    // 6. Owner audit log captures sensitive operations accurately
    const auditRes = await exports.default.fetch('http://localhost/api/admin/audit-logs', {
      headers: { Cookie: owner.cookie },
    });
    expect(auditRes.status).toBe(200);
    const auditBody = (await auditRes.json()) as any;
    const actions = auditBody.logs.map((l: any) => l.action);
    expect(actions).toContain('staff.assign');
    expect(actions).toContain('product.create');
    expect(actions).toContain('order.delivery_update');
    expect(actions).toContain('content.announcement_create');
  });

  it('enforces TOTP MFA verification on enrolled staff sessions and logs failures/unlocks', async () => {
    const staffEmail = `mfa_staff_${crypto.randomUUID().slice(0, 8)}@example.com`;
    const staff = await registerUser('MfaStaff', staffEmail);

    // Promote staff member via existing owner or direct D1 staff fixture
    await env.DB.prepare(
      `INSERT INTO staff_assignments (user_id, staff_role, is_active, assigned_by)
       VALUES (?1, 'admin', 1, ?1)`
    )
      .bind(staff.body.user.id)
      .run();

    // Enroll TOTP MFA
    const setupRes = await exports.default.fetch('http://localhost/api/admin/mfa/setup', {
      method: 'POST',
      headers: { Cookie: staff.cookie },
    });
    expect(setupRes.status).toBe(200);
    const setupBody = (await setupRes.json()) as any;
    expect(setupBody.secret).toBeTruthy();
    expect(setupBody.recoveryCodes.length).toBe(6);

    // Verify encrypted secret in D1 is NOT stored as raw base32 secret
    const mfaRow = await env.DB.prepare(
      `SELECT totp_secret_encrypted FROM user_mfa WHERE user_id = ?1`
    )
      .bind(staff.body.user.id)
      .first<{ totp_secret_encrypted: string }>();
    expect(mfaRow?.totp_secret_encrypted).not.toContain(setupBody.secret);

    const validCode = await generateTotpCode(setupBody.secret);
    expect(validCode).toMatch(/^\d{6}$/);

    const enableRes = await exports.default.fetch('http://localhost/api/admin/mfa/enable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: staff.cookie },
      body: JSON.stringify({ code: validCode }),
    });
    expect(enableRes.status).toBe(200);

    // Re-login creates an MFA-pending session
    const freshLogin = await loginUser(staffEmail);
    expect(freshLogin.res.status).toBe(200);
    expect(freshLogin.body.user.mfaEnabled).toBe(true);
    expect(freshLogin.body.user.mfaVerified).toBe(false);

    // Admin routes MUST reject pending-MFA session cleanly with 403 MFA_REQUIRED
    const blockedRes = await exports.default.fetch('http://localhost/api/admin/overview', {
      headers: { Cookie: freshLogin.cookie },
    });
    expect(blockedRes.status).toBe(403);
    const blockedBody = (await blockedRes.json()) as any;
    expect(blockedBody.code).toBe('MFA_REQUIRED');

    // Wrong code fails cleanly with 401
    const badMfa = await exports.default.fetch('http://localhost/api/admin/mfa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: freshLogin.cookie },
      body: JSON.stringify({ code: '000000' }),
    });
    if (validCode !== '000000') {
      expect(badMfa.status).toBe(401);
    }

    // Recovery code unlocks session cleanly once
    const recoveryVerify = await exports.default.fetch('http://localhost/api/admin/mfa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: freshLogin.cookie },
      body: JSON.stringify({ code: setupBody.recoveryCodes[0] }),
    });
    expect(recoveryVerify.status).toBe(200);

    // Now /api/admin/overview unlocks cleanly!
    const unlockedRes = await exports.default.fetch('http://localhost/api/admin/overview', {
      headers: { Cookie: freshLogin.cookie },
    });
    expect(unlockedRes.status).toBe(200);
  });

  it('reflects approved product edits on public shop, manages devblog news overrides/reverts cleanly, and protects last owner from demotion', async () => {
    const regOwner = await registerUser('OwnerCms', 'owner@globalerarp.test');
    const owner =
      regOwner.res.status === 201 ? regOwner : await loginUser('owner@globalerarp.test');
    expect(owner.res.status).toBeGreaterThanOrEqual(200);
    expect(owner.res.status).toBeLessThan(300);

    const support = await registerUser(
      'SupportGuard',
      `sup_guard_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    await exports.default.fetch('http://localhost/api/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify({ email: support.body.user.email, staffRole: 'support_agent' }),
    });

    // 1. Last active owner cannot be demoted via staff role assignment
    const demoteOwner = await exports.default.fetch('http://localhost/api/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify({ email: 'owner@globalerarp.test', staffRole: 'admin' }),
    });
    expect(demoteOwner.status).toBe(409);
    expect(((await demoteOwner.json()) as any).code).toBe('LAST_OWNER_PROTECTED');

    // 2. Invalid/unsafe product update payloads are rejected server-side
    const unsafeImgRes = await exports.default.fetch(
      'http://localhost/api/admin/products/ge-coins-starter',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({ imageUrl: 'javascript:alert(1)' }),
      }
    );
    expect(unsafeImgRes.status).toBe(400);
    expect(((await unsafeImgRes.json()) as any).code).toBe('INVALID_IMAGE_URL');

    const badDescRes = await exports.default.fetch(
      'http://localhost/api/admin/products/ge-coins-starter',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({ fullDescription: 'short' }),
      }
    );
    expect(badDescRes.status).toBe(400);
    expect(((await badDescRes.json()) as any).code).toBe('INVALID_FULL_DESC');

    // 3. Approved product update appears on public /api/shop/products
    const updatedName = `Starter Cash Drop Adjusted ${crypto.randomUUID().slice(0, 4)}`;
    const updateProdRes = await exports.default.fetch(
      'http://localhost/api/admin/products/ge-coins-starter',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({
          name: updatedName,
          samplePriceCents: 699,
          includes: ['Adjusted 10,000 GE Coins', 'Clean D1 Audit Sync'],
        }),
      }
    );
    expect(updateProdRes.status).toBe(200);

    const shopPublicRes = await exports.default.fetch('http://localhost/api/shop/products');
    expect(shopPublicRes.status).toBe(200);
    const shopPublicBody = (await shopPublicRes.json()) as any;
    const updatedProduct = shopPublicBody.products.find((p: any) => p.id === 'ge-coins-starter');
    expect(updatedProduct?.name).toBe(updatedName);
    expect(updatedProduct?.samplePriceCents).toBe(699);
    expect(updatedProduct?.includes).toContain('Clean D1 Audit Sync');

    // 4. Dev Blog news override RBAC + validation + public sync + clean revert
    const unauthNewsRes = await exports.default.fetch(
      'http://localhost/api/admin/content/devblog/police-hq',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: support.cookie },
        body: JSON.stringify({
          tag: 'LSPD',
          title: 'Unauthorized Edit Attempt',
          caption: 'Support agents must not overwrite Dev Blog items.',
          isEnabled: true,
        }),
      }
    );
    expect(unauthNewsRes.status).toBe(403);

    const saveNewsRes = await exports.default.fetch(
      'http://localhost/api/admin/content/devblog/police-hq',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({
          tag: 'PRECINCT 01',
          title: 'Mission Row Precinct Rebuilt',
          caption: 'Updated dispatch terminal, intake desk, and patrol briefing wings.',
          isEnabled: true,
        }),
      }
    );
    expect(saveNewsRes.status).toBe(200);

    const siteAfterNews = (await (
      await exports.default.fetch('http://localhost/api/site/content')
    ).json()) as any;
    expect(siteAfterNews.devBlogOverrides['police-hq']?.title).toBe(
      'Mission Row Precinct Rebuilt'
    );
    expect(siteAfterNews.devBlogOverrides['police-hq']?.tag).toBe('PRECINCT 01');

    const revertNewsRes = await exports.default.fetch(
      'http://localhost/api/admin/content/devblog/police-hq',
      {
        method: 'DELETE',
        headers: { Cookie: owner.cookie },
      }
    );
    expect(revertNewsRes.status).toBe(200);

    const siteAfterRevert = (await (
      await exports.default.fetch('http://localhost/api/site/content')
    ).json()) as any;
    expect(siteAfterRevert.devBlogOverrides['police-hq']).toBeUndefined();

    // 5. Audit log contains all sensitive operations performed above
    const auditLogsBody = (await (
      await exports.default.fetch('http://localhost/api/admin/audit-logs?limit=25', {
        headers: { Cookie: owner.cookie },
      })
    ).json()) as any;
    const loggedActions = auditLogsBody.logs.map((l: any) => l.action);
    expect(loggedActions).toContain('product.update');
    expect(loggedActions).toContain('content.devblog_update');
    expect(loggedActions).toContain('content.devblog_revert');
  });
});
