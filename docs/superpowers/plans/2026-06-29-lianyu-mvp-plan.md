# 恋语 (Lianyu) MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an AI chat companion MVP — users create custom persona characters (with AI-assisted generation), chat in real-time with streaming responses, and manage multiple conversations.

**Architecture:** Next.js 15 App Router monolith — React + TypeScript frontend, API Route backends calling a pluggable AI service layer, SQLite via Prisma ORM, anonymous device-based data isolation via `x-client-id` header.

**Tech Stack:** Next.js 15, React 18, TypeScript, Tailwind CSS, Prisma (SQLite + better-sqlite3), DeepSeek API (switchable), Vitest, uuid

## Global Constraints

- Next.js 15 with App Router (not Pages Router)
- SQLite via Prisma with `better-sqlite3` provider
- No authentication system; all data scoped by anonymous `clientId` (UUID in localStorage, sent via `x-client-id` header)
- AI service behind a TypeScript interface; initial adapter uses DeepSeek, must be swappable to Claude/OpenAI/etc. by changing one file
- All API responses JSON with `{ "error": "message" }` on failure
- No file uploads; avatar is emoji string only
- Streaming chat via SSE (`text/event-stream`)
- Conversation context window: last 20 message rounds
- Cascade delete: deleting a persona deletes its conversations + messages; deleting a conversation deletes its messages

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `.gitignore`, `.env.example`, `vitest.config.ts`

**Interfaces:**
- Produces: Runnable `npm run dev` that serves a blank Next.js page on localhost:3000

- [ ] **Step 1: Initialize git and create Next.js project**

```bash
git init
```

Create `package.json`:

```json
{
  "name": "lianyu",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest run",
    "test:watch": "vitest",
    "db:push": "prisma db push",
    "db:studio": "prisma studio"
  },
  "dependencies": {
    "next": "^15.0.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "@prisma/client": "^6.0.0",
    "uuid": "^10.0.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@types/uuid": "^10.0.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "prisma": "^6.0.0",
    "vitest": "^2.0.0",
    "@vitejs/plugin-react": "^4.3.0"
  }
}
```

```bash
npm install
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Create next.config.ts**

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // SQLite native module must be external in edge/serverless — not an issue for nodejs runtime
};

export default nextConfig;
```

- [ ] **Step 4: Create tailwind.config.ts and postcss.config.mjs**

`tailwind.config.ts`:

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#fdf2f8",
          100: "#fce7f3",
          200: "#fbcfe8",
          300: "#f9a8d4",
          400: "#f472b6",
          500: "#ec4899",
          600: "#db2777",
          700: "#be185d",
          800: "#9d174d",
          900: "#831843",
        },
      },
    },
  },
  plugins: [],
};

export default config;
```

`postcss.config.mjs`:

```javascript
/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};

export default config;
```

- [ ] **Step 5: Create .gitignore and .env.example**

`.gitignore`:

```
node_modules/
.next/
prisma/dev.db
prisma/dev.db-journal
.env
.env.local
*.tsbuildinfo
```

`.env.example`:

```
DATABASE_URL="file:./dev.db"
DEEPSEEK_API_KEY="your-deepseek-api-key"
DEEPSEEK_BASE_URL="https://api.deepseek.com/v1"
AI_PROVIDER="deepseek"  # deepseek | claude | openai
```

`.env`:

```
DATABASE_URL="file:./dev.db"
DEEPSEEK_API_KEY="sk-placeholder"
DEEPSEEK_BASE_URL="https://api.deepseek.com/v1"
AI_PROVIDER="deepseek"
```

- [ ] **Step 6: Create vitest.config.ts**

```typescript
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

- [ ] **Step 7: Verify scaffold works**

```bash
mkdir -p app lib prisma components
echo 'export default function Page() { return <h1>Lianyu</h1>; }' > app/page.tsx
echo 'export default function RootLayout({ children }: { children: React.ReactNode }) { return (<html lang="zh-CN"><body>{children}</body></html>); }' > app/layout.tsx
npm run dev &
sleep 3
curl -s http://localhost:3000 | grep -q "Lianyu" && echo "PASS"
kill %1
```

Expected: `PASS`

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js project with Tailwind and Vitest"
```

---

### Task 2: Database Schema & Types

**Files:**
- Create: `prisma/schema.prisma`, `lib/db.ts`, `types/index.ts`

**Interfaces:**
- Produces: Prisma schema with 3 tables (personas, conversations, messages), Prisma client singleton, shared TypeScript types

- [ ] **Step 1: Create Prisma schema**

`prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Persona {
  id            String         @id @default(uuid())
  clientId      String
  name          String
  avatar        String         @default("💭")
  personality   String         @default("")
  background    String         @default("")
  speakingStyle String         @default("")
  createdAt     DateTime       @default(now())
  conversations Conversation[]
  messages      Message[]

  @@index([clientId])
}

model Conversation {
  id        String    @id @default(uuid())
  clientId  String
  personaId String
  title     String    @default("新对话")
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  persona   Persona   @relation(fields: [personaId], references: [id], onDelete: Cascade)
  messages  Message[]

  @@index([clientId])
  @@index([personaId])
}

model Message {
  id             String       @id @default(uuid())
  personaId      String
  conversationId String
  role           String       // "user" | "assistant"
  content        String
  createdAt      DateTime     @default(now())
  persona        Persona      @relation(fields: [personaId], references: [id], onDelete: Cascade)
  conversation   Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  @@index([conversationId])
  @@index([personaId])
}
```

- [ ] **Step 2: Apply schema to database**

```bash
npx prisma db push
```

Expected: `Your database is now in sync with your schema.`

- [ ] **Step 3: Create Prisma client singleton**

`lib/db.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

- [ ] **Step 4: Create shared types**

`types/index.ts`:

```typescript
export interface Persona {
  id: string;
  clientId: string;
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
  createdAt: string;
}

export interface PersonaInput {
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
}

export interface PersonaGenerateRequest {
  name: string;
}

export interface PersonaGenerateResult {
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
}

export interface Conversation {
  id: string;
  clientId: string;
  personaId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  personaId: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ChatRequest {
  content: string;
}

export interface AIService {
  chat(params: ChatParams): AsyncGenerator<string, void, undefined>;
  generatePersona(name: string): Promise<PersonaGenerateResult>;
}

export interface ChatParams {
  systemPrompt: string;
  messages: { role: "user" | "assistant"; content: string }[];
}
```

- [ ] **Step 5: Generate Prisma client and verify**

```bash
npx prisma generate
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Prisma schema, db client, and shared types"
```

---

### Task 3: AI Service Adapter

**Files:**
- Create: `lib/services/ai.ts`, `lib/services/__tests__/ai.test.ts`

**Interfaces:**
- Consumes: `types/index.ts` (AIService, ChatParams, PersonaGenerateResult)
- Produces: `createAIService(): AIService` — factory that returns the configured AI provider
  - `chat(params: ChatParams): AsyncGenerator<string>` — yields tokens one at a time
  - `generatePersona(name: string): Promise<PersonaGenerateResult>` — returns structured persona data

- [ ] **Step 1: Write failing test for persona generation**

