import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import worker, { RelayRoom } from './src/worker.js';
import { createNodeServer } from './src/server.js';
import { QR_ENGINE_SOURCE } from './src/qr.js';
import { deriveAuthToken, timingSafeEqual } from './src/crypto.js';

const { encodeQR, renderQrSvg } = vm.runInNewContext(`(${QR_ENGINE_SOURCE})()`, {
  Uint8Array,
  Map,
  TextEncoder,
  Math,
  Array,
  String,
});

const jsQrSandbox = { module: { exports: {} }, exports: {} };
jsQrSandbox.exports = jsQrSandbox.module.exports;
vm.runInNewContext(readFileSync('./public/vendor/jsQR.js', 'utf8'), jsQrSandbox);
const jsQR = jsQrSandbox.module.exports;

function modulesToRgba(qr, scale = 4, quiet = 4) {
  const full = qr.size + quiet * 2;
  const imgSize = full * scale;
  const rgba = new Uint8ClampedArray(imgSize * imgSize * 4);
  rgba.fill(255);
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r * qr.size + c] !== 1) continue;
      for (let dy = 0; dy < scale; dy++) {
        const py = (r + quiet) * scale + dy;
        for (let dx = 0; dx < scale; dx++) {
          const px = (c + quiet) * scale + dx;
          const idx = (py * imgSize + px) * 4;
          rgba[idx] = 0;
          rgba[idx + 1] = 0;
          rgba[idx + 2] = 0;
          rgba[idx + 3] = 255;
        }
      }
    }
  }
  return { data: rgba, width: imgSize, height: imgSize };
}

function testQrEncoderClosedLoop() {
  const cases = [
    { label: 'V1 短文本', text: 'hello' },
    { label: 'V3-4 URL', text: 'https://example.com/login?token=abc123&from=mobile' },
    { label: 'UTF-8 中文与 Emoji', text: '你好，世界！中文 UTF-8 二维码实时投递测试 🚀' },
    { label: 'V7+ 长 URL (18-bit Version Info)', text: 'https://qr.example.com/auth/callback?' + 'k=v123456789&'.repeat(24) },
    { label: 'V15+ 超长多块交错文本 (16-bit 长度字段)', text: ('LiveQR-Block-Interleave-Test-2026#').repeat(26) },
  ];

  for (const c of cases) {
    const qr = encodeQR(c.text);
    const { data, width, height } = modulesToRgba(qr, 4, 4);
    const decoded = jsQR(data, width, height);
    assert.ok(decoded, `jsQR 解码失败: ${c.label} (version=${qr.version})`);
    assert.equal(decoded.data, c.text, `解码内容不一致: ${c.label}`);

    const svg = renderQrSvg(c.text);
    assert.match(svg, /^<svg[^>]+><rect[^>]+><path[^>]+><\/svg>$/, `SVG 结构不合法: ${c.label}`);
    console.log(`  ✓ [QR 闭环] ${c.label} -> Version ${qr.version} (${qr.size}x${qr.size})`);
  }

  assert.ok(encodeQR(cases[3].text).version >= 7, '长 URL 应触发 Version >= 7');
  assert.ok(encodeQR(cases[4].text).version >= 15, '超长文本应触发 Version >= 15');
}

async function deriveWebAesKey(secret) {
  const hash = await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode('liveqr-enc:' + secret));
  return webcrypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function webEncrypt(aesKey, text) {
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const ctBuf = await webcrypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    new TextEncoder().encode(text)
  );
  return {
    iv: Buffer.from(iv).toString('base64url'),
    ct: Buffer.from(ctBuf).toString('base64url'),
  };
}

async function webDecrypt(aesKey, ivStr, ctStr) {
  const iv = Buffer.from(ivStr, 'base64url');
  const ct = Buffer.from(ctStr, 'base64url');
  const plainBuf = await webcrypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
  return new TextDecoder().decode(plainBuf);
}

function createMemoryStorage() {
  const map = new Map();
  return {
    async get(key) {
      const val = map.get(key);
      return val === undefined ? undefined : structuredClone(val);
    },
    async put(key, val) {
      map.set(key, structuredClone(val));
    },
  };
}

