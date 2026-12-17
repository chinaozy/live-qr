# Live QR — 极简端到端加密实时二维码（Cloudflare Workers 版）

面向少数人私密使用的零外部服务依赖工具：无需房间号、全程 **AES-256-GCM 端到端加密**，部署在 **Cloudflare Workers + Durable Objects** 上，中转节点只存储并转发密文，连扫码入口二维码和实时渲染都在浏览器本地完成。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/chinaozy/live-qr)

## 架构说明

- **Workers 入口（[`src/worker.js`](./src/worker.js)）**：直接返回内联 HTML 单页应用（`/` 观看端与 `/u` 上传端），并将 API 请求路由到全局唯一的 Durable Object。
- **Durable Object（[`src/relay-room.js`](./src/relay-room.js) `RelayRoom`）**：使用 SQLite-backed Durable Object（同时兼容 Cloudflare Workers Free 与 Paid 方案）维护全局单槽位密文状态与即时唤醒长轮询队列，并持久化 `seq` 与最新密文。
- **静态资源（[`public/vendor/jsQR.js`](./public/vendor/jsQR.js)）**：通过 Workers Static Assets 托管离线解码库，配合 [`public/_headers`](./public/_headers) 设置缓存策略。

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