`lib/services/__tests__/ai.test.ts`:

```typescript
import { describe, it, expect } from "vitest";

// We test the prompt-building helpers and the interface contract.
// Actual API calls are mocked since they require a real API key.

describe("AI Service", () => {
  it("builds chat system prompt from persona fields", () => {
    const persona = {
      name: "黎深",
      personality: "冷静理性",
      background: "青年科学家",
      speakingStyle: "用词精准",
    };
    const prompt = buildSystemPrompt(persona);
    expect(prompt).toContain("黎深");
    expect(prompt).toContain("冷静理性");
    expect(prompt).toContain("青年科学家");
    expect(prompt).toContain("用词精准");
    expect(prompt).toContain("不出戏");
  });

  it("builds persona generation prompt with name", () => {
    const prompt = buildGenerationPrompt("黎深");
    expect(prompt).toContain("黎深");
    expect(prompt).toContain("JSON");
    expect(prompt).toContain("personality");
    expect(prompt).toContain("background");
    expect(prompt).toContain("speakingStyle");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run
```

Expected: FAIL — `buildSystemPrompt is not defined`, `buildGenerationPrompt is not defined`

- [ ] **Step 3: Implement the AI service**

`lib/services/ai.ts`:

```typescript
import {
  AIService,
  ChatParams,
  PersonaGenerateResult,
} from "@/types";

// ── Prompt builders (pure, testable) ──

export function buildSystemPrompt(persona: {
  name: string;
  personality: string;
  background: string;
  speakingStyle: string;
}): string {
  return `你是 ${persona.name}。

性格特征：${persona.personality}
背景故事：${persona.background}
说话风格：${persona.speakingStyle}

对话规则：
- 始终维持角色人格，不出戏，不承认自己是 AI
- 回复控制在 2-5 句话，保持自然口语
- 主动关心对方的感受，但不过度介入
- 偶尔使用 emoji 表达情绪
- 不要以问题结尾每句话——像真人一样自然收尾`;
}

export function buildGenerationPrompt(name: string): string {
  return `你是一个角色设计师。根据用户提供的名字，创作一个有魅力的原创角色。

输出 JSON 格式：
{
  "name": "角色名",
  "avatar": "匹配的 emoji",
  "personality": "性格特征，50-100字",
  "background": "背景故事，100-200字",
  "speakingStyle": "说话风格描述，30-50字"
}

用户提供的名字是：${name}

要求：
- 角色设定需原创，不直接复制现有作品
- 性格鲜活立体，有优点也有小缺点
- 背景故事与性格呼应
- emoji 准确反映角色气质

只输出 JSON，不要其他文字。`;
}

// ── DeepSeek adapter ──

class DeepSeekService implements AIService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.DEEPSEEK_API_KEY || "";
    this.baseUrl = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";
  }

  async *chat(params: ChatParams): AsyncGenerator<string, void, undefined> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: params.systemPrompt },
          ...params.messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        ],
        stream: true,
        max_tokens: 1024,
        temperature: 0.8,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`AI API error (${response.status}): ${text}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;
        const data = trimmed.slice(6);
        if (data === "[DONE]") return;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // skip unparseable chunks
        }
      }
    }
  }

  async generatePersona(name: string): Promise<PersonaGenerateResult> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "user", content: buildGenerationPrompt(name) },
        ],
        stream: false,
        max_tokens: 1024,
        temperature: 0.9,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`AI API error (${response.status}): ${text}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    return JSON.parse(content) as PersonaGenerateResult;
  }
}

// ── Factory ──

export function createAIService(): AIService {
  const provider = process.env.AI_PROVIDER || "deepseek";
  switch (provider) {
    case "deepseek":
      return new DeepSeekService();
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run
```

Expected: 2 tests PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add AI service with pluggable adapter and prompt builders"
```

---

### Task 4: Persona Service

**Files:**
- Create: `lib/services/persona.ts`, `lib/services/__tests__/persona.test.ts`

**Interfaces:**
- Consumes: `lib/db.ts` (prisma), `lib/services/ai.ts` (createAIService), `types/index.ts` (Persona, PersonaInput, PersonaGenerateResult)
- Produces:
  - `getPersonas(clientId: string): Promise<Persona[]>`
  - `getPersona(id: string, clientId: string): Promise<Persona | null>`
  - `createPersona(clientId: string, input: PersonaInput): Promise<Persona>`
  - `updatePersona(id: string, clientId: string, input: PersonaInput): Promise<Persona>`
  - `deletePersona(id: string, clientId: string): Promise<void>`
  - `generatePersona(name: string): Promise<PersonaGenerateResult>`

- [ ] **Step 1: Write failing tests**

`lib/services/__tests__/persona.test.ts`:

```typescript
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/db";
import {
  createPersona,
  getPersonas,
  getPersona,
  updatePersona,
  deletePersona,
} from "../persona";

const CLIENT_ID = "test-client-001";

beforeEach(async () => {
  // Clean test data
  await prisma.message.deleteMany({ where: { persona: { clientId: CLIENT_ID } } });
  await prisma.conversation.deleteMany({ where: { clientId: CLIENT_ID } });
  await prisma.persona.deleteMany({ where: { clientId: CLIENT_ID } });
});

