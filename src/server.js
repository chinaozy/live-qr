import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createAdaptorServer } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app.js';
import { buildConfig, buildServerConfig } from './config.js';
import { RelayRoom } from './relay-room.js';
import { createFileStorage, createMemoryStorage } from './storage.js';

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');

/**
 * Loads `.env` into `process.env` via Node.js built-in `process.loadEnvFile` when present.
 * Existing environment variables take precedence; missing `.env` is silently ignored.
 */
export function loadEnvIfPresent(envPath = '.env') {
  if (typeof process.loadEnvFile !== 'function') return;
  try {
    process.loadEnvFile(envPath);
  } catch (err) {
    if (err && err.code === 'ENOENT') return;
    console.warn(`[env] 加载 ${envPath} 失败:`, err?.message || err);
  }
}

function resolveRemoteIp(c) {
  try {
    const info = getConnInfo(c);
    return info?.remote?.address || 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function createNodeServer(env = process.env) {
  const serverCfg = buildServerConfig(env);
  const storage = serverCfg.stateFile
    ? createFileStorage(serverCfg.stateFile)
    : createMemoryStorage();

  const initTasks = [];
  const ctx = {
    storage,
    blockConcurrencyWhile(fn) {
      const p = Promise.resolve().then(fn);
      initTasks.push(p);
      return p;
    },
  };

  const room = new RelayRoom(ctx, env);
  await Promise.all(initTasks);

  const staticMiddleware = serveStatic({
    root: PUBLIC_DIR,
    onFound: (_filePath, c) => {
      if (c.req.path === '/vendor/jsQR.js') {
        c.header('Cache-Control', 'public, max-age=86400');
      }
    },
  });

  const app = createApp({
    getEnv: () => env,
    dispatchRelay: (c) =>
      room.fetch(c.req.raw, {
        clientIp: resolveRemoteIp(c),
        trustProxy: serverCfg.trustProxy,
      }),
    serveStatic: (c) => {
      if (c.req.path === '/_headers') return null;
      return staticMiddleware(c, async () => undefined);
    },
  });

  const server = createAdaptorServer({
    fetch: app.fetch,
    hostname: serverCfg.host,
  });

  const address = await new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off('error', onError);
      reject(err);
    };
    server.once('error', onError);
    server.listen(serverCfg.port, serverCfg.host, () => {
      server.off('error', onError);
      resolve(server.address());
    });
  });

  let closePromise = null;
  const close = () => {
    if (closePromise) return closePromise;
    closePromise = new Promise((resolve) => {
      let settled = false;
      let idleTimer = null;
      let forceTimer = null;
      const done = () => {
        if (settled) return;
        settled = true;
        if (idleTimer) clearTimeout(idleTimer);
        if (forceTimer) clearTimeout(forceTimer);
        resolve();
      };
      room.close();
      server.close(done);
      server.closeIdleConnections?.();
      // Active long-poll responses flushed by room.close() become idle right after writing.
      idleTimer = setTimeout(() => {
        server.closeIdleConnections?.();
      }, 25);
      idleTimer.unref?.();
      forceTimer = setTimeout(() => {
        server.closeAllConnections?.();
        done();
      }, 1000);
      forceTimer.unref?.();
    });
    return closePromise;
  };

  return {
    server,
    app,
    room,
    config: serverCfg,
    appConfig: buildConfig(env),
    address,
    close,
  };
}

async function runCli() {
  loadEnvIfPresent();
  const instance = await createNodeServer(process.env);
  const { address, config, appConfig, close } = instance;
  const boundHost =
    address && typeof address === 'object' ? address.address : config.host;
  const boundPort =
    address && typeof address === 'object' ? address.port : config.port;
  const displayHost =
    boundHost === '0.0.0.0' || boundHost === '::' ? '127.0.0.1' : boundHost;

  console.log(`[live-qr] Node.js 服务已启动: http://${displayHost}:${boundPort} (监听 ${boundHost}:${boundPort})`);
  console.log(
    `[live-qr] SECRET: ${appConfig.secret ? '已配置' : '未配置（/api/* 将返回 503）'} | 持久化: ${
      config.stateFile ? config.stateFile : '纯内存模式'
    } | TRUST_PROXY: ${config.trustProxy}`
  );

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[live-qr] 收到 ${signal}，正在优雅关闭…`);
    const forceTimer = setTimeout(() => {
      console.error('[live-qr] 关闭超时，强制退出');
      process.exit(1);
    }, 5000);
    forceTimer.unref();

    close()
      .then(() => {
        clearTimeout(forceTimer);
        console.log('[live-qr] 服务已关闭');
        process.exit(0);
      })
      .catch((err) => {
        clearTimeout(forceTimer);
        console.error('[live-qr] 关闭异常:', err);
        process.exit(1);
      });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  runCli().catch((err) => {
    console.error('[live-qr] 启动失败:', err);
    process.exit(1);
  });
}
