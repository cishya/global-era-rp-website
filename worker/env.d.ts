/// <reference path="../worker-configuration.d.ts" />

// Declare secret & optional runtime keys explicitly so clean checkouts and
// `wrangler types` regeneration never erase server-only TypeScript definitions.
interface Env {
  SESSION_SECRET: string;
  PAYMENT_WEBHOOK_SECRET: string;
  ALLOWED_ORIGINS?: string;
  GAME_INTEGRATION_ENABLED?: string;
  GAME_SERVER_HMAC_SECRET?: string;
  GAME_SERVER_HMAC_SECRET_NEXT?: string;
  GAME_SERVER_KEY_ID?: string;
}