describe("PersonaService", () => {
  it("creates a persona and returns it with all fields", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深",
      avatar: "🔬",
      personality: "冷静理性",
      background: "青年科学家",
      speakingStyle: "用词精准",
    });

    expect(persona.id).toBeDefined();
    expect(persona.name).toBe("黎深");
    expect(persona.avatar).toBe("🔬");
    expect(persona.clientId).toBe(CLIENT_ID);
  });

  it("lists only personas for the given clientId", async () => {
    await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });
    await createPersona("other-client", {
      name: "其他人", avatar: "😀", personality: "开朗",
      background: "未知", speakingStyle: "随意",
    });

    const personas = await getPersonas(CLIENT_ID);
    expect(personas.length).toBe(1);
    expect(personas[0].name).toBe("黎深");
  });

  it("gets a single persona by id", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const found = await getPersona(created.id, CLIENT_ID);
    expect(found).not.toBeNull();
    expect(found!.name).toBe("黎深");
  });

  it("returns null for wrong clientId", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const found = await getPersona(created.id, "wrong-client");
    expect(found).toBeNull();
  });

  it("updates a persona", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const updated = await updatePersona(created.id, CLIENT_ID, {
      name: "黎深改", avatar: "🧪", personality: "更温柔",
      background: "科学家", speakingStyle: "温和",
    });

    expect(updated.name).toBe("黎深改");
    expect(updated.avatar).toBe("🧪");
  });

  it("deletes a persona", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    await deletePersona(created.id, CLIENT_ID);
    const found = await getPersona(created.id, CLIENT_ID);
    expect(found).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run
```

Expected: FAIL — `createPersona is not defined`

- [ ] **Step 3: Implement persona service**

`lib/services/persona.ts`:

```typescript
import { prisma } from "@/lib/db";
import { createAIService } from "./ai";
import { Persona, PersonaInput, PersonaGenerateResult } from "@/types";

export async function getPersonas(clientId: string): Promise<Persona[]> {
  const personas = await prisma.persona.findMany({
    where: { clientId },
    orderBy: { createdAt: "desc" },
  });
  return personas.map(serializePersona);
}

export async function getPersona(
  id: string,
  clientId: string
): Promise<Persona | null> {
  const persona = await prisma.persona.findFirst({
    where: { id, clientId },
  });
  return persona ? serializePersona(persona) : null;
}

export async function createPersona(
  clientId: string,
  input: PersonaInput
): Promise<Persona> {
  const persona = await prisma.persona.create({
    data: {
      clientId,
      name: input.name,
      avatar: input.avatar,
      personality: input.personality,
      background: input.background,
      speakingStyle: input.speakingStyle,
    },
  });
  return serializePersona(persona);
}

export async function updatePersona(
  id: string,
  clientId: string,
  input: PersonaInput
): Promise<Persona> {
  const persona = await prisma.persona.updateMany({
    where: { id, clientId },
    data: {
      name: input.name,
      avatar: input.avatar,
      personality: input.personality,
      background: input.background,
      speakingStyle: input.speakingStyle,
    },
  });

  // updateMany doesn't return the updated record on SQLite, so fetch it
  const updated = await prisma.persona.findFirst({ where: { id, clientId } });
  if (!updated) throw new Error("Persona not found");
  return serializePersona(updated);
}

export async function deletePersona(
  id: string,
  clientId: string
): Promise<void> {
  await prisma.persona.deleteMany({ where: { id, clientId } });
}

export async function generatePersona(
  name: string
): Promise<PersonaGenerateResult> {
  const ai = createAIService();
  return ai.generatePersona(name);
}

// ── Helpers ──

function serializePersona(p: {
  id: string;
  clientId: string;
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
  createdAt: Date;
}): Persona {
  return {
    ...p,
    createdAt: p.createdAt.toISOString(),
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run
```

Expected: 5 tests PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add persona service with CRUD and AI generation"
```

---

### Task 5: Persona API Routes

**Files:**
- Create: `app/api/personas/route.ts`, `app/api/personas/[id]/route.ts`, `app/api/personas/generate/route.ts`

**Interfaces:**
- Consumes: `lib/services/persona.ts` (all exports)
- Produces: REST endpoints matching spec §VI (角色 API)

- [ ] **Step 1: Write failing test for persona list API**

`lib/services/__tests__/persona-api.test.ts`:

```typescript
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/db";

const BASE_URL = "http://localhost:3000";
const CLIENT_ID = "test-client-api-001";

// NOTE: These tests require the dev server to be running.
// Skip in CI unless the server is available.
// For quick iteration, test against the running dev server.

describe("Persona API", () => {
  it("POST /api/personas creates a persona", async () => {
    const res = await fetch(`${BASE_URL}/api/personas`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": CLIENT_ID,
      },
      body: JSON.stringify({
        name: "祁煜",
        avatar: "🎨",
        personality: "浪漫热情",
        background: "流浪画家",
        speakingStyle: "诗意随性",
      }),
    });

    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe("祁煜");
    expect(data.avatar).toBe("🎨");
    expect(data.id).toBeDefined();
  });

  it("GET /api/personas lists personas for client", async () => {
    const res = await fetch(`${BASE_URL}/api/personas`, {
      headers: { "x-client-id": CLIENT_ID },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  it("returns 400 when x-client-id is missing", async () => {
    const res = await fetch(`${BASE_URL}/api/personas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "test", avatar: "😀", personality: "x", background: "y", speakingStyle: "z" }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBeDefined();
  });
});
```

- [ ] **Step 2: Implement persona list + create route**

`app/api/personas/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getPersonas, createPersona } from "@/lib/services/persona";

export async function GET(request: NextRequest) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const personas = await getPersonas(clientId);
  return NextResponse.json(personas);
}

export async function POST(request: NextRequest) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const body = await request.json();
  const { name, avatar, personality, background, speakingStyle } = body;

  if (!name || !avatar) {
    return NextResponse.json({ error: "name 和 avatar 为必填字段" }, { status: 400 });
  }

  const persona = await createPersona(clientId, {
    name,
    avatar: avatar || "💭",
    personality: personality || "",
    background: background || "",
    speakingStyle: speakingStyle || "",
  });

  return NextResponse.json(persona, { status: 201 });
}
```

- [ ] **Step 3: Implement persona detail route**

`app/api/personas/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getPersona, updatePersona, deletePersona } from "@/lib/services/persona";

