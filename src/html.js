import { QR_ENGINE_SOURCE } from './qr.js';

export function buildHtml(config) {
  const maxTextLen = config.maxTextLen;
  const qrEngineSrc = QR_ENGINE_SOURCE;

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="color-scheme" content="light dark" />
  <title>Live QR — 端到端加密</title>
  <style>
    :root {
      --bg: #f5f6fa;
      --card: #ffffff;
      --text: #111827;
      --muted: #6b7280;
      --border: #e5e7eb;
      --accent: #2563eb;
      --accent-hover: #1d4ed8;
      --ok: #059669;
      --warn: #d97706;
      --danger: #dc2626;
      --soft: #eff6ff;
      --radius: 16px;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0b0f17;
        --card: #141a24;
        --text: #f3f4f6;
        --muted: #9ca3af;
        --border: #263042;
        --accent: #3b82f6;
        --accent-hover: #2563eb;
        --soft: #172554;
      }
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100dvh;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif;
      touch-action: manipulation;
    }
    body {
      display: flex;
      flex-direction: column;
      padding: 12px 12px calc(18px + env(safe-area-inset-bottom));
    }
    .wrap {
      width: 100%;
      max-width: 520px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 4px 2px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 16px;
    }
    .right-bar {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--card);
      border: 1px solid var(--border);
      color: var(--muted);
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--muted);
    }
    .dot.live { background: var(--ok); box-shadow: 0 0 0 3px rgba(5,150,105,0.2); }
    .dot.warn { background: var(--warn); }
    .dot.err { background: var(--danger); }

    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    /* 二维码始终纯白底 + 足够白边，保证暗色模式下扫码率 */
    .qr-box {
      background: #ffffff;
      border-radius: 14px;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto;
      width: 100%;
      max-width: 300px;
      aspect-ratio: 1 / 1;
      border: 1px solid #e5e7eb;
      cursor: pointer;
    }
    .qr-box.small { max-width: 220px; padding: 12px; cursor: default; }
    .qr-box svg { width: 100%; height: 100%; display: block; }

    .sub {
      text-align: center;
      color: var(--muted);
      font-size: 13px;
      line-height: 1.5;
      margin: 0;
    }
    .btn-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    button, .file-btn {
      min-height: 46px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--text);
      font-size: 14px;
      font-weight: 600;
      padding: 10px 12px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      text-decoration: none;
      transition: transform 0.06s ease, background 0.15s ease;
    }
    button.mini { min-height: 32px; padding: 4px 10px; font-size: 12px; border-radius: 999px; }
    button:active, .file-btn:active { transform: scale(0.98); }
    button.primary, .file-btn.primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    button.primary:hover, .file-btn.primary:hover { background: var(--accent-hover); }
    button.active {
      background: var(--soft);
      border-color: var(--accent);
      color: var(--accent);
    }
    button.wx-btn {
      background: #07c160;
      border-color: #07c160;
      color: #ffffff;
    }
    button.wx-btn:hover { background: #06ad56; }
    .auto-wx {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--muted);
      cursor: pointer;
      user-select: none;
      padding: 2px 2px 0;
    }
    .auto-wx input {
      width: 18px;
      height: 18px;
      accent-color: #07c160;
      cursor: pointer;
    }
    .file-btn { position: relative; overflow: hidden; }
    .file-btn input[type="file"] {
      position: absolute;
      inset: 0;
      opacity: 0;
      width: 100%;
      height: 100%;
      cursor: pointer;
    }

    input[type="password"], input[type="text"], textarea {
      width: 100%;
      min-height: 46px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      padding: 10px 12px;
      font-size: 15px;
      font-family: inherit;
      outline: none;
    }
    input:focus, textarea:focus { border-color: var(--accent); }
    textarea { min-height: 84px; resize: vertical; line-height: 1.45; }

    .text-row {
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 8px 10px;
    }
    .text-val {
      flex: 1;
      font-size: 13px;
      word-break: break-all;
      max-height: 80px;
      overflow-y: auto;
      line-height: 1.45;
    }

    .cam-wrap {
      position: relative;
      width: 100%;
      border-radius: 14px;
      overflow: hidden;
      background: #000000;
      aspect-ratio: 4 / 3;
      display: none;
    }
    .cam-wrap.open { display: block; }
    .cam-wrap video { width: 100%; height: 100%; object-fit: cover; display: block; transform-origin: center center; transition: transform 0.1s ease-out; }
    .scan-box {
      position: absolute;
      inset: 50% auto auto 50%;
      width: 64%;
      aspect-ratio: 1 / 1;
      transform: translate(-50%, -50%);
      border: 2px solid rgba(255,255,255,0.88);
      border-radius: 16px;
      box-shadow: 0 0 0 9999px rgba(0,0,0,0.36);
      pointer-events: none;
    }
    .zoom-bar {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 12px;
      background: var(--bg);
      border: 1px solid var(--border);
    }
    .zoom-pills {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
    }
    .zoom-pill {
      min-height: 36px;
      font-size: 13px;
      padding: 4px 8px;
      border-radius: 10px;
    }
    .zoom-pill.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .zoom-slider-row {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--muted);
    }
    .zoom-slider-row input[type="range"] {
      flex: 1;
      accent-color: var(--accent);
      min-height: 28px;
    }

    .hint-box {
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--soft);
      border: 1px solid var(--border);
      font-size: 13px;
      line-height: 1.5;
    }

    .fs-overlay {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: #ffffff;
      color: #111827;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      gap: 16px;
    }
    .fs-overlay.open { display: flex; }
    .fs-overlay .fs-qr { width: min(86vw, 76vh); height: min(86vw, 76vh); }
    .fs-overlay .fs-qr svg { width: 100%; height: 100%; display: block; }
    .fs-overlay button { background: #111827; color: #ffffff; border: none; padding: 10px 22px; }

    .toast {
      position: fixed;
      left: 50%;
      bottom: calc(20px + env(safe-area-inset-bottom));
      transform: translate(-50%, 20px);
      background: #111827;
      color: #ffffff;
      padding: 10px 16px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.18s ease, transform 0.18s ease;
      z-index: 10000;
      max-width: 90vw;
      text-align: center;
    }
    .toast.show { opacity: 1; transform: translate(-50%, 0); }
    .hidden { display: none !important; }
  </style>
  <script defer src="/vendor/jsQR.js"></script>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <div class="brand">
        <span id="brandTitle">🔒 Live QR</span>
      </div>
      <div class="right-bar">
        <button type="button" id="switchRoleBtn" class="mini hidden">去上传</button>
        <div class="badge">
          <span class="dot" id="connDot"></span>
          <span id="connText">就绪</span>
        </div>
      </div>
    </header>

    <!-- 未带密钥输入视图 -->
    <main id="authView" class="hidden">
      <section class="card">
        <p class="sub" style="font-size:14px;color:var(--text);font-weight:600;">🔒 请输入共享密钥</p>
        <p class="sub">端到端 AES-256-GCM 加密，密钥只保存在本地浏览器中</p>
        <input id="secretInput" type="password" autocomplete="off" placeholder="粘贴共享密钥或完整链接…" />
        <button type="button" class="primary" id="unlockBtn">进入</button>
      </section>
    </main>

    <!-- 观看端视图 -->
    <main id="watchView" class="hidden" style="display:flex;flex-direction:column;gap:12px;">
      <label class="auto-wx card" style="flex-direction:row;padding:12px 14px;color:var(--text);font-weight:600;">
        <input id="autoOpenCheck" type="checkbox" />
        <span>收到新码后自动打开（微信内直接跳页面）</span>
      </label>

      <section id="waitCard" class="card">
        <p class="sub" style="font-size:15px;font-weight:600;color:var(--text);">等待对方投送…</p>
        <p class="sub">全程端到端加密，服务端与隧道仅转发密文</p>
        <div id="pairWrap" class="hidden" style="display:flex;flex-direction:column;gap:8px;align-items:center;">
          <div id="pairQrBox" class="qr-box small"></div>
          <p class="sub">仅在当前设备本地绘制，不经过网络</p>
        </div>
        <div class="btn-row">
          <button type="button" class="primary" id="togglePairBtn">📲 展开手机扫码入口</button>
          <button type="button" id="copyUploadUrlBtn">📋 复制上传链接</button>
        </div>
      </section>

      <section id="liveCard" class="card hidden">
        <div id="liveQrBox" class="qr-box" title="点击全屏"></div>
        <p class="sub" style="font-size:12px;">点击全屏 · 微信内可长按/右键图片识别 · <span id="seqText">#0</span></p>
        <button type="button" id="openTargetBtn" class="wx-btn">💬 立即打开 / 跳转微信</button>
        <div class="text-row">
          <div id="liveTextVal" class="text-val"></div>
          <button type="button" class="mini" id="copyTextBtn">复制</button>
        </div>
        <div class="btn-row">
          <button type="button" id="wakeBtn">☀️ 防息屏: 关</button>
          <button type="button" id="copyUploadUrlBtn2">📋 复制上传链接</button>
        </div>
      </section>
    </main>

    <!-- 上传端视图 -->
    <main id="uploadView" class="hidden" style="display:flex;flex-direction:column;gap:12px;">
      <section class="card">
        <div id="noSubtleTip" class="hint-box hidden" style="border-color:var(--danger);">
          当前为非安全上下文（HTTP），浏览器限制加密与连续视频流。请改用 HTTPS 链接打开。
        </div>

        <div id="camControls" class="hidden" style="display:flex;flex-direction:column;gap:10px;">
          <div id="camWrap" class="cam-wrap">
            <video id="camVideo" playsinline muted autoplay></video>
            <div class="scan-box"></div>
          </div>
          <div id="zoomBar" class="zoom-bar hidden">
            <div class="zoom-pills">
              <button type="button" class="zoom-pill active" data-z="1">1x</button>
              <button type="button" class="zoom-pill" data-z="2">2x</button>
              <button type="button" class="zoom-pill" data-z="3">3x</button>
              <button type="button" class="zoom-pill" data-z="5">5x</button>
            </div>
            <div class="zoom-slider-row">
              <span>变焦</span>
              <input id="zoomRange" type="range" min="1" max="6" step="0.1" value="1" />
              <span id="zoomVal" style="min-width:34px;text-align:right;font-family:ui-monospace,monospace;">1.0x</span>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="primary" id="toggleCamBtn">📷 开启实时连扫</button>
            <button type="button" id="flipCamBtn">🔁 切换镜头</button>
          </div>
          <button type="button" id="torchBtn" class="hidden">🔦 手电筒: 关</button>
        </div>

        <div class="btn-row">
          <label class="file-btn primary">
            <span>📷 拍照识码</span>
            <input id="captureInput" type="file" accept="image/*" capture="environment" />
          </label>
          <label class="file-btn">
            <span>🖼️ 相册 / 截图</span>
            <input id="albumInput" type="file" accept="image/*" />
          </label>
        </div>
        <p class="sub" style="font-size:12px;">远距离扫大屏：连扫可切 2x–5x 变焦，或点「拍照识码」用手机原生 5x 长焦</p>

        <div id="lastSentVal" class="text-val hidden" style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:8px 10px;"></div>
      </section>

      <section class="card">
        <textarea id="manualText" maxlength="${maxTextLen}" placeholder="直接输入文本或链接（也支持 Ctrl+V 粘贴截图）…"></textarea>
        <button type="button" class="primary" id="sendTextBtn">🔒 加密发送</button>
      </section>
    </main>
  </div>

  <!-- 全屏层 -->
  <div id="fsOverlay" class="fs-overlay">
    <div id="fsQr" class="fs-qr"></div>
    <button type="button" id="exitFsBtn">退出全屏</button>
  </div>

  <div id="toast" class="toast"></div>

  <script>
  (() => {
    const MAX_LEN = ${maxTextLen};
    const $ = (id) => document.getElementById(id);
    const qrEngine = (${qrEngineSrc})();
    const enc = new TextEncoder();
    const dec = new TextDecoder();

    let toastTimer = null;
    function showToast(msg) {
      const el = $('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }

    function setConn(state, label) {
      const dot = $('connDot');
      dot.className = 'dot' + (state === 'live' ? ' live' : state === 'warn' ? ' warn' : state === 'err' ? ' err' : '');
      $('connText').textContent = label;
    }

    async function copyText(str) {
      if (!str) return false;
      if (navigator.clipboard && window.isSecureContext) {
        try { await navigator.clipboard.writeText(str); return true; } catch {}
      }
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, str.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      return ok;
    }

    function toB64Url(bytes) {
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/g, '');
    }

    function fromB64Url(str) {
      const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
      const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }

    async function deriveCrypto(secret) {
      if (!window.crypto || !window.crypto.subtle) {
        throw new Error('需要 HTTPS 环境以启用端到端加密');
      }
      const authHash = await crypto.subtle.digest('SHA-256', enc.encode('liveqr-auth:' + secret));
      const authToken = toB64Url(new Uint8Array(authHash));
      const encHash = await crypto.subtle.digest('SHA-256', enc.encode('liveqr-enc:' + secret));
      const aesKey = await crypto.subtle.importKey('raw', encHash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
      return { authToken, aesKey };
    }

    async function encryptPayload(aesKey, text) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, enc.encode(text));
      return { iv: toB64Url(iv), ct: toB64Url(new Uint8Array(buf)) };
    }

    async function decryptPayload(aesKey, ivStr, ctStr) {
      const iv = fromB64Url(ivStr);
      const ct = fromB64Url(ctStr);
      const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
      return dec.decode(buf);
    }

    function extractSecret() {
      const hashParam = new URLSearchParams(location.hash.replace(/^#/, '')).get('k') || '';
      if (hashParam) {
        try { sessionStorage.setItem('lqr_secret', hashParam); } catch {}
        return hashParam;
      }
      try { return sessionStorage.getItem('lqr_secret') || ''; } catch { return ''; }
    }

    const isUploadPage = location.pathname === '/u';
    let activeSecret = extractSecret();

    if (!activeSecret) {
      initAuthPrompt();
    } else {
      boot(activeSecret);
    }

    function initAuthPrompt(msg) {
      $('authView').classList.remove('hidden');
      $('watchView').classList.add('hidden');
      $('uploadView').classList.add('hidden');
      $('switchRoleBtn').classList.add('hidden');
      setConn('warn', '未解锁');
      if (msg) showToast(msg);

      const submit = async () => {
        let raw = $('secretInput').value.trim();
        if (!raw) return;
        // 支持直接粘贴整条带 #k= 的链接
        const hashIdx = raw.indexOf('#');
        if (hashIdx !== -1) {
          const k = new URLSearchParams(raw.slice(hashIdx + 1)).get('k');
          if (k) raw = k;
        }
        try {
          const { authToken } = await deriveCrypto(raw);
          const r = await fetch('/api/poll?since=-1&timeout=1000', {
            headers: { 'x-auth': authToken },
            cache: 'no-store',
          });
          if (r.status === 403) {
            showToast('密钥不正确');
            return;
          }
          try { sessionStorage.setItem('lqr_secret', raw); } catch {}
          location.hash = '#k=' + encodeURIComponent(raw);
          $('authView').classList.add('hidden');
          boot(raw);
        } catch (err) {
          showToast(err.message || '验证失败');
        }
      };

      $('unlockBtn').onclick = submit;
      $('secretInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    }

    async function boot(secret) {
      let cryptoCtx;
      try {
        cryptoCtx = await deriveCrypto(secret);
      } catch (err) {
        setConn('err', '需要 HTTPS');
        showToast(err.message);
        if (isUploadPage) {
          $('uploadView').classList.remove('hidden');
          $('noSubtleTip').classList.remove('hidden');
        }
        return;
      }

      if (isUploadPage) {
        initUpload(secret, cryptoCtx);
      } else {
        initWatch(secret, cryptoCtx);
      }
    }

    // ------------------------------------------------------------------------
    // 观看端
    // ------------------------------------------------------------------------
    function initWatch(secret, { authToken, aesKey }) {
      $('watchView').classList.remove('hidden');
      $('brandTitle').textContent = '🔒 Live QR';
      const switchBtn = $('switchRoleBtn');
      switchBtn.textContent = '去上传';
      switchBtn.classList.remove('hidden');
      switchBtn.onclick = () => { location.href = '/u#k=' + encodeURIComponent(secret); };

      const uploadUrl = location.origin + '/u#k=' + encodeURIComponent(secret);
      let currentPngUrl = '';
      let currentText = '';
      let lastSeq = -1;
      let wakeLock = null;
      let pairOpen = false;
      let pollStopped = false;

      const autoOpenEl = $('autoOpenCheck');
      try { autoOpenEl.checked = localStorage.getItem('lqr_watch_auto_open') === '1'; } catch {}
      autoOpenEl.onchange = () => {
        try { localStorage.setItem('lqr_watch_auto_open', autoOpenEl.checked ? '1' : '0'); } catch {}
      };

      function renderQrPngDataUrl(text, scale = 10, quietZone = 2) {
        const { size, modules } = qrEngine.encodeQR(text);
        const full = size + quietZone * 2;
        const c = document.createElement('canvas');
        c.width = full * scale;
        c.height = full * scale;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#000000';
        for (let r = 0; r < size; r++) {
          for (let col = 0; col < size; col++) {
            if (modules[r * size + col] === 1) {
              ctx.fillRect((col + quietZone) * scale, (r + quietZone) * scale, scale, scale);
            }
          }
        }
        return c.toDataURL('image/png');
      }

      function mountPngQr(container, pngUrl) {
        container.innerHTML = '';
        const img = document.createElement('img');
        img.src = pngUrl;
        img.alt = 'QR Code';
        img.style.cssText = 'width:100%;height:100%;display:block;image-rendering:pixelated;';
        container.appendChild(img);
      }

      function openTargetInWechat(rawText, isAuto) {
        const target = String(rawText || '').trim();
        if (!target) {
          if (!isAuto) showToast('暂无可打开的链接');
          return;
        }
        const ua = navigator.userAgent;
        const isWechatBrowser = /MicroMessenger/i.test(ua);
        const isPcWechat = /WindowsWechat|MacWechat/i.test(ua);
        const isHttpUrl = /^https?:\\/\\/\\S+$/i.test(target);
        const isWxScheme = /^weixin:\\/\\//i.test(target);
        const isWxDirectLink = /^https:\\/\\/wxaurl\\.cn\\//i.test(target);

        if (isWechatBrowser) {
          if (isHttpUrl) {
            if (isPcWechat) {
              const win = window.open(target, '_blank', 'noopener');
              if (win) return;
            }
            pollStopped = true;
            location.href = target;
            return;
          }
          if (isWxScheme) {
            location.href = target;
            return;
          }
          copyText(target).then((copied) => {
            showToast(copied ? '已复制内容；若为小程序/特殊码请长按或右键二维码图片识别' : '请长按或右键二维码图片识别');
          });
          return;
        }

        if (isWxScheme || isWxDirectLink) {
          copyText(target);
          location.href = target;
          return;
        }
        copyText(target).then((copied) => {
          if (isHttpUrl) {
            showToast(copied ? '已复制链接，正唤起微信（粘贴即可打开）' : '正唤起微信（请手动复制上方链接）');
          } else {
            showToast(copied ? '已复制内容，正唤起微信' : '正唤起微信');
          }
        });
        setTimeout(() => { location.href = 'weixin://'; }, 120);
      }

      $('openTargetBtn').onclick = () => openTargetInWechat(currentText, false);

      $('togglePairBtn').onclick = () => {
        pairOpen = !pairOpen;
        $('pairWrap').classList.toggle('hidden', !pairOpen);
        $('togglePairBtn').textContent = pairOpen ? '收起扫码入口' : '📲 展开手机扫码入口';
        if (pairOpen && !$('pairQrBox').innerHTML) {
          $('pairQrBox').innerHTML = qrEngine.renderQrSvg(uploadUrl, 2);
        }
      };

      const copyUploadUrl = async () => {
        showToast((await copyText(uploadUrl)) ? '已复制加密上传链接' : '复制失败');
      };
      $('copyUploadUrlBtn').onclick = copyUploadUrl;
      $('copyUploadUrlBtn2').onclick = copyUploadUrl;

      $('copyTextBtn').onclick = async () => {
        showToast((await copyText(currentText)) ? '已复制原文' : '复制失败');
      };

      // 点击二维码全屏
      $('liveQrBox').onclick = async () => {
        if (!currentPngUrl) return;
        mountPngQr($('fsQr'), currentPngUrl);
        $('fsOverlay').classList.add('open');
        try { if ($('fsOverlay').requestFullscreen) await $('fsOverlay').requestFullscreen(); } catch {}
      };
      const exitFs = async () => {
        $('fsOverlay').classList.remove('open');
        try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
      };
      $('exitFsBtn').onclick = exitFs;
      document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement) $('fsOverlay').classList.remove('open');
      });

      // 防息屏
      $('wakeBtn').onclick = async () => {
        if (!('wakeLock' in navigator)) {
          showToast('当前浏览器不支持防息屏');
          return;
        }
        if (wakeLock) {
          try { await wakeLock.release(); } catch {}
          wakeLock = null;
          $('wakeBtn').textContent = '☀️ 防息屏: 关';
          $('wakeBtn').classList.remove('active');
        } else {
          try {
            wakeLock = await navigator.wakeLock.request('screen');
            wakeLock.addEventListener('release', () => {
              wakeLock = null;
              $('wakeBtn').textContent = '☀️ 防息屏: 关';
              $('wakeBtn').classList.remove('active');
            });
            $('wakeBtn').textContent = '☀️ 防息屏: 开';
            $('wakeBtn').classList.add('active');
          } catch {
            showToast('开启防息屏失败');
          }
        }
      };

      async function renderEncryptedFrame(d, notify) {
        try {
          const text = await decryptPayload(aesKey, d.iv, d.ct);
          const pngUrl = renderQrPngDataUrl(text, 10, 2);
          currentText = text;
          currentPngUrl = pngUrl;
          $('waitCard').classList.add('hidden');
          $('liveCard').classList.remove('hidden');
          mountPngQr($('liveQrBox'), pngUrl);
          $('liveTextVal').textContent = text;
          $('seqText').textContent = '#' + d.seq;
          if ($('fsOverlay').classList.contains('open')) {
            mountPngQr($('fsQr'), pngUrl);
          }
          if (notify) {
            try { if (navigator.vibrate) navigator.vibrate(40); } catch {}
            if (autoOpenEl.checked) {
              openTargetInWechat(text, true);
            }
          }
        } catch {
          setConn('err', '解密失败');
          showToast('收到密文但解密失败，请核对密钥');
        }
      }

      (async function pollLoop() {
        setConn('warn', '连接中…');
        while (!pollStopped) {
          try {
            const res = await fetch('/api/poll?since=' + encodeURIComponent(String(lastSeq)), {
              headers: { 'x-auth': authToken },
              cache: 'no-store',
            });
            if (res.status === 403) {
              try { sessionStorage.removeItem('lqr_secret'); } catch {}
              initAuthPrompt('密钥无效或已更改，请重新输入');
              return;
            }
            if (!res.ok) {
              setConn('warn', '重连中…');
              await new Promise((r) => setTimeout(r, 1500));
              continue;
            }
            const d = await res.json();
            setConn('live', '加密在线');

            if (!d.unchanged && typeof d.seq === 'number') {
              const isInit = lastSeq === -1;
              lastSeq = d.seq;
              if (d.seq > 0 && d.iv && d.ct) {
                await renderEncryptedFrame(d, !isInit);
              }
            }
          } catch {
            setConn('warn', '重连中…');
            await new Promise((r) => setTimeout(r, 1500));
          }
        }
      })();
    }

    // ------------------------------------------------------------------------
    // 上传端
    // ------------------------------------------------------------------------
    function initUpload(secret, { authToken, aesKey }) {
      $('uploadView').classList.remove('hidden');
      $('brandTitle').textContent = '🔒 Live QR · 上传';
      const switchBtn = $('switchRoleBtn');
      switchBtn.textContent = '看大屏';
      switchBtn.classList.remove('hidden');
      switchBtn.onclick = () => { location.href = '/#k=' + encodeURIComponent(secret); };

      const canStreamCam = Boolean(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      if (canStreamCam) {
        $('camControls').classList.remove('hidden');
      }
      setConn('live', '加密就绪');

      let lastSent = '';
      let pendingText = null;
      let retryTimer = null;
      let sending = false;

      async function pushText(rawText, force = false) {
        const text = String(rawText || '').trim();
        if (!text) return;
        if (text.length > MAX_LEN) {
          showToast('内容过长（最多 ' + MAX_LEN + ' 字符）');
          return;
        }
        if (!force && text === lastSent) return;
        if (sending) {
          pendingText = text;
          return;
        }
        sending = true;
        setConn('warn', '加密发送中…');
        try {
          const payload = await encryptPayload(aesKey, text);
          const res = await fetch('/api/push', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-auth': authToken },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (res.ok) {
            lastSent = text;
            setConn('live', '已发送 #' + data.seq);
            $('lastSentVal').classList.remove('hidden');
            $('lastSentVal').textContent = '已加密投送：' + text;
            try { if (navigator.vibrate) navigator.vibrate(40); } catch {}
            showToast('✅ 已加密同步（#' + data.seq + '）');
          } else if (res.status === 429) {
            pendingText = text;
            clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
              const next = pendingText;
              pendingText = null;
              if (next) pushText(next, true);
            }, 350);
          } else if (res.status === 403) {
            try { sessionStorage.removeItem('lqr_secret'); } catch {}
            initAuthPrompt('密钥无效，请重新输入');
          } else {
            setConn('err', '发送失败');
            showToast(data.message || '发送失败');
          }
        } catch {
          setConn('err', '网络异常');
          showToast('发送失败');
        } finally {
          sending = false;
          if (pendingText && !retryTimer) {
            const next = pendingText;
            pendingText = null;
            pushText(next, true);
          }
        }
      }

      const detector = ('BarcodeDetector' in window)
        ? (() => { try { return new window.BarcodeDetector({ formats: ['qr_code'] }); } catch { return null; } })()
        : null;

      const workCanvas = document.createElement('canvas');
      const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });

      async function decodeCanvas(canvas) {
        if (detector) {
          try {
            const list = await detector.detect(canvas);
            if (list && list.length > 0 && list[0].rawValue) return list[0].rawValue;
          } catch {}
        }
        if (typeof window.jsQR === 'function') {
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const res = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' });
          if (res && res.data) return res.data;
        }
        return null;
      }

      // 投影仪/大屏发雾反光时线性拉伸对比度，提升远距离识码率
      function enhanceContrast(canvas) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = img.data;
        let min = 255;
        let max = 0;
        for (let i = 0; i < d.length; i += 4) {
          const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
          if (lum < min) min = lum;
          if (lum > max) max = lum;
        }
        const span = max - min;
        if (span < 16 || span > 235) return img;
        const scale = 255 / span;
        for (let i = 0; i < d.length; i += 4) {
          const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
          const v = Math.min(255, Math.max(0, Math.round((lum - min) * scale)));
          d[i] = v;
          d[i + 1] = v;
          d[i + 2] = v;
        }
        ctx.putImageData(img, 0, 0);
        return img;
      }

      async function decodeCanvasEnhanced(canvas) {
        const direct = await decodeCanvas(canvas);
        if (direct) return direct;
        if (typeof window.jsQR === 'function') {
          const enhanced = enhanceContrast(canvas);
          const res = window.jsQR(enhanced.data, enhanced.width, enhanced.height, { inversionAttempts: 'attemptBoth' });
          if (res && res.data) return res.data;
        }
        return null;
      }

      let stream = null;
      let facing = 'environment';
      let scanTimer = null;
      let torchOn = false;
      let currentZoom = 1;
      let hwZoomMin = 1;
      let hwZoomMax = 1;
      let appliedHwZoom = 1;
      let frameTick = 0;

      function updateZoomUI(z) {
        $('zoomRange').value = String(z);
        $('zoomVal').textContent = Number(z).toFixed(1) + 'x';
        document.querySelectorAll('.zoom-pill').forEach((btn) => {
          btn.classList.toggle('active', Math.abs(Number(btn.dataset.z) - z) < 0.15);
        });
      }

      async function setZoom(z) {
        const maxZ = Number($('zoomRange').max) || 6;
        currentZoom = Math.min(maxZ, Math.max(1, Math.round(Number(z) * 10) / 10));
        updateZoomUI(currentZoom);
        const video = $('camVideo');
        if (!stream) {
          appliedHwZoom = 1;
          video.style.transform = '';
          return;
        }
        const track = stream.getVideoTracks()[0];
        if (hwZoomMax > 1 && track && track.applyConstraints) {
          const targetHw = Math.min(hwZoomMax, Math.max(hwZoomMin, currentZoom));
          try {
            await track.applyConstraints({ advanced: [{ zoom: targetHw }] });
            appliedHwZoom = targetHw;
          } catch {
            appliedHwZoom = 1;
          }
        } else {
          appliedHwZoom = 1;
        }
        const dz = currentZoom / Math.max(1, appliedHwZoom);
        video.style.transform = dz > 1.02 ? ('scale(' + dz.toFixed(2) + ')') : '';
      }

      document.querySelectorAll('.zoom-pill').forEach((btn) => {
        btn.onclick = () => setZoom(Number(btn.dataset.z));
      });
      $('zoomRange').oninput = () => setZoom(Number($('zoomRange').value));

      function stopCam() {
        clearTimeout(scanTimer);
        scanTimer = null;
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
          stream = null;
        }
        currentZoom = 1;
        hwZoomMin = 1;
        hwZoomMax = 1;
        appliedHwZoom = 1;
        $('camVideo').style.transform = '';
        $('camWrap').classList.remove('open');
        $('zoomBar').classList.add('hidden');
        $('torchBtn').classList.add('hidden');
        $('toggleCamBtn').textContent = '📷 开启实时连扫';
        updateZoomUI(1);
        torchOn = false;
      }

      async function startCam() {
        stopCam();
        try {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: { facingMode: { ideal: facing }, width: { ideal: 2560 }, height: { ideal: 1440 } },
            });
          } catch {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: { facingMode: { ideal: facing } },
            });
          }
          const video = $('camVideo');
          video.srcObject = stream;
          await video.play();
          $('camWrap').classList.add('open');
          $('zoomBar').classList.remove('hidden');
          $('toggleCamBtn').textContent = '⏹️ 停止连扫';

          const track = stream.getVideoTracks()[0];
          const caps = track && track.getCapabilities ? track.getCapabilities() : {};
          if (caps && caps.torch) $('torchBtn').classList.remove('hidden');
          if (caps && Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
            try { await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch {}
          }
          if (caps && caps.zoom && typeof caps.zoom.max === 'number' && caps.zoom.max > 1) {
            hwZoomMin = caps.zoom.min || 1;
            hwZoomMax = caps.zoom.max;
            $('zoomRange').max = String(Math.min(10, Math.max(6, hwZoomMax)));
          } else {
            $('zoomRange').max = '6';
          }
          await setZoom(1);

          const tick = async () => {
            if (!stream) return;
            const vw = video.videoWidth;
            const vh = video.videoHeight;
            if (vw > 0 && vh > 0) {
              frameTick += 1;
              const dz = Math.max(1, currentZoom / Math.max(1, appliedHwZoom));

              // 第 1 轮：按当前数码裁剪倍率从高清原始帧裁取景框区域
              const side = (Math.min(vw, vh) * 0.64) / dz;
              const sx = (vw - side) / 2;
              const sy = (vh - side) / 2;
              const target = Math.min(720, Math.max(240, Math.round(side)));
              workCanvas.width = target;
              workCanvas.height = target;
              workCtx.drawImage(video, sx, sy, side, side, 0, 0, target, target);
              let text = await decodeCanvasEnhanced(workCanvas);

              // 第 2 轮：未手动放大时自动裁正中心 30% 核心区抓远距离小码
              if (!text && dz <= 1.2) {
                const cSide = Math.min(vw, vh) * 0.30;
                const csx = (vw - cSide) / 2;
                const csy = (vh - cSide) / 2;
                const cTarget = Math.min(640, Math.max(200, Math.round(cSide)));
                workCanvas.width = cTarget;
                workCanvas.height = cTarget;
                workCtx.drawImage(video, csx, csy, cSide, cSide, 0, 0, cTarget, cTarget);
                text = await decodeCanvasEnhanced(workCanvas);
              }

              // 第 3 轮：隔帧回退整帧
              if (!text && frameTick % 2 === 0) {
                const scale = Math.min(1, 960 / Math.max(vw, vh));
                workCanvas.width = Math.round(vw * scale);
                workCanvas.height = Math.round(vh * scale);
                workCtx.drawImage(video, 0, 0, workCanvas.width, workCanvas.height);
                text = await decodeCanvas(workCanvas);
              }

              if (text) await pushText(text, false);
            }
            if (stream) scanTimer = setTimeout(tick, 130);
          };
          scanTimer = setTimeout(tick, 150);
        } catch {
          stopCam();
          showToast('无法打开摄像头，可使用拍照/选图识码');
        }
      }

      $('toggleCamBtn').onclick = () => (stream ? stopCam() : startCam());
      $('flipCamBtn').onclick = () => {
        facing = facing === 'environment' ? 'user' : 'environment';
        if (stream) startCam();
      };
      $('torchBtn').onclick = async () => {
        if (!stream) return;
        const track = stream.getVideoTracks()[0];
        torchOn = !torchOn;
        try {
          await track.applyConstraints({ advanced: [{ torch: torchOn }] });
          $('torchBtn').textContent = torchOn ? '🔦 手电筒: 开' : '🔦 手电筒: 关';
        } catch {
          showToast('设备不支持控制手电筒');
        }
      };

      async function decodeImageFile(file) {
        if (!file) return;
        showToast('正在识别图片中的二维码…');
        let bitmap = null;
        try {
          if ('createImageBitmap' in window) {
            bitmap = await createImageBitmap(file);
          } else {
            bitmap = await new Promise((resolve, reject) => {
              const img = new Image();
              const url = URL.createObjectURL(file);
              img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
              img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
              img.src = url;
            });
          }
          const iw = bitmap.width;
          const ih = bitmap.height;

          // 1. 整图高清解码
          const scale = Math.min(1, 1600 / Math.max(iw, ih));
          workCanvas.width = Math.max(1, Math.round(iw * scale));
          workCanvas.height = Math.max(1, Math.round(ih * scale));
          workCtx.drawImage(bitmap, 0, 0, workCanvas.width, workCanvas.height);
          let text = await decodeCanvas(workCanvas);

          // 2. 中心 50% 裁切 + 对比度增强
          if (!text) {
            const cw = Math.round(iw * 0.5);
            const ch = Math.round(ih * 0.5);
            const sx = Math.round((iw - cw) / 2);
            const sy = Math.round((ih - ch) / 2);
            const s2 = Math.min(1, 1400 / Math.max(cw, ch));
            workCanvas.width = Math.max(1, Math.round(cw * s2));
            workCanvas.height = Math.max(1, Math.round(ch * s2));
            workCtx.drawImage(bitmap, sx, sy, cw, ch, 0, 0, workCanvas.width, workCanvas.height);
            text = await decodeCanvasEnhanced(workCanvas);
          }

          // 3. 中心 28% 核心高像素裁切（专攻远拍大屏小码）+ 对比度增强
          if (!text) {
            const cw = Math.round(iw * 0.28);
            const ch = Math.round(ih * 0.28);
            const sx = Math.round((iw - cw) / 2);
            const sy = Math.round((ih - ch) / 2);
            const s3 = Math.min(1, 1200 / Math.max(cw, ch));
            workCanvas.width = Math.max(1, Math.round(cw * s3));
            workCanvas.height = Math.max(1, Math.round(ch * s3));
            workCtx.drawImage(bitmap, sx, sy, cw, ch, 0, 0, workCanvas.width, workCanvas.height);
            text = await decodeCanvasEnhanced(workCanvas);
          }

          // 4. 整图对比度增强最终兜底
          if (!text) {
            const s4 = Math.min(1, 1200 / Math.max(iw, ih));
            workCanvas.width = Math.max(1, Math.round(iw * s4));
            workCanvas.height = Math.max(1, Math.round(ih * s4));
            workCtx.drawImage(bitmap, 0, 0, workCanvas.width, workCanvas.height);
            text = await decodeCanvasEnhanced(workCanvas);
          }

          if (text) await pushText(text, true);
          else showToast('❌ 未识别到二维码');
        } catch {
          showToast('图片解析失败');
        } finally {
          if (bitmap && bitmap.close) bitmap.close();
        }
      }

      $('captureInput').onchange = (e) => {
        const f = e.target.files && e.target.files[0];
        e.target.value = '';
        decodeImageFile(f);
      };
      $('albumInput').onchange = (e) => {
        const f = e.target.files && e.target.files[0];
        e.target.value = '';
        decodeImageFile(f);
      };
      document.addEventListener('paste', (e) => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        for (const it of items) {
          if (it.type && it.type.startsWith('image/')) {
            e.preventDefault();
            decodeImageFile(it.getAsFile());
            return;
          }
        }
      });

      $('sendTextBtn').onclick = () => pushText($('manualText').value, true);
    }
  })();
  </script>
</body>
</html>`;
}
