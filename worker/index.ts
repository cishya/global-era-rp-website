import {
  applySecurityAndCorsHeaders,
  enforceCorsAndOrigin,
  errorResponse,
  jsonResponse,
} from './lib/http';
import { resolvePaymentRuntime } from './payments/adapter';
import { handleLogin, handleLogout, handleMe, handleRegister } from './routes/auth';
import { handlePublicSiteContent } from './routes/content';
import {
  handleAdminAssignStaff,
  handleAdminAuditLogs,
  handleAdminCreateProduct,
  handleAdminDeleteAnnouncement,
  handleAdminDeleteDevBlogOverride,
  handleAdminDisableOrDeleteProduct,
  handleAdminGetContent,
  handleAdminListOrders,
  handleAdminListProducts,
  handleAdminListStaff,
  handleAdminMfaDisable,
  handleAdminMfaEnable,
  handleAdminMfaSetup,
  handleAdminMfaStatus,
  handleAdminMfaVerify,
  handleAdminOverview,
  handleAdminRevokeStaff,
  handleAdminSaveAnnouncement,
  handleAdminSaveDevBlogOverride,
  handleAdminUpdateCmsOverride,
  handleAdminUpdateOrderDelivery,
  handleAdminUpdateProduct,
} from './routes/admin';
import { handleListOrders, handleRetryOrderPayment, handleCancelOrder, handleCreateOrder, handleGetOrder } from './routes/orders';
import {
  handleGameAckDelivery,
  handleGameClaimBatchDeliveries,
  handleGameClaimSingleDelivery,
  handleGameFailDelivery,
  handleGameHealth,
  handleGameListPendingDeliveries,
} from './routes/gameDeliveries';
import {
  handleChangeProfileEmail,
  handleChangeProfilePlayerId,
  handleGetProfile,
  handleUpdateProfile,
  handleVerifyProfilePassword,
} from './routes/profile';
import { handleListProducts } from './routes/shop';
import { handlePaymentWebhook, handleSandboxSimulate } from './routes/webhooks';

const REQUIRED_CORE_TABLES = [
  'users',
  'products',
  'orders',
  'staff_assignments',
  'delivery_queue',
] as const;

async function handleReadinessHealth(env: Env): Promise<Response> {
  const timestamp = new Date().toISOString();
  try {
    const res = await env.DB.prepare(
      `SELECT name FROM sqlite_master
       WHERE type = 'table'
         AND name IN ('users', 'products', 'orders', 'staff_assignments', 'delivery_queue')`
    ).all<{ name: string }>();

    const presentTables = new Set((res.results ?? []).map((r) => r.name));
    const migrationsReady = REQUIRED_CORE_TABLES.every((t) => presentTables.has(t));

    if (!migrationsReady) {
      return jsonResponse(
        {
          ok: false,
          status: 'degraded',
          service: 'global-era-rp-api',
          checks: {
            database: 'unmigrated',
            migrationsReady: false,
          },
          paymentRuntime: resolvePaymentRuntime(env),
          timestamp,
        },
        503
      );
    }

    return jsonResponse({
      ok: true,
      status: 'healthy',
      service: 'global-era-rp-api',
      checks: {
        database: 'ok',
        migrationsReady: true,
      },
      paymentRuntime: resolvePaymentRuntime(env),
      timestamp,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'health_check_failed',
        error: err instanceof Error ? err.message : 'Database check failed',
      })
    );
    return jsonResponse(
      {
        ok: false,
        status: 'degraded',
        service: 'global-era-rp-api',
        checks: {
          database: 'error',
          migrationsReady: false,
        },
        timestamp,
      },
      503
    );
  }
}