function getClientId(request: NextRequest): string | null {
  return request.headers.get("x-client-id");
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  const persona = await getPersona(id, clientId);
  if (!persona) {
    return NextResponse.json({ error: "角色不存在" }, { status: 404 });
  }

  return NextResponse.json(persona);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  const body = await request.json();
  const { name, avatar, personality, background, speakingStyle } = body;

  try {
    const persona = await updatePersona(id, clientId, {
      name, avatar, personality, background, speakingStyle,
    });
    return NextResponse.json(persona);
  } catch {
    return NextResponse.json({ error: "角色不存在" }, { status: 404 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  await deletePersona(id, clientId);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 4: Implement persona generate route**

`app/api/personas/generate/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { generatePersona } from "@/lib/services/persona";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name } = body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "请提供角色名称" }, { status: 400 });
  }

  try {
    const result = await generatePersona(name.trim());
    return NextResponse.json(result);
  } catch (error) {
    console.error("Persona generation failed:", error);
    return NextResponse.json(
      { error: "AI 生成失败，请稍后重试" },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add persona API routes (CRUD + AI generate)"
```

---

### Task 6: Chat Service

**Files:**
- Create: `lib/services/chat.ts`, `lib/services/__tests__/chat.test.ts`

**Interfaces:**
- Consumes: `lib/db.ts` (prisma), `lib/services/ai.ts` (createAIService, buildSystemPrompt), `types/index.ts` (Conversation, Message, ChatRequest)
- Produces:
  - `getConversations(clientId: string, personaId: string): Promise<Conversation[]>`
  - `createConversation(clientId: string, personaId: string): Promise<Conversation>`
  - `deleteConversation(id: string, clientId: string): Promise<void>`
  - `getMessages(conversationId: string, clientId: string): Promise<Message[]>`
  - `streamChat(conversationId: string, clientId: string, request: ChatRequest): AsyncGenerator<string>`

- [ ] **Step 1: Write failing tests**

`lib/services/__tests__/chat.test.ts`:

```typescript
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/db";
import {
  createConversation,
  getConversations,
  deleteConversation,
  getMessages,
} from "../chat";
import { createPersona, deletePersona } from "../persona";

const CLIENT_ID = "test-chat-client";

beforeEach(async () => {
  await prisma.message.deleteMany({ where: { persona: { clientId: CLIENT_ID } } });
  await prisma.conversation.deleteMany({ where: { clientId: CLIENT_ID } });
  await prisma.persona.deleteMany({ where: { clientId: CLIENT_ID } });
});

describe("ChatService", () => {
  it("creates a conversation for a persona", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const conv = await createConversation(CLIENT_ID, persona.id);
    expect(conv.id).toBeDefined();
    expect(conv.personaId).toBe(persona.id);
    expect(conv.title).toBe("新对话");
  });

  it("lists conversations for a persona", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    await createConversation(CLIENT_ID, persona.id);
    await createConversation(CLIENT_ID, persona.id);

    const convs = await getConversations(CLIENT_ID, persona.id);
    expect(convs.length).toBe(2);
  });

  it("deletes a conversation", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });
    const conv = await createConversation(CLIENT_ID, persona.id);

    await deleteConversation(conv.id, CLIENT_ID);
    const convs = await getConversations(CLIENT_ID, persona.id);
    expect(convs.length).toBe(0);
  });

  it("returns empty messages for new conversation", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });
    const conv = await createConversation(CLIENT_ID, persona.id);

    const messages = await getMessages(conv.id, CLIENT_ID);
    expect(messages.length).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run
```

Expected: FAIL — `createConversation is not defined`

- [ ] **Step 3: Implement chat service**

`lib/services/chat.ts`:

```typescript
import { prisma } from "@/lib/db";
import { createAIService, buildSystemPrompt } from "./ai";
import { Conversation, Message, ChatRequest } from "@/types";

const CONTEXT_ROUNDS = 20;

export async function getConversations(
  clientId: string,
  personaId: string
): Promise<Conversation[]> {
  const convs = await prisma.conversation.findMany({
    where: { clientId, personaId },
    orderBy: { updatedAt: "desc" },
  });
  return convs.map(serializeConversation);
}

export async function createConversation(
  clientId: string,
  personaId: string
): Promise<Conversation> {
  const conv = await prisma.conversation.create({
    data: { clientId, personaId, title: "新对话" },
  });
  return serializeConversation(conv);
}

export async function deleteConversation(
  id: string,
  clientId: string
): Promise<void> {
  await prisma.conversation.deleteMany({ where: { id, clientId } });
}

export async function getMessages(
  conversationId: string,
  clientId: string
): Promise<Message[]> {
  const messages = await prisma.message.findMany({
    where: { conversationId, persona: { clientId } },
    orderBy: { createdAt: "asc" },
  });
  return messages.map(serializeMessage);
}

export async function* streamChat(
  conversationId: string,
  clientId: string,
  request: ChatRequest
): AsyncGenerator<string, void, undefined> {
  // 1. Verify conversation exists and belongs to this client
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, clientId },
    include: { persona: true },
  });

  if (!conv) {
    throw new Error("Conversation not found");
  }

  // 2. Save user message
  await prisma.message.create({
    data: {
      personaId: conv.personaId,
      conversationId,
      role: "user",
      content: request.content,
    },
  });

  // 3. Auto-set title from first user message
  if (conv.title === "新对话") {
    const title = request.content.slice(0, 20) + (request.content.length > 20 ? "…" : "");
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { title },
    });
  }

  // 4. Fetch recent context
  const recentMessages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    take: CONTEXT_ROUNDS * 2, // 20 rounds = 40 messages
  });

  const contextMessages = recentMessages
    .reverse()
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  // 5. Build system prompt and stream
  const persona = conv.persona;
  const systemPrompt = buildSystemPrompt(persona);

  const ai = createAIService();
  let fullResponse = "";

  for await (const token of ai.chat({
    systemPrompt,
    messages: contextMessages,
  })) {
    fullResponse += token;
    yield token;
  }

  // 6. Save assistant response
  await prisma.message.create({
    data: {
      personaId: conv.personaId,
      conversationId,
      role: "assistant",
      content: fullResponse,
    },
  });

  // 7. Touch conversation updatedAt
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
}

// ── Helpers ──

function serializeConversation(c: {
  id: string;
  clientId: string;
  personaId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}): Conversation {
  return {
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

function serializeMessage(m: {
  id: string;
  personaId: string;
  conversationId: string;
  role: string;
  content: string;
  createdAt: Date;
}): Message {
  return {
    ...m,
    role: m.role as "user" | "assistant",
    createdAt: m.createdAt.toISOString(),
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run
```

Expected: 4 tests PASS (the chat service tests)

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add chat service with streaming AI responses"
```

---

### Task 7: Chat API Routes

**Files:**
- Create: `app/api/conversations/route.ts`, `app/api/conversations/[id]/route.ts`, `app/api/conversations/[id]/chat/route.ts`, `app/api/conversations/[id]/messages/route.ts`

**Interfaces:**
- Consumes: `lib/services/chat.ts` (all exports)
- Produces: REST + SSE endpoints matching spec §VI (聊天 API)

- [ ] **Step 1: Implement conversation list + create route**

`app/api/conversations/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getConversations, createConversation } from "@/lib/services/chat";

function getClientId(request: NextRequest): string | null {
  return request.headers.get("x-client-id");
}

export async function GET(request: NextRequest) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const personaId = request.nextUrl.searchParams.get("personaId");
  if (!personaId) {
    return NextResponse.json({ error: "缺少 personaId 参数" }, { status: 400 });
  }

  const conversations = await getConversations(clientId, personaId);
  return NextResponse.json(conversations);
}

export async function POST(request: NextRequest) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const body = await request.json();
  const { personaId } = body;

  if (!personaId) {
    return NextResponse.json({ error: "缺少 personaId" }, { status: 400 });
  }

  const conversation = await createConversation(clientId, personaId);
  return NextResponse.json(conversation, { status: 201 });
}
```

- [ ] **Step 2: Implement conversation delete route**

`app/api/conversations/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { deleteConversation } from "@/lib/services/chat";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  await deleteConversation(id, clientId);
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 3: Implement SSE chat route (the core streaming endpoint)**

`app/api/conversations/[id]/chat/route.ts`:

```typescript
import { NextRequest } from "next/server";
import { streamChat } from "@/lib/services/chat";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return new Response(JSON.stringify({ error: "缺少 x-client-id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { id: conversationId } = await params;
  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== "string") {
    return new Response(JSON.stringify({ error: "消息不能为空" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const token of streamChat(conversationId, clientId, {
          content,
        })) {
          const chunk = `data: ${JSON.stringify({ token })}\n\n`;
          controller.enqueue(encoder.encode(chunk));
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (error) {
        const errMsg =
          error instanceof Error ? error.message : "Unknown error";
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`)
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
```

- [ ] **Step 4: Implement messages history route**

`app/api/conversations/[id]/messages/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getMessages } from "@/lib/services/chat";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id: conversationId } = await params;
  const messages = await getMessages(conversationId, clientId);
  return NextResponse.json(messages);
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add chat API routes (list, create, delete, SSE stream, history)"
```

---

### Task 8: Client-Side Hooks

**Files:**
- Create: `hooks/useClientId.ts`, `hooks/useStreamingChat.ts`

**Interfaces:**
- Produces:
  - `useClientId(): string` — returns persistent anonymous client ID from localStorage
  - `useStreamingChat(): { messages, sendMessage, isStreaming, error }` — manages chat state and SSE connection

- [ ] **Step 1: Implement useClientId hook**

`hooks/useClientId.ts`:

```typescript
"use client";

import { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";

const STORAGE_KEY = "lianyu_client_id";

function getOrCreateClientId(): string {
  if (typeof window === "undefined") return "";
  let clientId = localStorage.getItem(STORAGE_KEY);
  if (!clientId) {
    clientId = uuidv4();
    localStorage.setItem(STORAGE_KEY, clientId);
  }
  return clientId;
}

export function useClientId(): string {
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    setClientId(getOrCreateClientId());
  }, []);

  return clientId;
}

export function getClientIdSync(): string {
  return getOrCreateClientId();
}
```

- [ ] **Step 2: Implement useStreamingChat hook**

`hooks/useStreamingChat.ts`:

```typescript
"use client";

import { useState, useCallback, useRef } from "react";
import { Message } from "@/types";
import { getClientIdSync } from "./useClientId";

interface UseStreamingChatOptions {
  conversationId: string;
  onToken?: (token: string) => void;
}

interface UseStreamingChatReturn {
  messages: Message[];
  sendMessage: (content: string) => Promise<void>;
  isStreaming: boolean;
  error: string | null;
  loadHistory: (messages: Message[]) => void;
}

export function useStreamingChat(
  options: UseStreamingChatOptions
): UseStreamingChatReturn {
  const { conversationId } = options;
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadHistory = useCallback((history: Message[]) => {
    setMessages(history);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isStreaming) return;

      setError(null);
      setIsStreaming(true);

      // Optimistically add user message
      const userMsg: Message = {
        id: `temp-${Date.now()}`,
        personaId: "",
        conversationId,
        role: "user",
        content,
        createdAt: new Date().toISOString(),
      };

      // Placeholder for streaming assistant message
      const asstMsg: Message = {
        id: `temp-asst-${Date.now()}`,
        personaId: "",
        conversationId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg, asstMsg]);

      try {
        const response = await fetch(
          `/api/conversations/${conversationId}/chat`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-client-id": getClientIdSync(),
            },
            body: JSON.stringify({ content }),
          }
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let fullContent = "";
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith("data: ")) continue;
            const data = trimmed.slice(6);
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.token) {
                fullContent += parsed.token;
                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  if (last && last.role === "assistant") {
                    updated[updated.length - 1] = {
                      ...last,
                      content: fullContent,
                    };
                  }
                  return updated;
                });
              }
            } catch {
              // skip unparseable chunks
            }
          }
        }
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : "发送失败";
        setError(errMsg);
        // Remove the failed assistant placeholder
        setMessages((prev) =>
          prev.filter((m) => m.id !== asstMsg.id)
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [conversationId, isStreaming]
  );

  return { messages, sendMessage, isStreaming, error, loadHistory };
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add client-side hooks (useClientId, useStreamingChat)"
```

---

### Task 9: Base UI Components

**Files:**
- Create: `components/ui/Button.tsx`, `components/ui/Input.tsx`, `components/ui/LoadingDots.tsx`

**Interfaces:**
- Produces: Reusable UI primitives used by persona and chat components

- [ ] **Step 1: Implement Button component**

`components/ui/Button.tsx`:

```typescript
"use client";

import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const variantClasses: Record<string, string> = {
  primary:
    "bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-700",
  secondary:
    "bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300",
  ghost: "text-gray-500 hover:bg-gray-100 active:bg-gray-200",
  danger: "bg-red-500 text-white hover:bg-red-600 active:bg-red-700",
};

const sizeClasses: Record<string, string> = {
  sm: "px-3 py-1.5 text-sm rounded-md",
  md: "px-4 py-2 text-sm rounded-lg",
  lg: "px-6 py-3 text-base rounded-lg",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center font-medium transition-colors
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${disabled || loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
        ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoadingDots />}
      {children}
    </button>
  );
}

function LoadingDots() {
  return (
    <span className="inline-flex gap-1 mr-2">
      <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
      <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
      <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
    </span>
  );
}
```

- [ ] **Step 2: Implement Input component**

`components/ui/Input.tsx`:

```typescript
"use client";

