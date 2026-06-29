# 恋语 (Lianyu) — MVP 设计规格

> 一款 AI 聊天陪伴应用，面向恋与深空玩家（猎人小姐们），以自定义角色 + AI 对话为核心，从简单逐步演进为完整的互动游戏。

**版本**：v0.1.0 MVP
**日期**：2026-06-29
**状态**：已批准

---

## 一、项目愿景

恋与深空近期事件影响巨大，许多猎人小姐失去了情感陪伴的出口。恋语提供一个空间，让用户可以**定义自己理想中的陪伴者**，通过 AI 驱动的自然对话获得情感互动。从极简 AI 聊天起步，逐步叠加好感度系统、日常事件、轻量玩法，最终成为一个完整的互动陪伴应用。

---

## 二、MVP 范围

### 包含

- 角色创建与管理（含 AI 自动生成人设）
- AI 实时聊天（流式输出、对话记忆）
- 多会话管理
- 聊天历史记录

### 不包含（后续版本）

- 用户注册/登录
- 图片头像上传
- 好感度/游戏系统
- 移动端 App
- 多用户/社交

---

## 三、技术栈

| 层级 | 技术 | 理由 |
|------|------|------|
| 前端 | React 18 + TypeScript | 聊天 UI 交互丰富，生态成熟 |
| 框架 | Next.js 15 (App Router) | 全栈一体，API Routes 写后端 |
| 样式 | Tailwind CSS | 快速出好看 UI，响应式 |
| 数据库 | SQLite + Prisma ORM | 零配置起步，单文件存储 |
| AI | 大模型 API（可插拔适配器） | 初始用 DeepSeek，可切换 |
| 部署 | Vercel 或国内服务器 | 根据目标用户选区域 |

---

## 四、系统架构

### 架构图

```
┌─────────────────────────────────────────────────────┐
│                    浏览器 (React)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ 角色配置页 │  │ 聊天界面  │  │  聊天历史列表    │  │
│  └────┬─────┘  └────┬─────┘  └───────┬──────────┘  │
└───────┼─────────────┼───────────────┼───────────────┘
        │             │               │
    REST API     POST /api/chat    GET /api/chat/
                 (SSE 流式)        history
        │             │               │
┌───────┴─────────────┴───────────────┴───────────────┐
│                 Next.js 服务端                        │
│                                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │
│  │ Persona API │  │   Chat API  │  │ History API │  │
│  │  角色 CRUD  │  │ 对话+AI调用 │  │  记录查询   │  │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  │
│         │                │                │          │
│  ┌──────┴────────────────┴────────────────┴──────┐  │
│  │              SQLite (Prisma ORM)               │  │
│  │   personas  │  messages  │  conversations      │  │
│  └────────────────────────────────────────────────┘  │
│         │                                             │
│  ┌──────┴──────────────────────────────────────────┐ │
│  │          AI Service (可插拔)                     │ │
│  │   Claude · DeepSeek · 通义千问 · OpenAI         │ │
│  └─────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

### 三层解耦

- **页面层**（`app/`）：React 组件，纯 UI 渲染，不处理数据逻辑
- **API 层**（`app/api/`）：Next.js Route Handlers，参数校验 + 调用 Service
- **Service 层**（`lib/services/`）：所有业务逻辑——角色管理、AI 调用、对话编排

AI Service 设计为**可插拔适配器接口**，切换模型只需改一个配置项，不修改任何业务代码。

---

## 五、数据模型

### ER 图

```
┌─────────────────┐       ┌──────────────────┐
│    personas     │       │  conversations   │
│    (角色档案)    │       │    (会话)         │
├─────────────────┤       ├──────────────────┤
│ id (UUID)       │──┐    │ id (UUID)        │──┐
│ clientId        │  │    │ clientId         │  │
│ name            │  │    │ personaId (FK)   │  │
│ avatar (emoji)  │  │    │ title            │  │
│ personality     │  │    │ createdAt        │  │
│ background      │  │    │ updatedAt        │  │
│ speaking_style  │  │    └──────────────────┘  │
│ createdAt       │  │                          │
└─────────────────┘  │    ┌──────────────────┐  │
                     │    │    messages      │  │
                     │    │    (消息)         │  │
                     ├───→│ personaId (FK)   │  │
                     │    │ conversationId   │──┘
                     │    │ role (user/asst) │
                     │    │ content (text)   │
                     │    │ createdAt        │
                     │    └──────────────────┘
