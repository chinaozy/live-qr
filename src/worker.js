import { buildConfig } from './config.js';
import { buildHtml } from './html.js';
import { RelayRoom } from './relay-room.js';

export { RelayRoom };

function jsonNotFound() {
  return new Response(JSON.stringify({ error: 'NOT_FOUND', message: '接口不存在' }), {
    status: 404,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (request.method === 'GET' && (p === '/' || p === '/u')) {
      const html = buildHtml(buildConfig(env));
      return new Response(html, {
        status: 200,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
        },
      });
    }

    if (
      (request.method === 'POST' && (p === '/api/push' || p === '/api/clear')) ||
      (request.method === 'GET' && (p === '/api/poll' || p === '/healthz'))
    ) {
      const id = env.RELAY_ROOM.idFromName('global');
      const stub = env.RELAY_ROOM.get(id);
      return stub.fetch(request);
    }

    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status !== 404) {
        return assetRes;
      }
    }

    return jsonNotFound();
  },
};
