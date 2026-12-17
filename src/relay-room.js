import { buildConfig, clampInt } from './config.js';
import { deriveAuthToken, timingSafeEqual } from './crypto.js';

const RE_B64URL = /^[A-Za-z0-9_-]+$/;
const MAX_BODY_BYTES = 32 * 1024;
const encoder = new TextEncoder();

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function readJsonBody(request, limit = MAX_BODY_BYTES) {
  const lenHeader = Number(request.headers.get('content-length'));
  if (Number.isFinite(lenHeader) && lenHeader > limit) {
    throw Object.assign(new Error('请求体过大'), { status: 413 });
  }
  const raw = await request.text();
  if (encoder.encode(raw).byteLength > limit) {
    throw Object.assign(new Error('请求体过大'), { status: 413 });
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('JSON 格式错误'), { status: 400 });
  }
}

function clientIp(request, options) {
  if (options && typeof options.trustProxy === 'boolean') {
    if (options.trustProxy) {
      const cfIp = request.headers.get('cf-connecting-ip');
      if (cfIp) return cfIp.trim();
      const xff = request.headers.get('x-forwarded-for');
      if (xff) return xff.split(',')[0].trim();
      const realIp = request.headers.get('x-real-ip');
      if (realIp) return realIp.trim();
    }
    return options.clientIp ? String(options.clientIp).trim() : 'unknown';
  }

  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return 'unknown';
}

export class RelayRoom {
  constructor(ctx, env = {}) {
    this.ctx = ctx;
    this.env = env;
    this.startedAt = Date.now();
    this.state = { seq: 0, iv: '', ct: '', at: 0 };
    this.pollers = new Set();
    this.pushTimes = [];
    this.ipBuckets = new Map();
    this._cachedSecret = null;
    this._cachedAuthToken = null;

    if (ctx && typeof ctx.blockConcurrencyWhile === 'function') {
      ctx.blockConcurrencyWhile(async () => {
        const saved = await ctx.storage?.get?.('state');
        if (saved && typeof saved.seq === 'number') {
          this.state = {
            seq: saved.seq,
            iv: typeof saved.iv === 'string' ? saved.iv : '',
            ct: typeof saved.ct === 'string' ? saved.ct : '',
            at: typeof saved.at === 'number' ? saved.at : 0,
          };
        }
      });
    }
  }

  async _getAuthToken(secret) {
    if (this._cachedSecret === secret && this._cachedAuthToken) {
      return this._cachedAuthToken;
    }
    const token = await deriveAuthToken(secret);
    this._cachedSecret = secret;
    this._cachedAuthToken = token;
    return token;
  }