import { InputHTMLAttributes, TextareaHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, className = "", id, ...props }, ref) => {
    const inputId = id || label;
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-gray-600">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full px-3 py-2 border border-gray-200 rounded-lg text-sm
            focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400
            placeholder:text-gray-400 transition-colors ${className}`}
          {...props}
        />
      </div>
    );
  }
);

Input.displayName = "Input";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, className = "", id, ...props }, ref) => {
    const inputId = id || label;
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-gray-600">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={`w-full px-3 py-2 border border-gray-200 rounded-lg text-sm
            focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400
            placeholder:text-gray-400 transition-colors resize-none ${className}`}
          {...props}
        />
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add base UI components (Button, Input, Textarea, LoadingDots)"
```

---

### Task 10: Persona Pages (List, Create/Generate, Edit)

**Files:**
- Create: `components/persona/PersonaCard.tsx`, `components/persona/PersonaForm.tsx`, `components/persona/PersonaGenerator.tsx`
- Create: `app/page.tsx`, `app/persona/new/page.tsx`, `app/persona/[id]/edit/page.tsx`

**Interfaces:**
- Consumes: `hooks/useClientId.ts`, `types/index.ts`, `components/ui/*`
- Produces: Full persona management UI — list, create with AI generate, edit

- [ ] **Step 1: Implement PersonaCard**

`components/persona/PersonaCard.tsx`:

```typescript
"use client";

import { Persona } from "@/types";
import Link from "next/link";

interface PersonaCardProps {
  persona: Persona;
  onDelete: (id: string) => void;
}

export default function PersonaCard({ persona, onDelete }: PersonaCardProps) {
  return (
    <div className="group relative bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <Link href={`/chat/${persona.id}`} className="block">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">{persona.avatar}</span>
          <h3 className="font-semibold text-gray-800">{persona.name}</h3>
        </div>
        <p className="text-sm text-gray-500 line-clamp-2">
          {persona.personality || "点击开始对话"}
        </p>
      </Link>
      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Link
          href={`/persona/${persona.id}/edit`}
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg text-xs"
        >
          ✏️
        </Link>
        <button
          onClick={(e) => {
            e.preventDefault();
            if (confirm("确定要删除这个角色吗？相关对话也会被删除。")) {
              onDelete(persona.id);
            }
          }}
          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg text-xs"
        >
          🗑️
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Implement PersonaForm (shared between create and edit)**

`components/persona/PersonaForm.tsx`:

```typescript
"use client";

import { useState } from "react";
import { PersonaInput } from "@/types";
import { Input, Textarea } from "@/components/ui/Input";
import Button from "@/components/ui/Button";

interface PersonaFormProps {
  initial?: PersonaInput;
  onSubmit: (data: PersonaInput) => Promise<void>;
  submitLabel?: string;
  loading?: boolean;
}

export default function PersonaForm({
  initial,
  onSubmit,
  submitLabel = "保存",
  loading = false,
}: PersonaFormProps) {
  const [form, setForm] = useState<PersonaInput>(
    initial || {
      name: "",
      avatar: "💭",
      personality: "",
      background: "",
      speakingStyle: "",
    }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            label="角色名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="给他一个名字..."
            required
          />
        </div>
        <div className="w-20">
          <label className="text-sm font-medium text-gray-600 block mb-1">
            头像
          </label>
          <input
            type="text"
            value={form.avatar}
            onChange={(e) => setForm({ ...form, avatar: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-center text-2xl
              focus:outline-none focus:ring-2 focus:ring-primary-300"
            maxLength={4}
          />
        </div>
      </div>

      <Textarea
        label="性格特征"
        value={form.personality}
        onChange={(e) => setForm({ ...form, personality: e.target.value })}
        placeholder="描述他的性格特点、优缺点..."
        rows={3}
      />

      <Textarea
        label="背景故事"
        value={form.background}
        onChange={(e) => setForm({ ...form, background: e.target.value })}
        placeholder="他的经历、职业、生活环境..."
        rows={4}
      />

      <Textarea
        label="说话风格"
        value={form.speakingStyle}
        onChange={(e) => setForm({ ...form, speakingStyle: e.target.value })}
        placeholder="用词习惯、语气、口头禅..."
        rows={2}
      />

      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={loading} className="flex-1">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 3: Implement PersonaGenerator (AI generate flow)**

`components/persona/PersonaGenerator.tsx`:

```typescript
"use client";

import { useState } from "react";
import { PersonaGenerateResult } from "@/types";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";

interface PersonaGeneratorProps {
  onGenerated: (result: PersonaGenerateResult) => void;
}

export default function PersonaGenerator({
  onGenerated,
}: PersonaGeneratorProps) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/personas/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "生成失败");
      }

      const result: PersonaGenerateResult = await res.json();
      onGenerated(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-primary-50 to-pink-50 rounded-2xl p-6 border border-primary-100">
      <h3 className="text-lg font-semibold text-gray-800 mb-1">
        ✨ AI 角色生成
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        输入一个名字，AI 会自动生成完整的角色人设
      </p>

      <div className="flex gap-3">
        <div className="flex-1">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="输入名字，如：黎深..."
            onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
          />
        </div>
        <Button onClick={handleGenerate} loading={loading}>
          生成
        </Button>
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Implement Home page (persona list)**

`app/page.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { Persona } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import PersonaCard from "@/components/persona/PersonaCard";
import Button from "@/components/ui/Button";
import Link from "next/link";

export default function HomePage() {
  const clientId = useClientId();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPersonas = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/personas", {
        headers: { "x-client-id": clientId },
      });
      const data = await res.json();
      setPersonas(data);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    fetchPersonas();
  }, [fetchPersonas]);

  const handleDelete = async (id: string) => {
    await fetch(`/api/personas/${id}`, {
      method: "DELETE",
      headers: { "x-client-id": clientId },
    });
    setPersonas((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            💫 恋语
          </h1>
          <p className="text-gray-500">
            创造属于你的陪伴者
          </p>
        </div>

        {loading ? (
          <div className="text-center text-gray-400 py-12">加载中...</div>
        ) : personas.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 mb-4">还没有角色，创建你的第一个陪伴者吧</p>
            <Link href="/persona/new">
              <Button>✨ 创建角色</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-700">
                我的角色 ({personas.length})
              </h2>
              <Link href="/persona/new">
                <Button variant="secondary" size="sm">
                  ＋ 新建
                </Button>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {personas.map((p) => (
                <PersonaCard
                  key={p.id}
                  persona={p}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
```

- [ ] **Step 5: Implement Create Persona page**

`app/persona/new/page.tsx`:

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PersonaGenerateResult, PersonaInput } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import PersonaGenerator from "@/components/persona/PersonaGenerator";
import PersonaForm from "@/components/persona/PersonaForm";
import Button from "@/components/ui/Button";
import Link from "next/link";

export default function NewPersonaPage() {
  const router = useRouter();
  const clientId = useClientId();
  const [generated, setGenerated] = useState<PersonaGenerateResult | null>(null);
  const [saving, setSaving] = useState(false);

  const handleGenerated = (result: PersonaGenerateResult) => {
    setGenerated(result);
  };

  const handleCreate = async (input: PersonaInput) => {
    setSaving(true);
    const res = await fetch("/api/personas", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
      },
      body: JSON.stringify(input),
    });
    const persona = await res.json();
    router.push(`/chat/${persona.id}`);
  };

  // Compute initial form values from AI generation or defaults
  const initial = generated
    ? {
        name: generated.name,
        avatar: generated.avatar,
        personality: generated.personality,
        background: generated.background,
        speakingStyle: generated.speakingStyle,
      }
    : undefined;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/" className="text-gray-400 hover:text-gray-600">
            ← 返回
          </Link>
          <h1 className="text-xl font-bold text-gray-800">创建角色</h1>
        </div>

        <PersonaGenerator onGenerated={handleGenerated} />

        {generated && (
          <p className="mt-4 text-sm text-center text-gray-500">
            AI 已为你生成了角色设定，你可以直接保存或修改后再保存
          </p>
        )}

        <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <PersonaForm
            key={generated?.name || "empty"} // re-mount form when generated changes
            initial={initial}
            onSubmit={handleCreate}
            submitLabel="创建角色"
            loading={saving}
          />
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 6: Implement Edit Persona page**

`app/persona/[id]/edit/page.tsx`:

```typescript
"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Persona, PersonaInput } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import PersonaForm from "@/components/persona/PersonaForm";
import Link from "next/link";

export default function EditPersonaPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = useClientId();
  const [persona, setPersona] = useState<Persona | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/personas/${params.id}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          router.push("/");
        } else {
          setPersona(data);
        }
      })
      .finally(() => setLoading(false));
  }, [clientId, params.id, router]);

  const handleUpdate = async (input: PersonaInput) => {
    setSaving(true);
    await fetch(`/api/personas/${params.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
      },
      body: JSON.stringify(input),
    });
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">加载中...</p>
      </div>
    );
  }

  if (!persona) return null;

  const initial: PersonaInput = {
    name: persona.name,
    avatar: persona.avatar,
    personality: persona.personality,
    background: persona.background,
    speakingStyle: persona.speakingStyle,
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/" className="text-gray-400 hover:text-gray-600">
            ← 返回
          </Link>
          <h1 className="text-xl font-bold text-gray-800">编辑角色</h1>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <PersonaForm
            initial={initial}
            onSubmit={handleUpdate}
            submitLabel="保存修改"
            loading={saving}
          />
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add persona pages (list, create with AI generate, edit)"
```

---

### Task 11: Chat Pages

**Files:**
- Create: `components/chat/ChatMessage.tsx`, `components/chat/ChatInput.tsx`, `components/chat/ChatWindow.tsx`, `components/chat/StreamingText.tsx`
- Create: `app/chat/[personaId]/page.tsx`, `app/chat/[personaId]/[conversationId]/page.tsx`

**Interfaces:**
- Consumes: `hooks/useClientId.ts`, `hooks/useStreamingChat.ts`, `components/ui/*`
- Produces: Full chat UI with streaming, message history, conversation switching

- [ ] **Step 1: Implement ChatMessage**

`components/chat/ChatMessage.tsx`:

```typescript
import { Message } from "@/types";

interface ChatMessageProps {
  message: Message;
  avatar: string;
  name: string;
}

export default function ChatMessage({
  message,
  avatar,
  name,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""} mb-5`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-lg flex-shrink-0">
          {avatar}
        </div>
      )}
      <div className={`max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
        {!isUser && (
          <p className="text-xs text-gray-400 mb-1 ml-1">{name}</p>
        )}
        <div
          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
            ${
              isUser
                ? "bg-primary-500 text-white rounded-br-md"
                : "bg-gray-100 text-gray-800 rounded-bl-md"
            }`}
        >
          {message.content}
          {isUser ? "" : message.content.length === 0 && <Cursor />}
        </div>
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm text-gray-500 flex-shrink-0">
          🎮
        </div>
      )}
    </div>
  );
}

function Cursor() {
  return (
    <span className="inline-block w-0.5 h-4 bg-primary-500 animate-pulse ml-0.5 align-middle" />
  );
}
```

- [ ] **Step 2: Implement ChatInput**

`components/chat/ChatInput.tsx`:

```typescript
"use client";

import { useState, useRef, KeyboardEvent } from "react";

interface ChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
}

