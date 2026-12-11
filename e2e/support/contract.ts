import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base } from '@playwright/test';
import { build, preview } from 'vite';

export const test = base.extend<{ demoRoomIds: string }>({
  demoRoomIds: ['', { option: true }],
  baseURL: async ({ browserName, demoRoomIds }, use) => {
    const outDir = await mkdtemp(join(tmpdir(), `moing-auth-${browserName}-`));
    const config = {
      build: { outDir },
      logLevel: 'error' as const,
      define: {
        'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/'),
        'import.meta.env.VITE_DEMO_ROOM_IDS': JSON.stringify(demoRoomIds),
      },
    };
    await build(config);
    const server = await preview({
      ...config,
      preview: { port: 0, host: '127.0.0.1' },
    });
    try {
      const address = server.httpServer?.address();
      if (!address || typeof address === 'string')
        throw new Error('Missing port');
      await use(`http://127.0.0.1:${address.port}`);
    } finally {
      await server.close();
      await rm(outDir, { recursive: true, force: true });
    }
  },
});