  _hitRateLimit(prefix, request, maxPerMin, options) {
    const now = Date.now();
    if (this.ipBuckets.size > 1000) {
      for (const [k, b] of this.ipBuckets) {
        if (now > b.resetAt) this.ipBuckets.delete(k);
      }
    }
    const key = `${prefix}:${clientIp(request, options)}`;
    const bucket = this.ipBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      this.ipBuckets.set(key, { count: 1, resetAt: now + 60000 });
      return true;
    }
    if (bucket.count >= maxPerMin) return false;
    bucket.count += 1;
    return true;
  }

  _allowPush(pushPerSec) {
    const now = Date.now();
    while (this.pushTimes.length > 0 && now - this.pushTimes[0] >= 1000) {
      this.pushTimes.shift();
    }
    if (this.pushTimes.length >= pushPerSec) return false;
    this.pushTimes.push(now);
    return true;
  }

  _flushPollers(payload) {
    if (this.pollers.size === 0) return;
    const list = Array.from(this.pollers);
    this.pollers.clear();
    for (const poller of list) {
      poller.finish(payload);
    }
  }

  close() {
    this._flushPollers({
      ok: true,
      unchanged: true,
      seq: this.state.seq,
      viewers: 0,
    });
  }

  async fetch(request, options = {}) {
    try {
      const url = new URL(request.url);
      const p = url.pathname;
      const cfg = buildConfig(this.env);

      if (request.method === 'GET' && p === '/healthz') {
        return jsonResponse(200, {
          ok: true,
          configured: Boolean(cfg.secret),
          uptimeSec: Math.floor((Date.now() - this.startedAt) / 1000),
          viewers: this.pollers.size,
        });
      }

      if (p === '/api/push' || p === '/api/poll' || p === '/api/clear') {
        if (!cfg.secret) {
          return jsonResponse(503, {
            error: 'SECRET_NOT_CONFIGURED',
            message: '服务端未配置 SECRET，请先设置环境变量 SECRET',
          });
        }

        const expectedToken = await this._getAuthToken(cfg.secret);
        const actualToken = request.headers.get('x-auth');
        if (!timingSafeEqual(expectedToken, actualToken)) {
          if (!this._hitRateLimit('fail', request, cfg.authFailPerMin, options)) {
            return jsonResponse(429, { error: 'RATE_LIMITED', message: '请求过于频繁' });
          }
          return jsonResponse(403, { error: 'UNAUTHORIZED', message: '密钥校验失败' });
        }
      }

      if (request.method === 'POST' && p === '/api/clear') {
        if (!this._allowPush(cfg.pushPerSec)) {
          return jsonResponse(429, { error: 'RATE_LIMITED', message: '操作过于频繁' });
        }

        this.state.seq += 1;
        this.state.iv = '';
        this.state.ct = '';
        this.state.at = Date.now();
        await this.ctx?.storage?.put?.('state', { ...this.state });

        const viewers = this.pollers.size;
        const snapshot = {
          ok: true,
          seq: this.state.seq,
          iv: '',
          ct: '',
          at: this.state.at,
          cleared: true,
          viewers,
        };
        this._flushPollers(snapshot);
        return jsonResponse(200, { ok: true, seq: this.state.seq, cleared: true, viewers });
      }

      if (request.method === 'POST' && p === '/api/push') {
        const body = await readJsonBody(request);
        const iv = typeof body.iv === 'string' ? body.iv : '';
        const ct = typeof body.ct === 'string' ? body.ct : '';
        if (!iv || iv.length > 32 || !RE_B64URL.test(iv)) {
          return jsonResponse(400, { error: 'INVALID_IV', message: 'IV 参数无效' });
        }
        if (!ct || ct.length > 8192 || !RE_B64URL.test(ct)) {
          return jsonResponse(400, { error: 'INVALID_CT', message: '密文参数无效' });
        }
        if (!this._allowPush(cfg.pushPerSec)) {
          return jsonResponse(429, { error: 'RATE_LIMITED', message: '发送过于频繁' });
        }

        this.state.seq += 1;
        this.state.iv = iv;
        this.state.ct = ct;
        this.state.at = Date.now();
        await this.ctx?.storage?.put?.('state', { ...this.state });

        const viewers = this.pollers.size;
        const snapshot = {
          ok: true,
          seq: this.state.seq,
          iv: this.state.iv,
          ct: this.state.ct,
          at: this.state.at,
          viewers,
        };
        this._flushPollers(snapshot);
        return jsonResponse(200, { ok: true, seq: this.state.seq, viewers });
      }

      if (request.method === 'GET' && p === '/api/poll') {
        if (!this._hitRateLimit('poll', request, cfg.pollPerMin, options)) {
          return jsonResponse(429, { error: 'RATE_LIMITED', message: '轮询过于频繁' });
        }

        const rawSince = Number(url.searchParams.get('since'));
        const since = Number.isFinite(rawSince) ? Math.trunc(rawSince) : -1;
        const timeoutMs = clampInt(url.searchParams.get('timeout'), 15000, 1000, 25000);

        if (this.state.seq > since) {
          return jsonResponse(200, {
            ok: true,
            seq: this.state.seq,
            iv: this.state.iv,
            ct: this.state.ct,
            at: this.state.at,
            viewers: this.pollers.size,
          });
        }

        if (this.pollers.size >= cfg.maxViewers) {
          return jsonResponse(429, { error: 'TOO_MANY_VIEWERS', message: '在线设备已达上限' });
        }

        return new Promise((resolve) => {
          let settled = false;
          let timer = null;

          const cleanup = () => {
            if (timer !== null) {
              clearTimeout(timer);
              timer = null;
            }
            this.pollers.delete(poller);
            if (request.signal && onAbort) {
              request.signal.removeEventListener('abort', onAbort);
            }
          };

          const finish = (payload) => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(jsonResponse(200, payload));
          };

          const onAbort = () => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(new Response(null, { status: 499 }));
          };

          const poller = { finish };
          this.pollers.add(poller);

          if (request.signal) {
            if (request.signal.aborted) {
              onAbort();
              return;
            }
            request.signal.addEventListener('abort', onAbort, { once: true });
          }

          timer = setTimeout(() => {
            finish({
              ok: true,
              unchanged: true,
              seq: this.state.seq,
              viewers: Math.max(0, this.pollers.size - 1),
            });
          }, timeoutMs);
        });
      }

      return jsonResponse(404, { error: 'NOT_FOUND', message: '接口不存在' });
    } catch (err) {
      const status = err && err.status ? err.status : 500;
      return jsonResponse(status, {
        error: 'SERVER_ERROR',
        message: (err && err.message) || '服务异常',
      });
    }
  }
}
