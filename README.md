# AI Digital Human Platform

AI大模型数字人聊天应用的标准单仓库骨架。

## 技术栈

- Web：Vue 3、Vite、TypeScript、Vant 4、Pinia、Vue Router
- API：Node.js、NestJS、TypeScript、Prisma、PostgreSQL、Redis
- 本地基础设施：Docker Compose

## 目录

```text
apps/
  web/   移动端H5
  api/   业务API、AI编排和支付边界
```

## 快速开始

```bash
npm install
copy .env.example apps\api\.env
docker compose up -d
npm run prisma:generate -w @digital-human/api
npm run prisma:migrate -w @digital-human/api
npm run dev
```

- Web：http://localhost:5174
- API：http://localhost:3000/api
- Swagger：http://localhost:3000/docs

文字聊天支持 `mock` 和 DeepSeek 两种模式；支付下单仍为模拟实现，不包含真实密钥或生产支付逻辑。

### 配置 DeepSeek 文字模型

在 `apps/api/.env` 中填写，密钥只放后端：

```env
AI_PROVIDER=deepseek
AI_API_KEY=你的_DEEPSEEK_API_KEY
AI_BASE_URL=https://api.deepseek.com
AI_MODEL=deepseek-chat
AI_TEMPERATURE=0.8
```

修改后重启 API。未配置密钥时请保持 `AI_PROVIDER=mock`，否则文字流会提示 DeepSeek 未配置。

## 火山引擎端到端实时语音

实时语音使用火山引擎 Realtime API。浏览器只连接本项目后端，Access Key
不会发送到 H5。复制 `.env.example` 为根目录 `.env`，或填写
`apps/api/.env`：

```env
VOLC_REALTIME_APP_ID=火山控制台中的APP ID
VOLC_REALTIME_ACCESS_KEY=火山控制台中的Access Token
VOLC_REALTIME_RESOURCE_ID=volc.speech.dialog
VOLC_REALTIME_APP_KEY=PlgvMymc7f3tQnJ6
VOLC_REALTIME_MODEL=1.2.1.1
```

`VOLC_REALTIME_MODEL=1.2.1.1` 对应 O2.0。修改环境变量后必须重启后端。
启动后可通过 `GET /api/realtime/voice/status` 检查是否已经读取配置；该接口
只返回配置状态，不返回密钥。移动端部署必须使用 HTTPS/WSS，否则浏览器会
拒绝麦克风权限。

林夕、阿澈、Nova 分别配置了独立的人设、说话风格和火山音色。点击聊天输入
框旁的音频按钮即可建立连续实时对话，再次点击结束通话。
