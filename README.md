# WinterCo Killboard

一个为 killapi 定制的、纯前端 EVE Online killboard。参考 zKillboard 的密集击杀列表和 EVE-KILL/Shrike 的详情组织方式，但独立仓库、独立构建，不修改 killapi 后端。

## 功能

- 首页：最新击杀、滚动小时 Top 10、排行榜。
- 击杀筛选：solo、NPC、高安、低安、00、虫洞、旗舰、角色、公司、联盟、星系、船型和船组。
- 详情页：Battle report、受害者、最后一击、最高伤害、完整攻击者、物品、装配、原始 ESI JSON、EFT、外部工具菜单。
- Battle report：相关击坠总览、推断队伍、参与者、船组/船型统计、伤害分摊、累计损失时间线、可筛选击坠 feed。
- kTop：实时服务状态、队列深度、原始记录、索引、订阅者、ESI token budget 和短期趋势。
- 实体页：角色、公司、联盟、星系的 kills/losses。
- 宇宙搜索：星系、区域、船型、船组和物品。
- 实时协议适配器：Native SSE、EVE-KILL SSE、killmail.stream full/fast、RedisQ `/listen.php`、SocketKill Engine.IO HTTP polling。

## 技术

- React 19 + TypeScript + Vite。
- React Router 的客户端路由。
- 浏览器直接请求 killapi；没有 SSR、Node API、数据库或 Cloudflare Worker。
- 可选的 EVE 图片和 Google Fonts 外部资源；无图片/字体时仍可用。

## 本地开发

需要 Node 22+：

```sh
npm ci
cp .env.example .env.local
# 将 .env.local 中的 VITE_API_BASE_URL 改成你的 killapi 地址
npm run dev
```

开发服务器默认在 `http://localhost:5173`。如果 API 与前端不同源，killapi 必须允许前端来源的 CORS；实时协议和读 API 使用同一 Base URL。

```sh
npm run typecheck
npm run build
npm run preview
```

## Cloudflare Pages

### Git 集成

1. 将本仓库连接到 Cloudflare Pages。
2. 构建命令：`npm run build`。
3. 构建输出目录：`dist`。
4. 使用 Node 22，并在 Pages 的环境变量中设置：

```text
VITE_API_BASE_URL=https://your-killapi.example.com
```

`VITE_API_BASE_URL` 是构建时变量，修改后需要重新构建。不要放 API 密钥；这是公开读 API 的地址，不是 secret。

`public/_redirects` 将 SPA 路由回退到 `index.html`，`public/_headers` 设置安全响应头与静态资源缓存。`wrangler.toml` 已设置 `pages_build_output_dir = "./dist"`。

### 直接部署

```sh
npm ci
npm run build
npx wrangler login
npx wrangler pages deploy dist --project-name killapi-killboard
```

### GitHub Actions

`.github/workflows/deploy.yml` 在 `master` 推送时构建并部署。需要配置：

- Secret `CLOUDFLARE_API_TOKEN`
- Secret `CLOUDFLARE_ACCOUNT_ID`
- Variable `VITE_API_BASE_URL`

Cloudflare API token 需要 Pages 部署权限；Workflow 使用官方 `cloudflare/wrangler-action@v4`。

## killapi 接口

| 功能 | 接口 |
|---|---|
| 最新/筛选列表 | `GET /api/killmails` |
| 实体列表 | `GET /api/characters/{id}/kills`, `/corporations/{id}/kills`, `/alliances/{id}/kills`, `/api/sde/systems/{id}/kills` |
| 详情/原始 JSON/装配/EFT | `GET /api/killmails/{id}`, `/esi`, `/fitting`, `/eft` |
| 宇宙搜索 | `GET /api/search?q=...` |
| Top 10 | `GET /api/top10` |
| Battle report | `GET /api/related/{systemID}/{time}/`，`POST /api/killmails/search` |
| kTop / ingest queue | `GET /v1/status`，`GET /v1/search/status`，`GET /api/feed/status`，`GET /v1/queue` |
| Native SSE | `GET /v1/stream` |
| EVE-KILL SSE | `GET /api/feed/stream` |
| killmail.stream | `GET /poll/{queueID}?stream=full|fast` |
| RedisQ | `GET /listen.php?queueID=...` |
| SocketKill | `GET|POST /socket.io/?EIO=4&transport=polling` |

当前兼容层不要求 WebSocket。SSE 使用事件 ID 恢复；killmail.stream/RedisQ 使用 killapi 服务端队列游标。

## 验证

- `npm run typecheck`
- `npm run build`
- 在浏览器中检查总览、筛选、详情、Battle report、实体、搜索、实时协议和移动布局。
- 部署到 Pages 后检查 `/killmail/{id}` 等深层链接是否返回 `index.html`。

## 数据说明

killapi 的兼容 API 可能为未解析的实体名返回 `null`，未提供市场价格时返回 `0.01`。页面先显示 ID，再通过 ESI `POST /latest/universe/names/` 批量解析名称；失败批次会二分跳过非法 ID，并缓存到浏览器 `localStorage`，不会虚构名称。`killmail` 原始 JSON 保留 ESI 结构；详情字段由 killapi 兼容层生成。

参考源码、构建样式和许可证见 `reference/`、`NOTICE` 与 `LICENSES/`。