```

### 表说明

#### personas

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| clientId | String | 客户端标识（匿名 ID） |
| name | String | 角色名称 |
| avatar | String | emoji 头像 |
| personality | Text | 性格描述 |
| background | Text | 背景故事 |
| speaking_style | Text | 说话风格 |
| createdAt | DateTime | 创建时间 |

#### conversations

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| clientId | String | 客户端标识 |
| personaId | String (FK) | 关联角色 |
| title | String | 会话标题（首条消息前 20 字截取） |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 最后活跃时间 |

#### messages

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| personaId | String (FK) | 关联角色 |
| conversationId | String (FK) | 关联会话 |
| role | String | "user" 或 "assistant" |
| content | Text | 消息正文 |
| createdAt | DateTime | 发送时间 |

### 设计决策

- **无用户表**：不实现注册登录，前端生成 `clientId`（UUID）存 localStorage，请求时通过 `x-client-id` header 传递，服务端按 clientId 隔离数据
- **avatar 用 emoji**：不上传图片，零文件存储
- **纯文本消息**：不涉及图片、语音、附件
- **级联删除**：删除角色时级联删除其所有会话和消息；删除会话时级联删除其所有消息

---

## 六、API 设计

### 通用约定

- 所有 API 请求需携带 `x-client-id` header（客户端匿名标识），用于数据隔离
- 客户端首次访问时生成 UUID 存入 localStorage，后续请求复用
- 响应格式统一为 JSON，错误时返回 `{ "error": "message" }` + HTTP 状态码

### 角色 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/personas` | 列出所有角色 |
| POST | `/api/personas` | 创建角色 |
| GET | `/api/personas/[id]` | 获取角色详情 |
| PUT | `/api/personas/[id]` | 更新角色 |
| DELETE | `/api/personas/[id]` | 删除角色 |
| POST | `/api/personas/generate` | AI 自动生成人设 |

#### POST /api/personas/generate

```json
// 请求
{ "name": "黎深" }

// 响应
{
  "name": "黎深",
  "avatar": "🔬",
  "personality": "冷静理性，科学家气质...",
  "background": "在研究所工作的青年科学家...",
  "speaking_style": "用词精准，偶尔冒出专业术语..."
}
```

- 角色信息由 AI 实时生成，系统不存储任何预设角色数据
- 生成后用户可编辑修改
- 前端展示预填表单，用户确认后保存

### 聊天 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/conversations` | 列出会话（按角色筛选） |
| POST | `/api/conversations` | 新建会话 |
| DELETE | `/api/conversations/[id]` | 删除会话 |
| POST | `/api/conversations/[id]/chat` | 发送消息（SSE 流式响应） |
| GET | `/api/conversations/[id]/messages` | 获取历史消息 |

#### POST /api/conversations/[id]/chat

- **请求**：`{ "content": "今天好累" }`
- **响应**：SSE 流（`text/event-stream`），逐 token 推送 AI 回复
- **上下文窗口**：最近 20 轮对话（可配置）
- 流结束后，完整消息存入 messages 表

---

## 七、AI Prompt 设计

### 对话 System Prompt

```
你是 {name}。

性格特征：{personality}
背景故事：{background}
说话风格：{speaking_style}

对话规则：
- 始终维持角色人格，不出戏，不承认自己是 AI
- 回复控制在 2-5 句话，保持自然口语
- 主动关心对方的感受，但不过度介入
- 偶尔使用 emoji 表达情绪
- 不要以问题结尾每句话——像真人一样自然收尾
```

### 角色生成 System Prompt

```
你是一个角色设计师。根据用户提供的名字，创作一个有魅力的原创角色。

输出 JSON 格式：
{
  "name": "角色名",
  "avatar": "匹配的 emoji",
  "personality": "性格特征，50-100字",
  "background": "背景故事，100-200字",
  "speaking_style": "说话风格描述，30-50字"
}

要求：
- 角色设定需原创，不直接复制现有作品
- 性格鲜活立体，有优点也有小缺点
- 背景故事与性格呼应
- emoji 准确反映角色气质
```

---

## 八、前端路由