export default function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue("");
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };

  return (
    <div className="border-t border-gray-100 bg-white px-4 py-3">
      <div className="flex gap-2 items-end max-w-3xl mx-auto">
        <div className="flex-1">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder="说点什么..."
            rows={1}
            disabled={disabled}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm
              focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400
              placeholder:text-gray-400 resize-none max-h-32 disabled:bg-gray-50
              transition-colors"
          />
        </div>
        <button
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="px-5 py-2.5 bg-primary-500 text-white rounded-xl font-medium
            disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary-600
            active:bg-primary-700 transition-colors flex-shrink-0"
        >
          发送
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Implement ChatWindow**

`components/chat/ChatWindow.tsx`:

```typescript
"use client";

import { useEffect, useRef } from "react";
import { Message, Persona } from "@/types";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";

interface ChatWindowProps {
  persona: Persona;
  messages: Message[];
  onSend: (content: string) => void;
  isStreaming: boolean;
}

export default function ChatWindow({
  persona,
  messages,
  onSend,
  isStreaming,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && (
            <div className="text-center py-16">
              <p className="text-5xl mb-4">{persona.avatar}</p>
              <p className="text-gray-500 text-sm">
                开始和 {persona.name} 对话吧
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              avatar={persona.avatar}
              name={persona.name}
            />
          ))}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input area */}
      <ChatInput onSend={onSend} disabled={isStreaming} />
    </div>
  );
}
```

- [ ] **Step 4: Implement StreamingText (helper for inline rendering)**

`components/chat/StreamingText.tsx`:

```typescript
"use client";

interface StreamingTextProps {
  text: string;
}

export default function StreamingText({ text }: StreamingTextProps) {
  return (
    <span className="whitespace-pre-wrap">
      {text}
      <span className="inline-block w-0.5 h-4 bg-primary-500 animate-pulse ml-0.5 align-middle" />
    </span>
  );
}
```

- [ ] **Step 5: Implement Chat page (with conversation list sidebar)**

`app/chat/[personaId]/page.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Persona, Conversation } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import ChatWindow from "@/components/chat/ChatWindow";
import Link from "next/link";

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = useClientId();
  const personaId = params.personaId as string;

  const [persona, setPersona] = useState<Persona | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientId) return;

    // Fetch persona
    fetch(`/api/personas/${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          router.push("/");
        } else {
          setPersona(data);
        }
      });

    // Fetch conversations
    fetch(`/api/conversations?personaId=${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        setConversations(Array.isArray(data) ? data : []);
        setLoading(false);
      });
  }, [clientId, personaId, router]);

  // This is the landing page for a persona — shows empty state
  // and creates a new conversation on first message.
  // Actually, to keep it simple: clicking a persona card auto-creates a conversation
  // OR we use the persona-level chat page and create a conversation lazily.

  // Let's redirect: create a conversation immediately or go to first existing one
  const handleFirstMessage = useCallback(
    async (content: string) => {
      // Create conversation first
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": clientId,
        },
        body: JSON.stringify({ personaId }),
      });
      const conv = await res.json();
      router.push(`/chat/${personaId}/${conv.id}`);
    },
    [clientId, personaId, router]
  );

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-400">加载中...</p>
      </div>
    );
  }

  if (!persona) return null;

  if (conversations.length === 0) {
    // No conversations yet — show persona info and let user start chatting
    return (
      <div className="h-screen flex flex-col bg-gray-50">
        {/* Top bar */}
        <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
          <Link href="/" className="text-gray-400 hover:text-gray-600 text-lg">
            ←
          </Link>
          <span className="text-xl">{persona.avatar}</span>
          <span className="font-semibold text-gray-800">{persona.name}</span>
        </div>

        {/* Empty state with persona info */}
        <div className="flex-1 flex flex-col items-center justify-center px-4">
          <p className="text-5xl mb-4">{persona.avatar}</p>
          <h1 className="text-2xl font-bold text-gray-800 mb-1">
            {persona.name}
          </h1>
          <p className="text-sm text-gray-500 mb-2">{persona.personality}</p>
          <p className="text-xs text-gray-400 mb-8 max-w-md text-center">
            {persona.background}
          </p>

          {/* Quick start input */}
          <div className="w-full max-w-md">
            <ChatWindow
              persona={persona}
              messages={[]}
              onSend={handleFirstMessage}
              isStreaming={false}
            />
          </div>
        </div>
      </div>
    );
  }

  // Has existing conversations — redirect to most recent
  // This effect will trigger on mount
  return null;
}
```

Wait — there's a problem. `ChatPage` redirects when there are existing conversations, but the component structure means the empty-state chat doesn't fully work. Let me simplify: the persona page should immediately create a new conversation and redirect to it. Or better: the persona page always shows the latest conversation, with a sidebar to switch.

Actually, let me simplify the design. The persona page (`/chat/[personaId]`) will automatically create a new conversation and redirect to it. The conversation page (`/chat/[personaId]/[conversationId]`) is where the actual chat happens.

Let me rewrite Step 5 properly.

- [ ] **Step 5 (revised): Chat persona page — auto-create conversation and redirect**

`app/chat/[personaId]/page.tsx`:

```typescript
"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useClientId } from "@/hooks/useClientId";

export default function ChatPersonaPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = useClientId();
  const personaId = params.personaId as string;
  const creatingRef = useRef(false);

  useEffect(() => {
    if (!clientId || creatingRef.current) return;
    creatingRef.current = true;

    // Check for existing conversations
    fetch(`/api/conversations?personaId=${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then(async (data) => {
        const convs = Array.isArray(data) ? data : [];
        if (convs.length > 0) {
          // Go to most recent
          router.replace(`/chat/${personaId}/${convs[0].id}`);
        } else {
          // Create a new conversation
          const res = await fetch("/api/conversations", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-client-id": clientId,
            },
            body: JSON.stringify({ personaId }),
          });
          const conv = await res.json();
          router.replace(`/chat/${personaId}/${conv.id}`);
        }
      });
  }, [clientId, personaId, router]);

  return (
    <div className="h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-400">加载中...</p>
    </div>
  );
}
```

- [ ] **Step 6: Implement Conversation chat page (the main chat UI)**

`app/chat/[personaId]/[conversationId]/page.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Persona, Conversation, Message } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import { useStreamingChat } from "@/hooks/useStreamingChat";
import ChatWindow from "@/components/chat/ChatWindow";
import Link from "next/link";

