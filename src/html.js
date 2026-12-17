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
    button, .btn {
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
    button:active { transform: scale(0.98); }
    button.primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    button.primary:hover { background: var(--accent-hover); }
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
    button.danger-outline {
      color: var(--danger);
      border-color: rgba(220, 38, 38, 0.35);
    }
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

    input[type="password"], input[type="text"] {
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
    input:focus { border-color: var(--accent); }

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
      display: none;
    }
    .cam-wrap.open { display: block; }
    .cam-wrap video {
      width: 100%;
      height: auto;
      max-height: 75dvh;
      object-fit: contain;
      display: block;
      transform-origin: center center;
      transition: transform 0.1s ease-out;
    }

    /* 微信扫码伪装全屏模式 */
    body.wx-disguise {
      overflow: hidden;
      background: #000000;
    }
    body.wx-disguise .cam-wrap {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100dvh;
      max-height: none;
      border-radius: 0;
      z-index: 9500;
      display: block;
    }
    body.wx-disguise .cam-wrap video {
      width: 100%;
      height: 100%;
      max-height: none;
      object-fit: cover;
    }
    .wx-overlay {
      position: absolute;
      inset: 0;
      z-index: 2;
      display: none;
      flex-direction: column;
      justify-content: space-between;
      color: #ffffff;
      user-select: none;
      pointer-events: auto;
    }
    body.wx-disguise .wx-overlay { display: flex; }
    .wx-topbar {
      padding: calc(14px + env(safe-area-inset-top)) 16px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: relative;
      z-index: 3;
    }
    .wx-close-btn {
      width: 32px;
      height: 32px;
      min-height: 32px;
      padding: 0;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.92);
      color: #111111;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .wx-more-btn {
      width: 36px;
      height: 32px;
      min-height: 32px;
      padding: 0;
      border: none;
      background: transparent;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .wx-more-menu {
      position: absolute;
      top: calc(54px + env(safe-area-inset-top));
      right: 16px;
      width: 196px;
      background: rgba(24, 24, 28, 0.92);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      padding: 8px;
      display: none;
      flex-direction: column;
      gap: 6px;
      z-index: 5;
    }
    .wx-more-menu.open { display: flex; }
    .wx-menu-zoom {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 4px;
    }
    .wx-menu-btn {
      min-height: 34px;
      padding: 4px 8px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
      font-size: 12px;
      font-weight: 500;
    }
    .wx-menu-btn.active {
      background: #07c160;
      border-color: #07c160;
    }
    .wx-scan-area {
      position: absolute;
      left: 0;
      right: 0;
      top: 14%;
      bottom: 26%;
      pointer-events: none;
      overflow: hidden;
    }
    .wx-scan-line {
      position: absolute;
      left: 4%;
      width: 92%;
      height: 68px;
      background: radial-gradient(ellipse 60% 100% at 50% 100%, rgba(20, 220, 108, 0.55) 0%, rgba(7, 193, 96, 0.22) 45%, rgba(7, 193, 96, 0) 78%);
      animation: wxScanMove 2.8s linear infinite;
      will-change: transform, opacity;
    }
    .wx-scan-line::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2.5px;
      background: linear-gradient(90deg, rgba(46, 245, 134, 0) 0%, rgba(46, 245, 134, 0.95) 20%, #5effa3 50%, rgba(46, 245, 134, 0.95) 80%, rgba(46, 245, 134, 0) 100%);
      box-shadow: 0 0 12px rgba(46, 245, 134, 0.85);
    }
    @keyframes wxScanMove {
      0% { transform: translateY(-68px); opacity: 0; }
      10% { opacity: 1; }
      88% { opacity: 1; }
      100% { transform: translateY(52dvh); opacity: 0; }
    }
    .wx-bottom {
      position: relative;
      z-index: 3;
      display: flex;
      flex-direction: column;
    }
    .wx-hint {
      font-size: 13px;
      color: rgba(255, 255, 255, 0.72);
      text-align: center;
      margin: 0 0 20px;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
    }
    .wx-mid-row {
      padding: 0 20px 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .wx-my-qr {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: rgba(34, 34, 38, 0.76);
      border-radius: 999px;
      padding: 10px 16px;
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
    }
    .wx-my-qr-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 14px;
      font-weight: 500;
      color: #ffffff;
    }
    .wx-new-tag {
      background: #fa5151;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 999px;
      line-height: 1.4;
    }
    .wx-my-qr-sub {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.55);
      margin-top: 2px;
    }
    .wx-album-btn {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(34, 34, 38, 0.76);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      flex-shrink: 0;
    }
    .wx-tabbar {
      position: relative;
      background: linear-gradient(to top, rgba(0, 0, 0, 0.92), rgba(0, 0, 0, 0.55));
      padding: 12px 16px calc(14px + env(safe-area-inset-bottom));
      display: flex;
      align-items: flex-start;
      justify-content: center;
      gap: 36px;
    }
    .wx-tab {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      font-size: 15px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.45);
    }
    .wx-tab.active { color: #ffffff; }
    .wx-tab-dot {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: #ffffff;
    }
    .wx-status-badge {
      position: absolute;
      right: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom));
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 9px;
      border-radius: 999px;
      background: rgba(20, 20, 24, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: rgba(255, 255, 255, 0.88);
      max-width: 132px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* 上传入口二维码弹窗 */
    .modal-overlay {
      position: fixed;
      inset: 0;
      z-index: 9800;
      background: rgba(0, 0, 0, 0.58);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .modal-overlay.open { display: flex; }
    .modal-card {
      width: 100%;
      max-width: 340px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-items: center;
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
        <button type="button" class="primary" id="copyUploadUrlBtn">📲 复制上传链接 / 二维码</button>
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
          <button type="button" id="copyUploadUrlBtn2">📲 上传链接 / 二维码</button>
        </div>
        <button type="button" id="clearQrBtn" class="danger-outline">🗑️ 清除原有二维码</button>
      </section>
    </main>

    <!-- 上传端视图 -->
    <main id="uploadView" class="hidden" style="display:flex;flex-direction:column;gap:12px;">
      <section class="card">
        <div id="noSubtleTip" class="hint-box hidden" style="border-color:var(--danger);">
          当前为非安全上下文（HTTP），浏览器限制加密与连续视频流。请改用 HTTPS 链接打开。
        </div>
        <div id="noCamTip" class="hint-box hidden" style="border-color:var(--danger);">
          当前浏览器或环境不支持实时摄像头流，请使用支持摄像头的 HTTPS 浏览器打开。
        </div>

        <div id="camControls" class="hidden" style="display:flex;flex-direction:column;gap:10px;">
          <div id="camWrap" class="cam-wrap">
            <video id="camVideo" playsinline muted autoplay></video>
            <div id="wxOverlay" class="wx-overlay">
              <div class="wx-topbar">
                <button type="button" id="wxCloseBtn" class="wx-close-btn" aria-label="退出伪装">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
                <button type="button" id="wxMoreBtn" class="wx-more-btn" aria-label="更多设置">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
                </button>
              </div>
              <div id="wxMoreMenu" class="wx-more-menu">
                <div class="wx-menu-zoom">
                  <button type="button" class="wx-menu-btn active" data-wxz="1">1x</button>
                  <button type="button" class="wx-menu-btn" data-wxz="2">2x</button>
                  <button type="button" class="wx-menu-btn" data-wxz="3">3x</button>
                  <button type="button" class="wx-menu-btn" data-wxz="5">5x</button>
                </div>
                <button type="button" id="wxFlipBtn" class="wx-menu-btn">切换摄像头</button>
                <button type="button" id="wxTorchBtn" class="wx-menu-btn hidden">手电筒: 关</button>
                <button type="button" id="wxClearBtn" class="wx-menu-btn">清除原有二维码</button>
              </div>
              <div class="wx-scan-area">
                <div id="wxScanLine" class="wx-scan-line"></div>
              </div>
              <div class="wx-bottom">
                <p class="wx-hint">识别二维码 / 花草 / 动物 / 商品等</p>
                <div class="wx-mid-row">
                  <div class="wx-my-qr">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM19 18h2v3h-2z"/></svg>
                    <div>
                      <div class="wx-my-qr-title"><span>我的二维码</span><span class="wx-new-tag">NEW</span></div>
                      <div class="wx-my-qr-sub">添加朋友，收照片，收红包</div>
                    </div>
                  </div>
                  <div class="wx-album-btn" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5" fill="#ffffff" stroke="none"/><path d="M21 16l-5.5-5.5L8 18"/></svg>
                  </div>
                </div>
                <div class="wx-tabbar">
                  <div class="wx-tab active"><span>扫一扫</span><span class="wx-tab-dot"></span></div>
                  <div class="wx-tab"><span>翻译</span></div>
                  <div class="wx-status-badge">
                    <span class="dot" id="wxConnDot"></span>
                    <span id="wxConnText">就绪</span>
                  </div>
                </div>
              </div>
            </div>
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
          <button type="button" id="disguiseBtn" class="wx-btn">🎭 微信扫码伪装</button>
          <button type="button" id="torchBtn" class="hidden">🔦 手电筒: 关</button>
        </div>

        <button type="button" id="clearQrUploadBtn" class="danger-outline">🗑️ 清除原有二维码</button>

        <div id="lastSentVal" class="text-val hidden" style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:8px 10px;"></div>
      </section>
    </main>
  </div>

  <!-- 上传链接二维码弹窗 -->
  <div id="uploadQrOverlay" class="modal-overlay">
    <div class="modal-card">
      <p class="sub" style="font-size:15px;font-weight:700;color:var(--text);">上传端入口二维码</p>
      <div id="uploadQrBox" class="qr-box small"></div>
      <p class="sub" style="font-size:12px;">已自动复制上传链接 · 仅在当前设备本地绘制，不经过网络</p>
      <div class="btn-row" style="width:100%;">
        <button type="button" class="primary" id="reCopyUploadUrlBtn">📋 再次复制</button>
        <button type="button" id="closeUploadQrBtn">关闭</button>
      </div>
    </div>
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
      const cls = 'dot' + (state === 'live' ? ' live' : state === 'warn' ? ' warn' : state === 'err' ? ' err' : '');
      const dot = $('connDot');
      dot.className = cls;
      $('connText').textContent = label;
      const wxDot = $('wxConnDot');
      const wxText = $('wxConnText');
      if (wxDot) wxDot.className = cls;
      if (wxText) wxText.textContent = label;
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

      async function openUploadLinkQr() {
        const copied = await copyText(uploadUrl);
        if (!$('uploadQrBox').innerHTML) {
          $('uploadQrBox').innerHTML = qrEngine.renderQrSvg(uploadUrl, 2);
        }
        $('uploadQrOverlay').classList.add('open');
        showToast(copied ? '已复制加密上传链接' : '已展开上传二维码（复制失败，请手动扫码）');
      }
      $('copyUploadUrlBtn').onclick = openUploadLinkQr;
      $('copyUploadUrlBtn2').onclick = openUploadLinkQr;
      $('reCopyUploadUrlBtn').onclick = async () => {
        showToast((await copyText(uploadUrl)) ? '已复制加密上传链接' : '复制失败');
      };
      $('closeUploadQrBtn').onclick = () => $('uploadQrOverlay').classList.remove('open');
      $('uploadQrOverlay').onclick = (e) => {
        if (e.target === $('uploadQrOverlay')) $('uploadQrOverlay').classList.remove('open');
      };

      function clearCurrentQr() {
        currentText = '';
        currentPngUrl = '';
        $('liveQrBox').innerHTML = '';
        $('liveTextVal').textContent = '';
        $('fsQr').innerHTML = '';
        $('fsOverlay').classList.remove('open');
        if (document.fullscreenElement) {
          try { document.exitFullscreen(); } catch {}
        }
        $('liveCard').classList.add('hidden');
        $('waitCard').classList.remove('hidden');
      }

      $('clearQrBtn').onclick = async () => {
        try {
          const res = await fetch('/api/clear', {
            method: 'POST',
            headers: { 'x-auth': authToken },
          });
          if (res.status === 403) {
            try { sessionStorage.removeItem('lqr_secret'); } catch {}
            initAuthPrompt('密钥无效或已更改，请重新输入');
            return;
          }
          const data = await res.json();
          if (!res.ok) {
            showToast(data.message || '清除失败');
            return;
          }
          if (typeof data.seq === 'number') {
            lastSeq = Math.max(lastSeq, data.seq);
          }
          clearCurrentQr();
          showToast('已清除原有二维码');
        } catch {
          showToast('清除失败，请检查网络');
        }
      };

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
              } else {
                clearCurrentQr();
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
      } else {
        $('noCamTip').classList.remove('hidden');
      }
      setConn('live', '加密就绪');

      let lastSent = '';
      let pendingText = null;
      let retryTimer = null;
      let sending = false;

      const isDisguised = () => document.body.classList.contains('wx-disguise');

      async function pushText(rawText, force = false) {
        const text = String(rawText || '').trim();
        if (!text) return;
        if (text.length > MAX_LEN) {
          if (!isDisguised()) showToast('内容过长（最多 ' + MAX_LEN + ' 字符）');
          return;
        }
        if (!force && text === lastSent) return;
        if (sending) {
          pendingText = text;
          return;
        }
        sending = true;
        setConn('warn', '发送中…');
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
            if (!isDisguised()) showToast('✅ 已加密同步（#' + data.seq + '）');
          } else if (res.status === 429) {
            pendingText = text;
            clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
              const next = pendingText;
              pendingText = null;
              if (next) pushText(next, true);
            }, 350);
          } else if (res.status === 403) {
            exitDisguise();
            try { sessionStorage.removeItem('lqr_secret'); } catch {}
            initAuthPrompt('密钥无效，请重新输入');
          } else {
            setConn('err', '发送失败');
            if (!isDisguised()) showToast(data.message || '发送失败');
          }
        } catch {
          setConn('err', '网络异常');
          if (!isDisguised()) showToast('发送失败');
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
        document.querySelectorAll('[data-wxz]').forEach((btn) => {
          btn.classList.toggle('active', Math.abs(Number(btn.dataset.wxz) - z) < 0.15);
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
      document.querySelectorAll('[data-wxz]').forEach((btn) => {
        btn.onclick = () => {
          setZoom(Number(btn.dataset.wxz));
          $('wxMoreMenu').classList.remove('open');
        };
      });
      $('zoomRange').oninput = () => setZoom(Number($('zoomRange').value));

      function exitDisguise() {
        document.body.classList.remove('wx-disguise');
        $('wxMoreMenu').classList.remove('open');
        if (document.fullscreenElement) {
          try { document.exitFullscreen().catch(() => {}); } catch {}
        }
      }

      async function enterDisguise() {
        if (!stream) {
          await startCam();
          if (!stream) return;
        }
        document.body.classList.add('wx-disguise');
        $('wxMoreMenu').classList.remove('open');
        if (document.documentElement.requestFullscreen) {
          try { document.documentElement.requestFullscreen().catch(() => {}); } catch {}
        }
      }

      function stopCam() {
        exitDisguise();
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
        $('wxTorchBtn').classList.add('hidden');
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
          if (caps && caps.torch) {
            $('torchBtn').classList.remove('hidden');
            $('wxTorchBtn').classList.remove('hidden');
          }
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
              const sw = vw / dz;
              const sh = vh / dz;
              const sx = (vw - sw) / 2;
              const sy = (vh - sh) / 2;

              // 第 1 轮：全画幅解码（受当前数码变焦裁剪）
              const s1 = Math.min(1, 1024 / Math.max(sw, sh));
              workCanvas.width = Math.max(1, Math.round(sw * s1));
              workCanvas.height = Math.max(1, Math.round(sh * s1));
              workCtx.drawImage(video, sx, sy, sw, sh, 0, 0, workCanvas.width, workCanvas.height);
              let text = await decodeCanvas(workCanvas);

              // 第 2 轮：未手动放大时自动裁正中心 36% 核心高像素区抓远距离小码
              if (!text && dz <= 1.2) {
                const cSide = Math.min(vw, vh) * 0.36;
                const csx = (vw - cSide) / 2;
                const csy = (vh - cSide) / 2;
                const cTarget = Math.min(640, Math.max(200, Math.round(cSide)));
                workCanvas.width = cTarget;
                workCanvas.height = cTarget;
                workCtx.drawImage(video, csx, csy, cSide, cSide, 0, 0, cTarget, cTarget);
                text = await decodeCanvasEnhanced(workCanvas);
              }

              // 第 3 轮：隔帧对全画幅增强对比度兜底
              if (!text && frameTick % 2 === 0) {
                const s3 = Math.min(1, 960 / Math.max(sw, sh));
                workCanvas.width = Math.max(1, Math.round(sw * s3));
                workCanvas.height = Math.max(1, Math.round(sh * s3));
                workCtx.drawImage(video, sx, sy, sw, sh, 0, 0, workCanvas.width, workCanvas.height);
                text = await decodeCanvasEnhanced(workCanvas);
              }

              if (text) await pushText(text, false);
            }
            if (stream) scanTimer = setTimeout(tick, 130);
          };
          scanTimer = setTimeout(tick, 150);
        } catch {
          stopCam();
          showToast('无法打开摄像头，请检查相机权限或 HTTPS 环境');
        }
      }

      async function toggleTorch() {
        if (!stream) return;
        const track = stream.getVideoTracks()[0];
        torchOn = !torchOn;
        try {
          await track.applyConstraints({ advanced: [{ torch: torchOn }] });
          $('torchBtn').textContent = torchOn ? '🔦 手电筒: 开' : '🔦 手电筒: 关';
          $('wxTorchBtn').textContent = torchOn ? '手电筒: 开' : '手电筒: 关';
        } catch {
          torchOn = !torchOn;
          if (!isDisguised()) showToast('设备不支持控制手电筒');
        }
      }

      async function clearRemoteQr() {
        try {
          const res = await fetch('/api/clear', {
            method: 'POST',
            headers: { 'x-auth': authToken },
          });
          if (res.status === 403) {
            exitDisguise();
            try { sessionStorage.removeItem('lqr_secret'); } catch {}
            initAuthPrompt('密钥无效，请重新输入');
            return;
          }
          const data = await res.json();
          if (!res.ok) {
            if (!isDisguised()) showToast(data.message || '清除失败');
            return;
          }
          lastSent = '';
          $('lastSentVal').textContent = '';
          $('lastSentVal').classList.add('hidden');
          setConn('live', '已清除');
          if (!isDisguised()) showToast('已清除原有二维码');
        } catch {
          setConn('err', '网络异常');
          if (!isDisguised()) showToast('清除失败');
        }
      }

      $('toggleCamBtn').onclick = () => (stream ? stopCam() : startCam());
      $('flipCamBtn').onclick = async () => {
        facing = facing === 'environment' ? 'user' : 'environment';
        if (stream) {
          const wasDisguised = isDisguised();
          await startCam();
          if (wasDisguised && stream) enterDisguise();
        }
      };
      $('torchBtn').onclick = toggleTorch;
      $('disguiseBtn').onclick = enterDisguise;
      $('wxCloseBtn').onclick = exitDisguise;
      $('wxMoreBtn').onclick = (e) => {
        e.stopPropagation();
        $('wxMoreMenu').classList.toggle('open');
      };
      $('wxOverlay').onclick = (e) => {
        if (!e.target.closest('#wxMoreMenu') && !e.target.closest('#wxMoreBtn')) {
          $('wxMoreMenu').classList.remove('open');
        }
      };
      $('wxFlipBtn').onclick = async () => {
        $('wxMoreMenu').classList.remove('open');
        facing = facing === 'environment' ? 'user' : 'environment';
        if (stream) {
          await startCam();
          if (stream) enterDisguise();
        }
      };
      $('wxTorchBtn').onclick = () => {
        $('wxMoreMenu').classList.remove('open');
        toggleTorch();
      };
      $('wxClearBtn').onclick = () => {
        $('wxMoreMenu').classList.remove('open');
        clearRemoteQr();
      };
      $('clearQrUploadBtn').onclick = clearRemoteQr;
    }
  })();
  </script>
</body>
</html>`;
}