| 路由 | 页面 | 说明 |
|------|------|------|
| `/` | 角色列表 | 展示所有已创建角色，入口页面 |
| `/persona/new` | 创建角色 | 输入名字 → AI 生成 → 编辑确认 |
| `/persona/[id]/edit` | 编辑角色 | 修改角色人设 |
| `/chat/[personaId]` | 聊天界面 | 主体聊天页面 |
| `/chat/[personaId]/[conversationId]` | 特定会话 | 进入已有会话 |

---

## 九、UI 布局

### 聊天界面

```
┌──────────────────────────────────────────┐
│  ☰ 🔬 黎深                    [+新会话]  │  ← 顶栏
├──────────────────────────────────────────┤
│                                          │
│  ┌─────────────────────────────┐        │
│  │ 你好，我是黎深。            │        │  ← AI 消息 (左对齐)
│  │ 今天实验还顺利吗？          │        │
│  └─────────────────────────────┘        │
│                                          │
│            ┌─────────────────┐          │
│            │ 挺累的……         │          │  ← 用户消息 (右对齐)
│            └─────────────────┘          │
│                                          │
│  ┌─────────────────────────────┐        │
│  │ 辛苦了。                    │        │
│  │ 给你留了杯热可可 ░░░░░░░   │        │  ← 流式输出 (光标)
│  └─────────────────────────────┘        │
│                                          │
├──────────────────────────────────────────┤
│  [📎] [输入框__________________] [发送→] │  ← 底部输入区
└──────────────────────────────────────────┘
```

### 交互要点

- AI 回复逐字输出（SSE 流），光标闪烁，像真人打字
- 流式输出期间发送按钮禁用
- 新消息自动滚动到底部
- Enter 发送，Shift+Enter 换行
- 响应式：移动端全屏，桌面端最大宽度 768px 居中

---

## 十、项目结构

```
lianyu/
├── app/
│   ├── layout.tsx              # 根布局
│   ├── page.tsx                # 首页 (角色列表)
│   ├── persona/
│   │   ├── new/page.tsx        # 创建角色
│   │   └── [id]/edit/page.tsx  # 编辑角色
│   ├── chat/
│   │   ├── [personaId]/page.tsx            # 聊天首页
│   │   └── [personaId]/[conversationId]/page.tsx  # 特定会话
│   └── api/
│       ├── personas/
│       │   ├── route.ts        # GET(列表) + POST(创建)
│       │   ├── generate/route.ts  # POST(AI生成)
│       │   └── [id]/route.ts   # GET + PUT + DELETE
│       └── conversations/
│           ├── route.ts        # GET(列表) + POST(新建)
│           └── [id]/
│               ├── route.ts    # DELETE
│               ├── chat/route.ts    # POST (SSE)
│               └── messages/route.ts # GET (历史)
├── lib/
│   ├── db.ts                   # Prisma 客户端
│   ├── services/
│   │   ├── persona.ts          # 角色业务逻辑
│   │   ├── chat.ts             # 对话业务逻辑
│   │   └── ai.ts               # AI 适配器 (可插拔)
│   └── utils.ts                # 工具函数
├── prisma/
│   └── schema.prisma           # 数据库 schema
├── components/
│   ├── chat/
│   │   ├── ChatInput.tsx       # 输入框
│   │   ├── ChatMessage.tsx     # 单条消息
│   │   ├── ChatWindow.tsx      # 消息列表
│   │   └── StreamingText.tsx   # 流式文本渲染
│   ├── persona/
│   │   ├── PersonaCard.tsx     # 角色卡片
│   │   ├── PersonaForm.tsx     # 角色编辑表单
│   │   └── PersonaGenerator.tsx # AI 生成角色
│   └── ui/                     # 通用 UI 组件
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

---

## 十一、部署

- **国外用户**：Vercel (默认)，一键部署，SQLite 用 Turso 或本地
- **国内用户**：阿里云 / 腾讯云轻量服务器，Node.js 运行 `next start`
- MVP 阶段优先 Vercel，快速上线验证

---

## 十二、后续版本路线图

| 版本 | 功能 |
|------|------|
| v0.1 MVP | 本规格内容 |
| v0.2 | 用户登录（邮箱 / 微信）、对话记忆增强、角色卡片预览 |
| v0.3 | 好感度系统、每日问候、情绪感知 |
| v0.4 | 轻量玩法（日常事件、小游戏）、收集系统 |
| v0.5 | 多角色同时对话、角色间互动 |
| v1.0 | 移动端 App（React Native） |