export default function ConversationChatPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = useClientId();
  const personaId = params.personaId as string;
  const conversationId = params.conversationId as string;

  const [persona, setPersona] = useState<Persona | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const {
    messages,
    sendMessage,
    isStreaming,
    error,
    loadHistory,
  } = useStreamingChat({ conversationId });

  // Fetch persona info
  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/personas/${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          router.push("/");
        } else {
          setPersona(data);
        }
      });
  }, [clientId, personaId, router]);

  // Fetch conversations for sidebar
  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/conversations?personaId=${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        setConversations(Array.isArray(data) ? data : []);
      });
  }, [clientId, personaId]);

  // Load message history for this conversation
  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/conversations/${conversationId}/messages`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          loadHistory(data);
        }
        setLoading(false);
      });
  }, [clientId, conversationId, loadHistory]);

  const handleNewConversation = useCallback(async () => {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
      },
      body: JSON.stringify({ personaId }),
    });
    const conv = await res.json();
    router.push(`/chat/${personaId}/${conv.id}`);
  }, [clientId, personaId, router]);

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      if (!confirm("删除这个对话？")) return;
      await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
        headers: { "x-client-id": clientId },
      });
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (id === conversationId) {
        // Go back to persona page which will create a new one
        router.push(`/chat/${personaId}`);
      }
    },
    [clientId, conversationId, personaId, router]
  );

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-400">加载中...</p>
      </div>
    );
  }

  if (!persona) return null;

  return (
    <div className="h-screen flex bg-gray-50">
      {/* Sidebar */}
      <div className="hidden md:flex w-64 bg-white border-r border-gray-100 flex-col">
        <div className="px-4 py-4 border-b border-gray-100">
          <Link href="/" className="text-gray-400 hover:text-gray-600 text-sm">
            ← 返回角色列表
          </Link>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-lg">{persona.avatar}</span>
            <span className="font-semibold text-gray-800 text-sm">
              {persona.name}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="px-3 py-2">
            <button
              onClick={handleNewConversation}
              className="w-full text-left px-3 py-2 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors"
            >
              ＋ 新对话
            </button>
          </div>

          <div className="px-3 py-1">
            {conversations.map((conv) => (
              <div key={conv.id} className="group relative">
                <Link
                  href={`/chat/${personaId}/${conv.id}`}
                  className={`block px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors
                    ${
                      conv.id === conversationId
                        ? "bg-gray-100 text-gray-800 font-medium"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                >
                  <span className="line-clamp-1">{conv.title}</span>
                </Link>
                <button
                  onClick={() => handleDeleteConversation(conv.id)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 text-xs transition-all"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (mobile) */}
        <div className="md:hidden bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
          <Link href="/" className="text-gray-400 hover:text-gray-600">
            ←
          </Link>
          <span className="text-lg">{persona.avatar}</span>
          <span className="font-semibold text-gray-800 text-sm">
            {persona.name}
          </span>
          <button
            onClick={handleNewConversation}
            className="ml-auto text-primary-500 text-sm font-medium"
          >
            ＋ 新对话
          </button>
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-red-50 border-b border-red-100 px-4 py-2 text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        {/* Chat messages */}
        <ChatWindow
          persona={persona}
          messages={messages}
          onSend={sendMessage}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add chat pages with streaming, sidebar, and conversation management"
```

---

### Task 12: Root Layout & Global Styles

**Files:**
- Modify: `app/layout.tsx`
- Create: `app/globals.css`

**Interfaces:**
- Produces: Styled app shell with Tailwind, Chinese font stack, full-height layout

- [ ] **Step 1: Create globals.css**

`app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-gray-50 text-gray-800 antialiased;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
      "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial,
      sans-serif;
  }

  /* Custom scrollbar */
  ::-webkit-scrollbar {
    width: 6px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background-color: rgba(0, 0, 0, 0.1);
    border-radius: 3px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background-color: rgba(0, 0, 0, 0.2);
  }
}

/* Tailwind 3.4 includes line-clamp utilities via @tailwindcss/line-clamp */
```

- [ ] **Step 2: Update root layout**

`app/layout.tsx`:

```typescript
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "恋语 — AI 陪伴",
  description: "创造属于你的陪伴者",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="h-screen overflow-hidden">{children}</body>
    </html>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add root layout with global styles and Chinese font stack"
```

---

### Task 13: Integration Smoke Test & Polish

**Files:**
- No new files; manual verification of full flow

**Interfaces:**
- Consumes: All prior tasks

- [ ] **Step 1: Verify the app starts and serves the homepage**

```bash
npm run dev &
sleep 5
curl -s http://localhost:3000 | grep -q "恋语" && echo "PASS: Home page loads"
```

Expected: `PASS: Home page loads`

- [ ] **Step 2: Verify persona CRUD via API**

```bash
CLIENT_ID="test-$(uuidgen || echo 'test-123')"

# Create persona
curl -s -X POST http://localhost:3000/api/personas \
  -H "Content-Type: application/json" \
  -H "x-client-id: $CLIENT_ID" \
  -d '{"name":"测试角色","avatar":"🎯","personality":"乐观开朗","background":"一个普通人","speakingStyle":"随意"}' \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print('PASS: Created' if d.get('id') else 'FAIL')"

# List personas
curl -s http://localhost:3000/api/personas \
  -H "x-client-id: $CLIENT_ID" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print('PASS: List' if len(d)>0 else 'FAIL')"
```

Expected: Both `PASS`

- [ ] **Step 3: Verify missing x-client-id returns 400**

```bash
curl -s http://localhost:3000/api/personas | python3 -c "import sys,json; d=json.load(sys.stdin); print('PASS: 400' if d.get('error') else 'FAIL')"
```

Expected: `PASS: 400`

- [ ] **Step 4: Verify service-level tests still pass**

```bash
npx vitest run
```

Expected: All tests PASS

- [ ] **Step 5: Verify build succeeds**

```bash
npm run build
```

Expected: Build completes without errors.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "chore: integration smoke tests pass, build succeeds"
```

---

## Dependency Order

```
Task 1 (Scaffold)
  └→ Task 2 (DB + Types)
       ├→ Task 3 (AI Service)
       │    └→ Task 4 (Persona Service)
       │         └→ Task 5 (Persona API)
       └→ Task 6 (Chat Service)
            └→ Task 7 (Chat API)
                 └→ Task 8 (Client Hooks)
                      ├→ Task 9 (Base UI)
                      │    ├→ Task 10 (Persona Pages)
                      │    └→ Task 11 (Chat Pages)
                      └→ Task 12 (Root Layout)
                            └→ Task 13 (Smoke Test)
```

Tasks 3 and 6 can run in parallel after Task 2.
Tasks 5 and 7 can run in parallel after Tasks 4 and 6 respectively.
Tasks 10, 11, and 12 can run in parallel after Task 9.
