import { Hono } from 'hono';
import { buildConfig } from './config.js';
import { buildHtml } from './html.js';

export function createApp({ getEnv, dispatchRelay, serveStatic }) {
  const app = new Hono();

  app.get('/', (c) => {
    const html = buildHtml(buildConfig(getEnv(c)));
    return c.html(html, 200, { 'cache-control': 'no-store' });
  });

  app.get('/u', (c) => {
    const html = buildHtml(buildConfig(getEnv(c)));
    return c.html(html, 200, { 'cache-control': 'no-store' });
  });

  app.get('/healthz', (c) => dispatchRelay(c));
  app.get('/api/poll', (c) => dispatchRelay(c));
  app.post('/api/push', (c) => dispatchRelay(c));
  app.post('/api/clear', (c) => dispatchRelay(c));

  if (serveStatic) {
    app.on(['GET', 'HEAD'], '*', async (c, next) => {
      const res = await serveStatic(c);
      if (res && res.status !== 404) {
        return res;
      }
      return next();
    });
  }

  app.notFound((c) =>
    c.json(
      { error: 'NOT_FOUND', message: '接口不存在' },
      404,
      { 'cache-control': 'no-store' }
    )
  );

  return app;
}