function createWorkerEnv(secret, storage = createMemoryStorage()) {
  const pending = [];
  const ctx = {
    storage,
    blockConcurrencyWhile(fn) {
      const p = Promise.resolve().then(fn);
      pending.push(p);
      return p;
    },
  };

  let room = new RelayRoom(ctx, {});
  const env = {
    SECRET: secret,
    MAX_TEXT_LENGTH: '2000',
    MAX_VIEWERS: '50',
    PUSH_RATE_LIMIT: '5',
    POLL_RATE_LIMIT: '300',
    AUTH_FAIL_LIMIT: '30',
    RELAY_ROOM: {
      idFromName(name) {
        return name;
      },
      get() {
        return {
          async fetch(request) {
            await Promise.all(pending);
            room.env = env;
            return room.fetch(request);
          },
        };
      },
    },
    ASSETS: {
      async fetch(request) {
        const url = new URL(request.url);
        const rel = url.pathname.replace(/^\/+/, '');
        if (!rel || rel.includes('..')) {
          return new Response('Not Found', { status: 404 });
        }
        try {
          const filePath = path.resolve('public', rel);
          const data = await fs.readFile(filePath);
          const contentType = rel.endsWith('.js')
            ? 'text/javascript; charset=utf-8'
            : 'application/octet-stream';
          return new Response(data, {
            status: 200,
            headers: {
              'content-type': contentType,
              'cache-control': 'public, max-age=86400',
            },
          });
        } catch {
          return new Response('Not Found', { status: 404 });
        }
      },
    },
  };

  return {
    env,
    storage,
    recreateRoom() {
      pending.length = 0;
      room = new RelayRoom(ctx, env);
    },
  };
}

async function callWorker(env, pathname, options = {}) {
  const req = new Request(`https://live-qr.example${pathname}`, options);
  return worker.fetch(req, env);
}

async function testCryptoAndMissingSecret() {
  const tokenA = await deriveAuthToken('secret-1');
  const tokenB = await deriveAuthToken('secret-1');
  const tokenC = await deriveAuthToken('secret-2');
  assert.equal(tokenA, tokenB);
  assert.notEqual(tokenA, tokenC);
  assert.equal(timingSafeEqual(tokenA, tokenB), true);
  assert.equal(timingSafeEqual(tokenA, tokenC), false);
  assert.equal(timingSafeEqual(tokenA, ''), false);

  const { env } = createWorkerEnv('');
  const res = await callWorker(env, '/api/poll?since=-1', {
    headers: { 'x-auth': tokenA },
  });
  assert.equal(res.status, 503);
  const data = await res.json();
  assert.equal(data.error, 'SECRET_NOT_CONFIGURED');

  const health = await callWorker(env, '/healthz');
  assert.equal(health.status, 200);
  const healthData = await health.json();
  assert.equal(healthData.configured, false);
  console.log('  ✓ [密钥与配置] deriveAuthToken、constant-time 校验及未配置 SECRET 拦截通过');
}

