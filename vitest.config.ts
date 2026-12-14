import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      const migrationsPath = path.join(rootDir, 'migrations');
      const migrations = await readD1Migrations(migrationsPath);

      return {
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            SESSION_SECRET: crypto.randomBytes(32).toString('hex'),
            PAYMENT_WEBHOOK_SECRET: crypto.randomBytes(32).toString('hex'),
            PAYMENT_PROVIDER: 'sandbox',
            LIVE_PAYMENTS_ENABLED: 'false',
            SANDBOX_MODE: 'true',
            ADMIN_BOOTSTRAP_EMAILS: 'owner@globalerarp.test',
          },
        },
      };
    }),
  ],
  test: {
    setupFiles: ['./test/apply-migrations.ts'],
  },
});