async function routeApiRequest(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const method = request.method.toUpperCase();

  const corsCheck = enforceCorsAndOrigin(request, env);
  if (corsCheck) return corsCheck;

  // Lightweight liveness ping (no D1 dependency) & readiness probe (verifies D1 + core tables)
  if (pathname === '/api/health/live' && method === 'GET') {
    return jsonResponse({
      ok: true,
      status: 'alive',
      service: 'global-era-rp-api',
      timestamp: new Date().toISOString(),
    });
  }
  if (pathname === '/api/health' && method === 'GET') {
    return handleReadinessHealth(env);
  }

  // Authentication routes
  if (pathname === '/api/auth/register' && method === 'POST') {
    return handleRegister(request, env);
  }
  if (pathname === '/api/auth/login' && method === 'POST') {
    return handleLogin(request, env);
  }
  if (pathname === '/api/auth/logout' && method === 'POST') {
    return handleLogout(request, env);
  }
  if (pathname === '/api/auth/me' && method === 'GET') {
    return handleMe(request, env);
  }

  // Player Profile routes (authenticated user only)
  if (pathname === '/api/profile' && method === 'GET') {
    return handleGetProfile(request, env);
  }
  if (pathname === '/api/profile' && method === 'PATCH') {
    return handleUpdateProfile(request, env);
  }
  if (pathname === '/api/profile/verify-password' && method === 'POST') {
    return handleVerifyProfilePassword(request, env);
  }
  if (pathname === '/api/profile/email' && method === 'POST') {
    return handleChangeProfileEmail(request, env);
  }
  if (pathname === '/api/profile/player-id' && method === 'POST') {
    return handleChangeProfilePlayerId(request, env);
  }

  // Public D1 Shop Catalog & Published CMS Announcements
  if (pathname === '/api/shop/products' && method === 'GET') {
    return handleListProducts(request, env);
  }
  if (pathname === '/api/site/content' && method === 'GET') {
    return handlePublicSiteContent(request, env);
  }

  // Protected Admin & Staff Routes
  if (pathname === '/api/admin/mfa/status' && method === 'GET') {
    return handleAdminMfaStatus(request, env);
  }
  if (pathname === '/api/admin/mfa/setup' && method === 'POST') {
    return handleAdminMfaSetup(request, env);
  }
  if (pathname === '/api/admin/mfa/enable' && method === 'POST') {
    return handleAdminMfaEnable(request, env);
  }
  if (pathname === '/api/admin/mfa/verify' && method === 'POST') {
    return handleAdminMfaVerify(request, env);
  }
  if (pathname === '/api/admin/mfa/disable' && method === 'POST') {
    return handleAdminMfaDisable(request, env);
  }
  if (pathname === '/api/admin/overview' && method === 'GET') {
    return handleAdminOverview(request, env);
  }
  if (pathname === '/api/admin/products' && method === 'GET') {
    return handleAdminListProducts(request, env);
  }
  if (pathname === '/api/admin/products' && method === 'POST') {
    return handleAdminCreateProduct(request, env);
  }
  const adminProdMatch = /^\/api\/admin\/products\/([A-Za-z0-9_-]+)$/.exec(pathname);
  if (adminProdMatch) {
    if (method === 'PATCH') {
      return handleAdminUpdateProduct(request, env, adminProdMatch[1]);
    }
    if (method === 'DELETE') {
      return handleAdminDisableOrDeleteProduct(request, env, adminProdMatch[1]);
    }
  }
  if (pathname === '/api/admin/orders' && method === 'GET') {
    return handleAdminListOrders(request, env);
  }
  const adminOrderMatch = /^\/api\/admin\/orders\/([A-Za-z0-9_-]+)$/.exec(pathname);
  if (adminOrderMatch && method === 'PATCH') {
    return handleAdminUpdateOrderDelivery(request, env, adminOrderMatch[1]);
  }
  if (pathname === '/api/admin/content' && method === 'GET') {
    return handleAdminGetContent(request, env);
  }
  if (pathname === '/api/admin/content/announcements' && method === 'POST') {
    return handleAdminSaveAnnouncement(request, env);
  }
  const adminAnnMatch = /^\/api\/admin\/content\/announcements\/([A-Za-z0-9_-]+)$/.exec(
    pathname
  );
  if (adminAnnMatch) {
    if (method === 'PATCH') {
      return handleAdminSaveAnnouncement(request, env, adminAnnMatch[1]);
    }
    if (method === 'DELETE') {
      return handleAdminDeleteAnnouncement(request, env, adminAnnMatch[1]);
    }
  }
  const adminCmsKeyMatch = /^\/api\/admin\/content\/overrides\/([A-Za-z0-9._-]+)$/.exec(
    pathname
  );
  if (adminCmsKeyMatch && method === 'PATCH') {
    return handleAdminUpdateCmsOverride(request, env, adminCmsKeyMatch[1]);
  }
  const adminDevBlogMatch = /^\/api\/admin\/content\/devblog\/([A-Za-z0-9_-]+)$/.exec(
    pathname
  );
  if (adminDevBlogMatch) {
    if (method === 'PATCH' || method === 'PUT') {
      return handleAdminSaveDevBlogOverride(request, env, adminDevBlogMatch[1]);
    }
    if (method === 'DELETE') {
      return handleAdminDeleteDevBlogOverride(request, env, adminDevBlogMatch[1]);
    }
  }
  if (pathname === '/api/admin/staff' && method === 'GET') {
    return handleAdminListStaff(request, env);
  }
  if (pathname === '/api/admin/staff' && method === 'POST') {
    return handleAdminAssignStaff(request, env);
  }
  const adminStaffMatch = /^\/api\/admin\/staff\/([A-Za-z0-9_-]+)$/.exec(pathname);
  if (adminStaffMatch && method === 'DELETE') {
    return handleAdminRevokeStaff(request, env, adminStaffMatch[1]);
  }
  if (pathname === '/api/admin/audit-logs' && method === 'GET') {
    return handleAdminAuditLogs(request, env);
  }

  // Checkout & Authenticated Player Order Ownership routes
  if ((pathname === '/api/checkout' || pathname === '/api/orders') && method === 'POST') {
    return handleCreateOrder(request, env);
  }
  if (pathname === '/api/orders' && method === 'GET') {
    return handleListOrders(request, env);
  }

  const orderRetryMatch = /^\/api\/orders\/([A-Za-z0-9_-]+)\/retry$/.exec(pathname);
  if (orderRetryMatch && method === 'POST') {
    return handleRetryOrderPayment(request, env, orderRetryMatch[1]);
  }

  const orderCancelMatch = /^\/api\/orders\/([A-Za-z0-9_-]+)\/cancel$/.exec(pathname);
  if (orderCancelMatch && method === 'POST') {
    return handleCancelOrder(request, env, orderCancelMatch[1]);
  }

  const orderDetailMatch = /^\/api\/orders\/([A-Za-z0-9_-]+)$/.exec(pathname);
  if (orderDetailMatch && method === 'GET') {
    return handleGetOrder(request, env, orderDetailMatch[1]);
  }

  // Authenticated Provider Webhook Callback
  const webhookMatch = /^\/api\/webhooks\/payments\/([A-Za-z0-9_-]+)$/.exec(pathname);
  if (webhookMatch && method === 'POST') {
    return handlePaymentWebhook(request, env, webhookMatch[1]);
  }

  // Local/Test Sandbox Simulator (explicitly gated by SANDBOX_MODE=true & LIVE_PAYMENTS_ENABLED!=true)
  const sandboxMatch = /^\/api\/sandbox\/orders\/([A-Za-z0-9_-]+)\/simulate$/.exec(pathname);
  if (sandboxMatch && method === 'POST') {
    return handleSandboxSimulate(request, env, sandboxMatch[1]);
  }

  // Private Server-to-Server Game Fulfillment API (disabled by default via GAME_INTEGRATION_ENABLED=false)
  if (pathname === '/api/game/health' && method === 'GET') {
    return handleGameHealth(request, env);
  }
  if (pathname === '/api/game/deliveries/pending' && method === 'GET') {
    return handleGameListPendingDeliveries(request, env);
  }
  if (pathname === '/api/game/deliveries/claim' && method === 'POST') {
    return handleGameClaimBatchDeliveries(request, env);
  }
  const gameActionMatch = /^\/api\/game\/deliveries\/([A-Za-z0-9_-]+)\/(claim|ack|fail)$/.exec(
    pathname
  );
  if (gameActionMatch && method === 'POST') {
    const [, deliveryId, action] = gameActionMatch;
    if (action === 'claim') return handleGameClaimSingleDelivery(request, env, deliveryId);
    if (action === 'ack') return handleGameAckDelivery(request, env, deliveryId);
    return handleGameFailDelivery(request, env, deliveryId);
  }

  return errorResponse(404, 'API_ROUTE_NOT_FOUND', `No endpoint for ${method} ${pathname}`);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const startedMs = Date.now();
    const requestId = request.headers.get('CF-Ray')?.trim() || crypto.randomUUID();
    const method = request.method.toUpperCase();

    try {
      if (url.pathname.startsWith('/api/')) {
        const rawRes = await routeApiRequest(request, env);
        const wrappedRes = applySecurityAndCorsHeaders(rawRes, request, env, requestId);
        const durationMs = Date.now() - startedMs;

        if (wrappedRes.status >= 500) {
          console.error(
            JSON.stringify({
              level: 'error',
              event: 'api_server_error',
              requestId,
              method,
              path: url.pathname,
              status: wrappedRes.status,
              durationMs,
            })
          );
        } else if (wrappedRes.status === 401 || wrappedRes.status === 403 || wrappedRes.status === 429) {
          console.warn(
            JSON.stringify({
              level: 'warn',
              event: 'api_security_rejection',
              requestId,
              method,
              path: url.pathname,
              status: wrappedRes.status,
              durationMs,
            })
          );
        }

        return wrappedRes;
      }

      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        return applySecurityAndCorsHeaders(assetRes, request, env, requestId);
      }

      return new Response('Not found', { status: 404 });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      const durationMs = Date.now() - startedMs;
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'worker_unhandled_error',
          requestId,
          method,
          path: url.pathname,
          durationMs,
          error: message,
        })
      );
      return applySecurityAndCorsHeaders(
        errorResponse(500, 'INTERNAL_ERROR', 'An unexpected server error occurred.'),
        request,
        env,
        requestId
      );
    }
  },
} satisfies ExportedHandler<Env>;
