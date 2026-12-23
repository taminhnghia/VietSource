import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  APP_VERSION,
  buildHealthPayload,
  buildVersionPayload,
  handleAiSourcingRequest,
} from './server/aiSourcingHandler';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Ensure API responses are never cached and never return SPA HTML fallback
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json(buildHealthPayload());
  });

  app.get('/api/version', (_req: Request, res: Response) => {
    res.json(buildVersionPayload());
  });

  app.post('/api/ai/sourcing', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = await handleAiSourcingRequest({
      prompt: req.body?.prompt,
      lang: req.body?.lang,
      authHeader: typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined,
      clientIp,
    });
    res.status(result.status).json(result.body);
  });

  // Explicit 404 JSON for unknown /api/* routes (never fall through to SPA HTML)
  app.use('/api', (req: Request, res: Response) => {
    res.status(404).json({
      error: 'API_NOT_FOUND',
      path: req.originalUrl,
    });
  });

  const httpServer = http.createServer(app);

  // In development, mount Vite middleware; in production serve built dist/
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const enableLocalHmr = process.env.ENABLE_LOCAL_HMR === 'true' && process.env.DISABLE_HMR !== 'true';
    const disableClientWsPlugin = {
      name: 'vietsource-disable-hmr-ws-client',
      enforce: 'post' as const,
      transform(code: string, id: string) {
        const cleanId = id.split('?', 1)[0];
        if (!cleanId.endsWith('/@vite/client') && !cleanId.endsWith('/dist/client/client.mjs')) {
          return null;
        }
        if (!code.includes('transport.connect(createHMRHandler(handleMessage));')) {
          return null;
        }
        return {
          code: code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled in middleware mode */'
            )
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            )
            .replace('ws.send(JSON.stringify(data));', 'ws?.send(JSON.stringify(data));'),
          map: null,
        };
      },
    };
    const vite = await createViteServer({
      plugins: enableLocalHmr ? [] : [disableClientWsPlugin],
      server: {
        middlewareMode: true,
        hmr: enableLocalHmr,
        ws: enableLocalHmr ? { server: httpServer } : false,
        watch: enableLocalHmr ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VietSource Global v${APP_VERSION} listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