async function testE2eeWorkerAndDurableObject() {
  const secret = 'test-shared-secret-2026';
  const authToken = await deriveAuthToken(secret);
  const harness = createWorkerEnv(secret);
  const { env } = harness;

  // 1. 静态入口、内联脚本语法与微信跳转特性校验、离线解码库
  const home = await callWorker(env, '/');
  const upload = await callWorker(env, '/u');
  assert.equal(home.status, 200);
  assert.equal(upload.status, 200);
  assert.match(home.headers.get('content-type') || '', /text\/html/);

  const homeBody = await home.text();
  const uploadBody = await upload.text();
  assert.ok(!homeBody.includes('__name('), '首页 HTML 不应包含 esbuild __name 注入');
  assert.ok(!uploadBody.includes('__name('), '上传页 HTML 不应包含 esbuild __name 注入');

  const qrEngineMatch = homeBody.match(/const qrEngine = (\([\s\S]*?\)\(\));\s*\n\s*const enc = new TextEncoder\(\);/);
  assert.ok(qrEngineMatch && qrEngineMatch[1], '未找到内嵌 createQrEngine IIFE');
  const embeddedQrEngine = vm.runInNewContext(qrEngineMatch[1], {
    Uint8Array,
    Map,
    TextEncoder,
    Math,
    Array,
    String,
  });
  assert.equal(embeddedQrEngine.encodeQR('hello').version, 1, '内嵌 QR 引擎在干净沙箱中应正常编码 hello');

  const scriptMatch = uploadBody.match(/<script>\s*([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch && scriptMatch[1], '未找到内联前端脚本');
  new Function(scriptMatch[1]);
  for (const kw of ['autoOpenCheck', 'openTargetBtn', 'renderQrPngDataUrl', 'weixin://', 'wxaurl\\.cn', 'MicroMessenger', 'zoomRange', 'zoomBar', 'enhanceContrast', 'decodeCanvasEnhanced', 'WindowsWechat', 'uploadQrOverlay', 'wxOverlay', 'wxScanLine', 'wxConnDot', 'clearQrBtn', '/api/clear']) {
    assert.ok(uploadBody.includes(kw), `页面缺少特性关键字: ${kw}`);
  }
  for (const oldKw of ['openWxBtn', 'autoWxCheck', 'captureInput', 'albumInput', 'manualText', 'sendTextBtn', 'decodeImageFile']) {
    assert.ok(!uploadBody.includes(oldKw), `页面不应再包含已移除的控件或函数: ${oldKw}`);
  }

  const jsQrRes = await callWorker(env, '/vendor/jsQR.js');
  assert.equal(jsQrRes.status, 200);
  const jsQrText = await jsQrRes.text();
  assert.ok(jsQrText.length > 100000);

  // 2. 鉴权失败（无 x-auth 或错误 x-auth）均返回 403
  const pollNoAuth = await callWorker(env, '/api/poll?since=-1');
  const pollBadAuth = await callWorker(env, '/api/poll?since=-1', { headers: { 'x-auth': 'bad' } });
  const pushNoAuth = await callWorker(env, '/api/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ iv: 'aa', ct: 'bb' }),
  });
  assert.equal(pollNoAuth.status, 403);
  assert.equal(pollBadAuth.status, 403);
  assert.equal(pushNoAuth.status, 403);

  // 3. 参数校验（无效 iv/ct）
  const badIv = await callWorker(env, '/api/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-auth': authToken },
    body: JSON.stringify({ iv: 'not$valid', ct: 'abc' }),
  });
  assert.equal(badIv.status, 400);

  // 4. 初始轮询立刻返回 seq: 0
  const initRes = await callWorker(env, '/api/poll?since=-1', {
    headers: { 'x-auth': authToken },
  });
  assert.equal(initRes.status, 200);
  const initData = await initRes.json();
  assert.equal(initData.seq, 0);

  // 5. AES-256-GCM 端到端加密推送与长轮询唤醒
  const aesKey = await deriveWebAesKey(secret);
  const wrongKey = await deriveWebAesKey('wrong-secret');
  const plain = 'https://pay-or-login.example.com/auth?code=中文测试🔒';
  const encPayload = await webEncrypt(aesKey, plain);

  const waitPromise = callWorker(env, '/api/poll?since=0&timeout=5000', {
    headers: { 'x-auth': authToken },
  });
  await new Promise((r) => setTimeout(r, 80));

  const pushRes = await callWorker(env, '/api/push', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-auth': authToken },
    body: JSON.stringify(encPayload),
  });
  assert.equal(pushRes.status, 200);
  const pushText = await pushRes.text();
  assert.ok(!pushText.includes('中文测试'), '推送响应不应包含明文');

  const wakeRes = await waitPromise;
  assert.equal(wakeRes.status, 200);
  const wakeText = await wakeRes.text();
  assert.ok(!wakeText.includes('中文测试'), '轮询响应不应包含明文');

  const wakeData = JSON.parse(wakeText);
  assert.equal(wakeData.seq, 1);
  const decrypted = await webDecrypt(aesKey, wakeData.iv, wakeData.ct);
  assert.equal(decrypted, plain);

  await assert.rejects(() => webDecrypt(wrongKey, wakeData.iv, wakeData.ct));

  // 6. 超时返回 unchanged: true
  const timeoutRes = await callWorker(env, '/api/poll?since=1&timeout=1000', {
    headers: { 'x-auth': authToken },
  });
  assert.equal(timeoutRes.status, 200);
  const timeoutData = await timeoutRes.json();
  assert.equal(timeoutData.unchanged, true);
  assert.equal(timeoutData.seq, 1);

  // 7. /healthz 不暴露密钥或密文
  const healthRes = await callWorker(env, '/healthz');
  assert.equal(healthRes.status, 200);
  const healthText = await healthRes.text();
  assert.ok(!healthText.includes(secret));
  assert.ok(!healthText.includes(wakeData.ct));
  assert.equal(JSON.parse(healthText).configured, true);

  // 8. Durable Object 存储持久化校验
  harness.recreateRoom();
  const afterRestartRes = await callWorker(env, '/api/poll?since=0', {
    headers: { 'x-auth': authToken },
  });
  assert.equal(afterRestartRes.status, 200);
  const afterRestartData = await afterRestartRes.json();
  assert.equal(afterRestartData.seq, 1);
  assert.equal(afterRestartData.iv, wakeData.iv);
  assert.equal(afterRestartData.ct, wakeData.ct);

  // 9. /api/clear 鉴权、长轮询唤醒与持久化校验
  const clearNoAuth = await callWorker(env, '/api/clear', { method: 'POST' });
  assert.equal(clearNoAuth.status, 403);

  const waitClearPromise = callWorker(env, '/api/poll?since=1&timeout=5000', {
    headers: { 'x-auth': authToken },
  });
  await new Promise((r) => setTimeout(r, 80));

  const clearRes = await callWorker(env, '/api/clear', {
    method: 'POST',
    headers: { 'x-auth': authToken },
  });
  assert.equal(clearRes.status, 200);
  const clearData = await clearRes.json();
  assert.equal(clearData.ok, true);
  assert.equal(clearData.seq, 2);
  assert.equal(clearData.cleared, true);

  const wakeClearRes = await waitClearPromise;
  assert.equal(wakeClearRes.status, 200);
  const wakeClearData = await wakeClearRes.json();
  assert.equal(wakeClearData.seq, 2);
  assert.equal(wakeClearData.iv, '');
  assert.equal(wakeClearData.ct, '');
  assert.equal(wakeClearData.cleared, true);

  harness.recreateRoom();
  const afterClearRestartRes = await callWorker(env, '/api/poll?since=0', {
    headers: { 'x-auth': authToken },
  });
  assert.equal(afterClearRestartRes.status, 200);
  const afterClearRestartData = await afterClearRestartRes.json();
  assert.equal(afterClearRestartData.seq, 2);
  assert.equal(afterClearRestartData.iv, '');
  assert.equal(afterClearRestartData.ct, '');

  console.log('  ✓ [E2EE 加密闭环] Worker 路由、Durable Object 唤醒、AES-256-GCM 加解密与持久化全部通过');
}

