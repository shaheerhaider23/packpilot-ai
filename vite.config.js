import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import generatePackingHandler from './api/generate-packing-list.js';

/**
 * Loads GEMINI_API_KEY from local .env into process.env (server-side only)
 * so `npm run dev` can execute /api/generate-packing-list without needing Vercel CLI.
 */
function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

function localApiPlugin() {
  return {
    name: 'packpilot-local-api',
    configureServer(server) {
      loadLocalEnv();
      server.middlewares.use('/api/generate-packing-list', (req, res) => {
        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
          const rawBody = Buffer.concat(chunks).toString('utf8');
          req.body = rawBody || '{}';
          generatePackingHandler(req, res).catch(() => {
            if (!res.writableEnded) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: false,
                  code: 'GEMINI_ERROR',
                  error: 'Unexpected local API error.',
                })
              );
            }
          });
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
});
