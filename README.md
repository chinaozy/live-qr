# Live QR — 极简端到端加密实时二维码（Node.js + Cloudflare Workers 双运行时）

面向少数人私密使用的零外部服务依赖工具：无需房间号、全程 **AES-256-GCM 端到端加密**，同时支持作为标准 **Node.js 服务器 / Docker 容器**自托管，以及一键部署到 **Cloudflare Workers + Durable Objects**。中转节点只存储并转发密文，连扫码入口二维码和实时渲染都在浏览器本地完成。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/chinaozy/live-qr)

## 架构说明

- **共享路由层（[`src/app.js`](./src/app.js)）**：基于 Web 标准 `Hono` 统一提供页面（`/` 观看端与 `/u` 上传端）及 API 路由，Node.js 与 Cloudflare Workers 共用同一套逻辑。
- **核心状态机（[`src/relay-room.js`](./src/relay-room.js) `RelayRoom`）**：维护全局单槽位密文状态、即时唤醒长轮询队列与限流保护，并按运行时适配持久化存储：
  - **Node.js 入口（[`src/server.js`](./src/server.js)）**：基于 `@hono/node-server` 运行，使用 [`src/storage.js`](./src/storage.js) 提供本地 JSON 原子持久化（也支持纯内存模式），支持 `.env` 自动加载与 `SIGINT`/`SIGTERM` 优雅退出。
  - **Cloudflare Workers 入口（[`src/worker.js`](./src/worker.js)）**：使用 SQLite-backed Durable Object 持久化 `seq` 与最新密文，同时兼容 Cloudflare Workers Free 与 Paid 方案。
- **静态资源（[`public/vendor/jsQR.js`](./public/vendor/jsQR.js)）**：托管离线解码库，在 Node.js 端与 Cloudflare Workers Static Assets 均配置 `Cache-Control: public, max-age=86400` 缓存策略。

## 快速开始

### 方式一：Node.js 直接部署（推荐自托管，要求 Node.js `>= 20.12.0`）

```bash
npm install
cp .env.example .env
# 编辑 .env，将 SECRET 替换为你的高强度随机密钥
npm start
```

开发热重载模式：

```bash
npm run dev:node
```

启动后访问：

- 观看大屏：`http://localhost:8787/#k=<你的SECRET>`
- 上传投送：`http://localhost:8787/u#k=<你的SECRET>`

### 方式二：Docker / Docker Compose 部署

```bash
cp .env.example .env
# 编辑 .env，将 SECRET 替换为你的高强度随机密钥（反向代理后建议设 TRUST_PROXY=true）
docker compose up -d --build
```

持久化数据默认保存在宿主机 `./data/state.json`，健康检查端点为 `GET /healthz`。

### 方式三：部署到 Cloudflare Workers

```bash
# 本地开发
npm install
cp .dev.vars.example .dev.vars
# 编辑 .dev.vars，将 SECRET 替换为你的高强度随机密钥
npm run dev

# 设置线上加密环境变量 SECRET（勿写入 wrangler.toml）
npx wrangler secret put SECRET

# 部署 Worker、Durable Object 迁移与静态资源
npm run deploy
```

部署完成后，直接访问：

- 观看大屏：`https://<your-worker>.workers.dev/#k=<你的SECRET>`
- 上传投送：`https://<your-worker>.workers.dev/u#k=<你的SECRET>`

## 反向代理与 HTTPS 配置说明（Node.js 生产环境）

> **重要**：浏览器中的 `crypto.subtle`（端到端加解密）与摄像头扫码（`getUserMedia`）在非 `localhost` / `127.0.0.1` 域名下**强制要求 HTTPS**。生产环境请通过 Caddy 或 Nginx 终止 TLS 并将 `TRUST_PROXY=true` 写入 `.env`，以便按真实客户端 IP 限流。

### Caddy 示例（自动申请 HTTPS 证书）

```caddyfile
qr.example.com {
    reverse_proxy 127.0.0.1:8787
}
```

### Nginx 示例

```nginx
server {
    listen 443 ssl http2;
    server_name qr.example.com;

    # ssl_certificate / ssl_certificate_key ...

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # /api/poll 为长轮询接口，需关闭缓冲并保留足够超时时间
        proxy_buffering off;
        proxy_read_timeout 60s;
    }
}
```

## 环境变量与配置

| 变量 | 适用运行时 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `SECRET` | 通用 | 必填 | 共享主密钥（未配置时 `/api/*` 返回 `503`） |
| `HOST` | Node.js | `0.0.0.0` | HTTP 服务监听地址 |
| `PORT` | Node.js | `8787` | HTTP 服务监听端口 |
| `STATE_FILE` | Node.js | `./data/state.json` | 本地 JSON 持久化路径；设为 `""` / `none` / `memory` 切换纯内存 |
| `TRUST_PROXY` | Node.js | `false` | 是否信任 `X-Forwarded-For` / `X-Real-IP` 请求头 |
| `MAX_TEXT_LENGTH` | 通用 | `2000` | 单次加密发送的最大字符数（上限 `2300`） |
| `MAX_VIEWERS` | 通用 | `50` | 最大同时在线轮询设备数 |
| `PUSH_RATE_LIMIT` | 通用 | `5` | 每秒最大推送次数 |
| `POLL_RATE_LIMIT` | 通用 | `300` | 每 IP 每分钟最大轮询次数 |
| `AUTH_FAIL_LIMIT` | 通用 | `30` | 每 IP 每分钟最大鉴权失败次数 |

## 运行测试

```bash
npm test
```

包含自研纯 JS QR 编码器（经 `public/vendor/jsQR.js` 反向解码校验）、未配置 `SECRET` 保护、Cloudflare Worker + Durable Object 闭环测试，以及 Node.js HTTP 服务器、JSON 原子持久化重启恢复、纯内存模式、代理 IP 限流隔离与优雅退出全链路测试。
