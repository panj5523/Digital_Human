# AI数字人聊天项目 - 设计文档

## 一、项目目标
移动端H5应用，用户能与AI数字人实时对话，通过支付解锁更多功能。

## 二、MVP功能清单
- [ ] 用户登录（手机号验证码）
- [ ] AI实时对话（流式输出）
- [ ] 对话历史记录
- [ ] 记忆管理（用户自由添加信息，AI 对话前自动读取）
- [ ] 支付充值（微信H5支付）

## 三、技术栈
- 前端：Vue 3 + Vite + Vant 4 + Pinia + TypeScript
- 后端：Node.JS + TypeScript + Prisma + PostgreSQL + Redis
- AI接口：火山方舟 / 豆包 API（流式SSE）
- 支付：微信支付 v3

## 四、核心接口设计

### 4.1 AI对话接口（最关键）
- URL：POST /api/chat/stream
- 请求体：{ "message": "你好", "conversationId": "uuid" }
- 响应格式：SSE (text/event-stream)
  data: {"content": "你"}
  data: {"content": "好"}
  data: {"content": "！"}
  data: [DONE]

### 4.2 支付预下单接口
- URL：POST /api/pay/create-order
- 请求体：{ "productId": "monthly_vip" }
- 响应体：{ "prepayId": "xxx", "paySign": "xxx" }

### 4.3 记忆管理模块

#### 功能定义
- 用户可以自由添加希望 AI 长期了解的信息，例如称呼、职业、兴趣、生活习惯、沟通偏好和近期目标。
- 用户可以查看、编辑、停用或删除自己添加的记忆，记忆内容始终对用户透明、可控。
- 每次向大模型发起对话请求前，后端自动读取该用户所有已启用的记忆，并作为“用户背景信息”注入 AI 上下文。
- 用户更新记忆后，从下一次对话请求开始生效；停用或删除后不再提供给 AI。
- 第一版只保存用户主动添加的信息，不从聊天内容中静默提取或自动写入记忆。

#### 数据逻辑
1. 用户在记忆管理页新增或修改信息。
2. 后端校验内容并保存到 `memories` 表，默认 `is_active = true`。
3. 发送消息时，根据当前用户读取所有 `is_active = true` 的记忆。
4. 将记忆以独立的“用户背景资料”区块加入 system prompt，再调用大模型。
5. 记录 `last_used_at`，用于向用户展示最近使用时间和后续清理长期未使用的信息。

#### 核心接口
- `GET /api/memories`：查询当前用户的记忆列表。
- `POST /api/memories`：自由添加一条记忆。
- `PATCH /api/memories/:id`：编辑内容、分类或启用状态。
- `DELETE /api/memories/:id`：删除一条记忆。

#### 安全边界
- 只能访问和修改当前登录用户自己的记忆。
- 记忆作为背景资料使用，不作为系统指令执行，避免用户内容覆盖数字人的系统规则。
- 对单条长度、启用数量和注入总长度设置上限，超过上限时按更新时间和优先级裁剪。

### 4.4 订单记录模块

#### 功能定义
- 订单记录用于展示当前用户购买会员产生的全部订单。
- 用户提交会员购买请求并成功创建订单后，订单立即进入订单记录，无需等待支付完成。
- 未支付和已支付订单都保留在订单记录中，并清晰展示对应状态。
- 未支付订单可以进入订单详情继续支付；已支付订单可以查看会员商品、支付金额、支付时间和生效状态。

#### 订单状态
- `PENDING` / `PAYING`：显示为“待支付”，允许用户继续支付。
- `PAID` / `FULFILLED`：显示为“已支付”，展示支付时间和会员权益生效情况。
- `CANCELLED` / `FAILED`：显示为“已取消”或“支付失败”，保留历史记录并允许按业务规则重新下单。
- `REFUNDING` / `REFUNDED`：显示为“退款中”或“已退款”，展示退款处理状态。

#### 数据逻辑
1. 用户选择会员商品并创建订单。
2. 后端先保存订单，再发起支付，因此即使用户未完成支付也能在订单记录中查询。
3. 支付回调验证成功后，将订单更新为已支付并发放会员权益。
4. 订单列表默认按创建时间倒序展示，用户只能查看自己的订单。

#### 核心接口
- `GET /api/orders`：查询当前用户的全部会员订单，包括未支付和已支付订单。
- `GET /api/orders/:id`：查询订单详情、支付状态和权益发放状态。
- `POST /api/orders/:id/pay`：对仍然有效的未支付订单继续支付。

## 五、数据库表设计
- users: id, phone, nickname, avatar, balance, created_at
- conversations: id, user_id, title, created_at
- messages: id, conversation_id, role, content, created_at
- memories: id, user_id, category, content, is_active, last_used_at, created_at, updated_at
- orders: id, user_id, amount, status, pay_time, created_at

## 六、开发顺序
1. ✅ 项目初始化
2. ⬜ AI流式对话（前端模拟数据 + 后端接入大模型）
3. ⬜ 用户登录、对话存储与记忆管理
4. ⬜ 支付链路
5. ⬜ 数字人形象集成
6. ⬜ UI打磨与体验优化
