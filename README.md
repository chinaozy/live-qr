# Live QR — 极简端到端加密实时二维码（Cloudflare Workers 版）

面向少数人私密使用的零外部服务依赖工具：无需房间号、全程 **AES-256-GCM 端到端加密**，部署在 **Cloudflare Workers + Durable Objects** 上，中转节点只存储并转发密文，连扫码入口二维码和实时渲染都在浏览器本地完成。

## 架构说明

- **Workers 入口（[`src/worker.js`](./src/worker.js)）**：直接返回内联 HTML 单页应用（`/` 观看端与 `/u` 上传端），并将 API 请求路由到全局唯一的 Durable Object。
- **Durable Object（[`src/relay-room.js`](./src/relay-room.js) `RelayRoom`）**：使用 SQLite-backed Durable Object（同时兼容 Cloudflare Workers Free 与 Paid 方案）维护全局单槽位密文状态与即时唤醒长轮询队列，并持久化 `seq` 与最新密文。
- **静态资源（[`public/vendor/jsQR.js`](./public/vendor/jsQR.js)）**：通过 Workers Static Assets 托管离线解码库，配合 [`public/_headers`](./public/_headers) 设置缓存策略。

## 核心特点

- **端到端加密（E2EE）**：
  - 共享密钥仅通过 URL Fragment（`#k=<密钥>`）在设备间传递，**不会发送给任何服务器或代理日志**。
  - 浏览器本地派生两把互不反推的密钥：鉴权头 `x-auth`（服务端校验拦截未授权访问）和 `AES-256-GCM` 内容加密密钥（永不离开浏览器）。
  - 所有二维码均在浏览器本地使用内联纯 JS 编码器渲染，绝不回传明文。
- **极简界面、零多余功能**：去掉房间号、历史记录、提示音与复杂菜单，只保留「观看大屏」与「上传投送」。
- **即时唤醒长轮询**：基于 Durable Object 内存轮询队列，推送到达立即唤醒所有在线观看端。
- **远距离识码 + 移动端全兼容**：HTTPS 下支持原生硬件 `BarcodeDetector` + 离线 [`public/vendor/jsQR.js`](./public/vendor/jsQR.js) 实时连扫，支持 `1x–5x` 变焦、投影反光对比度增强、多尺度自动抓小码、原生拍照识码、相册/截图识码与 Ctrl+V 粘贴截图。
- **接收端微信自动跳转与长按识码**：接收端（`/`）直接渲染高清 PNG 二维码（微信内置浏览器中可长按/右键直接识别小程序码等），并支持「收到新码后自动打开」开关与「💬 立即打开 / 跳转微信」按钮——在微信内打开接收端时，收到新码会自动直接跳进目标网页；在外部浏览器中则自动复制链接并唤起微信 App。

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 本地开发

```bash
cp .dev.vars.example .dev.vars
# 编辑 .dev.vars，将 SECRET 替换为你的高强度随机密钥
npm run dev
```

打开浏览器访问：

- 观看大屏：`http://localhost:8787/#k=<你的SECRET>`
- 上传投送：`http://localhost:8787/u#k=<你的SECRET>`

### 3. 部署到 Cloudflare Workers

```bash
# 设置线上加密环境变量 SECRET（勿写入 wrangler.toml）
npx wrangler secret put SECRET

# 部署 Worker、Durable Object 迁移与静态资源
npm run deploy
```

部署完成后，直接访问：

- 观看大屏：`https://<your-worker>.workers.dev/#k=<你的SECRET>`
- 上传投送：`https://<your-worker>.workers.dev/u#k=<你的SECRET>`

## 环境变量与配置

| 变量 | 配置方式 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `SECRET` | `wrangler secret put SECRET` / `.dev.vars` | 必填 | 共享主密钥（未配置时 `/api/*` 返回 `503`） |
| `MAX_TEXT_LENGTH` | `wrangler.toml` `[vars]` | `2000` | 单次加密发送的最大字符数 |
| `MAX_VIEWERS` | `wrangler.toml` `[vars]` | `50` | 最大同时在线轮询设备数 |
| `PUSH_RATE_LIMIT` | `wrangler.toml` `[vars]` | `5` | 每秒最大推送次数 |
| `POLL_RATE_LIMIT` | `wrangler.toml` `[vars]` | `300` | 每 IP 每分钟最大轮询次数 |
| `AUTH_FAIL_LIMIT` | `wrangler.toml` `[vars]` | `30` | 每 IP 每分钟最大鉴权失败次数 |

## 运行测试

```bash
npm test
```

包含自研纯 JS QR 编码器（经 `public/vendor/jsQR.js` 反向解码校验）、未配置 `SECRET` 保护、以及完整 Worker + Durable Object AES-256-GCM 加解密、鉴权拦截、长轮询即时唤醒和存储持久化闭环测试。