async function testNodeServerAndPersistence() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'live-qr-node-test-'));
  const stateFile = path.join(tmpDir, 'nested', 'state.json');
  const secret = 'node-server-test-secret-2026';
  const authToken = await deriveAuthToken(secret);
  const aesKey = await deriveWebAesKey(secret);

  const baseEnv = {
    SECRET: secret,
    HOST: '127.0.0.1',
    PORT: '0',
    STATE_FILE: stateFile,
    MAX_TEXT_LENGTH: '2000',
    MAX_VIEWERS: '50',
    PUSH_RATE_LIMIT: '10',
    POLL_RATE_LIMIT: '300',
    AUTH_FAIL_LIMIT: '2',
  };

  let srv = null;
  try {
    // 1. 静态路由、页面路由、404、/healthz 与真实 HTTP E2EE 长轮询唤醒
    srv = await createNodeServer(baseEnv);
    const baseUrl = `http://127.0.0.1:${srv.address.port}`;

    const [homeRes, uploadRes, jsQrRes, headersRes, healthRes, notFoundRes] = await Promise.all([
      fetch(`${baseUrl}/`),
      fetch(`${baseUrl}/u`),
      fetch(`${baseUrl}/vendor/jsQR.js`),
      fetch(`${baseUrl}/_headers`),
      fetch(`${baseUrl}/healthz`),
      fetch(`${baseUrl}/not-exist-route`),
    ]);

    assert.equal(homeRes.status, 200);
    assert.match(homeRes.headers.get('content-type') || '', /text\/html/);
    assert.equal(uploadRes.status, 200);
    assert.equal(jsQrRes.status, 200);
    assert.match(jsQrRes.headers.get('cache-control') || '', /max-age=86400/);
    assert.ok((await jsQrRes.text()).length > 100000);
    assert.equal(headersRes.status, 404);
    assert.equal(healthRes.status, 200);
    assert.equal((await healthRes.json()).configured, true);
    assert.equal(notFoundRes.status, 404);
    assert.equal((await notFoundRes.json()).error, 'NOT_FOUND');

    const plain = 'https://node.example.com/qr?msg=你好NodeJS';
    const encPayload = await webEncrypt(aesKey, plain);

    const pollPromise = fetch(`${baseUrl}/api/poll?since=0&timeout=5000`, {
      headers: { 'x-auth': authToken },
    });
    await new Promise((r) => setTimeout(r, 60));

    const pushRes = await fetch(`${baseUrl}/api/push`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-auth': authToken },
      body: JSON.stringify(encPayload),
    });
    assert.equal(pushRes.status, 200);
    assert.equal((await pushRes.json()).seq, 1);

    const wakeRes = await pollPromise;
    assert.equal(wakeRes.status, 200);
    const wakeData = await wakeRes.json();
    assert.equal(wakeData.seq, 1);
    assert.equal(await webDecrypt(aesKey, wakeData.iv, wakeData.ct), plain);

    // 2. TRUST_PROXY=false 时伪造 X-Forwarded-For 不能绕过 AUTH_FAIL_LIMIT
    const fail1 = await fetch(`${baseUrl}/api/poll?since=0`, {
      headers: { 'x-auth': 'bad-1', 'x-forwarded-for': '198.51.100.1' },
    });
    const fail2 = await fetch(`${baseUrl}/api/poll?since=0`, {
      headers: { 'x-auth': 'bad-2', 'x-forwarded-for': '198.51.100.2' },
    });
    const fail3 = await fetch(`${baseUrl}/api/poll?since=0`, {
      headers: { 'x-auth': 'bad-3', 'x-forwarded-for': '198.51.100.3' },
    });
    assert.equal(fail1.status, 403);
    assert.equal(fail2.status, 403);
    assert.equal(fail3.status, 429);

    // 3. 优雅关闭（存在活跃长轮询连接时应迅速退出，不卡死）
    const activePoll = fetch(`${baseUrl}/api/poll?since=1&timeout=20000`, {
      headers: { 'x-auth': authToken },
    });
    await new Promise((r) => setTimeout(r, 50));
    const closeStart = Date.now();
    await srv.close();
    const closeElapsed = Date.now() - closeStart;
    assert.ok(closeElapsed < 2000, `优雅关闭耗时过长: ${closeElapsed}ms`);
    const activePollRes = await activePoll;
    assert.equal(activePollRes.status, 200);
    assert.equal((await activePollRes.json()).unchanged, true);
    srv = null;

    // 4. 重启后从 JSON 文件恢复状态 + TRUST_PROXY=true 分 IP 限流隔离 + /api/clear
    srv = await createNodeServer({ ...baseEnv, TRUST_PROXY: 'true' });
    const baseUrl2 = `http://127.0.0.1:${srv.address.port}`;

    const restoredRes = await fetch(`${baseUrl2}/api/poll?since=0`, {
      headers: { 'x-auth': authToken },
    });
    assert.equal(restoredRes.status, 200);
    const restored = await restoredRes.json();
    assert.equal(restored.seq, 1);
    assert.equal(restored.iv, wakeData.iv);
    assert.equal(restored.ct, wakeData.ct);

    // TRUST_PROXY=true 时不同 X-Forwarded-For 拥有独立配额
    for (const ip of ['203.0.113.10', '203.0.113.11', '203.0.113.12']) {
      const r = await fetch(`${baseUrl2}/api/poll?since=0`, {
        headers: { 'x-auth': 'wrong', 'x-forwarded-for': ip },
      });
      assert.equal(r.status, 403);
    }

    const clearRes = await fetch(`${baseUrl2}/api/clear`, {
      method: 'POST',
      headers: { 'x-auth': authToken },
    });
    assert.equal(clearRes.status, 200);
    assert.equal((await clearRes.json()).seq, 2);
    await srv.close();
    srv = null;

    // 5. 纯内存模式（STATE_FILE: ''）不读取或不写入磁盘文件
    srv = await createNodeServer({ ...baseEnv, STATE_FILE: '' });
    const memUrl = `http://127.0.0.1:${srv.address.port}`;
    const memInit = await fetch(`${memUrl}/api/poll?since=-1`, {
      headers: { 'x-auth': authToken },
    });
    assert.equal((await memInit.json()).seq, 0);
    await srv.close();
    srv = null;

    console.log('  ✓ [Node.js 服务器] 路由、E2EE 长轮询、JSON 原子持久化、纯内存模式、代理限流与优雅退出全部通过');
  } finally {
    if (srv) {
      await srv.close().catch(() => {});
    }
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  console.log('开始运行 Live-QR (Cloudflare Workers + Node.js) 测试…');
  testQrEncoderClosedLoop();
  await testCryptoAndMissingSecret();
  await testE2eeWorkerAndDurableObject();
  await testNodeServerAndPersistence();
  console.log('全部测试通过！');
}

main().catch((err) => {
  console.error('测试失败:', err);
  process.exit(1);
});
